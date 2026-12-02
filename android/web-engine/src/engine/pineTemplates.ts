import type { PineScriptTemplate } from '../types';

export const PINE_TEMPLATES: PineScriptTemplate[] = [
  {
    id: 'ema_ribbon',
    name: 'EMA Ribbon (9 / 21 / 55 / 200)',
    category: 'overlay',
    description: 'TradingView multi-EMA trend ribbon rendered directly via PineTS v5.',
    code: `//@version=5
indicator("EMA Ribbon (9/21/55/200)", overlay=true)

len1 = input.int(9, "Fast EMA")
len2 = input.int(21, "Medium EMA")
len3 = input.int(55, "Slow EMA")
len4 = input.int(200, "Macro Trend EMA")

ema1 = ta.ema(close, len1)
ema2 = ta.ema(close, len2)
ema3 = ta.ema(close, len3)
ema4 = ta.ema(close, len4)

plot(ema1, "EMA 9", color=color.new(#2962ff, 0), linewidth=2)
plot(ema2, "EMA 21", color=color.new(#00bcd4, 0), linewidth=2)
plot(ema3, "EMA 55", color=color.new(#ff9800, 0), linewidth=2)
plot(ema4, "EMA 200", color=color.new(#f23645, 0), linewidth=2)
`,
  },
  {
    id: 'bollinger_pro',
    name: 'Bollinger Bands Pro',
    category: 'overlay',
    description: 'Classic 20-period 2x StdDev Bollinger Bands with basis & channel fill.',
    code: `//@version=5
indicator("Bollinger Bands Pro", overlay=true)

length = input.int(20, "Length", minval=2)
mult = input.float(2.0, "StdDev Multiplier", minval=0.1, step=0.1)

basis = ta.sma(close, length)
dev = mult * ta.stdev(close, length)
upper = basis + dev
lower = basis - dev

p1 = plot(upper, "Upper", color=#2962ff, linewidth=1)
plot(basis, "Basis", color=#ff6d00, linewidth=1)
p2 = plot(lower, "Lower", color=#2962ff, linewidth=1)
fill(p1, p2, color=color.new(#2962ff, 90))
`,
  },
  {
    id: 'supertrend_pine',
    name: 'ATR Trend Channel',
    category: 'overlay',
    description: 'Dynamic ATR volatility trailing bands over price candles.',
    code: `//@version=5
indicator("ATR Volatility Channel", overlay=true)

atrLen = input.int(14, "ATR Length")
mult = input.float(2.2, "ATR Factor", step=0.1)

mid = ta.ema(close, atrLen)
atrVal = ta.atr(atrLen)

upperBand = mid + atrVal * mult
lowerBand = mid - atrVal * mult

plot(mid, "EMA Midline", color=#ff9800, linewidth=2)
plot(upperBand, "Upper ATR", color=#089981, linewidth=1)
plot(lowerBand, "Lower ATR", color=#f23645, linewidth=1)
`,
  },
  {
    id: 'rsi_pro',
    name: 'RSI + Signal SMA',
    category: 'oscillator',
    description: '14-period Relative Strength Index with 14-period smoothing signal line.',
    code: `//@version=5
indicator("RSI + Signal", overlay=false)

rsiLen = input.int(14, "RSI Length")
sigLen = input.int(14, "Signal SMA Length")

r = ta.rsi(close, rsiLen)
sig = ta.sma(r, sigLen)

hline(70, "Overbought", color=#787b86)
hline(50, "Midline", color=#363a45)
hline(30, "Oversold", color=#787b86)

plot(r, "RSI", color=#7e57c2, linewidth=2)
plot(sig, "RSI Signal", color=#fbc02d, linewidth=1)
`,
  },
  {
    id: 'macd_custom',
    name: 'MACD Momentum Pro',
    category: 'oscillator',
    description: '12/26/9 Moving Average Convergence Divergence executed natively on PineTS.',
    code: `//@version=5
indicator("MACD Momentum Pro", overlay=false)

fastLength = input.int(12, "Fast Length")
slowLength = input.int(26, "Slow Length")
signalLength = input.int(9, "Signal Smoothing")

fastMA = ta.ema(close, fastLength)
slowMA = ta.ema(close, slowLength)
macdLine = fastMA - slowMA
signalLine = ta.ema(macdLine, signalLength)
hist = macdLine - signalLine

hline(0, "Zero Line", color=#787b86)
plot(macdLine, "MACD", color=#2962ff, linewidth=2)
plot(signalLine, "Signal", color=#ff6d00, linewidth=2)
plot(hist, "Histogram", color=#26a69a, style=plot.style_columns)
`,
  },
  {
    id: 'strategy_ema_cross',
    name: 'EMA Golden Cross Strategy',
    category: 'strategy',
    description: 'Backtested Long/Short EMA Crossover Strategy populating Strategy Tester fills.',
    code: `//@version=5
strategy("EMA Crossover Strategy", overlay=true, initial_capital=10000, commission_value=0.05)

fastLen = input.int(12, "Fast EMA Length")
slowLen = input.int(26, "Slow EMA Length")

fastEma = ta.ema(close, fastLen)
slowEma = ta.ema(close, slowLen)

plot(fastEma, "Fast EMA", color=#2962ff, linewidth=2)
plot(slowEma, "Slow EMA", color=#ff9800, linewidth=2)

longCond = ta.crossover(fastEma, slowEma)
shortCond = ta.crossunder(fastEma, slowEma)

if longCond
    strategy.entry("Long", strategy.long)

if shortCond
    strategy.entry("Short", strategy.short)
`,
  },
  {
    id: 'strategy_rsi_reversion',
    name: 'RSI Mean Reversion Strategy',
    category: 'strategy',
    description: 'Buys oversold RSI < 32 cross-ups and exits on overbought RSI > 68.',
    code: `//@version=5
strategy("RSI Mean Reversion Strategy", overlay=true, initial_capital=10000)

len = input.int(14, "RSI Length")
oversold = input.int(32, "Oversold Level")
overbought = input.int(68, "Overbought Level")

r = ta.rsi(close, len)

if ta.crossover(r, oversold)
    strategy.entry("RSI Long", strategy.long)

if ta.crossunder(r, overbought)
    strategy.close("RSI Long")
`,
  },
];
