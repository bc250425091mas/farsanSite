import { useState, type ReactNode } from "react";
import { Star, SlidersHorizontal, ArrowRight, ChartPie } from "lucide-react";
import { Chart, Spark } from "./Chart";
import { Logo, Change } from "./Panels";
import { metrics, sectors, type Workspace, findStock, useLocal } from "./model";
import { stocks, indices, type Stock, formatted } from "./data";

export function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <div className="seg switch">
      {items.map((x) => (
        <button key={x} aria-pressed={value === x} onClick={() => onChange(x)}>
          {x}
        </button>
      ))}
    </div>
  );
}
export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <section className="card stats">
      {items.map(([label, value]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </section>
  );
}
export function SymbolLink({ stock: s }: { stock: Stock }) {
  return (
    <a className="symbol" href={"#stock/" + s[0]}>
      <Logo ticker={s[0]} />
      <span>
        <b>{s[0]}</b>
        <small>{s[1]}</small>
      </span>
    </a>
  );
}
function Table({ children, heads }: { children: ReactNode; heads: string[] }) {
  return (
    <div className="scroll-table" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {heads.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
const emptyFilter = {
  sector: "All sectors",
  min: 0,
  pe: 0,
  shariah: false,
  yieldPct: 0,
  volume: 0,
};
export function Markets({
  w,
  page,
  sectorId,
}: {
  w: Workspace;
  page: string;
  sectorId: string;
}) {
  const list = page === "watchlist",
    screen = page === "screener";
  const [query, search] = useState("");
  const [saved, save] = useLocal<typeof emptyFilter | null>("filter", null);
  const [filters, filter] = useState(
    screen && saved
      ? saved
      : {
          ...emptyFilter,
          sector:
            sectors.find((s) => encodeURIComponent(s) === sectorId) ??
            emptyFilter.sector,
        },
  );
  const [sort, setSort] = useState("Volume");
  const [map, display] = useState("List");
  const results = stocks
    .filter((s) => {
      const m = metrics(s);
      return (
        (!list || w.watch.includes(s[0])) &&
        s
          .slice(0, 2)
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()) &&
        (filters.sector === "All sectors" || m.sector === filters.sector) &&
        m.ratio >= filters.min &&
        (!filters.pe || (m.pe > 0 && m.pe <= filters.pe)) &&
        (!filters.shariah || m.shariah) &&
        m.yieldPct >= filters.yieldPct &&
        s[4] >= filters.volume
      );
    })
    .sort((a, b) =>
      sort === "Change"
        ? b[3] - a[3]
        : sort === "Symbol"
          ? a[0].localeCompare(b[0])
          : sort === "Settlement"
            ? metrics(b).ratio - metrics(a).ratio
            : b[4] - a[4],
    );
  return (
    <>
      {screen ? (
        <section className="card block">
          <div className="row wrap">
            <h2>
              <SlidersHorizontal />
              Stock filters
            </h2>
            <div className="flex">
              <button
                className="link"
                onClick={() => {
                  filter(emptyFilter);
                  search("");
                  save(null);
                }}
              >
                Reset
              </button>
              <button className="outline" onClick={() => save(filters)}>
                {JSON.stringify(filters) === JSON.stringify(saved)
                  ? "Filters saved"
                  : "Save filters"}
              </button>
            </div>
          </div>
          <div className="fields">
            {(["min", "pe", "volume", "yieldPct"] as const).map((k, i) => (
              <label key={k}>
                {
                  [
                    "Min. settlement %",
                    "Max. P/E",
                    "Min. volume (M)",
                    "Min. yield %",
                  ][i]
                }
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={filters[k] || ""}
                  onChange={(e) =>
                    filter({ ...filters, [k]: Math.max(0, +e.target.value) })
                  }
                />
              </label>
            ))}
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={filters.shariah}
              onChange={() => filter({ ...filters, shariah: !filters.shariah })}
            />
            Shariah screen · illustrative classifications
          </label>
        </section>
      ) : list ? (
        <Stats
          items={[
            ["Watching", w.watch.length],
            [
              "Advancing",
              stocks.filter((s) => w.watch.includes(s[0]) && s[3] > 0).length,
            ],
            [
              "Declining",
              stocks.filter((s) => w.watch.includes(s[0]) && s[3] < 0).length,
            ],
            [
              "Sectors",
              new Set(
                stocks
                  .filter((s) => w.watch.includes(s[0]))
                  .map((s) => metrics(s).sector),
              ).size,
            ],
          ]}
        />
      ) : (
        <Stats
          items={indices.map((i) => [
            i.name,
            <>
              {formatted(i.value)}{" "}
              <Change value={(i.change / (i.value - i.change)) * 100} />
            </>,
          ])}
        />
      )}
      <section className="card">
        <div className="row section-title wrap">
          <h2>
            <ChartPie />
            {list ? "Saved stocks" : "PSX equities"} · {results.length}
          </h2>
          {list ? (
            <a className="link" href="#markets">
              Add stocks <ArrowRight />
            </a>
          ) : (
            <Tabs items={["List", "Heatmap"]} value={map} onChange={display} />
          )}
        </div>
        <div className="filters">
          <input
            type="search"
            aria-label="Search securities"
            placeholder="Symbol or company…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Sector"
            value={filters.sector}
            onChange={(e) => filter({ ...filters, sector: e.target.value })}
          >
            {["All sectors", ...new Set(sectors)].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            value={sort}
            aria-label="Sort by"
            onChange={(e) => setSort(e.target.value)}
          >
            {["Volume", "Change", "Symbol", "Settlement"].map((x) => (
              <option value={x} key={x}>
                Sort by {x}
              </option>
            ))}
          </select>
        </div>
        {!results.length ? (
          <p className="block">
            No stocks to show.{" "}
            {list
              ? "Star a stock in Markets to follow it."
              : "Try a different search or filter."}
          </p>
        ) : map === "Heatmap" ? (
          <div className="tiles">
            {results.map((s) => (
              <a
                key={s[0]}
                href={"#stock/" + s[0]}
                style={{
                  background:
                    "color-mix(in srgb, var(--" +
                    (s[3] > 0 ? "green" : "red") +
                    ") " +
                    (10 + Math.abs(s[3]) * 10) +
                    "%,var(--card))",
                }}
              >
                <small>{metrics(s).sector}</small>
                <b>{s[0]}</b>
                <Change value={s[3]} />
              </a>
            ))}
          </div>
        ) : (
          <Table
            heads={[
              "Company",
              "Price (Rs.)",
              "Change",
              "Volume",
              "P/E",
              "Yield",
              "UIN %",
              "Trend",
              "Save",
            ]}
          >
            {results.map((s) => {
              const m = metrics(s);
              return (
                <tr key={s[0]}>
                  <td>
                    <SymbolLink stock={s} />
                  </td>
                  <td>{s[2]}</td>
                  <td>
                    <Change value={s[3]} />
                  </td>
                  <td>{s[4]}M</td>
                  <td>{m.pe || "—"}</td>
                  <td>{m.yieldPct}%</td>
                  <td>
                    <a className="textlink" href={"#settlements/" + s[0]}>
                      {m.ratio}%
                    </a>
                  </td>
                  <td>
                    <Spark up={s[3] > 0} seed={stocks.indexOf(s) + 1} />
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
              );
            })}
          </Table>
        )}
      </section>
    </>
  );
}

export function StockPage({ symbol, w }: { symbol: string; w: Workspace }) {
  const [full, setFull] = useState(false);
  const [tab, setTab] = useState("Fundamentals");
  const s = findStock(symbol),
    m = metrics(s);
  const watched = w.watch.includes(s[0]);
  return (
    <>
      <div className="row wrap">
        <SymbolLink stock={s} />
        <button className="outline" onClick={() => w.toggle(s[0])}>
          <Star />
          {watched ? "Remove from watchlist" : "Add to watchlist"}
        </button>
      </div>
      <div className={"dashboard " + (full ? "expanded" : "")}>
        <Chart stock={s} expanded={full} toggle={() => setFull(!full)} />
        <section className="card block stack">
          <h2>{m.sector}</h2>
          {Object.entries({
            "P/E ratio": m.pe || "—",
            "Dividend yield": m.yieldPct + "%",
            "UIN settlement": m.ratio + "%",
            "20-session average": m.avg.toFixed(1) + "%",
          }).map(([k, v]) => (
            <div className="row line" key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
          <a className="link" href={"#settlements/" + s[0]}>
            Settlement history <ArrowRight />
          </a>
          <a className="link" href={"#predictions/" + s[0]}>
            Predictions <ArrowRight />
          </a>
          <a className="link" href="#academy/basics/1">
            Price & volume lesson <ArrowRight />
          </a>
        </section>
      </div>
      <section className="card block stack">
        <Tabs
          items={["Fundamentals", "Comparison", "Announcements"]}
          value={tab}
          onChange={setTab}
        />
        {tab === "Fundamentals" ? (
          <>
            <h2>Financial snapshot</h2>
            <p>
              Based on the sample price of Rs. {s[2]}, estimated trailing
              earnings per share are{" "}
              {m.pe ? "Rs. " + (+s[2] / m.pe).toFixed(2) : "unavailable"}. The
              indicated annual dividend is Rs.{" "}
              {((+s[2] * m.yieldPct) / 100).toFixed(2)} per share.
            </p>
          </>
        ) : tab === "Comparison" ? (
          <>
            {stocks
              .filter(
                (t) =>
                  metrics(t).sector === m.sector ||
                  t === stocks[0] ||
                  t === stocks[2],
              )
              .map((t) => (
                <div className="row" key={t[0]}>
                  <SymbolLink stock={t} />
                  <Change value={t[3]} />
                </div>
              ))}
          </>
        ) : (
          <>
            {w.research
              .filter((a) => a.symbol === s[0])
              .map((a) => (
                <a key={a.id} className="link" href={"#research/" + a.id}>
                  {a.title}
                </a>
              ))}
            {!w.research.some((a) => a.symbol === s[0]) && (
              <p>No sample notices for {s[0]}.</p>
            )}
          </>
        )}
      </section>
    </>
  );
}
