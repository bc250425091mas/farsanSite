import {
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  BriefcaseBusiness,
  Crosshair,
  X,
} from "lucide-react";
import { findStock, useLocal, type Workspace } from "./model";
import { stocks, formatted, type Stock } from "./data";
import { Watchlist, Logo } from "./Panels";
import { Stats } from "./Markets";

const holdings = [
  ["HUBC", 120, 138],
  ["OGDC", 100, 227],
  ["PPL", 80, 186],
] as const;
const portfolio = holdings.map(([ticker, units, cost]) => {
  const s = findStock(ticker);
  return {
    ticker,
    cost,
    units,
    value: units * Number(s[2]),
    profit: units * (Number(s[2]) - cost),
  };
});
function Alerts() {
  const [alerts, set] = useLocal<
    { symbol: string; direction: string; price: string }[]
  >("alerts", []);
  return (
    <section className="card block stack">
      <h2>
        <Bell />
        Price alerts
      </h2>
      <form
        className="alerts"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const { symbol, direction, price } = Object.fromEntries(
            form,
          ) as Record<string, string>;
          set([{ symbol, direction, price }, ...alerts]);
          e.currentTarget.reset();
        }}
      >
        <select aria-label="Alert symbol" name="symbol">
          {stocks.map((s) => (
            <option key={s[0]}>{s[0]}</option>
          ))}
        </select>
        <select aria-label="Alert direction" name="direction">
          <option>Above</option>
          <option>Below</option>
        </select>
        <input
          type="number"
          min=".01"
          step=".01"
          max="999999"
          name="price"
          placeholder="Rs."
          required
          aria-label="Alert price"
        />
        <button className="solid">Add alert</button>
      </form>
      {alerts.map((a, i) => (
        <div className="row" key={i}>
          <span>
            {a.symbol} · {a.direction} Rs. {a.price}
          </span>
          <button
            className="icon"
            aria-label={"Remove " + a.symbol + " alert"}
            onClick={() => set(alerts.filter((_, j) => j !== i))}
          >
            <X />
          </button>
        </div>
      ))}
      <small>Local preview only. No price monitoring or messages.</small>
    </section>
  );
}
export function Dashboard({
  w,
  detail,
  edit,
}: {
  w: Workspace;
  detail: (s: Stock) => void;
  edit: () => void;
}) {
  const [following] = useLocal<string[]>("following", []);
  const [filter] = useLocal<Record<string, number | string | boolean> | null>(
    "filter",
    null,
  );
  const ideas = w.ideas.filter((i) => following.includes(i.id));
  const [enrolled] = useLocal<string[]>("enrolled", []);
  const learning = w.library.filter(
    (c) =>
      enrolled.includes(c.id) ||
      c.lessons.some((_, i) => w.done.includes(c.id + "/" + i)),
  );
  const value = portfolio.reduce((sum, p) => sum + p.value, 0);
  const profit = portfolio.reduce((sum, p) => sum + p.profit, 0);
  return (
    <>
      <Stats
        items={[
          ["Sample portfolio", "Rs. " + formatted(value)],
          [
            "Unrealized P&L",
            <span className={profit >= 0 ? "positive" : "negative"}>
              {profit > 0 ? "+" : ""}
              {formatted(profit)}
            </span>,
          ],
          ["Saved stocks", w.watch.length],
          [
            "Membership",
            <a className="textlink" href="#membership">
              {w.pro ? "Pro" : "Free"} ↗
            </a>,
          ],
        ]}
      />
      <div className="personal">
        <div className="stack">
          <section className="card">
            <h2 className="section-title">
              <BriefcaseBusiness />
              My Portfolio
            </h2>
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    {["Stock", "Shares", "Avg. cost", "Value (Rs.)", "P&L"].map(
                      (t) => (
                        <th key={t}>{t}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {portfolio.map((p) => (
                    <tr key={p.ticker}>
                      <td>
                        <a className="symbol" href={"#stock/" + p.ticker}>
                          <Logo ticker={p.ticker} />
                          {p.ticker}
                        </a>
                      </td>
                      <td>{p.units}</td>
                      <td>{formatted(p.cost)}</td>
                      <td>{formatted(p.value)}</td>
                      <td className={p.profit >= 0 ? "positive" : "negative"}>
                        {p.profit >= 0 ? "+" : ""}
                        {formatted(p.profit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="card block stack">
            <div className="row wrap">
              <h2>
                <Crosshair />
                Followed predictions
              </h2>
              <a className="link" href="#predictions">
                Explore <ArrowRight />
              </a>
            </div>
            {!ideas.length && (
              <small>
                Follow a prediction to track its target and stop loss here.
              </small>
            )}
            {ideas.map((i) => (
              <a
                className="row line wrap"
                href={"#predictions/" + i.symbol}
                key={i.id}
              >
                <b>{i.symbol}</b>
                <span>Target {i.target}</span>
                <span>Stop {i.stop}</span>
                <span className="badge">{i.status}</span>
              </a>
            ))}
          </section>
          <Alerts />
          <section className="card block stack">
            <div className="row wrap">
              <h2>
                <BookOpen />
                My courses
              </h2>
              <a className="link" href="#academy">
                Academy <ArrowRight />
              </a>
            </div>
            {learning.length === 0 && (
              <small>Open a lesson to start tracking your progress.</small>
            )}
            {learning.map((c) => {
              const next = c.lessons.findIndex(
                (_, i) => !w.done.includes(c.id + "/" + i),
              );
              const count = c.lessons.filter((_, i) =>
                w.done.includes(c.id + "/" + i),
              ).length;
              return (
                <a
                  className="stack"
                  href={"#academy/" + c.id + "/" + Math.max(next, 0)}
                  key={c.id}
                >
                  <div className="row">
                    <b>{c.title}</b>
                    <small>
                      {count} / {c.lessons.length} lessons
                    </small>
                  </div>
                  <progress
                    aria-label={c.title}
                    value={count}
                    max={c.lessons.length}
                  />
                </a>
              );
            })}
          </section>
        </div>
        <div className="stack">
          <Watchlist watch={w.watch} stock={detail} edit={edit} />
          <section className="card block stack">
            <h2>
              <Bookmark />
              Saved screener
            </h2>
            {filter ? (
              <span>
                {[
                  filter.sector,
                  filter.min && "UIN ≥ " + filter.min + "%",
                  filter.pe && "P/E ≤ " + filter.pe,
                  filter.volume && "Volume ≥ " + filter.volume + "M",
                  filter.yieldPct && "Yield ≥ " + filter.yieldPct + "%",
                  filter.shariah && "Shariah",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            ) : (
              <small>Save a filter set in the screener to reuse it here.</small>
            )}
            <a className="link" href="#screener">
              Open screener <ArrowRight />
            </a>
          </section>
          <section className="card block stack">
            <h2>
              <Bell />
              Notifications
            </h2>
            <a className="link" href={"#predictions/" + w.ideas[0].symbol}>
              New prediction for {w.ideas[0].symbol} <ArrowRight />
            </a>
          </section>
        </div>
      </div>
    </>
  );
}
