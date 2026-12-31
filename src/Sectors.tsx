import { useRef, useState, type PointerEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  Droplet,
  Cpu,
  Factory,
  Zap,
  Fuel,
  Sprout,
  RadioTower,
  type LucideIcon,
} from "lucide-react";
import { formatted as fmt, stocks } from "./data";
import { metrics } from "./model";
import { Logo } from "./Panels";
import { session } from "./reports";
import { sectorData, sectorLink, type Sector } from "./sectorData";
import { ranges, type Period } from "./stockData";
import "./sectors.css";

const icons: Record<string, LucideIcon> = {
  Banks: Landmark,
  "Oil & gas": Droplet,
  Technology: Cpu,
  Cement: Factory,
  Power: Zap,
  "Oil marketing": Fuel,
  Fertilizer: Sprout,
  Telecom: RadioTower,
};
const signed = (value: number) =>
  (value > 0 ? "+" : "") +
  fmt(value, value !== 0 && Math.abs(value) < 0.005 ? 3 : 2);
const tone = (value: number) =>
  value > 0 ? "positive" : value < 0 ? "negative" : "";
function Move({ value, unit = "%" }: { value: number; unit?: string }) {
  return (
    <span className={tone(value)}>
      {signed(value)}
      {unit}
    </span>
  );
}

function PerformanceChart({
  sector,
  period,
}: {
  sector: Sector;
  period: Period;
}) {
  const { sample, labels } = sectorData(period);
  const [cursor, inspect] = useState<number>();
  const last = labels.length - 1;
  const index = cursor ?? last;
  const values = sector.series;
  const low = Math.min(...values, ...sample);
  const high = Math.max(...values, ...sample);
  const span = high - low || 1;
  const x = (i: number) => (100 * i) / last;
  const y = (n: number) => (100 * (high - n)) / span;
  const path = (data: number[]) =>
    data
      .map((v, i) => (i ? "L" : "M") + x(i).toFixed(2) + " " + y(v).toFixed(2))
      .join(" ");
  function inspectPoint(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    inspect(Math.round(last * Math.max(0, Math.min(1, fraction))));
  }
  const line = path(values);
  const text =
    labels[index] +
    ", " +
    sector.name +
    " " +
    signed(values[index]) +
    "%, sample " +
    signed(sample[index]) +
    "%";
  return (
    <>
      <div className="sa-legend">
        <span>
          {sector.name} <b>{signed(values[index])}%</b>
        </span>
        <span>
          Sample <b>{signed(sample[index])}%</b>
        </span>
        <small>{labels[index]}</small>
      </div>
      <div
        className="sa-plot"
        role="slider"
        tabIndex={0}
        aria-label="Compare sector and sample returns"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={index}
        aria-valuetext={text}
        onKeyDown={(e) => {
          const next: Record<string, number> = {
            Home: 0,
            End: last,
            ArrowLeft: index - 1,
            ArrowDown: index - 1,
            ArrowRight: index + 1,
            ArrowUp: index + 1,
          };
          if (Object.hasOwn(next, e.key)) {
            e.preventDefault();
            inspect(Math.max(0, Math.min(last, next[e.key])));
          }
        }}
        onPointerMove={inspectPoint}
        onPointerDown={inspectPoint}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") inspect(undefined);
        }}
        onBlur={() => inspect(undefined)}
      >
        {[0, 25, 50, 75, 100].map((t) => (
          <div className="sa-grid" key={t} style={{ top: t + "%" }}>
            <span>{fmt(high - (span * t) / 100)}%</span>
          </div>
        ))}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="sa-area" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--graph)" stopOpacity=".2" />
              <stop offset="100%" stopColor="var(--graph)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={line + " L100 100 L0 100 Z"} fill="url(#sa-area)" />
          <path
            d={path(sample)}
            fill="none"
            stroke="var(--muted)"
            strokeWidth="1.7"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={line}
            fill="none"
            stroke="var(--graph)"
            strokeWidth="2.2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {cursor !== undefined && <i style={{ left: x(index) + "%" }} />}
        <b style={{ left: x(index) + "%", top: y(values[index]) + "%" }} />
        <div className="sa-axis">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i}>{labels[Math.round((last * i) / 4)]}</span>
          ))}
        </div>
      </div>
    </>
  );
}

