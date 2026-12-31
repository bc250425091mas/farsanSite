import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Crosshair,
  BookOpen,
  ChartCandlestick,
  Layers,
  ShieldCheck,
  Lock,
  MessagesSquare,
  ChevronRight,
  PlayCircle,
  Crown,
  FileText,
  Bookmark,
} from "lucide-react";
import { Tabs, Stats, SymbolLink } from "./Markets";
import { Logo } from "./Panels";
import { findStock, useLocal, type Workspace, type Course } from "./model";

export function PredictionsPage({
  w,
  symbol,
}: {
  w: Workspace;
  symbol: string;
}) {
  const [following, follow] = useLocal<string[]>("following", []);
  const [view, change] = useState("All");
  const active = w.ideas.filter((i) => i.status === "Active").length;
  const shown = w.ideas.filter(
    (i) =>
      (!symbol || symbol === i.symbol) &&
      (view === "All" ||
        (view === "Following"
          ? following.includes(i.id)
          : view === "Active"
            ? i.status === "Active"
            : i.status !== "Active")),
  );
  return (
    <>
      <Stats
        items={[
          ["Published", w.ideas.length],
          ["Active", active],
          [
            "Target reached",
            w.ideas.filter((i) => i.status === "Target reached").length,
          ],
          ["Stopped", w.ideas.filter((i) => i.status === "Stopped").length],
        ]}
      />
      <div className="row wrap">
        <Tabs
          items={["All", "Active", "Closed", "Following"]}
          value={view}
          onChange={change}
        />
        {symbol ? (
          <a className="link" href="#predictions">
            Clear {symbol} filter
          </a>
        ) : (
          <a href="#studio/prediction" className="link">
            Owner Studio <ArrowRight />
          </a>
        )}
      </div>
      <div className="grid-two">
        {shown.map((i) => {
          const saved = following.includes(i.id);
          return (
            <article className="card block stack" key={i.id}>
              <div className="row">
                <SymbolLink stock={findStock(i.symbol)} />
                <span className="badge">{i.status}</span>
              </div>
              <small>
                Farsan PSX · {i.time} · {i.period}
              </small>
              <div className="levels">
                {["Entry zone", "Target", "Stop loss"].map((t, j) => (
                  <div key={t}>
                    <small>{t}</small>
                    <b className={["", "positive", "negative"][j]}>
                      {[i.entry, i.target, i.stop][j]}
                    </b>
                  </div>
                ))}
              </div>
              <p>{i.reason}</p>
              <div className="row wrap actions">
                <a className="link" href={"#settlements/" + i.symbol}>
                  Settlement history <ChevronRight />
                </a>
                <button
                  className="outline"
                  aria-pressed={saved}
                  onClick={() =>
                    follow(
                      saved
                        ? following.filter((x) => x !== i.id)
                        : [...following, i.id],
                    )
                  }
                >
                  <Bookmark fill={saved ? "currentColor" : "none"} />
                  {saved ? "Following" : "Follow"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {!shown.length && (
        <div className="card block">
          No matching predictions.{" "}
          <a
            className="textlink"
            href="#predictions"
            onClick={() => change("All")}
          >
            See all predictions
          </a>
        </div>
      )}
      <small>
        Educational scenarios in PKR. Sample outcomes reflect price levels only,
        without fees or assumed trades.
      </small>
    </>
  );
}

export function Research({ w, id }: { w: Workspace; id: string }) {
  const [category, set] = useState("All");
  const article = w.research.find((a) => a.id === id);
  if (article)
    return (
      <>
        <a className="link" href="#research">
          ← Research library
        </a>
        <article className="card block stack reading">
          <small>{article.category} · Farsan PSX</small>
          <h2>{article.title}</h2>
          <p>{article.body}</p>
          <div className="row wrap line">
            <SymbolLink stock={findStock(article.symbol)} />
            <a className="link" href={"#settlements/" + article.symbol}>
              Check settlements <ArrowRight />
            </a>
          </div>
        </article>
      </>
    );
  return (
    <>
      <div>
        <Tabs
          items={["All", ...new Set(w.research.map((a) => a.category))]}
          value={category}
          onChange={set}
        />
      </div>
      <div className="grid-two">
        {w.research
          .filter((a) => category === "All" || a.category === category)
          .map((a) => (
            <a
              className="card block stack paper"
              key={a.id}
              href={"#research/" + a.id}
            >
              <div className="row">
                <span className="badge">{a.category}</span>
                <Logo ticker={a.symbol} />
              </div>
              <h2>{a.title}</h2>
              <p>{a.body}</p>
              <span className="link actions">
                Read note <ArrowRight />
              </span>
            </a>
          ))}
      </div>
    </>
  );
}
const icons = [ChartCandlestick, Layers, ShieldCheck];
function Cover({ c }: { c: Course }) {
  const n = c.id === "flows" ? 1 : c.id === "risk" ? 2 : 0;
  const Icon = icons[n];
  return (
    <div className={"cover cover" + n}>
      <Icon />
      <span>Farsan Academy</span>
      <svg aria-hidden viewBox="0 0 320 140" preserveAspectRatio="none">
        {Array.from({ length: 14 }, (_, i) => (
          <path
            key={i}
            d={
              "M 0 " +
              (165 - i * 3) +
              " Q 125 " +
              (25 + i * 7) +
              " 205 " +
              (73 + i * 5) +
              " T 335 " +
              (-50 + i * 11)
            }
            stroke="currentColor"
            strokeWidth="1.3"
            fill="none"
          />
        ))}
      </svg>
    </div>
  );
}
export function Academy({
  w,
  id,
  index,
}: {
  w: Workspace;
  id: string;
  index: string;
}) {
  const course = w.library.find((c) => c.id === id);
  const [preview, show] = useState(false);
  const [notes, save] = useLocal<Record<string, string>>("notes", {});
  const [enrolled, enroll] = useLocal<string[]>("enrolled", []);
  useEffect(() => {
    if (course && (!course.pro || w.pro) && !enrolled.includes(course.id))
      enroll([...enrolled, course.id]);
  }, [course, w.pro, enrolled, enroll]);
  if (!course)
    return (
      <>
        <div className="row wrap">
          <h2>
            <BookOpen />
            Recorded courses
          </h2>
          <img
            className="academy-sky"
            src="./karachi.webp"
            alt=""
            width="130"
            height="65"
          />
          <small>{w.done.length} lessons completed</small>
        </div>
        <div className="grid-three">
          {w.library.map((c) => {
            const complete = c.lessons.filter((_, i) =>
              w.done.includes(c.id + "/" + i),
            ).length;
            const next = Math.max(
              0,
              c.lessons.findIndex((_, i) => !w.done.includes(c.id + "/" + i)),
            );
            const locked = c.pro && !w.pro;
            return (
              <article className="card course" key={c.id}>
                <Cover c={c} />
                <div className="block stack">
                  <div className="row">
                    <small>
                      {c.lessons.length}{" "}
                      {c.lessons.length === 1 ? "lesson" : "lessons"}
                    </small>
                    <span className="badge">{c.pro ? "Pro" : "Free"}</span>
                  </div>
                  <h2>{c.title}</h2>
                  <p>{c.summary}</p>
                  <div className="stack actions">
                    <progress
                      aria-label={c.title}
                      value={complete}
                      max={c.lessons.length}
                    />
                    <a
                      className="link"
                      href={
                        locked ? "#membership" : "#academy/" + c.id + "/" + next
                      }
                    >
                      {locked ? (
                        <>
                          <Lock />
                          Explore Pro
                        </>
                      ) : (
                        <>
                          <PlayCircle />
                          {complete === c.lessons.length
                            ? "Review lessons"
                            : complete
                              ? "Continue course"
                              : "Start course"}
                        </>
                      )}
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </>
    );
  if (course.pro && !w.pro)
    return (
      <div className="card block stack">
        <h2>
          <Lock />
          {course.title}
        </h2>
        <p>{course.summary}</p>
        <a href="#membership" className="link">
          Preview Pro membership <ArrowRight />
        </a>
      </div>
    );
  const n = course.lessons[+index] ? +index : 0,
    lesson = course.lessons[n],
    key = course.id + "/" + n;
  const complete = w.done.includes(key);
  return (
    <>
      <a href="#academy" className="link">
        ← All courses
      </a>
      <div className="dashboard">
        <article className="card block stack">
          <small>
            {course.title} · Lesson {n + 1} of {course.lessons.length}
          </small>
          <h2>{lesson.title}</h2>
          {preview && lesson.video ? (
            <iframe
              className="player"
              title={lesson.title}
              src={"https://www.youtube-nocookie.com/embed/" + lesson.video}
              allowFullScreen
            />
          ) : (
            <div className="player">
              <Cover c={course} />
              {preview ? (
                <div className="slide">
                  <small>Sample lecture slide</small>
                  <p>{lesson.summary}</p>
                  <button onClick={() => show(false)}>Close preview</button>
                </div>
              ) : (
                <button className="play" onClick={() => show(true)}>
                  <PlayCircle />
                  {lesson.video
                    ? "Load YouTube lecture"
                    : "Preview lesson slide"}
                </button>
              )}
            </div>
          )}
          <p>{lesson.summary}</p>
          <div className="row wrap">
            <button
              className="outline"
              aria-pressed={complete}
              onClick={() =>
                w.setDone(
                  complete ? w.done.filter((k) => k !== key) : [...w.done, key],
                )
              }
            >
              <CheckCircle2 />
              {complete ? "Completed" : "Mark complete"}
            </button>
            <a
              className="link"
              href={
                n + 1 < course.lessons.length
                  ? "#academy/" + id + "/" + (n + 1)
                  : "#academy"
              }
            >
              {n + 1 < course.lessons.length ? "Next lesson" : "Course library"}
              <ArrowRight />
            </a>
          </div>
          <label>
            My notes
            <textarea
              value={notes[key] ?? ""}
              placeholder="Write a takeaway…"
              onChange={(e) => save({ ...notes, [key]: e.target.value })}
            />
          </label>
          <small>Notes are saved on this device.</small>
        </article>
        <div className="card block stack">
          <h2>Course outline</h2>
          {course.lessons.map((l, i) => (
            <a
              className={"lesson " + (i === n ? "selected" : "")}
              key={i}
              href={"#academy/" + id + "/" + i}
            >
              {w.done.includes(id + "/" + i) ? (
                <CheckCircle2 />
              ) : (
                <PlayCircle />
              )}
              {l.title}
            </a>
          ))}
          <a
            className="link line"
            href={id === "flows" ? "#settlements" : "#markets"}
          >
            Explore the data <ArrowRight />
          </a>
          <a className="link" href="#community">
            Ask the class <MessagesSquare />
          </a>
        </div>
      </div>
    </>
  );
}

const messages = [
  {
    author: "Sara Khan",
    topic: "Settlements",
    text: "If a stock’s settlement percentage rises, does that tell us who is buying?",
    replies: [
      "Farsan PSX · No. The ratio measures volume settled relative to volume traded. Read the FIPI and LIPI reports separately for aggregate investor groups.",
    ],
  },
  {
    author: "Hassan Ali",
    topic: "Academy",
    text: "Which lesson explains how the index can rise while many stocks fall?",
    replies: [
      "Ali Raza · Start with How the KSE-100 works. The weights make a difference.",
    ],
  },
];
export function Community() {
  const [threads, post] = useLocal("threads", messages);
  const [text, write] = useState("");
  const [topic, set] = useState("Markets");
  return (
    <div className="dashboard">
      <div className="stack">
        <form
          className="card block stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            post([
              { author: "Ali Raza", topic, text, replies: [] },
              ...threads,
            ]);
            write("");
          }}
        >
          <h2>
            <MessagesSquare />
            Student discussions
          </h2>
          <textarea
            required
            maxLength={1000}
            aria-label="Your question"
            value={text}
            onChange={(e) => write(e.target.value)}
            placeholder="Ask the community…"
          />
          <div className="row">
            <select
              aria-label="Discussion topic"
              value={topic}
              onChange={(e) => set(e.target.value)}
            >
              {["Markets", "Academy", "Settlements", "Predictions"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button className="solid" disabled={!text.trim()}>
              Post question
            </button>
          </div>
        </form>
        {threads.map((t, i) => (
          <article key={threads.length - i} className="card block stack">
            <div className="row">
              <b>{t.author}</b>
              <small>{t.topic}</small>
            </div>
            <p>{t.text}</p>
            {t.replies.map((r, j) => (
              <p className="reply" key={j}>
                {r}
              </p>
            ))}
            <form
              className="flex"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const reply = String(new FormData(form).get("text")).trim();
                if (!reply) return;
                post(
                  threads.map((v, k) =>
                    k === i
                      ? { ...v, replies: [...v.replies, "Ali Raza · " + reply] }
                      : v,
                  ),
                );
                form.reset();
              }}
            >
              <input
                name="text"
                aria-label={"Reply to " + t.author}
                placeholder="Write a reply…"
                maxLength={500}
                required
              />
              <button className="outline">Reply</button>
            </form>
          </article>
        ))}
      </div>
      <section className="card block stack">
        <h2>Discussion guidelines</h2>
        <p>
          Share questions and explanations. Cite sources and keep account
          details private.
        </p>
        <small>
          This is a local preview. Posts are visible only in this browser.
        </small>
        <a className="link" href="#academy">
          <BookOpen />
          Browse courses
        </a>
        <a className="link" href="#research">
          <FileText />
          Read research
        </a>
      </section>
    </div>
  );
}

export function Membership({ w }: { w: Workspace }) {
  return (
    <>
      <div className="grid-two">
        {[false, true].map((pro) => (
          <section className="card block stack" key={String(pro)}>
            <h2>
              {pro ? <Crown /> : <Crosshair />}
              {pro ? "Farsan Pro" : "Free member"}
            </h2>
            <h3>{pro ? "Monthly subscription" : "No subscription required"}</h3>
            {(pro
              ? [
                  "Everything in Free",
                  "Complete recorded course library",
                  "Premium lessons and notes",
                ]
              : [
                  "Market data and watchlist",
                  "Settlements and sample predictions",
                  "Introductory lessons and discussions",
                ]
            ).map((t) => (
              <span className="flex" key={t}>
                <CheckCircle2 className="positive" />
                {t}
              </span>
            ))}
            <button
              className="solid"
              disabled={w.pro === pro}
              onClick={() => w.setPro(pro)}
            >
              {w.pro === pro
                ? "Current preview"
                : pro
                  ? "Preview Pro"
                  : "Switch to Free"}
            </button>
          </section>
        ))}
      </div>
      <small>
        Switch plans to review the experience. No payment or account change is
        made.
      </small>
      <a className="link" href="#academy">
        Go to Academy <ArrowRight />
      </a>
    </>
  );
}
