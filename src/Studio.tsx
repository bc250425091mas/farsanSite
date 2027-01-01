import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  FileText,
  Crosshair,
  ShieldCheck,
  Layers,
  Users,
  ChartColumn,
} from "lucide-react";
import { Stats, Tabs } from "./Markets";
import { DraftLevels, ManagePrediction } from "./PredictionStudio";
import {
  asOf,
  horizons,
  ideaLink,
  manageLink,
  status,
  validateLevels,
} from "./predictionData";
import { stocks } from "./data";
import { useLocal, type Workspace } from "./model";

const tools = [
  ["prediction", "Stock prediction", "Entry, targets and stop loss", Crosshair],
  ["course", "Recorded course", "YouTube lecture and notes", BookOpen],
  ["research", "Research note", "Market briefs and notices", FileText],
  ["reports", "Report preview", "Settlement CSV format", Layers],
  ["members", "Members", "Roles and subscriptions", Users],
  ["analytics", "Analytics", "Learning and engagement", ChartColumn],
] as const;
function videoId(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return;
    const p = url.pathname.split("/");
    const id =
      url.hostname === "youtu.be"
        ? p[1]
        : ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(
              url.hostname,
            )
          ? p[1] === "watch"
            ? url.searchParams.get("v")
            : ["embed", "shorts"].includes(p[1])
              ? p[2]
              : ""
          : "";
    if (id && /^[\w-]{11}$/.test(id)) return id;
  } catch {
    return;
  }
}
function Members() {
  const [members, update] = useLocal("members", [
    ["Sara Khan", "Pro", "Student"],
    ["Hassan Ali", "Free", "Student"],
    ["Zara Ali", "Pro", "Editor"],
  ]);
  return (
    <section className="card block stack">
      <h2>Member access</h2>
      <small>Sample accounts · Changes affect this table only.</small>
      {members.map(([name, plan, role], i) => (
        <div className="row line wrap" key={name}>
          <b>{name}</b>
          <div className="flex">
            <select
              aria-label={name + " plan"}
              value={plan}
              onChange={(e) =>
                update(
                  members.map((m, j) =>
                    i === j ? [name, e.target.value, role] : m,
                  ),
                )
              }
            >
              <option>Free</option>
              <option>Pro</option>
            </select>
            <select
              aria-label={name + " role"}
              value={role}
              onChange={(e) =>
                update(
                  members.map((m, j) =>
                    i === j ? [name, plan, e.target.value] : m,
                  ),
                )
              }
            >
              <option>Student</option>
              <option>Editor</option>
              <option>Admin</option>
            </select>
          </div>
        </div>
      ))}
    </section>
  );
}
function ReportPreview() {
  const [file, set] = useState("");
  return (
    <section className="card block stack">
      <h2>Review a settlement report</h2>
      <p>
        Choose a small CSV with columns Symbol, Traded, Settled. The first five
        rows are previewed locally.
      </p>
      <input
        type="file"
        aria-label="Preview CSV"
        accept=".csv"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 1000000) {
            set("Choose a file under 1 MB.");
            return;
          }
          const rows = (await f.text()).trim().split(/\r?\n/);
          set(
            rows[0].replace(/\s/g, "").toLowerCase() === "symbol,traded,settled"
              ? rows.slice(0, 6).join("\n")
              : "Expected columns Symbol, Traded, Settled.",
          );
        }}
      />
      {file && <pre>{file}</pre>}
      <a href="#settlements" className="link">
        Open sample reports <ArrowRight />
      </a>
    </section>
  );
}
export function Studio({
  w,
  kind,
  selectedId,
}: {
  w: Workspace;
  kind: string;
  selectedId: string;
}) {
  const [category, choose] = useState("Prediction");
  const [error, issue] = useState("");
  const [drafts, setDrafts] = useLocal<Record<string, Record<string, string>>>(
    "drafts",
    {},
  );
  const draft = drafts[kind] || {};
  const tool = tools.find((t) => t[0] === kind);
  const prediction = kind === "prediction",
    course = kind === "course";
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(
      [...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]),
    );
    const {
      symbol,
      title,
      body,
      target,
      stop,
      entry,
      period,
      access,
      url,
      lesson,
      category,
    } = fields;
    const id = String(Date.now());
    if (!body || (!prediction && !title)) {
      issue(
        prediction
          ? "Add a rationale and risks."
          : "Complete the title and explanation.",
      );
      return;
    }
    if (prediction) {
      const targets = [target, fields.target2, fields.target3]
        .filter(Boolean)
        .map(Number);
      if (fields.target3 && !fields.target2) {
        issue("Add target 2 before target 3.");
        return;
      }
      const invalid = validateLevels(+entry, +stop, targets);
      if (invalid) {
        issue(invalid);
        return;
      }
      const idea = {
        id,
        symbol,
        entry: (+entry).toFixed(2),
        targets,
        stop: (+stop).toFixed(2),
        published: asOf,
        time: "Just posted",
        period,
        reason: body,
        pending: fields.mode === "waiting",
        updates: [],
      };
      w.setIdeas([idea, ...w.ideas]);
      setDrafts({ ...drafts, [kind]: {} });
      location.hash = ideaLink(idea);
      return;
    } else if (course) {
      const video = videoId(url);
      if (!video || !lesson) {
        issue("Use a lesson title and a valid YouTube watch or share link.");
        return;
      }
      w.setLibrary([
        {
          id,
          title,
          summary: body,
          pro: access === "Pro",
          lessons: [{ title: lesson, summary: body, video }],
        },
        ...w.library,
      ]);
    } else
      w.setResearch([{ id, symbol, title, body, category }, ...w.research]);
    setDrafts({ ...drafts, [kind]: {} });
    location.hash = course ? "academy" : "research/" + id;
  }
  if (kind === "manage") return <ManagePrediction w={w} id={selectedId} />;
  if (!tool)
    return (
      <>
        <Stats
          items={[
            ["Predictions", w.ideas.length],
            ["Courses", w.library.length],
            ["Research notes", w.research.length],
            [
              "Open drafts",
              Object.values(drafts).filter((d) => Object.keys(d).length).length,
            ],
          ]}
        />
        <div className="grid-three">
          {tools.map(([k, title, description, Icon]) => (
            <a href={"#studio/" + k} className="card block stack paper" key={k}>
              <div className="row">
                <div className="stamp">
                  <Icon />
                </div>
                <ArrowRight />
              </div>
              <h2>{title}</h2>
              <p>{description}</p>
            </a>
          ))}
        </div>
        <section className="card block stack">
          <div className="row wrap">
            <h2>Published content</h2>
            <a className="link" href="#predictions/performance">
              Prediction performance <ArrowRight />
            </a>
            <Tabs
              items={["Prediction", "Course", "Research"]}
              value={category}
              onChange={choose}
            />
          </div>
          {(category === "Prediction"
            ? w.ideas.map((i) => [
                i.symbol + " · " + i.entry + " · " + status(i) + " · Manage",
                manageLink(i),
                i.id,
              ])
            : category === "Course"
              ? w.library.map((c) => [c.title, "#academy/" + c.id + "/0", c.id])
              : w.research.map((a) => [a.title, "#research/" + a.id, a.id])
          ).map(([name, url, id]) => (
            <a key={id} className="row line" href={url}>
              {name}
              <ArrowRight />
            </a>
          ))}
        </section>
      </>
    );
  return (
    <>
      <a className="link" href="#studio">
        ← Owner Studio
      </a>
      {kind === "members" ? (
        <Members />
      ) : kind === "reports" ? (
        <ReportPreview />
      ) : kind === "analytics" ? (
        <>
          <Stats
            items={[
              ["Sample learners", 124],
              ["Pro members", 38],
              ["Course completions", 57],
              ["Discussions", 24],
            ]}
          />
          <section className="card block stack">
            <h2>Sample weekly lesson views</h2>
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day, i) => (
              <div className="flex" key={day}>
                <b>{day}</b>
                <progress
                  aria-label={day}
                  max={100}
                  value={[84, 56, 77, 60, 44, 90, 65][i]}
                />
                {[84, 56, 77, 60, 44, 90, 65][i]}
              </div>
            ))}
          </section>
        </>
      ) : (
        <div className="dashboard">
          <form
            className="card block stack"
            onSubmit={submit}
            onChange={(e) => {
              issue("");
              const values = Object.fromEntries(
                new FormData(e.currentTarget),
              ) as Record<string, string>;
              setDrafts({ ...drafts, [kind]: values });
            }}
          >
            <h2>{tool[1]}</h2>
            {!prediction && (
              <label>
                Title
                <input
                  name="title"
                  maxLength={90}
                  required
                  defaultValue={draft.title}
                />
              </label>
            )}
            {!course && (
              <label>
                PSX symbol
                <select name="symbol" defaultValue={draft.symbol ?? "HUBC"}>
                  {stocks.map((s) => (
                    <option key={s[0]}>{s[0]}</option>
                  ))}
                </select>
              </label>
            )}
            {prediction ? (
              <>
                <div className="pd-editor-fields">
                  {[
                    ["entry", "Entry price"],
                    ["stop", "Stop loss"],
                    ["target", "Target 1"],
                    ["target2", "Target 2"],
                    ["target3", "Target 3"],
                  ].map(([name, label], index) => (
                    <label key={name}>
                      {label} (Rs.)
                      <input
                        type="number"
                        name={name}
                        min="0.01"
                        step="0.01"
                        max="999999.99"
                        defaultValue={draft[name]}
                        required={index < 3}
                        placeholder={index > 2 ? "Optional" : "0.00"}
                      />
                    </label>
                  ))}
                </div>
                <div className="pd-editor-options">
                  <label>
                    Time horizon
                    <select name="period" defaultValue={draft.period}>
                      {horizons.map((h) => (
                        <option key={h}>{h}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Entry status
                    <select name="mode" defaultValue={draft.mode}>
                      <option value="active">Active</option>
                      <option value="waiting">Awaiting entry</option>
                    </select>
                  </label>
                </div>
              </>
            ) : course ? (
              <>
                <label>
                  Lesson title
                  <input
                    name="lesson"
                    defaultValue={draft.lesson}
                    required
                    maxLength={90}
                  />
                </label>
                <label>
                  YouTube recording
                  <input
                    name="url"
                    type="url"
                    defaultValue={draft.url}
                    maxLength={500}
                    required
                    placeholder="https://youtu.be/…"
                  />
                </label>
                <label>
                  Access
                  <select name="access" defaultValue={draft.access}>
                    <option>Free</option>
                    <option>Pro</option>
                  </select>
                </label>
              </>
            ) : (
              <label>
                Category
                <select name="category" defaultValue={draft.category}>
                  <option>Market brief</option>
                  <option>Sector note</option>
                  <option>Announcement</option>
                </select>
              </label>
            )}
            <label>
              {prediction
                ? "Rationale and risks"
                : course
                  ? "Lesson summary"
                  : "Research note"}
              <textarea
                name="body"
                defaultValue={draft.body}
                maxLength={2500}
                required
              />
            </label>
            {error && (
              <span className="negative" role="alert">
                {error}
              </span>
            )}
            <div className="row wrap">
              <small>
                {draft.body !== undefined
                  ? "Draft saved locally"
                  : "Drafts save on this device"}
              </small>
              <button className="solid">Publish to preview</button>
            </div>
          </form>
          <section className="card stack block">
            <h2>
              <ShieldCheck />
              Owner preview
            </h2>
            <p>
              Publishing updates this browser only. Use sample data and public
              links.
            </p>
            {prediction && <DraftLevels draft={draft} />}
            {prediction && (
              <p>
                Include the time horizon, the market evidence and the conditions
                that would invalidate the idea.
              </p>
            )}
            {prediction && (
              <a className="link" href="#studio">
                Manage published predictions <ArrowRight />
              </a>
            )}
            {course && (
              <p>
                This preview supports one recorded YouTube lesson per new
                course. Playback requires internet access.
              </p>
            )}
          </section>
        </div>
      )}
    </>
  );
}
