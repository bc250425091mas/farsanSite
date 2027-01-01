import { useState, useId, type CSSProperties, type PointerEvent } from "react";
import {
  ArrowUpRight,
  ChartCandlestick,
  TrendingUp,
  ChartLine,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  indices,
  noise,
  series,
  chartSeries,
  formatted,
  periods,
} from "./data";
import { session } from "./reports";
import { windows, type Period } from "./stockData";

function timestamp(range: Period, point: number, full = false) {
  if (range === "1D") {
    const time = new Date(
      Date.UTC(2025, 5, 18, 9, 30 + Math.round(point * 1.25)),
    )
      .toISOString()
      .slice(11, 16);
    return full ? time + " PKT" : time.replace(/^0/, "");
  }
  const daysAgo = Math.round(windows[range] * (1 - point / 240));
  const date = daysAgo ? session(daysAgo - 1, true) : "18 Jun 2025";
  if (full) return date;
  const [day, month, year] = date.split(" ");
  return range === "1Y" ? month + " " + year.slice(-2) : day + " " + month;
}

// The intraday bars split the sample session's volume into 120 equal time intervals.
const bars = Array.from(
  { length: 120 },
  (_, i) =>
    (5 + noise(i * 3) * 22) *
    (1 + Math.abs(i / 60 - 1) ** 6) *
    (0.45 + noise(i)),
);
const total = bars.reduce((sum, v) => sum + v, 0);
function volumeAt(point: number, volume: string) {
  const i = Math.floor(point / 2);
  const weight =
    bars.slice(0, i).reduce((sum, v) => sum + v, 0) +
    (point % 2 ? bars[i] / 2 : 0);
  return formatted((parseFloat(volume) * weight) / total) + "M";
}
const signed = (n: number) => (n > 0 ? "+" : "") + formatted(n);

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
}: {
  initialIndex?: number;
  expanded: boolean;
  toggle: () => void;
}) {
  const idx = indices[initialIndex] ? initialIndex : 0;
  const [range, period] = useState(0);
  const [candles, draw] = useState(false);
  const [hover, inspect] = useState<number | null>(null);
  const market = indices[idx];
  const change = market.change * [1, 2.34, 6.27, 8.43, 14.2][range];
  const start = market.value - change;
  const down = change < 0;
  const data = chartSeries(idx + range * 5, down);
  const y = (v: number) => 187 - v * 1.56;
  const points = data.map((v, i) => i * 3 + "," + y(v)).join(" ");
  const value = (v: number) => start + (change * (down ? 100 - v : v)) / 100;
  const price = (v: number) => formatted(value(v));
  const interval = periods[range] as Period;
  const labels = Array.from({ length: 6 }, (_, i) =>
    timestamp(interval, i * 48),
  );
  const last = candles ? 59 : 240;
  const position = Math.min(hover ?? last, last);
  const point = candles ? (position + 1) * 4 : position;
  const x = (candles ? point - 2 : point) / 2.4;
  const top = y(data[point]) / 2.4;
  const stamp = timestamp(interval, point, true);
  const move = value(data[point]) - start;
  const movementClass = move > 0 ? "tip-up" : move < 0 ? "tip-down" : undefined;
  const delta = signed(move) + " (" + signed((move / start) * 100) + "%)";
  const candle = candles ? data.slice(point - 4, point + 1) : [];
  const fields = candles
    ? [
        ["Open", price(candle[0])],
        ["High", price(Math.max(...candle))],
        ["Close", price(candle[4])],
        ["Low", price(Math.min(...candle))],
      ]
    : [
        ["Index value", price(data[point])],
        ["Change", delta],
        ...(range === 0
          ? [["Volume so far", volumeAt(point, market.volume)]]
          : []),
      ];
  function inspectPointer(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    const step = candles
      ? Math.floor(fraction * 60)
      : Math.round(fraction * 240);
    inspect(Math.max(0, Math.min(last, step)));
  }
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
          <h2>
            <TrendingUp />
            {market.name} Index
          </h2>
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
        aria-valuemax={last}
        aria-valuenow={position}
        aria-valuetext={[
          stamp,
          ...fields.map(([label, v]) => label + " " + v),
        ].join(", ")}
        onKeyDown={(e) => {
          const keys: Record<string, number> = {
            Home: 0,
            End: last,
            ArrowLeft: position - 1,
            ArrowRight: position + 1,
            ArrowDown: position - 1,
            ArrowUp: position + 1,
          };
          if (Object.hasOwn(keys, e.key)) {
            e.preventDefault();
            inspect(Math.max(0, Math.min(last, keys[e.key])));
          }
          if (e.key === "Escape") inspect(null);
        }}
        onBlur={() => inspect(null)}
        onPointerMove={inspectPointer}
        onPointerDown={inspectPointer}
        onPointerCancel={() => inspect(null)}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") inspect(null);
        }}
      >
        {[120, 90, 60, 30, 0].map((v) => (
          <div className="rule" key={v} style={{ top: y(v) / 2.4 + "%" }}>
            <span>{formatted(Math.round(value(v) / 10) * 10, 0)}</span>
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
          {bars.map((h, i) => {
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
          <>
            <div className="cross" style={{ left: x + "%" }}>
              <i style={{ top: top + "%" }} />
            </div>
            <div
              className="tooltip"
              aria-hidden="true"
              data-below={top < 50}
              data-flipped={x > 50}
              style={{ "--point": x + "%" } as CSSProperties}
            >
              <div className="tip-heading">
                <b>{market.name}</b>
                <span>{stamp}</span>
              </div>
              <div className={candles ? "tip-candles" : "tip-values"}>
                {fields.map(([label, v]) => (
                  <div className="tip-row" key={label}>
                    <span>{label}</span>
                    <b
                      className={label === "Change" ? movementClass : undefined}
                    >
                      {v}
                    </b>
                  </div>
                ))}
              </div>
            </div>
          </>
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
