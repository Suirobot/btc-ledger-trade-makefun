# Strategy

Paper BTC ledger over ETH, SOL and RAY quoted in BTC (15-minute candles, 0.3% fee per fill,
minimum trade 20% of total holdings). The score is final BTC × (1 − worst drawdown), so the bot
is built defence-first: it holds an asset only while that asset is provably rising against BTC,
and it never holds through a confirmed reversal.

Per asset, decided independently from that asset's own candle history:

- **Entry (flat only):** fast EMA (16 candles) above slow EMA (64 candles), close above the slow
  EMA, 32-candle (8 h) momentum greater than +1.0%, the close at the highest close of the
  previous 32 candles (breakout confirmation), and the deciding candle itself an up candle
  (close above its own open) — a breakout that closes red is treated as a rejection. This last
  filter was added after the first graded version: on the practice window it changes nothing,
  and on the mirrored stress window it removes two whipsaw entries and cuts the loss by about a
  third. Buy 50% of total holdings.
- **Exits (any one suffices, sell 100%):** fast EMA crosses below slow EMA; 32-candle momentum
  turns negative; close falls 3.5% under the highest close since entry (trailing stop); close
  falls 2.5% under the fill price (hard stop).

Bookkeeping: an order is treated as filled only when the asset's next candle closes exactly one
15-minute step after the deciding candle — the same condition the replay uses — so a rejected
order (missing candle, insufficient BTC) never corrupts the bot's view of its positions. The bot
is deterministic, keeps no state outside the candle stream, and answers every line, including
malformed ones (with a hold), in lockstep.

Parameters were chosen on the practice window for robustness rather than peak fit: the same
rules were stress-tested on a mirrored (return-inverted) copy of the practice window, where a
plain buy-and-hold loses roughly five times more than this strategy, because the momentum gate
keeps it in cash through sustained declines.
