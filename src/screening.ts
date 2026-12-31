import { stocks, formatted } from "./data";
import { metrics, useLocal } from "./model";
import { accounts, prices } from "./stockData";
import { settlement } from "./reports";

export const numeric = {
  low: ["Min. price", "Price ≥ Rs. ", ""],
  high: ["Max. price", "Price ≤ Rs. ", ""],
  volume: ["Min. volume (M)", "Volume ≥ ", "M"],
  change: ["Min. change %", "Change ≥ ", "%"],
  pe: ["Max. P/E", "P/E ≤ ", ""],
  yieldPct: ["Min. yield %", "Yield ≥ ", "%"],
  roe: ["Min. ROE %", "ROE ≥ ", "%"],
  cap: ["Min. cap (B)", "Cap ≥ Rs. ", "B"],
  min: ["Min. settlement %", "UIN ≥ ", "%"],
  delta: ["Min. Δ (pp)", "UIN vs avg ≥ ", " pp"],
  rsiLow: ["Min. RSI", "RSI ≥ ", ""],
  rsiHigh: ["Max. RSI", "RSI ≤ ", ""],
} as const;
export type Bound = keyof typeof numeric;
export type Filters = Partial<Record<Bound, string>> & {
  sector?: string;
  query?: string;
  shariah?: boolean;
  watch?: boolean;
  trend?: string;
  macd?: string;
};
export const columns = {
  symbol: "Symbol",
  sector: "Sector",
  price: "Price",
  change: "Chg %",
  volume: "Vol (M)",
  pe: "P/E",
  yieldPct: "Yield",
  rsi: "RSI",
  min: "UIN %",
  delta: "Δ pp",
  avg: "20D avg",
  traded: "Traded (M)",
  settled: "Settled (M)",
  eps: "EPS",
  roe: "ROE",
  cap: "Cap (B)",
  book: "Book value",
  ma20: "MA 20",
  ma50: "MA 50",
  macd: "MACD",
  signal: "Signal",
  month: "1M %",
};
export type Key = keyof typeof columns;
export const views: Record<string, Key[]> = {
  Overview: [
    "symbol",
    "price",
    "change",
    "volume",
    "pe",
    "yieldPct",
    "rsi",
    "min",
    "month",
  ],
  Fundamentals: [
    "symbol",
    "price",
    "cap",
    "pe",
    "eps",
    "roe",
    "yieldPct",
    "book",
  ],
  Technicals: [
    "symbol",
    "price",
    "change",
    "rsi",
    "ma20",
    "ma50",
    "macd",
    "signal",
    "month",
  ],
  Settlements: [
    "symbol",
    "price",
    "min",
    "avg",
    "delta",
    "traded",
    "settled",
    "volume",
  ],
};
export type Screen = {
  filters: Filters;
  view: string;
  sort: Key;
  descending: boolean;
  map: boolean;
};
export type Saved = Screen & { id: string; name: string };
export const defaults: Screen = {
  filters: {},
  sort: "volume",
  descending: true,
  view: "Overview",
  map: false,
};
export const presets: {
  label: string;
  filters: Filters;
  sort: Key;
  view: string;
}[] = [
  {
    label: "High settlement",
    filters: { min: "60", delta: "5" },
    sort: "min",
    view: "Settlements",
  },
  {
    label: "Dividend income",
    filters: { yieldPct: "6" },
    sort: "yieldPct",
    view: "Fundamentals",
  },
  { label: "Low P/E", filters: { pe: "8" }, sort: "pe", view: "Fundamentals" },
  {
    label: "Momentum",
    filters: { trend: "Above MA 20", change: "0.01" },
    sort: "change",
    view: "Technicals",
  },
  {
    label: "High volume",
    filters: { volume: "20" },
    sort: "volume",
    view: "Overview",
  },
];