const columns = {
  change: "Return",
  impact: "Impact (pp)",
  weight: "Weight",
  volume: "Vol (M)",
  uin: "UIN %",
  traded: "Traded (M)",
  settled: "Settled (M)",
  avg: "20D avg",
  delta: "Δ pp",
  "1D": "1D",
  "1W": "1W",
  "1M": "1M",
  "3M": "3M",
  "6M": "6M",
  "1Y": "1Y",
};
type Column = keyof typeof columns;
const views: Record<string, Column[]> = {
  Performance: ["change", "impact", "weight", "volume", "uin"],
  Settlements: ["uin", "avg", "delta", "traded", "settled"],
  History: ranges,
};
function value(row: Sector, col: Column) {
  if (ranges.includes(col as Period))
    return sectorData(col as Period).sectors.find((s) => s.name === row.name)!
      .change;
  return row[col as Exclude<Column, Period>];
}

function Cell({
  row,
  col,
  scale,
}: {
  row: Sector;
  col: Column;
  scale: number;
}) {
  const n = value(row, col);
  if (col === "change")
    return (
      <div className="sa-return">
        <div aria-hidden="true">
          <i
            className={tone(n)}
            style={{ width: (Math.abs(n) * 50) / scale + "%" }}
          />
        </div>
        <Move value={n} />
      </div>
    );
  if (col === "delta" || col === "impact") return <Move value={n} unit="" />;
  if (col === "uin") return <span className="sa-uin">{fmt(n)}%</span>;
  if (col === "avg" || col === "weight") return <>{fmt(n)}%</>;
  if (ranges.includes(col as Period)) return <Move value={n} />;
  return <>{fmt(n)}</>;
}

