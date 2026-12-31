import { sectorsShown, stocks, type Stock } from "./data";
import { metrics } from "./model";
import { settlement } from "./reports";
import { accounts, prices, windows, type Period } from "./stockData";

function sum<T>(items: T[], get: (item: T) => number) {
  return items.reduce((total, item) => total + get(item), 0);
}

function report(members: Stock[], offset: number) {
  const rows = members.map((s) => settlement(s, offset));
  const traded = sum(rows, (r) => r.traded);
  const settled = sum(rows, (r) => r.settled);
  return { traded, settled, uin: (100 * settled) / traded };
}

// Average the preceding daily ratios, weighting stocks by each day's traded volume.
function settlementSummary(members: Stock[]) {
  const latest = report(members, 0);
  const history = Array.from(
    { length: 20 },
    (_, i) => report(members, i + 1).uin,
  );
  const avg = sum(history, (n) => n) / history.length;
  return { ...latest, avg, delta: latest.uin - avg };
}

const groups = sectorsShown.map((name) => {
  const members = stocks.filter((s) => metrics(s).sector === name);
  return { name, members, ...settlementSummary(members) };
});

function build(period: Period) {
  const daily = period !== "1D";
  const members = stocks.map((s) => {
    const p = prices(s);
    const bars = daily ? p.daily.slice(-windows[period]) : p.intraday;
    const base = p.daily.at(-windows[period] - 1)!.close;
    const { shares } = accounts(s);
    return {
      stock: s,
      sector: metrics(s).sector,
      change: p.change(period),
      caps: [base * shares, ...bars.map((b) => b.close * shares)],
      volume: sum(bars, (b) => b.volume),
      bars,
    };
  });
  const labels = [
    daily
      ? prices(stocks[0]).daily.at(-windows[period] - 1)!.label
      : "Prev. close",
    ...members[0].bars.map((b) => b.label),
  ];
  const caps = (list: typeof members) =>
    labels.map((_, i) => sum(list, (m) => m.caps[i]));
  const returns = (values: number[]) =>
    values.map((v) => (v / values[0] - 1) * 100);
  const total = caps(members);
  const sample = returns(total);
  const sectors = groups.map((group) => {
    const leaders = members
      .filter((m) => m.sector === group.name)
      .sort((a, b) => b.change - a.change);
    const values = caps(leaders);
    const series = returns(values);
    const change = series.at(-1)!;
    const weight = (100 * values[0]) / total[0];
    return {
      ...group,
      leaders,
      series,
      change,
      weight,
      impact: (weight * change) / 100,
      volume: sum(leaders, (m) => m.volume),
    };
  });
  return { labels, sample, sectors, change: sample.at(-1)! };
}
const cache = new Map<Period, ReturnType<typeof build>>();
export function sectorData(period: Period) {
  if (!cache.has(period)) cache.set(period, build(period));
  return cache.get(period)!;
}
export type Sector = ReturnType<typeof build>["sectors"][number];
export function sectorLink(name: string, period: Period = "1D") {
  return "#sectors/" + encodeURIComponent(name) + "/" + period;
}