function migrate(): Saved[] {
  try {
    const old = JSON.parse(
      localStorage.getItem("farsan.demo.filter") ?? "null",
    );
    if (!old) return [];
    const filters: Filters = {};
    if (old.sector && old.sector !== "All sectors") filters.sector = old.sector;
    if (old.shariah) filters.shariah = true;
    for (const key of ["min", "volume", "pe", "yieldPct"] as const)
      if (old[key]) filters[key] = String(old[key]);
    return [{ ...defaults, filters, id: "original", name: "My first screen" }];
  } catch {
    return [];
  }
}
export function useScreens() {
  return useLocal<Saved[]>("screens", migrate());
}
export function chips(filters: Filters) {
  return (Object.keys(filters) as (keyof Filters)[]).map((key) => {
    const v = filters[key];
    const value =
      key === "shariah"
        ? "Shariah"
        : key === "watch"
          ? "Watchlist"
          : key === "query"
            ? "Search “" + v + "”"
            : key === "macd" || key === "trend" || key === "sector"
              ? String(v)
              : numeric[key][1] + v + numeric[key][2];
    return { key, value };
  });
}
export function problem(f: Filters) {
  for (const k of Object.keys(numeric) as Bound[]) {
    if (f[k] === undefined) continue;
    const n = Number(f[k]);
    if (!Number.isFinite(n)) return "Enter a number for " + numeric[k][0] + ".";
    if (n < 0 && !["change", "delta", "roe"].includes(k))
      return numeric[k][0] + " must be zero or higher.";
    if ((k === "min" || k === "rsiLow" || k === "rsiHigh") && n > 100)
      return numeric[k][0] + " cannot exceed 100.";
    if (k === "delta" && Math.abs(n) > 100)
      return "Settlement difference must be between −100 and 100.";
  }
  if (Number(f.low) > Number(f.high))
    return "Minimum price exceeds maximum price.";
  if (Number(f.rsiLow) > Number(f.rsiHigh))
    return "Minimum RSI exceeds maximum RSI.";
  return "";
}

const round = (v: number) => Number(formatted(v).replaceAll(",", ""));
function universe() {
  return stocks.map((stock) => {
    const m = metrics(stock),
      p = prices(stock),
      a = accounts(stock),
      d = settlement(stock, 0);
    return {
      stock,
      symbol: stock[0],
      sector: m.sector,
      shariah: m.shariah,
      price: p.price,
      change: stock[3],
      volume: stock[4],
      pe: m.pe,
      yieldPct: m.yieldPct,
      rsi: round(p.rsi),
      min: d.ratio,
      delta: round(d.delta),
      avg: d.avg,
      traded: d.traded,
      settled: round(d.settled),
      eps: round(a.eps),
      roe: round(a.roe),
      cap: round(a.cap),
      book: round(a.book),
      ma20: round(p.ma20.at(-1)!),
      ma50: round(p.ma50.at(-1)!),
      macd: round(p.macd),
      signal: round(p.signal),
      month: round(p.change("1M")),
    };
  });
}
export type Result = ReturnType<typeof universe>[number];
let data: Result[] | undefined;
export function matches(
  { filters: f, sort, descending }: Screen,
  watch: string[],
) {
  if (problem(f)) return [];
  data ??= universe();
  const query = f.query?.trim().toLowerCase();
  return data
    .filter((r) => {
      if (query && !(r.symbol + " " + r.stock[1]).toLowerCase().includes(query))
        return false;
      if (
        (f.sector && r.sector !== f.sector) ||
        (f.shariah && !r.shariah) ||
        (f.watch && !watch.includes(r.symbol))
      )
        return false;
      if (
        (f.trend === "Above MA 20" && r.price <= r.ma20) ||
        (f.trend === "Below MA 20" && r.price >= r.ma20) ||
        (f.trend === "Above MA 50" && r.price <= r.ma50) ||
        (f.trend === "Below MA 50" && r.price >= r.ma50)
      )
        return false;
      if (
        (f.macd === "MACD above signal" && r.macd <= r.signal) ||
        (f.macd === "MACD below signal" && r.macd >= r.signal)
      )
        return false;
      if (f.pe !== undefined && (!r.pe || r.pe > Number(f.pe))) return false;
      if (
        r.price < Number(f.low) ||
        r.price > Number(f.high) ||
        r.rsi < Number(f.rsiLow) ||
        r.rsi > Number(f.rsiHigh)
      )
        return false;
      return (
        ["min", "volume", "change", "yieldPct", "roe", "cap", "delta"] as const
      ).every((k) => f[k] === undefined || r[k] >= Number(f[k]));
    })
    .sort((a, b) => {
      if (sort === "pe" && (!a.pe || !b.pe))
        return Number(!a.pe) - Number(!b.pe);
      const left = a[sort],
        right = b[sort];
      const order =
        typeof left === "string"
          ? left.localeCompare(String(right))
          : left - Number(right);
      return order * (descending ? -1 : 1) || a.symbol.localeCompare(b.symbol);
    });
}
