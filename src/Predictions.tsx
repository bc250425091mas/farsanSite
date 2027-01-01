import { useRef, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  ChartColumn,
  Check,
  Crosshair,
  History,
  Layers,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { formatted as fmt } from "./data";
import { findStock, useLocal, type Workspace } from "./model";
import { Logo } from "./Panels";
import { SymbolLink, Tabs } from "./Markets";
import {
  asOf,
  dateLabel,
  entryPrice,
  exitPrice,
  hitCount,
  horizons,
  ideaLink,
  manageLink,
  openIdea,
  performance,
  returnPct,
  status,
  type Idea,
} from "./predictionData";
import "./predictions.css";

function Change({ value }: { value?: number }) {
  if (value === undefined) return <>—</>;
  return (
    <span className={value > 0 ? "positive" : value < 0 ? "negative" : ""}>
      {value > 0 ? "+" : ""}
      {fmt(value)}%
    </span>
  );
}
function rate(n: number, d: number) {
  return d ? fmt((100 * n) / d, 1) + "%" : "—";
}
export function Status({ idea }: { idea: Idea }) {
  const state = status(idea);
  return (
    <span className="pd-state" data-state={state}>
      {state === "Active" && hitCount(idea) > 0
        ? "T" + hitCount(idea) + " hit"
        : state}
    </span>
  );
}
type Stats = ReturnType<typeof performance>;
function Summary({ stats, history }: { stats: Stats; history: boolean }) {
  const { active, waiting, closed, scored, hits, mean, wins, losses } = stats;
  const n = scored.length;
  return (
    <section className="card pd-stats" aria-label="Prediction statistics">
      <div>
        <small>{history ? "Closed" : "Active"}</small>
        <strong>{history ? closed.length : active}</strong>
        <small>
          {history
            ? closed.length - n + " unscored"
            : waiting + " awaiting entry"}
        </small>
      </div>
      <div>
        <small>{history ? "Scored" : "Closed"}</small>
        <strong>{history ? n : closed.length}</strong>
        <small>{history ? "With exit prices" : n + " scored"}</small>
      </div>
      <div>
        <small>Target accuracy</small>
        <strong>{rate(hits, n)}</strong>
        <small>
          {hits} of {n} reached T1
        </small>
        <i
          aria-hidden="true"
          style={{
            background:
              "conic-gradient(var(--graph) " +
              (n ? (100 * hits) / n : 0) +
              "%,var(--line) 0)",
          }}
        />
      </div>
      <div>
        <small>Profitable exits</small>
        <strong>{rate(wins, n)}</strong>
        <small>
          {wins} up · {losses} down · {n - wins - losses} flat
        </small>
      </div>
      <div>
        <small>Avg. return</small>
        <strong>
          <Change value={mean} />
        </strong>
        <small>Per scored exit</small>
      </div>
    </section>
  );
}
export function LevelGuide({ idea: i }: { idea: Idea }) {
  const entry = entryPrice(i),
    stop = +i.stop,
    hits = hitCount(i),
    exit = exitPrice(i);
  const last = Number(findStock(i.symbol)[2]);
  const marker = exit ?? last;
  const low = Math.min(stop, marker),
    high = Math.max(marker, i.targets.at(-1)!);
  const x = (n: number) => ((n - low) * 100) / (high - low) + "%";
  const levels = [stop, entry, ...i.targets];
  return (
    <div className="pd-levels">
      <div className="row wrap">
        <span>
          {exit !== undefined ? "Exit" : "Last price"} <b>{fmt(marker)}</b>
        </span>
        {exit !== undefined ? (
          <b>
            <Change value={returnPct(i)} />
          </b>
        ) : (
          <span>
            T1 reward / risk{" "}
            <b>{fmt((i.targets[0] - entry) / (entry - stop))}×</b>
          </span>
        )}
      </div>
      <div
        className="pd-track"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(to right,var(--red) " +
            x(entry) +
            ",var(--green) " +
            x(entry) +
            ")",
        }}
      >
        {levels.map((n, k) => (
          <i key={k} style={{ left: x(n) }} />
        ))}
        <b style={{ left: x(marker) }} />
      </div>
      <div className="pd-level-values">
        {levels.map((n, k) => (
          <div key={k}>
            <small>
              {k === 0 ? "Stop" : k === 1 ? "Entry" : "T" + (k - 1)}
              {k > 1 && k - 1 <= hits && <Check aria-label="reached" />}
            </small>
            <b className={k === 0 ? "negative" : k > 1 ? "positive" : ""}>
              {k === 1 ? i.entry : fmt(n)}
            </b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Timeline({ idea: i }: { idea: Idea }) {
  return (
    <div className="pd-timeline">
      <h3>
        <History aria-hidden="true" />
        Update history
      </h3>
      <ol>
        {i.updates
          .map((u, k) => (
            <li key={k}>
              <div className="row wrap">
                <b>
                  {u.action}
                  {u.price !== undefined ? " · " + fmt(u.price) : ""}
                </b>
                <small>{dateLabel(u.date)}</small>
              </div>
              <p>{u.note}</p>
            </li>
          ))
          .reverse()}
        <li>
          <div className="row wrap">
            <b>
              {i.pending
                ? "Published · awaiting entry"
                : "Published by Farsan PSX"}
            </b>
            <small>{dateLabel(i.published)}</small>
          </div>
        </li>
      </ol>
    </div>
  );
}

function Detail({
  idea: i,
  saved,
  toggle,
}: {
  idea: Idea;
  saved: boolean;
  toggle: () => void;
}) {
  return (
    <article className="card pd-detail" aria-label={i.symbol + " prediction"}>
      <div className="row wrap">
        <SymbolLink stock={findStock(i.symbol)} />
        <button
          className="outline"
          aria-label={
            saved ? "Following " + i.symbol + " · Unfollow" : undefined
          }
          aria-pressed={saved}
          onClick={toggle}
        >
          <Bookmark fill={saved ? "currentColor" : "none"} />
          {saved ? "Following" : "Follow"}
        </button>
      </div>
      <div className="flex wrap">
        <Status idea={i} />
        <small>
          {i.period} · {dateLabel(i.published)}
        </small>
      </div>
      <LevelGuide idea={i} />
      <div>
        <h3>Owner’s rationale</h3>
        <p>{i.reason}</p>
      </div>
      <Timeline idea={i} />
      <div className="row wrap pd-detail-nav">
        <a className="link" href={"#settlements/" + i.symbol}>
          <Layers aria-hidden="true" />
          Settlement history
        </a>
        <a className="link" href={manageLink(i)}>
          <ShieldCheck aria-hidden="true" />
          Owner Studio
        </a>
      </div>
    </article>
  );
}
function PredictionList({
  ideas,
  symbol,
  selectedId,
}: {
  ideas: Idea[];
  symbol: string;
  selectedId: string;
}) {
  const [following, follow] = useLocal<string[]>("following", []);
  const [view, change] = useState("All");
  const [filter, filterBy] = useState(
    symbol === "all" ||
      (selectedId &&
        ideas.some((i) => i.id === selectedId && i.symbol !== symbol))
      ? ""
      : symbol,
  );
  const detail = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLElement>(null);
  const shown = ideas.filter(
    (i) =>
      (!filter || i.symbol === filter) &&
      (view === "All" ||
        (view === "Following"
          ? following.includes(i.id)
          : view === "Closed"
            ? !openIdea(i)
            : view === "Active"
              ? status(i) === "Active"
              : status(i) === "Awaiting entry")),
  );
  const selected = shown.find((i) => i.id === selectedId) ?? shown[0];
  const saved = selected && following.includes(selected.id);
  function focusDetail() {
    if (matchMedia("(max-width: 1023px)").matches) {
      detail.current?.focus({ preventScroll: true });
      detail.current?.scrollIntoView({ block: "start" });
    }
  }
  return (
    <div className="pd-board">
      <section
        className="card pd-list"
        aria-label="Prediction list"
        ref={list}
        tabIndex={-1}
      >
        <div className="row wrap pd-filters">
          <Tabs
            items={[
              "All",
              "Active",
              "Closed",
              "Following",
              ...(ideas.some((i) => status(i) === "Awaiting entry")
                ? ["Waiting"]
                : []),
            ]}
            value={view}
            onChange={change}
          />
          <select
            name="prediction-symbol"
            aria-label="Filter by symbol"
            value={filter}
            onChange={(e) => filterBy(e.target.value)}
          >
            <option value="">All symbols</option>
            {[...new Set(ideas.map((i) => i.symbol))].sort().map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        {!shown.length ? (
          <div className="pd-empty">
            <p>No matching predictions.</p>
            <button
              className="link"
              onClick={() => {
                filterBy("");
                change("All");
              }}
            >
              See all predictions
            </button>
          </div>
        ) : (
          <div
            className="scroll-table"
            tabIndex={0}
            role="region"
            aria-label="Scrollable predictions"
          >
            <table aria-label="Prediction levels">
              <thead>
                <tr>
                  {[
                    "Symbol",
                    "Status",
                    "Entry",
                    "Stop",
                    "T1",
                    "T2",
                    "T3",
                    "Last / Exit",
                    "Return",
                  ].map((col) => (
                    <th key={col} scope="col">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((i) => {
                  const exit = exitPrice(i),
                    hits = hitCount(i);
                  return (
                    <tr
                      key={i.id}
                      className={i === selected ? "pd-selected" : ""}
                    >
                      <td>
                        <a
                          href={
                            "#predictions/" + (symbol || "all") + "/" + i.id
                          }
                          aria-current={i === selected ? "true" : undefined}
                          onClick={focusDetail}
                        >
                          <Logo ticker={i.symbol} />
                          <span>
                            <b>{i.symbol}</b>
                            {following.includes(i.id) && (
                              <Bookmark
                                aria-label="Followed"
                                fill="currentColor"
                              />
                            )}
                            <small>{dateLabel(i.published).slice(0, -5)}</small>
                          </span>
                        </a>
                      </td>
                      <td>
                        <Status idea={i} />
                      </td>
                      <td>{i.entry}</td>
                      <td className="negative">{i.stop}</td>
                      {[0, 1, 2].map((k) => (
                        <td key={k} className={k < hits ? "positive" : ""}>
                          {k < hits && <Check aria-label="reached" />}
                          {i.targets[k] !== undefined ? fmt(i.targets[k]) : "—"}
                        </td>
                      ))}
                      <td>
                        {exit !== undefined
                          ? fmt(exit)
                          : openIdea(i)
                            ? findStock(i.symbol)[2]
                            : "—"}
                      </td>
                      <td>
                        <Change value={returnPct(i)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="row wrap pd-caption">
          <span aria-live="polite">{shown.length} predictions · PKR</span>
          <span>
            <Check aria-hidden="true" />
            Target reached · Returns on exit only
          </span>
        </div>
      </section>
      {selected && (
        <div className="pd-side" ref={detail} tabIndex={-1}>
          <Detail
            key={selected.id}
            idea={selected}
            saved={saved}
            toggle={() =>
              follow(
                saved
                  ? following.filter((id) => id !== selected.id)
                  : [...following, selected.id],
              )
            }
          />
          <button
            className="link pd-back"
            onClick={() => list.current?.focus()}
          >
            Back to predictions
          </button>
        </div>
      )}
    </div>
  );
}

function Analytics({ stats }: { stats: Stats }) {
  const { closed, scored } = stats;
  const scale = Math.max(1, ...scored.map((i) => Math.abs(returnPct(i)!)));
  const monthly = [
    ...new Set(scored.map((i) => i.updates.at(-1)!.date.slice(0, 7))),
  ];
  return (
    <div className="pd-board">
      <section className="card pd-list">
        <div className="row wrap section-title">
          <h2>
            <ChartColumn />
            Closed predictions
          </h2>
          <small>By exit date · PKR</small>
        </div>
        {!closed.length ? (
          <p className="pd-empty">No predictions closed in this period.</p>
        ) : (
          <div
            className="scroll-table"
            tabIndex={0}
            role="region"
            aria-label="Scrollable outcomes"
          >
            <table aria-label="Closed outcomes">
              <thead>
                <tr>
                  {[
                    "Symbol",
                    "Closed",
                    "Outcome",
                    "Entry",
                    "Exit",
                    "Targets hit",
                    "Return",
                  ].map((c) => (
                    <th scope="col" key={c}>
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {closed.map((i) => {
                  const n = returnPct(i),
                    price = exitPrice(i);
                  return (
                    <tr key={i.id}>
                      <td>
                        <a href={ideaLink(i)}>
                          <Logo ticker={i.symbol} />
                          {i.symbol}
                          <ArrowUpRight aria-hidden="true" />
                        </a>
                      </td>
                      <td>{dateLabel(i.updates.at(-1)!.date)}</td>
                      <td>
                        <Status idea={i} />
                      </td>
                      <td>{fmt(entryPrice(i))}</td>
                      <td>{price !== undefined ? fmt(price) : "—"}</td>
                      <td>
                        {hitCount(i)} / {i.targets.length}
                      </td>
                      <td>
                        <div className="pd-result">
                          <div aria-hidden="true">
                            {n !== undefined && (
                              <i
                                className={n >= 0 ? "positive" : "negative"}
                                style={{
                                  width: (50 * Math.abs(n)) / scale + "%",
                                }}
                              />
                            )}
                          </div>
                          <b>
                            <Change value={n} />
                          </b>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="pd-side">
        <section className="card pd-targets">
          <h2>
            <Crosshair />
            Target hit rates
          </h2>
          {[1, 2, 3].map((k) => {
            const eligible = scored.filter((i) => i.targets.length >= k);
            const hits = eligible.filter((i) => hitCount(i) >= k).length;
            return (
              <div key={k}>
                <div className="row">
                  <b>Target {k}</b>
                  <small>
                    {hits} of {eligible.length}
                  </small>
                  <strong>{rate(hits, eligible.length)}</strong>
                </div>
                <progress
                  aria-label={"Target " + k + " hits"}
                  max={eligible.length || 1}
                  value={hits}
                />
              </div>
            );
          })}
        </section>
        <section className="card">
          <div className="section-title row">
            <h2>
              <History />
              Monthly results
            </h2>
          </div>
          {monthly.length ? (
            <table aria-label="Monthly performance">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Scored</th>
                  <th>T1 hit</th>
                  <th>Avg. return</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map((month) => {
                  const m = performance(
                    scored.filter((i) =>
                      i.updates.at(-1)!.date.startsWith(month),
                    ),
                  );
                  return (
                    <tr key={month}>
                      <td>{dateLabel(month + "-01").slice(2)}</td>
                      <td>{m.scored.length}</td>
                      <td>{rate(m.hits, m.scored.length)}</td>
                      <td>
                        <Change value={m.mean} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="pd-empty">No scored exits for this filter.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export function PredictionsPage({
  w,
  symbol,
  selectedId,
}: {
  w: Workspace;
  symbol: string;
  selectedId: string;
}) {
  const history = symbol === "performance";
  const [days, setDays] = useState(0);
  const [horizon, setHorizon] = useState("");
  const stats = performance(
    history
      ? w.ideas.filter((i) => {
          const last = i.updates.at(-1);
          return (
            !openIdea(i) &&
            last &&
            (!horizon || i.period === horizon) &&
            (!days ||
              Date.parse(asOf) - Date.parse(last.date) < days * 86400000)
          );
        })
      : w.ideas,
  );
  return (
    <div className="pd">
      <div className="row wrap pd-heading">
        <div className="flex">
          <h1>{history ? "Performance" : "Predictions"}</h1>
          <small className="demo">Demo data</small>
        </div>
        <div className="flex wrap">
          <a
            className="outline"
            href={history ? "#predictions" : "#predictions/performance"}
          >
            {history ? (
              <>
                <Crosshair />
                Predictions
              </>
            ) : (
              <>
                <ChartColumn />
                Performance
              </>
            )}
          </a>
          <a className="solid flex" href="#studio/prediction">
            <Plus />
            New prediction
          </a>
        </div>
      </div>
      {history && (
        <div className="row wrap pd-history-filters">
          <Tabs
            items={["All time", "30 days", "90 days"]}
            value={days ? days + " days" : "All time"}
            onChange={(v) => setDays(parseInt(v) || 0)}
          />
          <select
            name="horizon"
            aria-label="Time horizon"
            value={horizon}
            onChange={(e) => setHorizon(e.target.value)}
          >
            <option value="">All horizons</option>
            {horizons.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </div>
      )}
      <Summary stats={stats} history={history} />
      {history ? (
        <Analytics stats={stats} />
      ) : (
        <PredictionList
          ideas={w.ideas}
          symbol={symbol}
          selectedId={selectedId}
        />
      )}
      <details className="pd-method">
        <summary>How accuracy and returns are calculated</summary>
        <p>
          Target accuracy counts scored predictions that reached at least T1,
          even if they later stopped out. Each target’s hit rate uses only
          scored predictions that listed that target. A profitable exit closes
          above entry. The prediction list filters do not affect overall
          statistics.
        </p>
        <p>
          Each scored prediction has one recorded exit price. Return is the
          percentage change from entry to exit, using the midpoint of any entry
          zone. Average return gives each exit equal weight. The record excludes
          active, waiting, expired, withdrawn and ambiguous predictions from
          scoring. No fees, slippage, dividends or partial sales are included.
        </p>
      </details>
      <small className="pd-note">
        Illustrative PSX data through {dateLabel(asOf)}. Owner updates are
        recorded manually in this browser. Returns are hypothetical.
      </small>
    </div>
  );
}
