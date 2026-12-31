import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Layers,
  Search,
} from "lucide-react";
import { Tabs } from "./Markets";
import { Logo } from "./Panels";
import { stocks, formatted } from "./data";
import { activity, reportDates, session, settlement } from "./reports";
import "./settlements.css";

const reports = ["UIN settlement", "FIPI", "LIPI"];
const periods = ["5 sessions", "10 sessions", "20 sessions"];
const keys = ["stock", "traded", "settled", "ratio", "avg", "delta"] as const;
type Field = (typeof keys)[number];
const labels = ["Symbol", "Traded", "Settled", "UIN %", "20D avg", "Δ pp"];
const sign = (n: number) => (n > 0 ? "positive" : n < 0 ? "negative" : "");
const signed = (n: number, digits = 0) =>
  (n > 0 ? "+" : "") + formatted(n, digits);
type Rows = (string | number)[][];
function Export({
  name,
  rows,
  history = false,
}: {
  name: string;
  rows: Rows;
  history?: boolean;
}) {
  const csv = rows.map((row) => row.join(",")).join("\r\n");
  return (
    <a
      className={history ? "link" : "outline"}
      download={"sample-" + name + ".csv"}
      href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
    >
      <Download aria-hidden />
      {history ? "History CSV" : "Export CSV"}
    </a>
  );
}

type Point = { day: number; value: number; buy: number; sell: number };
function Trend({ points, average }: { points: Point[]; average?: number }) {
  const [cursor, inspect] = useState(0);
  const uin = average !== undefined;
  const top = uin
    ? 100
    : Math.max(
        50,
        Math.ceil(Math.max(...points.map((p) => Math.abs(p.value))) / 50) * 50,
      );
  const baseline = uin ? 0 : 50;
  const scale = (100 - baseline) / top;
  const selected = points[cursor];
  const describe = (point: Point) =>
    session(point.day) +
    " · " +
    (uin ? point.value + "%" : signed(point.value) + "M");
  const chron = points.slice().reverse();
  return (
    <div className="report-trend">
      <div className="row">
        <small>
          {uin ? (
            <>
              <i className="avg-key" />
              Prior 20 sessions · {formatted(average)}%
            </>
          ) : (
            "Net flow · Rs. million"
          )}
        </small>
        <b>{describe(selected)}</b>
      </div>
      <div className="bar-area">
        {(uin ? [100, 75, 50, 25, 0] : [top, top / 2, 0, -top / 2, -top]).map(
          (v) => (
            <div
              key={v}
              className="scale-rule"
              style={{ bottom: baseline + v * scale + "%" }}
            >
              <span>
                {v}
                {uin ? "%" : ""}
              </span>
            </div>
          ),
        )}
        <div className="report-bars">
          {chron.map((pt, i) => (
            <div
              key={pt.day}
              className={pt.day === selected.day ? "inspected" : ""}
            >
              <i
                className={uin ? "" : sign(pt.value)}
                style={{
                  height: Math.abs(pt.value) * scale + "%",
                  bottom: baseline + Math.min(0, pt.value) * scale + "%",
                }}
              />
              {(i === 0 ||
                i === chron.length - 1 ||
                (chron.length === 20
                  ? [5, 10, 14].includes(i)
                  : chron.length === 10
                    ? [3, 6].includes(i)
                    : true)) && <small>{session(pt.day)}</small>}
            </div>
          ))}
        </div>
        {uin && (
          <div className="average-rule" style={{ bottom: average + "%" }} />
        )}
        <input
          type="range"
          name="inspect"
          aria-label="Inspect session"
          aria-valuetext={describe(selected)}
          min={0}
          max={points.length - 1}
          value={points.length - 1 - cursor}
          onChange={(e) => inspect(points.length - 1 - Number(e.target.value))}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const rect = e.currentTarget.getBoundingClientRect();
            const i = Math.floor(
              ((e.clientX - rect.left) / rect.width) * points.length,
            );
            inspect(
              points.length - 1 - Math.min(points.length - 1, Math.max(0, i)),
            );
          }}
          onPointerLeave={(e) => {
            if (
              e.pointerType === "mouse" &&
              !e.currentTarget.matches(":focus-visible")
            )
              inspect(0);
          }}
        />
      </div>
    </div>
  );
}

