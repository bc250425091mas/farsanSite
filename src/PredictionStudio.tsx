import { useState, useEffect, useRef, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { formatted as fmt } from "./data";
import { type Workspace } from "./model";
import {
  asOf,
  dateLabel,
  entryPrice,
  hitCount,
  ideaLink,
  manageLink,
  openIdea,
  status,
  validateLevels,
  type Action,
  type Idea,
  type Update,
} from "./predictionData";
import { LevelGuide, Status, Timeline } from "./Predictions";

export function DraftLevels({ draft }: { draft: Record<string, string> }) {
  const targets = [draft.target, draft.target2, draft.target3]
    .filter(Boolean)
    .map(Number);
  const entry = +draft.entry,
    stop = +draft.stop;
  const error = validateLevels(entry, stop, targets);
  return (
    <div className="pd-draft">
      <h3>{draft.symbol || "HUBC"} · Risk and reward</h3>
      {!entry || !stop || !draft.target ? (
        <p>
          Enter prices to preview downside and potential gains at each target.
        </p>
      ) : error || (!draft.target2 && draft.target3) ? (
        <p className="negative">{error || "Add target 2 before target 3."}</p>
      ) : (
        <>
          <div className="row">
            <span>Risk to stop</span>
            <b className="negative">−{fmt(((entry - stop) / entry) * 100)}%</b>
          </div>
          {targets.map((t, k) => (
            <div key={k} className="row">
              <span>Target {k + 1}</span>
              <b className="positive">+{fmt(((t - entry) / entry) * 100)}%</b>
              <b>{fmt((t - entry) / (entry - stop))}× risk</b>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export function ManagePrediction({ w, id }: { w: Workspace; id: string }) {
  const i = w.ideas.find((i) => i.id === id);
  if (!i)
    return (
      <a href="#studio" className="link">
        Choose a prediction in Owner Studio
      </a>
    );
  return (
    <>
      <div className="row wrap">
        <a className="link" href="#studio">
          <ArrowLeft /> Owner Studio
        </a>
        <a href={ideaLink(i)} className="link">
          View prediction <ArrowRight />
        </a>
      </div>
      <div className="dashboard">
        <section className="card block stack">
          <div className="row wrap">
            <h2>Manage prediction</h2>
            <select
              name="managed"
              aria-label="Choose prediction"
              value={i.id}
              onChange={(e) =>
                (location.hash = manageLink(
                  w.ideas.find((item) => item.id === e.target.value)!,
                ))
              }
            >
              {w.ideas.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.symbol} · {item.entry} · {status(item)}
                </option>
              ))}
            </select>
          </div>
          <LevelGuide idea={i} />
          {openIdea(i) ? (
            <RecordUpdate w={w} idea={i} />
          ) : (
            <p>
              This record is closed. Its original levels and updates are
              preserved.
            </p>
          )}
        </section>
        <section className="card block stack pd-review">
          <div className="row wrap">
            <h2>
              <ShieldCheck />
              {i.symbol} · {i.period}
            </h2>
            <Status idea={i} />
          </div>
          <p>{i.reason}</p>
          <Timeline idea={i} />
          <a className="link" href="#predictions/performance">
            Review performance <ArrowRight />
          </a>
        </section>
      </div>
    </>
  );
}

function RecordUpdate({ w, idea: i }: { w: Workspace; idea: Idea }) {
  const waiting = status(i) === "Awaiting entry";
  const remaining = i.targets.slice(hitCount(i));
  const actions: Action[] = waiting
    ? ["Entry confirmed", "Note", "Expired", "Withdrawn"]
    : [
        ...(remaining.length > 1 ? ["Target hit" as const] : []),
        "Target exit",
        "Stopped",
        "Manual exit",
        "Note",
        "Withdrawn",
        "Ambiguous",
      ];
  const [choice, choose] = useState<Action>(actions[0]);
  const action = actions.includes(choice) ? choice : actions[0];
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Update>();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (proposal) dialog.current?.showModal();
  }, [proposal]);
  const target = action === "Target hit" || action === "Target exit";
  const closing = !["Note", "Target hit", "Entry confirmed"].includes(action);
  const from = i.updates.at(-1)?.date ?? i.published;
  function review(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const date = String(data.get("date")),
      note = String(data.get("note")).trim();
    const price =
      action === "Stopped"
        ? Number(i.stop)
        : target || action === "Manual exit"
          ? Number(data.get("price"))
          : undefined;
    if (!note) return setError("Explain this update before saving it.");
    if (date < from || date > asOf)
      return setError(
        "Choose a date between the last update and the demo date.",
      );
    if (
      action === "Manual exit" &&
      price !== undefined &&
      (price <= Number(i.stop) || price >= i.targets.at(-1)!)
    )
      return setError(
        "Enter an exit between the stop and final target. Use Stopped or Target exit at those levels.",
      );
    setProposal({ action, price, date, note });
  }
  function confirm() {
    if (!proposal) return;
    w.setIdeas(
      w.ideas.map((item) =>
        item.id === i.id ? { ...i, updates: [...i.updates, proposal] } : item,
      ),
    );
    dialog.current?.close();

    location.hash = ideaLink(i);
  }
  return (
    <>
      <form className="stack" onSubmit={review} onChange={() => setError("")}>
        <div className="fields">
          <label>
            Update type
            <select
              name="action"
              value={action}
              onChange={(e) => choose(e.target.value as Action)}
            >
              {actions.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Observation date
            <input
              name="date"
              type="date"
              defaultValue={asOf}
              min={from}
              max={asOf}
              required
            />
          </label>
          {target && (
            <label>
              Target level
              <select name="price" key={action}>
                {i.targets.map(
                  (t, k) =>
                    (action === "Target exit" ||
                      (k >= hitCount(i) && k < i.targets.length - 1)) && (
                      <option key={k} value={t}>
                        T{k + 1} · {fmt(t)}
                      </option>
                    ),
                )}
              </select>
            </label>
          )}
          {action === "Manual exit" && (
            <label>
              Exit price (Rs.)
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                required
              />
            </label>
          )}
        </div>
        <small>
          {action === "Target hit"
            ? "Record this level and all lower targets. The prediction stays active."
            : action === "Target exit"
              ? "Close at the selected target. All lower targets count as reached."
              : action === "Stopped"
                ? "Close at the published stop of Rs. " +
                  i.stop +
                  ". Previous target hits remain on record."
                : action === "Manual exit"
                  ? "Record the exit price. Any targets at or below it count as reached."
                  : closing
                    ? "This closes the record without a score. Use Ambiguous when the order of price touches is unknown."
                    : "This adds an update without changing the original levels."}
        </small>
        <label>
          Update note
          <textarea
            name="note"
            maxLength={1000}
            required
            placeholder="What changed and which price levels were observed?"
          />
        </label>
        {error && (
          <div className="negative" role="alert">
            {error}
          </div>
        )}
        <div className="row wrap">
          <small>Preview only · Saved in this browser</small>
          <button className="solid">Review update</button>
        </div>
      </form>
      <dialog
        ref={dialog}
        className="pd-confirm"
        aria-labelledby="review-heading"
      >
        {proposal && (
          <div className="stack block">
            <h2 id="review-heading">
              {closing ? "Close" : "Update"} {i.symbol} prediction?
            </h2>
            <b>
              {proposal.action} · {dateLabel(proposal.date)}
            </b>
            {proposal.price !== undefined && (
              <div>
                Rs. {fmt(proposal.price)}
                {closing &&
                  " · Return " +
                    fmt((proposal.price / entryPrice(i) - 1) * 100) +
                    "%"}
              </div>
            )}
            <p>{proposal.note}</p>
            <small>
              {closing
                ? "The record will be closed."
                : "The original prediction will be preserved."}{" "}
              This update will stay in the history.
            </small>
            <div className="row wrap">
              <button
                className="outline"
                onClick={() => dialog.current?.close()}
              >
                Cancel
              </button>
              <button className="solid" onClick={confirm}>
                {closing ? "Confirm close" : "Save update"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
