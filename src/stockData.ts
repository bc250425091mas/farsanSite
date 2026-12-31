import { chartSeries, noise, stocks, type Stock } from "./data";
import { metrics } from "./model";
import { session, settlement, historySessions } from "./reports";

type Bar = {
  label: string;
  open: number;
  close: number;
  high: number;
  low: number;
  volume: number;
};
export const windows = {
  "1D": 1,
  "1W": 5,
  "1M": 21,
  "3M": 63,
  "6M": 126,
  "1Y": 252,
};
export type Period = keyof typeof windows;
export const ranges = Object.keys(windows) as Period[];

const dates = [
  "18 Jun",
  ...Array.from({ length: historySessions }, (_, i) => session(i)),
];
function buildPrices(s: Stock) {
  const seed = stocks.indexOf(s) + 1;
  const price = Number(s[2]),
    prev = price / (1 + s[3] / 100);
  const ticks = chartSeries(seed, false).map(
    (v) => prev + ((price - prev) * v) / 100,
  );
  const weights = Array.from(
    { length: 60 },
    (_, i) => 0.25 + noise(seed * 100 + i) + Math.abs(i - 30) / 40,
  );
  const total = weights.reduce((a, b) => a + b);
  const intraday = weights.map((weight, i) => {
    const values = ticks.slice(i * 4, i * 4 + 5);
    return {
      label: new Date(Date.UTC(2025, 5, 18, 9, 35 + i * 5))
        .toISOString()
        .slice(11, 16),
      open: values[0],
      close: values[4],
      high: Math.max(...values),
      low: Math.min(...values),
      volume: (s[4] * weight) / total,
    };
  });
  const daily: Bar[] = [
    {
      label: dates[0],
      open: prev,
      close: price,
      high: Math.max(...ticks),
      low: Math.min(...ticks),
      volume: s[4],
    },
  ];
  let close = prev;
  for (let i = 1; i < dates.length; i++) {
    const k = seed * 3000 + i * 7;
    const open =
      close *
      (1 +
        (noise(k) - 0.5) * 0.042 +
        0.008 * Math.sin(i * 0.3 + seed) -
        s[3] * 0.0006);
    daily.push({
      label: dates[i],
      close,
      open,
      high: Math.max(open, close) * (1 + 0.012 * noise(k + 1)),
      low: Math.min(open, close) * (1 - 0.012 * noise(k + 2)),
      volume:
        i <= 39
          ? settlement(s, i - 1).traded
          : s[4] * (0.25 + noise(k + 3) * 1.4),
    });
    close = open * (1 + (noise(k + 4) - 0.5) * 0.01);
  }
  daily.reverse();
  const closes = daily.map((b) => b.close);
  const average = (period: number) =>
    closes.map((_, i) =>
      i + 1 < period
        ? 0
        : closes.slice(i + 1 - period, i + 1).reduce((a, b) => a + b) / period,
    );
  const ema = (values: number[], period: number) => {
    let current = values[0];
    return values.map((v) => (current += ((v - current) * 2) / (period + 1)));
  };
  const slow = ema(closes, 26);
  const macd = ema(closes, 12).map((v, i) => v - slow[i]);
  const signal = ema(macd, 9);
  let gains = 0,
    losses = 0;
  for (let i = 1; i < closes.length; i++) {
    const move = closes[i] - closes[i - 1];
    gains = (i <= 14 ? gains : (gains * 13) / 14) + Math.max(move, 0) / 14;
    losses = (i <= 14 ? losses : (losses * 13) / 14) + Math.max(-move, 0) / 14;
  }
  const rsi = (100 * gains) / (gains + losses);
  const bounds = (n: number) => [
    Math.min(...daily.slice(-n).map((d) => d.low)),
    Math.max(...daily.slice(-n).map((d) => d.high)),
  ];
  // Compare against the session close immediately before each window.
  const change = (period: Period) =>
    (price / daily.at(-windows[period] - 1)!.close - 1) * 100;
  return {
    daily,
    intraday,
    prev,
    price,
    change,
    year: bounds(252),
    levels: bounds(20),
    ma20: average(20),
    ma50: average(50),
    macd: macd.at(-1)!,
    signal: signal.at(-1)!,
    rsi,
  };
}
export type Prices = ReturnType<typeof buildPrices>;
const cache = new Map<Stock, Prices>();
export function prices(s: Stock) {
  if (!cache.has(s)) cache.set(s, buildPrices(s));
  return cache.get(s)!;
}

// Illustrative accounting data in PKR billions. The four quarters total the trailing year.
export function accounts(s: Stock) {
  const m = metrics(s),
    i = stocks.indexOf(s),
    price = +s[2];
  const shares = [
    4.301, 2.72, 1.467, 0.291, 1.79, 0.293, 27.62, 4.98, 1.297, 3.27, 0.469,
    1.423,
  ][i];
  const eps = m.pe ? price / m.pe : i === 6 ? -0.32 : -0.12;
  const book = price * (0.43 + 0.57 * noise(i + 65));
  const profit = eps * shares,
    revenue = Math.abs(profit) / (0.09 + 0.21 * noise(i + 22));
  const dividend = (price * m.yieldPct) / 100;
  const quarterWeights = (seed: number) => {
    const w = Array.from(
      { length: 4 },
      (_, j) => 0.7 + 0.6 * noise(i * 10 + seed + j),
    );
    return w.map((n) => n / w.reduce((a, b) => a + b));
  };
  const sales = quarterWeights(101),
    earnings = quarterWeights(105);
  function result(label: string, r: number, p: number) {
    return {
      label,
      revenue: r,
      profit: p,
      margin: (p / r) * 100,
      eps: p / shares,
    };
  }
  const quarters = ["Jun 24", "Sep 24", "Dec 24", "Mar 25"].map((label, j) =>
    result(label, revenue * sales[j], profit * earnings[j]),
  );
  const years = ["Mar 22", "Mar 23", "Mar 24", "Mar 25"].map((label, j) =>
    result(
      label,
      revenue * (1 - (3 - j) * (0.05 + noise(i + j) * 0.09)),
      profit * (1 - (3 - j) * (0.04 + noise(i + j + 10) * 0.16)),
    ),
  );
  return {
    shares,
    cap: price * shares,
    eps,
    book,
    roe: (eps / book) * 100,
    dividend,
    quarters,
    years,
  };
}