type Props = { symbol: string; tab: string; date?: string; period?: string };
export function Settlements({ symbol, tab, date, period }: Props) {
  const stock =
    stocks.find((s) => s[0] === symbol) ?? stocks.find((s) => s[0] === "HUBC")!;
  const report = reports.includes(tab) ? tab : reports[0];
  const uin = report === reports[0],
    foreign = report === "FIPI";
  const day = Math.max(0, reportDates.indexOf(date ?? ""));
  const count = period === "5" ? 5 : period === "10" ? 10 : 20;
  const ticker: string = stock[0];
  const chart = useRef<HTMLElement>(null);
  const [query, filter] = useState("");
  const [sort, setSort] = useState<{ field: Field; desc: boolean }>({
    field: "ratio",
    desc: true,
  });
  function go({ s = ticker, r = report, d = day, n = count } = {}) {
    location.hash = [
      "settlements",
      s,
      r === reports[0] ? "UIN" : r,
      reportDates[d],
      n,
    ].join("/");
  }
  const current = settlement(stock, day);
  const rows = stocks
    .filter((s) =>
      (s[0] + " " + s[1]).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .map((s) => settlement(s, day))
    .sort((a, b) => {
      const key = sort.field;
      const cmp =
        key === "stock"
          ? a.stock[0].localeCompare(b.stock[0])
          : a[key] - b[key];
      return (sort.desc ? -1 : 1) * cmp;
    });
  const flow = activity(day, foreign);
  const points: Point[] = Array.from({ length: count }, (_, i) => {
    const index = day + i;
    if (uin) {
      const m = settlement(stock, index);
      return { day: index, value: m.ratio, buy: m.traded, sell: m.settled };
    }
    const a = activity(index, foreign);
    return { day: index, value: a.net, buy: a.purchases, sell: a.sales };
  });
  const flowHeads = [
    "Investor group",
    "Buy (Rs M)",
    "Sell (Rs M)",
    "Net (Rs M)",
  ];
  const reportRows: Rows = uin
    ? [
        [
          "Date",
          "Symbol",
          "Traded (M)",
          "Settled (M)",
          "UIN %",
          "Prior 20 avg %",
          "Change (pp)",
        ],
        ...rows.map((t) => [
          reportDates[day],
          t.stock[0],
          t.traded,
          formatted(t.settled),
          t.ratio,
          t.avg.toFixed(2),
          t.delta.toFixed(2),
        ]),
      ]
    : [
        ["Date", ...flowHeads],
        ...flow.groups.map(([g, a, b]) => [reportDates[day], g, a, b, a - b]),
        [reportDates[day], "Total", flow.purchases, flow.sales, flow.net],
      ];
  const historyHeads = uin
    ? ["Date", "Traded (M)", "Settled (M)", "UIN %"]
    : ["Date", "Buy (Rs M)", "Sell (Rs M)", "Net (Rs M)"];
  const historyRows: Rows = [
    historyHeads,
    ...points.map((p) => [
      session(p.day, true),
      p.buy,
      uin ? formatted(p.sell) : p.sell,
      p.value,
    ]),
  ];
  const stats = uin
    ? [
        ["UIN settlement", current.ratio + "%"],
        ["Prior 20 avg", formatted(current.avg) + "%"],
        ["vs. average", signed(current.delta, 2) + " pp", sign(current.delta)],
      ]
    : [
        ["Purchases", formatted(flow.purchases, 0) + "M"],
        ["Sales", formatted(flow.sales, 0) + "M"],
        ["Net flow", signed(flow.net) + "M", sign(flow.net)],
      ];
  const prefix = (uin ? "UIN" : report) + "-" + reportDates[day];
  return (
    <div className="report-view">
      <section className="card report-tools row wrap">
        <h2>
          <Layers aria-hidden />
          NCCPL reports
        </h2>
        <Tabs items={reports} value={report} onChange={(r) => go({ r })} />
        <div className="row report-actions">
          <div className="flex report-date">
            <button
              className="icon"
              aria-label="Previous report"
              disabled={day === reportDates.length - 1}
              onClick={() => go({ d: day + 1 })}
            >
              <ChevronLeft />
            </button>
            <CalendarDays aria-hidden />
            <select
              name="date"
              aria-label="Report date"
              value={day}
              onChange={(e) => go({ d: Number(e.target.value) })}
            >
              {reportDates.map((iso, i) => (
                <option key={iso} value={i}>
                  {session(i, true)}
                </option>
              ))}
            </select>
            <button
              className="icon"
              aria-label="Next report"
              disabled={!day}
              onClick={() => go({ d: day - 1 })}
            >
              <ChevronRight />
            </button>
          </div>
          <Export name={prefix} rows={reportRows} />
        </div>
      </section>
      <div className={uin ? "report-layout" : "report-layout flow-layout"}>
        <section className="card report-chart" ref={chart} tabIndex={-1}>
          <div className="row report-head wrap">
            {uin ? (
              <div className="flex">
                <Logo ticker={ticker} />
                <select
                  name="symbol"
                  aria-label="History symbol"
                  value={ticker}
                  onChange={(e) => go({ s: e.target.value })}
                >
                  {stocks.map((s) => (
                    <option key={s[0]}>{s[0]}</option>
                  ))}
                </select>
                <a
                  aria-label={"Open " + ticker + " stock details"}
                  className="textlink flex"
                  href={"#stock/" + ticker}
                >
                  <span>{stock[1]}</span>
                  <ArrowUpRight aria-hidden />
                </a>
              </div>
            ) : (
              <h2>
                <ChartColumn aria-hidden />
                {foreign ? "Foreign" : "Local"} net flow
              </h2>
            )}
            <div
              className="seg report-range"
              aria-label="History length"
              role="group"
            >
              {periods.map((p) => (
                <button
                  aria-label={p}
                  aria-pressed={parseInt(p) === count}
                  key={p}
                  onClick={() => go({ n: parseInt(p) })}
                >
                  {parseInt(p)}D
                </button>
              ))}
            </div>
          </div>
          <div className="report-stats" aria-live="polite">
            {stats.map(([key, val, color]) => (
              <div key={key}>
                <small>{key}</small>
                <strong className={color}>{val}</strong>
              </div>
            ))}
          </div>
          <Trend
            key={prefix + ticker + count}
            points={points}
            average={uin ? current.avg : undefined}
          />
        </section>
        <section className="card report-list">
          {uin ? (
            <>
              <div className="row report-head wrap">
                <h2>Stock-wise settlements</h2>
                <div className="report-search">
                  <Search aria-hidden />
                  <input
                    name="filter"
                    type="search"
                    placeholder="Find stock…"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="Filter settlement symbols"
                    value={query}
                    onChange={(e) => filter(e.target.value)}
                  />
                </div>
              </div>
              <div className="scroll-table" tabIndex={0}>
                <table aria-label="Stock-wise settlements">
                  <thead>
                    <tr>
                      {keys.map((key, i) => (
                        <th
                          key={key}
                          aria-sort={
                            key === sort.field
                              ? sort.desc
                                ? "descending"
                                : "ascending"
                              : undefined
                          }
                        >
                          <button
                            onClick={() =>
                              setSort({
                                field: key,
                                desc:
                                  sort.field === key
                                    ? !sort.desc
                                    : key !== "stock",
                              })
                            }
                          >
                            {labels[i]}
                            {sort.field === key &&
                              (sort.desc ? <ArrowDown /> : <ArrowUp />)}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t) => {
                      const code = t.stock[0];
                      return (
                        <tr
                          key={code}
                          className={code === ticker ? "highlight" : ""}
                        >
                          <td>
                            <button
                              className="flex"
                              aria-label={"Show " + code + " history"}
                              aria-pressed={code === ticker}
                              onClick={() => {
                                go({ s: code });
                                if (
                                  chart.current &&
                                  chart.current.getBoundingClientRect().top < 60
                                ) {
                                  chart.current.focus({ preventScroll: true });
                                  chart.current.scrollIntoView({
                                    block: "start",
                                  });
                                }
                              }}
                            >
                              <Logo ticker={code} />
                              <b>{code}</b>
                            </button>
                          </td>
                          <td>{formatted(t.traded)}M</td>
                          <td>{formatted(t.settled)}M</td>
                          <td>
                            <span className="ratio-cell">
                              <i style={{ width: t.ratio + "%" }} />
                              {t.ratio}%
                            </span>
                          </td>
                          <td>{formatted(t.avg)}%</td>
                          <td className={sign(t.delta)}>
                            {signed(t.delta, 2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {!rows.length && (
                <div role="status" className="row block wrap">
                  No matching stocks.
                  <button className="textlink" onClick={() => filter("")}>
                    Clear search
                  </button>
                </div>
              )}
              <div className="report-note">
                Select a symbol for its history. Δ pp compares UIN % with the
                prior 20 sessions.
              </div>
            </>
          ) : (
            <>
              <div className="report-head">
                <h2>{foreign ? "Foreign" : "Local"} investor activity</h2>
              </div>
              <div className="scroll-table" tabIndex={0}>
                <table aria-label="Investor activity">
                  <thead>
                    <tr>
                      {flowHeads.map((h) => (
                        <th key={h}>
                          {h.replace(" (Rs M)", "")}
                          {h.includes("(Rs M)") && <span> (Rs M)</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {flow.groups.map(([name, buy, sell]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td>{formatted(buy, 0)}</td>
                        <td>{formatted(sell, 0)}</td>
                        <td className={sign(buy - sell)}>
                          {signed(buy - sell)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>Total</td>
                      <td>{formatted(flow.purchases, 0)}</td>
                      <td>{formatted(flow.sales, 0)}</td>
                      <td className={sign(flow.net)}>{signed(flow.net)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="report-note">
                Net flow equals purchases less sales in millions of Pakistani
                rupees.
              </div>
            </>
          )}
          <a className="link report-lesson" href="#academy/flows/0">
            <BookOpen aria-hidden />
            How to read this report
          </a>
        </section>
        <section className="card report-ledger">
          <div className="row report-head wrap">
            <h2>
              <History aria-hidden />
              {uin ? ticker + " UIN" : report} history
            </h2>
            <Export
              name={
                (uin ? ticker + "-" : "") + prefix + "-" + count + "-sessions"
              }
              rows={historyRows}
              history
            />
          </div>
          <div
            key={prefix + ticker + count}
            className="scroll-table"
            tabIndex={0}
          >
            <table aria-label="Session history">
              <thead>
                <tr>
                  {historyHeads.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.day}>
                    <td>{session(p.day)}</td>
                    <td>{formatted(p.buy, uin ? 2 : 0)}</td>
                    <td>{formatted(p.sell, uin ? 2 : 0)}</td>
                    <td className={uin ? "" : sign(p.value)}>
                      {uin ? p.value + "%" : signed(p.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <small>
        Sample NCCPL reports for layout review.{" "}
        {uin
          ? "UIN % is settled volume divided by traded volume. It cannot identify buyers."
          : "Investor groups show aggregate activity across stocks."}
      </small>
    </div>
  );
}
