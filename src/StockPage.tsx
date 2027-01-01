import { ideaLink, status, hitCount } from "./predictionData";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  ChartColumn,
  ChevronRight,
  Crosshair,
  GitCompare,
  Layers,
  Newspaper,
  Star,
} from "lucide-react";
import { stocks, formatted as fmt, type Stock } from "./data";
import { metrics, useLocal, type Workspace } from "./model";
import { Change, Logo } from "./Panels";
import { SymbolLink, Tabs } from "./Markets";
import { session, settlement, reportDates } from "./reports";
import { accounts, prices } from "./stockData";
import { StockChart } from "./StockChart";
import { sectorData, sectorLink } from "./sectorData";
import "./stock.css";

const sections = [
  "Overview",
  "Financials",
  "Technicals",
  "Settlements",
  "Predictions",
  "Announcements",
  "Comparison",
];
const to = (s: Stock, section = "") =>
  "#stock/" + s[0] + (section ? "/" + section.toLowerCase() : "");
const signed = (n: number) => (n > 0 ? "+" : "") + fmt(n);
const tone = (n: number) => (n > 0 ? "positive" : n < 0 ? "negative" : "");

function Heading({
  children,
  href,
  text = "View all",
}: {
  children: ReactNode;
  href?: string;
  text?: string;
}) {
  return (
    <div className="row eq-heading">
      <h2>{children}</h2>
      {href && (
        <a className="link" href={href}>
          {text}
          <ArrowRight />
        </a>
      )}
    </div>
  );
}
function Values({ items }: { items: [string, string][] }) {
  return (
    <dl className="eq-values">
      {items.map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
function Fundamentals({
  s,
  overview = false,
}: {
  s: Stock;
  overview?: boolean;
}) {
  const { eps, book, roe, dividend } = accounts(s),
    m = metrics(s);
  return (
    <section className="card">
      <Heading
        href={overview ? to(s, "financials") : to(s, "comparison")}
        text={overview ? "Financials" : "Compare"}
      >
        <ChartColumn />
        Fundamentals
      </Heading>
      <Values
        items={[
          ["P/E ratio", m.pe ? fmt(m.pe) + "×" : "—"],
          ["EPS (TTM)", fmt(eps)],
          ["Dividend yield", fmt(m.yieldPct) + "%"],
          ["Dividend / share", fmt(dividend)],
          ["Book value / share", fmt(book)],
          ["Return on equity", fmt(roe) + "%"],
        ]}
      />
    </section>
  );
}

function Settled({ s, brief = false }: { s: Stock; brief?: boolean }) {
  const [length, choose] = useState("20D");
  const rows = Array.from({ length: parseInt(length) }, (_, i) => ({
    ...settlement(s, i),
    date: session(i),
  }));
  const latest = rows[0];
  return (
    <section className="card eq-settled">
      <Heading
        href={
          brief
            ? to(s, "settlements")
            : "#settlements/" +
              s[0] +
              "/UIN/" +
              reportDates[0] +
              "/" +
              rows.length
        }
        text={brief ? "History" : "Full report"}
      >
        <Layers />
        UIN settlement
      </Heading>
      {!brief && (
        <div className="row wrap eq-settle-nav">
          <small>Shares in millions · {session(0, true)}</small>
          <Tabs items={["5D", "10D", "20D"]} value={length} onChange={choose} />
        </div>
      )}
      <div className="eq-uin">
        <div>
          <small>{session(0, true)}</small>
          <strong>{latest.ratio}%</strong>
        </div>
        <div>
          <small>Prior 20 avg</small>
          <strong>{fmt(latest.avg)}%</strong>
        </div>
        <div>
          <small>Difference</small>
          <strong className={tone(latest.delta)}>
            {signed(latest.delta)} pp
          </strong>
        </div>
      </div>
      <div
        className="eq-settle-bars"
        role="img"
        aria-label={
          "Last " +
          rows.length +
          " settlement ratios, " +
          rows
            .slice()
            .reverse()
            .map((r) => r.ratio + "%")
            .join(", ")
        }
      >
        {rows
          .slice()
          .reverse()
          .map((r) => (
            <i
              key={r.date}
              title={r.date + " · " + r.ratio + "%"}
              style={{ height: r.ratio + "%" }}
            />
          ))}
        <span style={{ bottom: latest.avg + "%" }} />
      </div>
      <div className="row eq-ends">
        <small>{rows.at(-1)!.date}</small>
        <small>{latest.date}</small>
      </div>
      {!brief && (
        <div className="scroll-table" tabIndex={0}>
          <table aria-label="Settlement history">
            <thead>
              <tr>
                {[
                  "Session",
                  "Traded",
                  "Settled",
                  "UIN %",
                  "Prior 20 avg",
                  "Δ pp",
                ].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.date}>
                  <td>{r.date}</td>
                  <td>{fmt(r.traded)}</td>
                  <td>{fmt(r.settled)}</td>
                  <td>{r.ratio}%</td>
                  <td>{fmt(r.avg)}%</td>
                  <td className={tone(r.delta)}>{signed(r.delta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
function Financials({ s }: { s: Stock }) {
  const [period, select] = useState("Quarterly");
  const a = accounts(s);
  const rows = period === "Quarterly" ? a.quarters : a.years;
  const last = rows[3],
    previous = rows[2];
  const peak = Math.max(...rows.map((r) => r.revenue));
  const earnings = Math.max(...rows.map((r) => Math.abs(r.profit)));
  const growth = (v: number, base: number) =>
    ((v - base) / Math.abs(base)) * 100;
  return (
    <section className="card eq-financials">
      <div className="row eq-heading wrap">
        <h2>
          <ChartColumn />
          Financial results
        </h2>
        <Tabs
          value={period}
          items={["Quarterly", "Annual"]}
          onChange={select}
        />
      </div>
      <div className="eq-results">
        {["Revenue", "Net profit"].map((name, i) => {
          const field = i ? "profit" : "revenue";
          return (
            <div key={name}>
              <small>{name} · PKR billion</small>
              <div className="flex">
                <strong>{fmt(last[field])}</strong>
                <Change value={growth(last[field], previous[field])} />
                <small>vs {previous.label}</small>
              </div>
              <div className="eq-bars">
                {rows.map((r) => (
                  <div key={r.label}>
                    <i
                      style={{
                        height:
                          (Math.abs(r[field]) / (i ? earnings : peak)) * 70 +
                          "%",
                        background:
                          r[field] < 0
                            ? "var(--red)"
                            : i
                              ? "var(--green)"
                              : "var(--graph)",
                      }}
                    >
                      <span>{fmt(r[field])}</span>
                    </i>
                    <small>{r.label}</small>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="scroll-table" tabIndex={0}>
        <table aria-label={period + " financial results"}>
          <thead>
            <tr>
              {[
                "Ended",
                "Revenue (B)",
                "Profit (B)",
                "Margin",
                "EPS (Rs.)",
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows
              .slice()
              .reverse()
              .map((r) => (
                <tr key={r.label}>
                  <td>{r.label}</td>
                  <td>{fmt(r.revenue)}</td>
                  <td>{fmt(r.profit)}</td>
                  <td>{fmt(r.margin)}%</td>
                  <td>{fmt(r.eps)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p className="eq-note">
        Illustrative {period === "Quarterly" ? "three" : "twelve"}-month periods
        ending in the month shown. Changes compare the two latest periods. Red
        bars show loss amounts.
      </p>
    </section>
  );
}

function Technicals({ s }: { s: Stock }) {
  const { rsi, signal, macd, levels, ma20, ma50 } = prices(s);
  return (
    <section className="card">
      <Heading>
        <Activity />
        Daily technicals
      </Heading>
      <Values
        items={[
          ["RSI (14)", fmt(rsi)],
          ["MACD (12, 26)", fmt(macd)],
          ["Signal (9)", fmt(signal)],
          ["Histogram", signed(macd - signal)],
          ["MA 20", fmt(ma20.at(-1)!)],
          ["MA 50", fmt(ma50.at(-1)!)],
          ["Support", fmt(levels[0])],
          ["Resistance", fmt(levels[1])],
        ]}
      />
      <p className="eq-note">
        Based on daily prices through 18 Jun. The 20-session low and high serve
        as sample support and resistance. The moving averages use closing
        prices.
      </p>
      <a className="link eq-lesson" href="#academy/basics/1">
        <BookOpen />
        Price & volume lesson
      </a>
    </section>
  );
}

type Context = { s: Stock; w: Workspace; brief?: boolean };
function Ideas({ s, w, brief }: Context) {
  const [following, follow] = useLocal<string[]>("following", []);
  const ideas = w.ideas.filter((i) => i.symbol === s[0]);
  return (
    <section className="card">
      <Heading
        href={brief ? to(s, "predictions") : "#predictions"}
        text={brief ? "View all" : "All stocks"}
      >
        <Crosshair />
        Owner predictions
      </Heading>
      {ideas.slice(0, brief ? 1 : undefined).map((i) => {
        const saved = following.includes(i.id);
        return (
          <article key={i.id} className="eq-idea">
            <div className="row wrap">
              <div className="flex wrap">
                <span className="badge">{status(i)}</span>
                <small>
                  {i.period} · {i.time}
                </small>
              </div>
              <button
                className="link"
                aria-pressed={saved}
                onClick={() =>
                  follow(
                    saved
                      ? following.filter((k) => k !== i.id)
                      : [...following, i.id],
                  )
                }
              >
                <Bookmark fill={saved ? "currentColor" : "none"} />
                {saved ? "Following" : "Follow"}
              </button>
            </div>
            <div className="eq-uin">
              <div>
                <small>Entry zone</small>
                <b>{i.entry}</b>
              </div>
              <div>
                <small>
                  Targets · {hitCount(i)}/{i.targets.length} hit
                </small>
                <b className="positive">
                  {i.targets.map((t) => fmt(t)).join(" / ")}
                </b>
              </div>
              <div>
                <small>Stop loss</small>
                <b className="negative">{i.stop}</b>
              </div>
            </div>
            <p>{i.reason}</p>
            <a className="link" href={ideaLink(i)}>
              View prediction history <ArrowRight />
            </a>
          </article>
        );
      })}
      {!ideas.length && (
        <p className="eq-note">
          No predictions for {s[0]} yet.{" "}
          <a className="textlink" href="#predictions">
            Browse other stocks
          </a>
        </p>
      )}
    </section>
  );
}
function Notices({ s, w, brief }: Context) {
  const articles = w.research.filter((a) => a.symbol === s[0]);
  const { quarters, dividend } = accounts(s);
  const notices = [
    [
      "Financial results for the quarter ended March 2025",
      "Revenue was Rs. " +
        fmt(quarters[3].revenue) +
        "B, with EPS of Rs. " +
        fmt(quarters[3].eps) +
        ".",
    ],
    [
      "Dividend update",
      dividend
        ? "The sample dividend totals Rs. " +
          fmt(dividend) +
          " per share over the trailing year."
        : "The sample shows no dividend over the trailing year.",
    ],
    [
      "Corporate notice · Board meeting",
      "The board will review the next reporting schedule on 25 June 2025.",
    ],
  ];
  return (
    <section className="card eq-notices">
      <Heading
        href={brief ? to(s, "announcements") : "#research"}
        text={brief ? "View all" : "Research"}
      >
        <Newspaper />
        Announcements
      </Heading>
      {articles.map((a) => (
        <a className="row" href={"#research/" + a.id} key={a.id}>
          <span>
            <small>{a.category}</small>
            {a.title}
          </span>
          <ArrowUpRight />
        </a>
      ))}
      {notices.slice(0, brief ? 2 : undefined).map(([title, body]) => (
        <details key={title}>
          <summary>
            {title}
            <ChevronRight />
          </summary>
          <p>{body}</p>
        </details>
      ))}
    </section>
  );
}

function Comparison({ s }: { s: Stock }) {
  const sector = metrics(s).sector;
  const benchmark = sectorData("1D").sectors.find(
    (row) => row.name === sector,
  )!.change;
  const peers = stocks.filter((t) => t !== s && metrics(t).sector === sector);
  const [other, select] = useState("");
  const additional = stocks.filter((t) => t !== s && !peers.includes(t));
  const list = [s, ...peers, ...additional.filter((t) => t[0] === other)];
  return (
    <section className="card">
      <div className="row eq-heading wrap">
        <h2>
          <GitCompare />
          {sector} comparison
        </h2>
        <select
          name="comparison"
          value={other}
          aria-label="Compare another stock"
          onChange={(e) => select(e.target.value)}
        >
          <option value="">Add another stock</option>
          {additional.map((t) => (
            <option key={t[0]} value={t[0]}>
              {t[0]} · {t[1]}
            </option>
          ))}
        </select>
      </div>
      <div className="eq-benchmarks">
        <div>
          <small>{s[0]} · 1D</small>
          <Change value={s[3]} />
        </div>
        <div>
          <small>{sector} · 1D</small>
          <Change value={benchmark} />
        </div>
        <div>
          <small>vs. sector</small>
          <span className={tone(s[3] - benchmark)}>
            {signed(s[3] - benchmark)} pp
          </span>
        </div>
        <a className="link" href={sectorLink(sector)}>
          View sector <ArrowRight />
        </a>
      </div>
      <div className="scroll-table" tabIndex={0}>
        <table aria-label="Stock comparison">
          <thead>
            <tr>
              {[
                "Company",
                "Sector",
                "Price",
                "1D",
                "1M",
                "1Y",
                "P/E",
                "Yield",
                "UIN %",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((t) => {
              const m = metrics(t);
              return (
                <tr key={t[0]}>
                  <td>
                    <SymbolLink stock={t} />
                  </td>
                  <td>{m.sector}</td>
                  <td>{t[2]}</td>
                  <td>
                    <Change value={t[3]} />
                  </td>
                  <td>
                    <Change value={prices(t).change("1M")} />
                  </td>
                  <td>
                    <Change value={prices(t).change("1Y")} />
                  </td>
                  <td>{m.pe || "—"}</td>
                  <td>{m.yieldPct}%</td>
                  <td>{m.ratio}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="eq-note">
        {!peers.length &&
          "No other companies in this sample sector. Choose another stock to compare. "}
        Price returns exclude dividends. Settlements are from 17 Jun 2025.
      </p>
    </section>
  );
}

export function StockPage({
  symbol,
  tab,
  w,
}: {
  symbol: string;
  tab: string;
  w: Workspace;
}) {
  const s = stocks.find((stock) => stock[0] === symbol);
  const [expanded, expand] = useState(false);
  const active = sections.find((t) => t.toLowerCase() === tab) ?? "Overview";
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (el && nav.current)
      nav.current.scrollLeft =
        el.offsetLeft - (nav.current.clientWidth - el.offsetWidth) / 2;
  }, [active]);
  if (!s)
    return (
      <div className="card block">
        <h1>Stock unavailable</h1>
        <p>
          This symbol is missing from the sample data.{" "}
          <a className="textlink" href="#markets">
            Browse markets
          </a>
        </p>
      </div>
    );
  const watched = w.watch.includes(symbol),
    m = metrics(s);
  const { year, price, prev } = prices(s);
  const overview = active === "Overview";
  const chart = (
    <StockChart
      stock={s}
      expanded={expanded}
      toggle={() => expand(!expanded)}
    />
  );
  return (
    <div className="equity">
      <div className="eq-context row wrap">
        <div className="flex">
          <a href="#markets">Markets</a>
          <ChevronRight />
          <a href={"#markets/" + encodeURIComponent(m.sector)}>{m.sector}</a>
          <ChevronRight />
          <b>{symbol}</b>
        </div>
        <div className="flex">
          <small>
            18 Jun 2025<span> · 14:30 PKT</span>
          </small>
          <span className="demo">Demo data</span>
        </div>
      </div>
      <div className="eq-sticky">
        <div className="eq-quote">
          <div className="flex eq-identity">
            <Logo ticker={symbol} />
            <div>
              <h1>{symbol}</h1>
              <small>{s[1]}</small>
            </div>
          </div>
          <div className="eq-price">
            <strong>{s[2]}</strong>
            <small>PKR</small>
            <b className={tone(s[3])}>
              {signed(price - prev)} ({s[3] > 0 ? "+" : ""}
              {fmt(s[3])}%)
            </b>
          </div>
          <div className="eq-facts">
            <div>
              <small>Volume</small>
              <b>{s[4]}M</b>
            </div>
            <div>
              <small>Market cap</small>
              <b>Rs. {fmt(accounts(s).cap)}B</b>
            </div>
            <div className="eq-year">
              <small>52-week range</small>
              <div className="flex">
                <b>{fmt(year[0])}</b>
                <span>
                  <i
                    style={{
                      left:
                        ((price - year[0]) / (year[1] - year[0])) * 100 + "%",
                    }}
                  />
                </span>
                <b>{fmt(year[1])}</b>
              </div>
            </div>
          </div>
          <button
            className="outline eq-star"
            aria-label={watched ? "Remove from watchlist" : "Add to watchlist"}
            aria-pressed={watched}
            onClick={() => w.toggle(symbol)}
          >
            <Star fill={watched ? "currentColor" : "none"} />
            <span>{watched ? "Watching" : "Watchlist"}</span>
          </button>
        </div>
        <nav ref={nav} aria-label="Stock sections">
          {sections.map((t) => (
            <a
              key={t}
              href={to(s, t === "Overview" ? "" : t)}
              aria-current={active === t ? "page" : undefined}
            >
              {t}
            </a>
          ))}
        </nav>
      </div>
      {(overview || active === "Technicals") && (
        <div className={"eq-pair" + (expanded ? " eq-expanded" : "")}>
          {chart}
          <div className="eq-side">
            {overview ? (
              <>
                <Fundamentals s={s} overview />
                <Settled s={s} brief />
              </>
            ) : (
              <Technicals s={s} />
            )}
          </div>
        </div>
      )}
      {overview && (
        <div className="eq-bottom">
          <Ideas s={s} w={w} brief />
          <Notices s={s} w={w} brief />
        </div>
      )}
      {active === "Financials" && (
        <div className="eq-pair">
          <Financials s={s} />
          <Fundamentals s={s} />
        </div>
      )}
      {active === "Settlements" && <Settled s={s} />}
      {active === "Predictions" && <Ideas s={s} w={w} />}
      {active === "Announcements" && <Notices s={s} w={w} />}
      {active === "Comparison" && <Comparison s={s} />}
      <div className="row wrap">
        <small>
          Illustrative PSX data in PKR. Prices and predictions are for education
          only.
        </small>
        <a className="link" href="#academy/basics/1">
          <BookOpen />
          Price & volume lesson
        </a>
      </div>
    </div>
  );
}