export function Sectors({ id, range }: { id: string; range: string }) {
  const period = ranges.find((p) => p === range) ?? "1D";
  const { sectors, change } = sectorData(period);
  const selected =
    sectors.find((s) => encodeURIComponent(s.name) === id) ?? sectors[0];
  const [view, setView] = useState("Performance");
  const [sort, sortBy] = useState<Column>("change");
  const [desc, reverse] = useState(true);
  const order = sectors
    .slice()
    .sort((a, b) => (value(b, sort) - value(a, sort)) * (desc ? 1 : -1));
  const byImpact = sectors.slice().sort((a, b) => b.impact - a.impact);
  const up = sectors.filter((s) => s.change > 0).length;
  const scale = Math.max(...sectors.map((s) => Math.abs(s.change))) || 1;
  const detail = useRef<HTMLElement>(null);
  const ranking = useRef<HTMLDivElement>(null);
  function showDetail() {
    if (window.matchMedia("(max-width: 1023px)").matches) {
      detail.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: "start" });
    }
  }
  const SelectedIcon = icons[selected.name];
  return (
    <div className="sa">
      <div className="row wrap sa-head" ref={ranking} tabIndex={-1}>
        <div className="flex">
          <h1>Sector Analysis</h1>
          <small className="demo">Demo data</small>
        </div>
        <nav className="sa-period" aria-label="Return period">
          {ranges.map((p) => (
            <a
              key={p}
              href={sectorLink(selected.name, p)}
              aria-current={period === p ? "true" : undefined}
            >
              {p}
            </a>
          ))}
        </nav>
      </div>
      <section className="card sa-summary" aria-label="Market summary">
        <div>
          <small>Sample return · {stocks.length} stocks</small>
          <strong>
            <Move value={change} />
          </strong>
        </div>
        <div>
          <small>Sector breadth</small>
          <strong>
            <span className="positive">{up} up</span> /{" "}
            <span className="negative">{sectors.length - up} down</span>
          </strong>
          <div className="sa-breadth">
            <i style={{ width: (100 * up) / sectors.length + "%" }} />
          </div>
        </div>
        {[byImpact[0], byImpact.at(-1)!].map((s, i) => (
          <a
            href={sectorLink(s.name, period)}
            key={s.name}
            onClick={showDetail}
          >
            <small>
              {i ? "Lowest" : "Highest"} contribution{" "}
              <ArrowUpRight aria-hidden="true" />
            </small>
            <strong>
              {s.name} <Move value={s.impact} unit=" pp" />
            </strong>
          </a>
        ))}
      </section>
      <div className="sa-columns">
        <section className="card sa-ranks" aria-label="Sector rankings">
          <div className="sa-views">
            {Object.keys(views).map((v) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => {
                  if (view === v) return;
                  setView(v);
                  sortBy(views[v][0]);
                  reverse(true);
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <div
            key={view}
            className="scroll-table"
            tabIndex={0}
            role="region"
            aria-label="Scrollable sector results"
          >
            <table aria-label={"Sector " + view}>
              <thead>
                <tr>
                  <th scope="col">Sector</th>
                  {views[view].map((c) => {
                    const Arrow =
                      sort !== c ? ArrowUpDown : desc ? ArrowDown : ArrowUp;
                    return (
                      <th
                        key={c}
                        scope="col"
                        aria-sort={
                          sort === c
                            ? desc
                              ? "descending"
                              : "ascending"
                            : undefined
                        }
                      >
                        <button
                          onClick={() => {
                            sortBy(c);
                            reverse(sort !== c || !desc);
                          }}
                        >
                          {columns[c]}
                          <Arrow aria-hidden="true" />
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {order.map((row) => {
                  const Icon = icons[row.name];
                  return (
                    <tr
                      key={row.name}
                      className={row === selected ? "sa-active" : ""}
                    >
                      <td>
                        <a
                          href={sectorLink(row.name, period)}
                          onClick={showDetail}
                          aria-current={row === selected ? "true" : undefined}
                        >
                          <Icon aria-hidden="true" />
                          {row.name}
                        </a>
                      </td>
                      {views[view].map((c) => (
                        <td key={c}>
                          <Cell row={row} col={c} scale={scale} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="row wrap sa-foot">
            <span>Prices · 18 Jun 2025</span>
            <span>UIN report · {session(0, true)}</span>
          </div>
        </section>
        <section
          className="sa-detail"
          ref={detail}
          tabIndex={-1}
          aria-label="Selected sector"
        >
          <div className="card sa-chart">
            <div className="row">
              <h2 aria-live="polite">
                <SelectedIcon aria-hidden="true" />
                {selected.name} <Move value={selected.change} />
              </h2>
              <a
                className="link"
                href={"#markets/" + encodeURIComponent(selected.name)}
              >
                Markets <ArrowRight aria-hidden="true" />
              </a>
            </div>
            <PerformanceChart
              key={selected.name + period}
              sector={selected}
              period={period}
            />
          </div>
          <div className="card sa-stocks">
            <div className="row">
              <h2>Leading stocks</h2>
              <small>
                {selected.name} · {period}
              </small>
            </div>
            <table aria-label="Leading stocks">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Price</th>
                  <th>Return</th>
                  <th>UIN %</th>
                </tr>
              </thead>
              <tbody>
                {selected.leaders.map(({ stock: s, change }) => (
                  <tr key={s[0]}>
                    <td>
                      <a href={"#stock/" + s[0]}>
                        <Logo ticker={s[0]} />
                        {s[0]}
                      </a>
                    </td>
                    <td>{s[2]}</td>
                    <td>
                      <Move value={change} />
                    </td>
                    <td>
                      <a
                        href={"#settlements/" + s[0]}
                        aria-label={
                          s[0] + " settlement " + metrics(s).ratio + "%"
                        }
                      >
                        {metrics(s).ratio}%<ArrowUpRight aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            className="link sa-back"
            onClick={() => ranking.current?.focus()}
          >
            <ArrowUp aria-hidden="true" />
            Back to sectors
          </button>
        </section>
      </div>
      <details className="sa-notes">
        <summary>How are these figures calculated?</summary>
        <p>
          Returns use starting market values for the 12 sample stocks. Impact is
          the sector’s starting weight multiplied by its return, in percentage
          points (pp). The contributions add up to the sample return before
          rounding. These figures do not represent an official PSX index.
        </p>
        <p>
          Volume sums shares traded over the selected period in millions. UIN
          settlement uses the latest completed report for every period. Divide
          settled shares by traded shares to get the sector ratio. Δ pp compares
          that ratio with its average over the previous 20 sessions.
        </p>
      </details>
    </div>
  );
}
