import { useState, useId } from "react";
import {
  ArrowUpRight,
  ChartCandlestick,
  TrendingUp,
  ChartLine,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  type Stock,
  stocks,
  indices,
  noise,
  series,
  chartSeries,
  formatted,
  periods,
} from "./data";

const times = [
  ["9:30", "10:30", "11:30", "12:30", "13:30", "14:30"],
  ["11 Jun", "12 Jun", "13 Jun", "16 Jun", "17 Jun", "18 Jun"],
  ["19 May", "23 May", "29 May", "04 Jun", "12 Jun", "18 Jun"],
  ["18 Mar", "04 Apr", "23 Apr", "12 May", "30 May", "18 Jun"],
  ["Jun 24", "Sep 24", "Nov 24", "Jan 25", "Apr 25", "Jun 25"],
];
export function Spark({ seed, up }: { seed: number; up: boolean }) {
  const id = useId();
  const values = series(seed, 42, true);
  const points = values
    .map((v, i) => i * 2 + "," + (up ? 29 - v * 0.22 : 7 + v * 0.22))
    .join(" ");
  return (
    <svg
      className={"spark " + (up ? "positive" : "negative")}
      viewBox="0 0 82 38"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x2="0" y2="100%">
          <stop stopColor="currentColor" stopOpacity=".2" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={"0,38 " + points + " 82,38"} fill={"url(#" + id + ")"} />
      <polyline
        points={points}
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
export function Chart({
  initialIndex = 0,
  expanded,
  toggle,
  stock,
}: {
  initialIndex?: number;
  stock?: Stock;
  expanded: boolean;
  toggle: () => void;
}) {
  const idx = indices[initialIndex] ? initialIndex : 0;
  const [range, period] = useState(0);
  const [candles, draw] = useState(false);
  const [hover, inspect] = useState<number | null>(null);
  const market = stock
    ? {
        value: +stock[2],
        change: (+stock[2] * stock[3]) / (100 + stock[3]),
        volume: stock[4] + "M",
        name: stock[0],
      }
    : indices[idx];
  const change = market.change * [1, 2.34, 6.27, 8.43, 14.2][range];
  const start = market.value - change;
  const down = change < 0;
  const data = chartSeries(
    (stock ? stocks.indexOf(stock) + 1 : idx) + range * 5,
    down,
  );
  const y = (v: number) => 187 - v * 1.56;
  const points = data.map((v, i) => i * 3 + "," + y(v)).join(" ");
  const price = (v: number) =>
    formatted(start + (change * (down ? 100 - v : v)) / 100);
  const labels = times[range];
  const position = hover ?? 240;
  const stamp =
    range === 0
      ? new Date(Date.UTC(2025, 5, 18, 9, 30 + Math.round(position * 1.25)))
          .toISOString()
          .slice(11, 16)
      : labels[Math.round(position / 48)];
  const summary = [
    [range ? "Start" : "Open", formatted(start)],
    ["High", price(Math.max(...data))],
    ["Low", price(Math.min(...data))],
    ["Volume", market.volume],
  ];
  return (
    <section
      className={"card chart" + (expanded ? " expanded-chart" : "")}
      aria-label={market.name + " chart"}
    >
      <div className="row chart-nav">
        <div className="tabs">
          {stock ? (
            <h2>{stock[0]} · PKR</h2>
          ) : (
            <h2>
              <TrendingUp />
              {market.name} Index
            </h2>
          )}
        </div>
        <div className="flex">
          <button
            className="icon"
            aria-label={candles ? "Show line chart" : "Show candlesticks"}
            onClick={() => draw(!candles)}
          >
            {candles ? <ChartLine /> : <ChartCandlestick />}
          </button>
          <button
            className="icon expand"
            aria-label={expanded ? "Collapse chart" : "Expand chart"}
            onClick={toggle}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      <div className="quote row">
        <div>
          <strong>{formatted(market.value)}</strong>
          <div className={down ? "delta negative" : "delta positive"}>
            <ArrowUpRight
              style={down ? { transform: "rotate(90deg)" } : undefined}
            />
            {(down ? "" : "+") + formatted(change)}{" "}
            <span>
              ({down ? "" : "+"}
              {formatted((change / start) * 100)}%)
            </span>
          </div>
        </div>
        <div className="ranges">
          {periods.map((r, i) => (
            <button
              key={r}
              aria-pressed={range === i}
              onClick={() => period(i)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div
        className="plot"
        tabIndex={0}
        role="slider"
        aria-label={market.name + " chart. Use arrow keys to inspect points"}
        aria-valuemin={0}
        aria-valuemax={240}
        aria-valuenow={position}
        aria-valuetext={stamp + " " + price(data[position])}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            inspect(
              Math.max(
                0,
                Math.min(240, position + (e.key === "ArrowLeft" ? -1 : 1)),
              ),
            );
          }
          if (e.key === "Escape") inspect(null);
        }}
        onBlur={() => inspect(null)}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          inspect(
            Math.min(
              240,
              Math.max(0, Math.round(((e.clientX - b.left) / b.width) * 240)),
            ),
          );
        }}
        onPointerLeave={() => inspect(null)}
      >
        {[120, 90, 60, 30, 0].map((v) => (
          <div className="rule" key={v} style={{ top: y(v) / 2.4 + "%" }}>
            <span>
              {stock
                ? price(v)
                : formatted(
                    Math.round(
                      (start + (change * (down ? 100 - v : v)) / 100) / 10,
                    ) * 10,
                    0,
                  )}
            </span>
          </div>
        ))}
        <svg viewBox="0 0 720 240" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id="area" x2="0" y2="100%">
              <stop stopColor="currentColor" stopOpacity=".30" />
              <stop offset=".95" stopColor="currentColor" stopOpacity=".015" />
            </linearGradient>
          </defs>
          {candles ? (
            Array.from({ length: 60 }, (_, i) => {
              const a = data.slice(i * 4, i * 4 + 5);
              const line = y(a[0]),
                end = y(a[4]);
              return (
                <g
                  key={i}
                  stroke="currentColor"
                  fill="currentColor"
                  className={line >= end ? "positive" : "negative"}
                >
                  <path
                    d={
                      "M" +
                      (i * 12 + 6) +
                      " " +
                      (y(Math.max(...a)) - 4) +
                      "V" +
                      (y(Math.min(...a)) + 4)
                    }
                  />
                  <rect
                    x={i * 12 + 3}
                    y={Math.min(line, end)}
                    width="6"
                    height={Math.max(1, Math.abs(line - end))}
                  />
                </g>
              );
            })
          ) : (
            <>
              <polygon
                points={"0,240 " + points + " 720,240"}
                fill="url(#area)"
              />
              <polyline
                points={points}
                vectorEffect="non-scaling-stroke"
                stroke="currentColor"
                fill="none"
                strokeWidth="2.35"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </>
          )}
          {Array.from({ length: 120 }, (_, i) => {
            const h =
              (5 + noise(i * 3) * 22) *
              (1 + Math.abs(i / 60 - 1) ** 6) *
              (0.45 + noise(i));
            return (
              <rect
                x={i * 6}
                y={240 - h}
                key={i}
                height={h}
                width="4"
                rx="1"
                fill="currentColor"
                opacity={0.22 + noise(i) * 0.21}
              />
            );
          })}
        </svg>
        {!candles && (
          <div className="end-dot" style={{ top: y(data[240]) / 2.4 + "%" }} />
        )}
        {hover !== null && (
          <div className="cross" style={{ left: hover / 2.4 + "%" }}>
            <div className={"tooltip " + (hover > 138 ? "flipped" : "")}>
              {stamp}
              <b>{price(data[hover])}</b>
            </div>
            <i style={{ top: y(data[hover]) / 2.4 + "%" }} />
          </div>
        )}
      </div>
      <div className="axis">
        {labels.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <div className="summary">
        {summary.map(([label, v]) => (
          <div key={label}>
            <span>{label}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
