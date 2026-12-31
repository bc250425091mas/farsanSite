import { useId, useState } from "react";
import {
  ChartCandlestick,
  ChartLine,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { formatted, type Stock } from "./data";
import { Change } from "./Panels";
import { prices, ranges, windows, type Period } from "./stockData";

export function StockChart({
  stock,
  expanded,
  toggle,
}: {
  stock: Stock;
  expanded: boolean;
  toggle: () => void;
}) {
  const gradient = useId();
  const [period, setPeriod] = useState<Period>("3M");
  const [candles, setCandles] = useState(true);
  const [overlays, setOverlays] = useState([20, 50]);
  const [hover, setHover] = useState<number | null>(null);
  const data = prices(stock);
  const today = period === "1D";
  const bars = today ? data.intraday : data.daily.slice(-windows[period]);
  const count = bars.length;
  const moving = [
    { length: 20, values: data.ma20.slice(-count) },
    { length: 50, values: data.ma50.slice(-count) },
  ];
  const shown = moving.filter((m) => !today && overlays.includes(m.length));
  const extra = shown.flatMap((m) => m.values);
  const min = Math.min(...bars.map((b) => b.low), ...extra);
  const max = Math.max(...bars.map((b) => b.high), ...extra);
  const pad = (max - min) * 0.09;
  const top = max + pad,
    span = max - min + 2 * pad;
  const x = (i: number) => (1000 * (i + 0.5)) / count;
  const y = (price: number) => (200 * (top - price)) / span;
  const line = (points: number[]) =>
    points.map((price, i) => x(i) + "," + y(price)).join(" ");
  const width = Math.min(44, 660 / count);
  const peakVolume = Math.max(...bars.map((b) => b.volume));
  const cursor = hover ?? count - 1;
  const current = bars[cursor];
  const choose = (t: Period) => {
    setPeriod(t);
    setHover(null);
  };
  const labels = Array.from(
    { length: Math.min(count, 5) },
    (_, i) => bars[Math.round((i * (count - 1)) / 4)].label,
  );
  return (
    <section
      className="card equity-chart"
      aria-label={stock[0] + " price history"}
    >
      <div className="row eq-toolbar">
        <div
          className="seg eq-ranges"
          role="group"
          aria-label="Chart timeframe"
        >
          {ranges.map((t) => (
            <button
              key={t}
              onClick={() => choose(t)}
              aria-pressed={period === t}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex">
          <button
            className="icon"
            aria-label={candles ? "Show line chart" : "Show candlesticks"}
            onClick={() => setCandles(!candles)}
          >
            {candles ? <ChartLine /> : <ChartCandlestick />}
          </button>
          <button
            className="icon"
            aria-label={expanded ? "Collapse chart" : "Expand chart"}
            onClick={toggle}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      <div className="eq-legend flex">
        <b>{current.label}</b>
        {(["open", "high", "low", "close"] as const).map((k) => (
          <span key={k}>
            {k[0].toUpperCase()} <b>{formatted(current[k])}</b>
          </span>
        ))}
        <span>
          Vol <b>{formatted(current.volume)}M</b>
        </span>
      </div>
      <div className="eq-overlays flex">
        {today ? (
          <small>5-minute intervals · PKT</small>
        ) : (
          moving.map((m) => (
            <button
              key={m.length}
              aria-label={m.length + "-day moving average"}
              aria-pressed={overlays.includes(m.length)}
              onClick={() =>
                setOverlays(
                  overlays.includes(m.length)
                    ? overlays.filter((n) => n !== m.length)
                    : [...overlays, m.length],
                )
              }
            >
              <i className={"sma" + m.length} /> MA {m.length}{" "}
              <b>{formatted(m.values[cursor])}</b>
            </button>
          ))
        )}
        <span>
          {period} <Change value={data.change(period)} />
        </span>
      </div>
      <div className="eq-plot">
        {[0, 1, 2, 3, 4].map((k) => (
          <div key={k} className="eq-gridline" style={{ top: k * 20 + "%" }}>
            {Math.abs(k * 20 - y(current.close) / 2.5) > 9 && (
              <span>{formatted(top - (span * k) / 4)}</span>
            )}
          </div>
        ))}
        <svg viewBox="0 0 1000 250" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={gradient} x2="0" y2="100%">
              <stop stopColor="var(--graph)" stopOpacity=".22" />
              <stop offset="1" stopColor="var(--graph)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {!candles && (
            <>
              <polygon
                points={"0,210 " + line(bars.map((b) => b.close)) + " 1000,210"}
                fill={"url(#" + gradient + ")"}
              />
              <polyline
                points={line(bars.map((b) => b.close))}
                fill="none"
                stroke="var(--graph)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
          {bars.map((b, i) => {
            const vol = (b.volume / peakVolume) * 40;
            return (
              <g
                key={i}
                className={b.close >= b.open ? "eq-up" : "eq-down"}
                fill="currentColor"
              >
                {candles && (
                  <>
                    <path
                      d={"M" + x(i) + " " + y(b.high) + "V" + y(b.low)}
                      vectorEffect="non-scaling-stroke"
                      stroke="currentColor"
                    />
                    <rect
                      x={x(i) - width / 2}
                      y={Math.min(y(b.open), y(b.close))}
                      width={width}
                      height={Math.max(1.25, Math.abs(y(b.open) - y(b.close)))}
                    />
                  </>
                )}
                <rect
                  x={x(i) - width / 2}
                  width={width}
                  y={250 - vol}
                  height={vol}
                  opacity=".48"
                />
              </g>
            );
          })}
          {shown.map((m) => (
            <polyline
              key={m.length}
              className={"sma" + m.length}
              points={line(m.values)}
              stroke="currentColor"
              fill="none"
              strokeWidth="1.8"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <div
          className={
            "eq-marker " +
            (hover !== null ? "" : stock[3] > 0 ? "eq-up" : "eq-down")
          }
          style={{ top: y(current.close) / 2.5 + "%" }}
        >
          <b>{formatted(current.close)}</b>
        </div>
        {hover !== null && (
          <div className="eq-cursor" style={{ left: x(cursor) / 10 + "%" }}>
            <i style={{ top: y(current.close) / 2.5 + "%" }} />
          </div>
        )}
        <input
          type="range"
          name="bar"
          aria-label="Inspect price history"
          min="0"
          max={count - 1}
          value={cursor}
          aria-valuetext={
            current.label +
            ", open " +
            formatted(current.open) +
            ", high " +
            formatted(current.high) +
            ", low " +
            formatted(current.low) +
            ", close " +
            formatted(current.close) +
            ", volume " +
            formatted(current.volume) +
            " million"
          }
          onChange={(e) => setHover(Number(e.target.value))}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            setHover(
              Math.max(
                0,
                Math.min(
                  count - 1,
                  Math.floor(((e.clientX - r.left) / r.width) * count),
                ),
              ),
            );
          }}
          onFocus={() => setHover(cursor)}
          onBlur={() => setHover(null)}
          onPointerLeave={(e) => {
            if (
              e.pointerType === "mouse" &&
              !e.currentTarget.matches(":focus-visible")
            )
              setHover(null);
          }}
        />
      </div>
      <div className="eq-dates row">
        {labels.map((label, i) => (
          <span key={i}>{label}</span>
        ))}
      </div>
      <div className="eq-returns">
        {ranges.map((t) => (
          <button
            key={t}
            aria-label={"View " + t + " performance"}
            onClick={() => choose(t)}
          >
            <small>{t}</small>
            <Change value={data.change(t)} />
          </button>
        ))}
      </div>
    </section>
  );
}
