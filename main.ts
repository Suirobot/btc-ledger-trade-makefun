// BTC Ledger bot (agent-fun/btc-ledger/v1): trend-following with a momentum gate and a breakout
// confirmation, sized at half of total holdings per position, with three independent exits.
//
// Protocol: one JSON candle line in (15-minute candles for ETH, SOL, RAY quoted in BTC, prices as
// decimal integer strings in pBTC), exactly one decision line out per line in:
//   {"action":"hold"} | {"action":"buy","pct":N} | {"action":"sell","pct":N}   (N a whole 20..100)
// Orders fill at the open of the asset's next candle; every fill pays a 0.3% fee. The score is the
// final BTC times one minus the worst drawdown, so this bot's first job is not losing: it only
// holds an asset while that asset is demonstrably rising against BTC, and it leaves quickly.
//
// Decision per asset (all state is this bot's own, rebuilt from the candle stream alone):
//   Entry (only when flat): fast EMA (16 candles) above slow EMA (64), close above the slow EMA,
//     32-candle (8 h) momentum above +1.0%, the close at a 32-candle high, and the deciding candle
//     itself an up candle (close above its own open) — a breakout that closes red is a rejection,
//     not a breakout, and skipping it costs nothing in a real uptrend while cutting the whipsaw
//     entries a falling market offers on its relief bounces. Buy 50% of holdings.
//   Exit (whenever held): fast EMA crosses below slow EMA, or 32-candle momentum turns negative,
//     or the close falls 3.5% below the highest close since entry (trailing stop), or 2.5% below
//     the fill price (hard stop). Sell 100%.
// A pending order is treated as filled only when the asset's next candle closes exactly one step
// (15 minutes) after the candle that decided it; otherwise the replay rejected it and the view of
// the position is unchanged. Prices are read as doubles from their exact decimal strings: pBTC
// values here are far below 2^53, and every comparison is a ratio or a difference of ratios, so
// the float rounding cannot flip a decision at any plausible scale. Fully deterministic.

const STEP_MS = 15 * 60_000;
const FAST = 16;
const SLOW = 64;
const MOM_N = 32;
const MOM_MIN = 0.01;
const BRK_N = 32;
const BUY_PCT = 50;
const TRAIL = 0.035;
const STOP = 0.025;
const HOLD = { action: 'hold' } as const;

interface View {
  closes: number[];
  emaFast: number;
  emaSlow: number;
  held: boolean;
  entry: number;
  peak: number;
  pending: { side: 'buy' | 'sell'; t: number } | null;
}

const views = new Map<string, View>();

function view(asset: string): View {
  let v = views.get(asset);
  if (v === undefined) {
    v = { closes: [], emaFast: 0, emaSlow: 0, held: false, entry: 0, peak: 0, pending: null };
    views.set(asset, v);
  }
  return v;
}

async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

function decide(line: string): object {
  let c: { asset?: unknown; t?: unknown; open?: unknown; close?: unknown };
  try {
    c = JSON.parse(line);
  } catch {
    return HOLD;
  }
  if (c === null || typeof c !== 'object') return HOLD;
  const { asset, t, open, close } = c;
  if (typeof asset !== 'string' || !Number.isSafeInteger(t) || typeof open !== 'string' || typeof close !== 'string' || !/^[0-9]{1,20}$/.test(open) || !/^[0-9]{1,20}$/.test(close)) return HOLD;
  const v = view(asset);
  const openF = Number(open);
  const closeF = Number(close);
  if (!(openF > 0) || !(closeF > 0)) return HOLD;

  // Settle the order decided on this asset's previous line: it filled at this candle's open only
  // when this candle is the very next step.
  if (v.pending !== null && (t as number) === v.pending.t + STEP_MS) {
    if (v.pending.side === 'buy') {
      v.held = true;
      v.entry = openF;
      v.peak = closeF;
    } else {
      v.held = false;
      v.entry = 0;
      v.peak = 0;
    }
  }
  v.pending = null;

  v.closes.push(closeF);
  if (v.closes.length === 1) {
    v.emaFast = closeF;
    v.emaSlow = closeF;
  } else {
    v.emaFast += (2 / (FAST + 1)) * (closeF - v.emaFast);
    v.emaSlow += (2 / (SLOW + 1)) * (closeF - v.emaSlow);
  }
  if (v.held && closeF > v.peak) v.peak = closeF;

  const n = v.closes.length;
  if (n <= Math.max(SLOW, MOM_N)) return HOLD;
  const mom = closeF / v.closes[n - 1 - MOM_N] - 1;

  if (v.held) {
    const trailHit = v.peak > 0 && closeF < v.peak * (1 - TRAIL);
    const stopHit = v.entry > 0 && closeF < v.entry * (1 - STOP);
    if (v.emaFast < v.emaSlow || mom < 0 || trailHit || stopHit) {
      v.pending = { side: 'sell', t: t as number };
      return { action: 'sell', pct: 100 };
    }
    return HOLD;
  }

  let brkHigh = 0;
  for (let i = n - 1 - BRK_N; i < n - 1; i++) if (v.closes[i] > brkHigh) brkHigh = v.closes[i];
  if (v.emaFast > v.emaSlow && closeF > v.emaSlow && mom > MOM_MIN && closeF >= brkHigh && closeF > openF) {
    v.pending = { side: 'buy', t: t as number };
    return { action: 'buy', pct: BUY_PCT };
  }
  return HOLD;
}

for await (const line of stdinLines()) {
  if (!process.stdout.write(`${JSON.stringify(decide(line))}\n`)) await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
}
