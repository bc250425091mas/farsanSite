import { ideaLink, status, type Idea } from "./predictionData";
import { ArrowRight, ChevronRight, Plus, Star, Crosshair } from "lucide-react";
import { stocks, type Stock } from "./data";
import { Spark } from "./Chart";

const logos: Record<string, string[]> = {
  OGDC: ["#edf3ff", "#0050a2", "OGDCL"],
  PPL: ["#eaf7ef", "#087045", "PPL"],
  HBL: ["#008d8d", "white", "HBL"],
  SYS: ["#fff0ec", "#ec461c", "S"],
  MEBL: ["#642480", "white", "م"],
  LUCK: ["#edf5ff", "#1d4f92", "L"],
  KEL: ["#fff6df", "#f0830d", "KE"],
  WTL: ["#ebefff", "#4754b3", "W"],
  HUBC: ["#0b4380", "white", "HUB"],
  BOP: ["#f57822", "white", "BOP"],
  PSO: ["#09539f", "#c5ef49", "PSO"],
  FFC: ["#e9f6e1", "#007648", "FFC"],
};
export function Logo({ ticker }: { ticker: string }) {
  const [background, color, mark] = logos[ticker];
  return (
    <span
      aria-hidden
      className={"logo " + ticker}
      style={{ background, color }}
    >
      {ticker === "OGDC" ? (
        <svg viewBox="0 0 40 40" width="100%">
          <path fill="#0751a2" d="M20 2 Q14 13 8 18A14 14 0 1 0 32 18Z" />
          <path fill="#f34236" d="M20 6L9 20H31Z" />
          <path fill="#fff" d="M6 19H34V27H6Z" />
          <text fill="#08449a" x="7" y="25" fontSize="7">
            OGDCL
          </text>
        </svg>
      ) : ticker === "LUCK" ? (
        <svg viewBox="0 0 40 40" width="100%">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => (
            <ellipse
              key={deg}
              cx="20"
              cy="11"
              rx="3.7"
              ry="7"
              fill={
                [
                  "#e44246",
                  "#fe8a24",
                  "#ebc538",
                  "#60bd48",
                  "#019774",
                  "#2876cb",
                  "#213da1",
                  "#832c8b",
                ][i]
              }
              transform={"rotate(" + deg + " 20 20)"}
            />
          ))}
        </svg>
      ) : (
        mark
      )}
    </span>
  );
}
export function Change({ value }: { value: number }) {
  return (
    <span className={value > 0 ? "positive" : "negative"}>
      {value > 0 ? "+" : ""}
      {value.toFixed(2)}%
    </span>
  );
}
export function Watchlist({
  watch,
  edit,
  stock,
}: {
  watch: string[];
  edit: () => void;
  stock: (val: Stock) => void;
}) {
  return (
    <section className="card watch">
      <div className="row section-title">
        <h2>
          <Star />
          My Watchlist
        </h2>
        <button className="icon add" aria-label="Edit watchlist" onClick={edit}>
          <Plus />
        </button>
      </div>
      <div className="watchrows">
        {stocks
          .filter(([s]) => watch.includes(s))
          .map((s) => {
            const [ticker, name, price, pct] = s;
            return (
              <button
                key={ticker}
                className="stockrow"
                onClick={() => stock(s)}
              >
                <Logo ticker={ticker} />
                <span className="company">
                  <b>{ticker}</b>
                  <small>{name}</small>
                </span>
                <Spark seed={stocks.indexOf(s) + 1} up={pct > 0} />
                <span className="prices">
                  <b>{price}</b>
                  <Change value={pct} />
                </span>
              </button>
            );
          })}
        {!watch.length && (
          <button className="link" onClick={edit}>
            Add your first stock
          </button>
        )}
      </div>
      <button className="link watch-link" onClick={edit}>
        Manage watchlist <ArrowRight />
      </button>
    </section>
  );
}
export function Predictions({ ideas }: { ideas: Idea[] }) {
  return (
    <section className="card predictions">
      <div className="row section-title">
        <h2>
          <Crosshair />
          Latest Predictions
        </h2>
        <a className="link" href="#predictions">
          View all <ChevronRight />
        </a>
      </div>
      {ideas
        .filter((i) => status(i) === "Active")
        .slice(0, 2)
        .map((idea) => {
          const { id, symbol: ticker, entry, targets, stop, time } = idea;
          return (
            <a className="call" key={id} href={ideaLink(idea)}>
              <span className="flex">
                <Logo ticker={ticker} />
                <b>{ticker}</b>
                <span className="tag">Active</span>
                <small>{time}</small>
              </span>
              <span className="call-data">
                {[
                  "Entry",
                  targets.length > 1 ? "Target 1" : "Target",
                  "Stop loss",
                ].map((l, i) => (
                  <span key={l}>
                    <small>{l}</small>
                    <b className={["", "positive", "negative"][i]}>
                      {[entry, targets[0].toFixed(2), stop][i]}
                    </b>
                  </span>
                ))}
              </span>
            </a>
          );
        })}
      {!ideas.some((i) => status(i) === "Active") && (
        <p className="block">No active predictions.</p>
      )}
      <small className="note">
        Illustrative levels in PKR for layout review.
      </small>
    </section>
  );
}
