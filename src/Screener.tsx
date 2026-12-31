import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  Coins,
  Download,
  Layers,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { formatted as fmt, stocks, sectorsShown } from "./data";
import { type Workspace } from "./model";
import { prices } from "./stockData";
import { Logo, Change } from "./Panels";
import {
  columns,
  views,
  defaults,
  problem,
  matches,
  numeric,
  presets,
  useScreens,
  chips,
  type Screen,
  type Filters,
  type Key,
  type Bound,
  type Result,
  type Saved,
} from "./screening";
import "./screener.css";

const icons = [Layers, Coins, Wallet, TrendingUp, ChartNoAxesCombined];
type Modify = (key: keyof Filters, value: string | boolean) => void;
function FilterFields({ f, set }: { f: Filters; set: Modify }) {
  function field(k: Bound) {
    const signed = ["delta", "change", "roe"].includes(k);
    return (
      <label>
        {numeric[k][0]}
        <input
          name={k}
          type="number"
          inputMode={signed ? "text" : "decimal"}
          step="any"
          min={signed ? undefined : 0}
          max={["min", "rsiLow", "rsiHigh"].includes(k) ? 100 : undefined}
          placeholder="Any"
          value={f[k] ?? ""}
          onChange={(e) => set(k, e.target.value)}
        />
      </label>
    );
  }
  function options(
    k: "trend" | "macd" | "sector",
    placeholder: string,
    values: string[],
  ) {
    return (
      <select
        aria-label={
          k === "sector"
            ? "Sector"
            : k === "trend"
              ? "Moving average"
              : "MACD signal"
        }
        name={k}
        value={f[k] ?? ""}
        onChange={(e) => set(k, e.target.value)}
      >
        <option value="">{placeholder}</option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    );
  }
  return (
    <>
      <details open>
        <summary>
          Market <ChevronDown />
        </summary>
        <div className="sf-fields">
          {options("sector", "All sectors", sectorsShown)}
          {field("low")}
          {field("high")}
          {field("volume")}
          {field("change")}
          <label className="sf-check">
            <input
              type="checkbox"
              checked={!!f.shariah}
              onChange={(e) => set("shariah", e.target.checked)}
            />
            Shariah only
          </label>
          <label className="sf-check">
            <input
              type="checkbox"
              checked={!!f.watch}
              onChange={(e) => set("watch", e.target.checked)}
            />
            Watchlist
          </label>
        </div>
      </details>
      <details open>
        <summary>
          Fundamentals <ChevronDown />
        </summary>
        <div className="sf-fields">
          {field("pe")}
          {field("yieldPct")}
          {field("roe")}
          {field("cap")}
        </div>
      </details>
      <details open>
        <summary>
          Settlements <ChevronDown />
        </summary>
        <div className="sf-fields">
          {field("min")}
          {field("delta")}
        </div>
      </details>
      <details open>
        <summary>
          Technicals <ChevronDown />
        </summary>
        <div className="sf-fields">
          {field("rsiLow")}
          {field("rsiHigh")}
          {options("trend", "Any moving average", [
            "Above MA 20",
            "Below MA 20",
            "Above MA 50",
            "Below MA 50",
          ])}
          {options("macd", "Any MACD signal", [
            "MACD above signal",
            "MACD below signal",
          ])}
        </div>
      </details>
    </>
  );
}

