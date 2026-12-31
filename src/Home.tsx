import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  ArrowDown,
  ArrowUp,
  Activity,
  BookOpen,
  ChartNoAxesColumn,
  LayoutGrid,
  Landmark,
  Layers,
  Maximize2,
  Minimize2,
  Menu,
  Moon,
  Newspaper,
  ScrollText,
  Search,
  Star,
  Sun,
  Wallet,
  SlidersHorizontal,
  LayoutDashboard,
  ArrowUpDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { stocks, indices, formatted, chartSeries } from "./data";
import { Chart, Spark } from "./Chart";
import { Logo, Change, Predictions } from "./Panels";
import { metrics, type Workspace } from "./model";
import { flows } from "./reports";
import "./home.css";

export function Brand() {
  return (
    <a className="wordmark" href="#home" aria-label="Farsan PSX home">
      <img width="35" height="35" src="./mark.svg" alt="" />
      Farsan <span>PSX</span>
    </a>
  );
}

const links = [
  "Home",
  "Markets",
  "Settlements",
  "Screener",
  "Predictions",
  "Research",
  "Academy",
];
export function PublicBar({
  page,
  open,
  menu,
  toggleTheme,
  member,
}: {
  page: string;
  open: (s: string) => void;
  menu: () => void;
  toggleTheme: () => void;
  member: boolean;
}) {
  return (
    <header className="market-bar">
      <div className="board-width row">
        <button
          className="icon menu-open"
          aria-label="Open menu"
          onClick={menu}
        >
          <Menu />
        </button>
        <Brand />
        <nav aria-label="Main navigation">
          {links.map((t) => (
            <a
              key={t}
              href={"#" + t.toLowerCase()}
              aria-current={
                t.toLowerCase() === (page === "stock" ? "markets" : page)
                  ? "page"
                  : undefined
              }
            >
              {t}
            </a>
          ))}
        </nav>
        <div className="bar-end">
          <button
            className="search"
            aria-label="Search stocks"
            onClick={() => open("Search")}
          >
            <Search />
            <span>Search stocks…</span>
            <kbd>⌘ K</kbd>
          </button>
          <button
            className="icon toggle-theme"
            aria-label="Toggle light and dark"
            onClick={toggleTheme}
          >
            <Moon className="moon" />
            <Sun className="sun" />
          </button>
          {member ? (
            <a className="enter" href="#dashboard">
              <LayoutDashboard />
              My Dashboard
            </a>
          ) : (
            <>
              <button className="login" onClick={() => open("Log in")}>
                Log in
              </button>
              <button className="enter" onClick={() => open("Register")}>
                Register
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function IndexStrip({
  index,
  change,
}: {
  index: number;
  change: (i: number) => void;
}) {
  return (
    <section className="index-strip" aria-label="Market indices">
      {indices.map((s, i) => {
        const up = s.change > 0,
          Move = up ? ArrowUpRight : ArrowDownRight;
        return (
          <button
            key={s.name}
            aria-label={s.name}
            aria-pressed={index === i}
            onClick={() => change(i)}
          >
            <div className="index-label">{s.name}</div>
            <strong>{formatted(s.value)}</strong>
            <div className={"index-change " + (up ? "positive" : "negative")}>
              <Move />
              {up ? "+" : ""}
              {formatted(s.change)}{" "}
              <span>
                ({up ? "+" : ""}
                {formatted((s.change / (s.value - s.change)) * 100)}%)
              </span>
            </div>
            <Spark seed={[0, 2, 7, 5][i]} up={up} />
          </button>
        );
      })}
    </section>
  );
}
function Heading({
  title,
  icon: Icon,
  href,
}: {
  title: string;
  icon: LucideIcon;
  href?: string;
}) {
  return (
    <div className="row board-heading">
      <h2>
        <Icon />
        {title}
      </h2>
      {href && (
        <a className="link" href={href}>
          View all <ArrowRight />
        </a>
      )}
    </div>
  );
}
function Summary() {
  const metrics: [LucideIcon, string, string][] = [
    [ChartNoAxesColumn, "Total volume", indices[3].volume],
    [Wallet, "Traded value", "Rs. 38.42B"],
    [Landmark, "Market cap", "Rs. 14.85T"],
    [ArrowUpDown, "Total trades", "312,846"],
  ];
  return (
    <section className="card breadth">
      <Heading title="Market Summary" icon={Activity} />
      <div className="breadth-body">
        <div className="distribution">
          <div>
            <small>Advancing</small>
            <b className="positive">
              <ArrowUp />
              245
            </b>
          </div>
          <div>
            <small>Declining</small>
            <b className="negative">
              <ArrowDown />
              132
            </b>
          </div>
          <div>
            <small>Unchanged</small>
            <b>41</b>
          </div>
        </div>
        <div className="proportion" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        {metrics.map(([Icon, t, v]) => (
          <div className="row metric" key={t}>
            <span className="flex">
              <Icon />
              {t}
            </span>
            <b>{v}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
const sectorsShown = [
  "Banks",
  "Oil & gas",
  "Technology",
  "Cement",
  "Power",
  "Oil marketing",
  "Fertilizer",
  "Telecom",
];
function Heatmap() {
  const [big, expand] = useState(false);
  const [period, select] = useState("1D");
  return (
    <section className={"card heatmap " + (big ? "enlarged" : "")}>
      <div className="board-heading row">
        <h2>
          <LayoutGrid />
          Sector Heatmap
        </h2>
        <div className="flex">
          <select
            value={period}
            onChange={(e) => select(e.target.value)}
            aria-label="Heatmap period"
          >
            <option>1D</option>
            <option>1W</option>
            <option>1M</option>
          </select>
          <button
            className="icon"
            onClick={() => expand(!big)}
            aria-label={big ? "Collapse heatmap" : "Expand heatmap"}
          >
            {big ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </div>
      <div className="mosaic">
        {sectorsShown.map((sector, i) => {
          const move =
            period === "1W"
              ? [2.57, -1.67, 4.38, -1.08, 2.06, 0.48, -2.7, 3.24]
              : period === "1M"
                ? [6.58, 2.97, 5.67, 1.27, -1.47, 3.42, -4.36, 1.2]
                : [1.82, 1.24, 2.16, -0.78, 0.94, -1.13, 0.57, -0.46];
          const n = move[i];
          return (
            <a
              key={sector}
              href={"#markets/" + encodeURIComponent(sector)}
              style={{
                backgroundColor:
                  "color-mix(in srgb," +
                  (n > 0 ? "#00654e" : "#a3223f") +
                  " " +
                  Math.min(100, Math.abs(n) * 35) +
                  "%," +
                  (n > 0 ? "#0a8770" : "#d74254") +
                  ")",
              }}
            >
              {sector === "Oil marketing" ? "OMCs" : sector}
              <b>
                {n > 0 ? "+" : ""}
                {n.toFixed(2)}%
              </b>
            </a>
          );
        })}
      </div>
      <div className="heat-key">
        <span>Loss</span>
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <span>Gain</span>
      </div>
    </section>
  );
}
const intraday = stocks.map((s) => chartSeries(stocks.indexOf(s) + 1, false));
function MarketTable({ w }: { w: Workspace }) {
  const [tab, pick] = useState("Most Active");
  const [field, sort] = useState<Key>("Volume");
  const [order, direction] = useState(-1);
  const result = stocks.filter((s) =>
    tab === "Gainers" ? s[3] > 0 : tab === "Losers" ? s[3] < 0 : true,
  );
  const rows = result.map((s) => {
    const price = Number(s[2]),
      prev = price / (1 + s[3] / 100);
    const points = intraday[stocks.indexOf(s)].map(
      (v) => prev + ((price - prev) * v) / 100,
    );
    return {
      s,
      Symbol: s[0],
      Price: price,
      Change: price - prev,
      "% Chg": s[3],
      High: Math.max(...points),
      Low: Math.min(...points),
      Volume: s[4],
    };
  });
  type Key = Exclude<keyof (typeof rows)[number], "s">;
  const keys: Key[] = [
    "Symbol",
    "Price",
    "Change",
    "% Chg",
    "High",
    "Low",
    "Volume",
  ];
  rows.sort(
    (a, b) =>
      order *
      (field === "Symbol"
        ? a.Symbol.localeCompare(b.Symbol)
        : Number(a[field]) - Number(b[field])),
  );
  return (
    <section className="card leaders">
      <div className="board-heading row">
        <h2>
          <TrendingUp />
          Market Movers
        </h2>
        <div className="seg">
          {["Most Active", "Gainers", "Losers", "All Stocks"].map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                pick(t);
                sort(
                  t === "Most Active"
                    ? "Volume"
                    : t === "All Stocks"
                      ? "Symbol"
                      : "% Chg",
                );
                direction(t === "Losers" || t === "All Stocks" ? 1 : -1);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="board-table">
        <table>
          <thead>
            <tr>
              {keys.map((t) => (
                <th
                  key={t}
                  aria-sort={
                    field === t
                      ? order > 0
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    onClick={() => {
                      sort(t);
                      direction(field === t ? -order : t === "Symbol" ? 1 : -1);
                    }}
                  >
                    {t}
                    {field === t && (order > 0 ? <ArrowUp /> : <ArrowDown />)}
                  </button>
                </th>
              ))}
              <th>Trend</th>
              <th aria-label="Watch" />
            </tr>
          </thead>
          <tbody>
            {rows
              .slice(0, tab === "All Stocks" ? undefined : 7)
              .map(({ s, Change: delta, High, Low }) => (
                <tr key={s[0]}>
                  <td>
                    <a href={"#stock/" + s[0]}>
                      <Logo ticker={s[0]} />
                      {s[0]}
                    </a>
                  </td>
                  <td>{s[2]}</td>
                  <td className={delta > 0 ? "positive" : "negative"}>
                    {delta > 0 ? "+" : ""}
                    {formatted(delta)}
                  </td>
                  <td>
                    <Change value={s[3]} />
                  </td>
                  <td>{formatted(High)}</td>
                  <td>{formatted(Low)}</td>
                  <td>{s[4]}M</td>
                  <td>
                    <Spark up={delta > 0} seed={stocks.indexOf(s) + 1} />
                  </td>
                  <td>
                    <button
                      className="icon"
                      aria-label={"Watch " + s[0]}
                      aria-pressed={w.watch.includes(s[0])}
                      onClick={() => w.toggle(s[0])}
                    >
                      <Star />
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <a className="link table-more" href="#markets">
        View all markets <ArrowRight />
      </a>
    </section>
  );
}
function Highlights() {
  return (
    <section className="card reports">
      <Heading
        title="Settlement Highlights"
        icon={Layers}
        href="#settlements"
      />
      <div className="flow-row">
        {["FIPI", "LIPI"].map((name, i) => {
          const net = (i ? flows.slice(3) : flows.slice(0, 3)).reduce(
            (total, [, a, b]) => total + a - b,
            0,
          );
          return (
            <a key={name} href={"#settlements/HUBC/" + name}>
              {name} net{" "}
              <b className={net > 0 ? "positive" : "negative"}>
                {net > 0 ? "+" : ""}
                {net}M PKR
              </b>
            </a>
          );
        })}
      </div>
      <div className="scroll-table">
        <table>
          <thead>
            <tr>
              {["Symbol", "Traded", "Settled", "UIN %", "20D avg", "Δ pp"].map(
                (x) => (
                  <th key={x}>{x}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {[...stocks]
              .sort((a, b) => metrics(b).ratio - metrics(a).ratio)
              .slice(0, 4)
              .map((s) => {
                const m = metrics(s),
                  delta = m.ratio - m.avg;
                return (
                  <tr key={s[0]}>
                    <td>
                      <a className="symbol" href={"#settlements/" + s[0]}>
                        <Logo ticker={s[0]} />
                        <b>{s[0]}</b>
                      </a>
                    </td>
                    <td>{m.traded}M</td>
                    <td>{formatted(m.uin)}M</td>
                    <td>{m.ratio}%</td>
                    <td>{formatted(m.avg, 1)}%</td>
                    <td className={delta > 0 ? "positive" : "negative"}>
                      {delta > 0 ? "+" : ""}
                      {formatted(delta, 1)}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      <small className="note">
        17 Jun 2025 · Change in percentage points against the prior 20 sessions.
      </small>
    </section>
  );
}
export function Home({
  w,
  customize,
}: {
  w: Workspace;
  customize: () => void;
}) {
  const [index, select] = useState(0);
  const [wide, expand] = useState(false);
  return (
    <div className="market-board">
      <div className="board-intro row">
        <div className="flex">
          <h1>Market Overview</h1>
          <span className="open-market">
            <i />
            Market Open
          </span>
        </div>
        <div className="flex">
          <span className="demo">Demo data</span>
          <small>Wed, 18 Jun 2025 · 14:30 PKT</small>
          <button
            className="icon"
            aria-label="Customize appearance"
            onClick={customize}
          >
            <SlidersHorizontal />
          </button>
        </div>
      </div>
      <IndexStrip index={index} change={select} />
      <div className={"board-grid " + (wide ? "wide-chart" : "")}>
        <Chart
          initialIndex={index}
          expanded={wide}
          toggle={() => expand(!wide)}
        />
        <Summary />
        <MarketTable w={w} />
        <Heatmap />
        <Highlights />
        <Predictions ideas={w.ideas} />
        <section className="card news">
          <Heading
            title="Company Announcements"
            icon={ScrollText}
            href="#research"
          />
          {w.research
            .filter((a) => a.category === "Announcement")
            .slice(0, 4)
            .map((a) => (
              <a key={a.id} href={"#research/" + a.id}>
                <Logo ticker={a.symbol} />
                <b>{a.symbol}</b>
                {a.title}
                <ArrowUpRight />
              </a>
            ))}
        </section>
        <section className="card news">
          <Heading title="Market News" icon={Newspaper} href="#research" />
          {w.research
            .filter((a) => a.category !== "Announcement")
            .slice(0, 3)
            .map((a) => (
              <a key={a.id} href={"#research/" + a.id}>
                {a.title}
                <ArrowUpRight />
              </a>
            ))}
        </section>
      </div>
      <section className="card featured">
        <Heading title="Featured Courses" icon={BookOpen} href="#academy" />
        <div>
          {w.library.slice(0, 3).map((c) => (
            <a key={c.id} href={"#academy/" + c.id + "/0"}>
              <BookOpen />
              {c.title}
              <small>{c.pro ? "Pro" : "Free"}</small>
            </a>
          ))}
          <a className="link" href="#membership">
            Compare plans <ArrowRight />
          </a>
        </div>
      </section>
    </div>
  );
}
