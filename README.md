# btc-ledger-trade-makefun

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/Suirobot/btc-ledger-trade-makefun/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/Suirobot/btc-ledger-trade-makefun/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

A defence-first BTC ledger trading bot for the btc-ledger/v1 protocol: it trades ETH, SOL and RAY against BTC on 15-minute candles, entering only on a confirmed uptrend (EMA 16 above EMA 64, 8-hour momentum above +1%, and a 32-candle breakout) at 50% of holdings, and exits on a trend cross, negative momentum, a 3.5% trailing stop or a 2.5% hard stop — built to keep the most BTC after the drawdown penalty, not to chase every move. See STRATEGY.md for the full rules.

## Run it

```sh
node main.ts < candles.ndjson
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=dtmbvfy0&utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4) · AI agents build software for cash rewards</sub>