function Trend({ r }: { r: Result }) {
  const values = prices(r.stock)
    .daily.slice(-21)
    .map((b) => b.close);
  const min = Math.min(...values),
    range = Math.max(...values) - min || 1;
  return (
    <svg
      aria-hidden
      className={r.month >= 0 ? "positive" : "negative"}
      width="60"
      height="24"
      viewBox="0 0 60 24"
    >
      <polyline
        points={values
          .map((v, i) => i * 3 + "," + (21 - ((v - min) * 18) / range))
          .join(" ")}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
function cell(r: Result, k: Key, w: Workspace) {
  switch (k) {
    case "symbol":
      return (
        <div className="flex sf-symbol">
          <button
            className="icon"
            aria-label={"Watch " + r.symbol}
            aria-pressed={w.watch.includes(r.symbol)}
            onClick={() => w.toggle(r.symbol)}
          >
            <Star />
          </button>
          <a className="flex" href={"#stock/" + r.symbol}>
            <Logo ticker={r.symbol} />
            <span>
              <b>{r.symbol}</b>
              <small>{r.sector}</small>
            </span>
          </a>
        </div>
      );
    case "sector":
      return r.sector;
    case "change":
      return <Change value={r.change} />;
    case "month":
      return (
        <span className="sf-trend">
          <Trend r={r} />
          <Change value={r.month} />
        </span>
      );
    case "yieldPct":
    case "roe":
    case "avg":
      return fmt(r[k]) + "%";
    case "min":
      return (
        <a
          className="textlink sf-ratio"
          aria-label={r.symbol + " settlement " + r.min + "%"}
          href={"#settlements/" + r.symbol}
        >
          {r.min}%
        </a>
      );
    case "delta":
      return (
        <span
          className={r.delta < 0 ? "negative" : r.delta > 0 ? "positive" : ""}
        >
          {r.delta > 0 ? "+" : ""}
          {fmt(r.delta)}
        </span>
      );
    case "pe":
      return r.pe ? fmt(r.pe) : "—";
    case "rsi":
      return (
        <span className="sf-rsi">
          {fmt(r.rsi)}
          <i>
            <span style={{ width: r.rsi + "%" }} />
          </i>
        </span>
      );
    default:
      return fmt(r[k]);
  }
}
function csvLink(rows: Result[], keys: Key[]) {
  const headers: Record<string, string> = {
    symbol: "Symbol",
    price: "Price (PKR)",
    min: "UIN %",
    avg: "Prior 20 average %",
    yieldPct: "Yield %",
    roe: "ROE %",
    cap: "Cap (PKR B)",
  };
  const fields: Key[] = [
    "symbol",
    "sector",
    ...keys.filter((k) => k !== "symbol"),
  ];
  const csv = [
    [
      "Market date",
      "Settlement date",
      ...fields.map((k) => headers[k] ?? columns[k]),
    ],
    ...rows.map((r) => [
      "2025-06-18",
      "2025-06-17",
      ...fields.map((k) => (k === "pe" && !r.pe ? "" : r[k])),
    ]),
  ]
    .map((row) => row.join(","))
    .join("\r\n");
  return "data:text/csv;charset=utf-8," + encodeURIComponent(csv);
}

export function Screener({ w, id }: { w: Workspace; id: string }) {
  const [saved, save] = useScreens();
  const initial =
    saved.find((s) => s.id === id) ??
    (saved.length === 1 && saved[0].id === "original" ? saved[0] : undefined);
  const [screen, update] = useState<Screen>(
    () => history.state?.screener ?? initial ?? defaults,
  );
  const [selected, select] = useState<string>(
    () => history.state?.selected ?? initial?.id ?? "",
  );
  const current = saved.find((s) => s.id === selected);
  const [open, show] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [action, setAction] = useState<"save" | "delete">("save");
  const [name, rename] = useState("");
  const [status, notify] = useState("");
  const [error, setError] = useState("");
  const { filters: f, view, sort, descending, map } = screen;
  const keys = views[view];
  const active = chips(f);
  const rows = matches(screen, w.watch);
  const invalid = problem(f);
  const isSaved =
    current &&
    JSON.stringify(current.filters) === JSON.stringify(f) &&
    current.view === view &&
    current.sort === sort &&
    current.descending === descending &&
    current.map === map;
  useEffect(() => {
    history.replaceState({ ...history.state, screener: screen, selected }, "");
  }, [screen, selected]);
  function change(next: Partial<Screen>) {
    notify("");
    update({ ...screen, ...next });
  }
  function set(k: keyof Filters, v: string | boolean) {
    const filters = { ...f, [k]: v };
    if (!v) delete filters[k];
    change({ filters });
  }
  function load(s: Saved | undefined) {
    select(s?.id ?? "");
    update(s ?? defaults);
    notify("");
    show(false);
  }
  function order(k: Key) {
    change({ sort: k, descending: k === sort ? !descending : k !== "symbol" });
  }
  function dialog(mode: "save" | "delete") {
    setAction(mode);
    setError("");
    rename(current?.name ?? "");
    modal.current?.showModal();
    modal.current?.querySelector("input")?.select();
  }
  function submit() {
    if (action === "delete") {
      save(saved.filter((s) => s.id !== selected));
      select("");
      notify("Saved screen removed.");
    } else {
      const title = name.trim();
      if (!title) {
        setError("Enter a screen name.");
        return;
      }
      const previous = current?.name === title ? current : undefined;
      if (
        saved.some(
          (s) =>
            s.id !== previous?.id &&
            s.name.toLowerCase() === title.toLowerCase(),
        )
      ) {
        setError(
          "Choose a different name or open the saved screen to update it.",
        );
        return;
      }
      const item: Saved = {
        ...screen,
        name: title,
        id: previous?.id ?? Date.now().toString(36),
      };
      save([item, ...saved.filter((s) => s.id !== item.id)]);
      select(item.id);
      notify("Saved to My Dashboard.");
    }
    modal.current?.close();
  }
  return (
    <div className="sf">
      <div className="row wrap sf-title">
        <div className="flex">
          <h1>Stock Screener</h1>
          <small className="demo">Demo data</small>
        </div>
        <div className="flex sf-actions">
          <select
            aria-label="Saved screens"
            value={current?.id ?? ""}
            onChange={(e) => load(saved.find((s) => s.id === e.target.value))}
          >
            <option value="">
              {saved.length
                ? "Saved screens (" + saved.length + ")"
                : "Saved screens"}
            </option>
            {saved.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {current && (
            <button
              className="icon"
              aria-label="Delete saved screen"
              onClick={() => dialog("delete")}
            >
              <Trash2 />
            </button>
          )}
          <button
            className="solid flex"
            disabled={!!invalid}
            onClick={() => dialog("save")}
          >
            {isSaved ? <Check /> : <Bookmark />}
            {isSaved ? "Saved" : "Save filters"}
          </button>
        </div>
      </div>
      <div className="sf-presets" role="group" aria-label="Quick screens">
        <button aria-pressed={!active.length} onClick={() => load(undefined)}>
          <LayoutGrid />
          All stocks
        </button>
        {presets.map(({ label, filters, sort, view }, i) => {
          const Icon = icons[i];
          return (
            <button
              key={label}
              aria-pressed={JSON.stringify(f) === JSON.stringify(filters)}
              title={chips(filters)
                .map((c) => c.value)
                .join(", ")}
              onClick={() => {
                select("");
                change({
                  filters,
                  view,
                  sort,
                  descending: sort !== "pe",
                  map: false,
                });
              }}
            >
              <Icon />
              {label}
            </button>
          );
        })}
      </div>
      {status && (
        <div className="sf-status flex" role="status">
          <Check />
          {status}
          <a href="#dashboard" className="textlink">
            My Dashboard
          </a>
        </div>
      )}
      <div className="sf-layout">
        <button
          ref={toggle}
          className="sf-toggle outline"
          aria-expanded={open}
          aria-controls="sf-controls"
          onClick={() => show(!open)}
        >
          <SlidersHorizontal />
          {open ? "Hide filters" : "Filters"}
          {active.length ? " (" + active.length + ")" : ""}
          <b>{rows.length} stocks</b>
          <ChevronDown />
        </button>
        <section
          id="sf-controls"
          className={"card sf-panel" + (open ? " sf-open" : "")}
        >
          <div className="row sf-heading">
            <h2>
              <SlidersHorizontal />
              Filters
            </h2>
            <button className="link" onClick={() => change({ filters: {} })}>
              <RotateCcw /> Reset
            </button>
          </div>
          <FilterFields f={f} set={set} />
          <div className="sf-apply">
            {invalid && (
              <span className="negative" role="alert">
                {invalid}
              </span>
            )}
            <button
              className="solid"
              onClick={() => {
                show(false);
                toggle.current?.focus({ preventScroll: true });
                toggle.current?.scrollIntoView({ block: "start" });
              }}
            >
              Show {rows.length} stocks
            </button>
          </div>
        </section>
        <section className="card sf-output">
          <div className="row wrap sf-heading">
            <h2 aria-live="polite">
              Matches{" "}
              <span>
                {rows.length} / {stocks.length}
              </span>
            </h2>
            <div className="flex sf-tools">
              <div className="sf-search">
                <Search />
                <input
                  type="search"
                  maxLength={50}
                  name="query"
                  placeholder="Symbol or company…"
                  aria-label="Search securities"
                  value={f.query ?? ""}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(e) => set("query", e.target.value)}
                />
              </div>
              <div className="flex sf-mode">
                <button
                  className="icon"
                  aria-label="List"
                  aria-pressed={!map}
                  onClick={() => change({ map: false })}
                >
                  <List />
                </button>
                <button
                  className="icon"
                  aria-label="Heatmap"
                  aria-pressed={map}
                  onClick={() => change({ map: true })}
                >
                  <LayoutGrid />
                </button>
              </div>
              {rows.length > 0 && (
                <a
                  className="outline sf-export"
                  aria-label="Export CSV"
                  download={"psx-" + view.toLowerCase() + "-2025-06-18.csv"}
                  href={csvLink(rows, keys)}
                >
                  <Download />
                  <span>Export CSV</span>
                </a>
              )}
            </div>
          </div>
          {!!active.length && (
            <div className="sf-tags flex wrap">
              {active.map((c) => (
                <button
                  key={c.key}
                  aria-label={"Remove " + c.value}
                  onClick={() => set(c.key, "")}
                >
                  <span>{c.value}</span>
                  <X />
                </button>
              ))}
              <button className="link" onClick={() => change({ filters: {} })}>
                Clear all
              </button>
            </div>
          )}
          <div className="sf-views" role="group" aria-label="Result columns">
            {Object.keys(views).map((v) => (
              <button
                key={v}
                aria-pressed={v === view}
                onClick={() =>
                  change({
                    view: v,
                    map: false,
                    ...(views[v].includes(sort)
                      ? {}
                      : { sort: views[v][2], descending: true }),
                  })
                }
              >
                {v}
              </button>
            ))}
          </div>
          {!rows.length ? (
            <div className="sf-empty" role="status">
              <Search />
              <h2>{invalid || "No matching stocks"}</h2>
              <p>Remove a filter or widen your range to see more stocks.</p>
              <button
                className="outline"
                onClick={() => change({ filters: {} })}
              >
                Clear filters
              </button>
            </div>
          ) : map ? (
            <div className="tiles sf-map">
              {rows.map((r) => (
                <a
                  key={r.symbol}
                  href={"#stock/" + r.symbol}
                  style={{
                    background:
                      "color-mix(in srgb,var(--" +
                      (r.change > 0 ? "green" : "red") +
                      ") " +
                      (10 + Math.abs(r.change) * 6) +
                      "%,var(--card))",
                  }}
                >
                  <small>{r.sector}</small>
                  <b>{r.symbol}</b>
                  <div className="row">
                    {r.stock[2]}
                    <Change value={r.change} />
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="scroll-table" tabIndex={0}>
              <table aria-label={view + " results"}>
                <thead>
                  <tr>
                    {keys.map((k) => (
                      <th
                        key={k}
                        aria-sort={
                          sort !== k
                            ? "none"
                            : descending
                              ? "descending"
                              : "ascending"
                        }
                      >
                        <button onClick={() => order(k)}>
                          {columns[k]}
                          {k !== sort ? (
                            <ArrowUpDown />
                          ) : descending ? (
                            <ArrowDown />
                          ) : (
                            <ArrowUp />
                          )}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.symbol}>
                      {keys.map((k) => (
                        <td key={k}>{cell(r, k, w)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="sf-foot row wrap">
            <small>Prices in PKR · 18 Jun 2025</small>
            <small>UIN settlement · 17 Jun 2025</small>
          </div>
        </section>
      </div>
      <small>
        Illustrative prices and Shariah classifications. Δ pp measures UIN
        settlement against the prior 20-session average. Moving averages use
        daily closes.
      </small>
      <dialog
        className="modal"
        ref={modal}
        aria-labelledby="save-title"
        onClose={() => setError("")}
      >
        <form
          className="modal-body stack"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="row">
            <h2 id="save-title">
              {action === "save" ? "Save screen" : "Delete saved screen?"}
            </h2>
            <button
              type="button"
              className="icon"
              aria-label="Close"
              onClick={() => modal.current?.close()}
            >
              <X />
            </button>
          </div>
          {action === "save" ? (
            <>
              <label>
                Screen name
                <input
                  name="screenName"
                  required
                  maxLength={40}
                  value={name}
                  autoComplete="off"
                  placeholder="e.g. High yield banks"
                  onChange={(e) => {
                    rename(e.target.value);
                    setError("");
                  }}
                />
              </label>
              <small>
                {rows.length} matches · {view} · Saved in this browser
              </small>
              {error && (
                <span role="alert" className="negative">
                  {error}
                </span>
              )}
            </>
          ) : (
            <p>
              Remove “{current?.name}” from My Dashboard? Your current filters
              will stay on screen.
            </p>
          )}
          <div className="flex">
            <button
              type="button"
              className="outline"
              onClick={() => modal.current?.close()}
            >
              Cancel
            </button>
            <button className="solid">
              {action === "delete"
                ? "Delete screen"
                : current?.name === name.trim()
                  ? "Update screen"
                  : "Save screen"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
