import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  ChartPie,
  ChartCandlestick,
  Star,
  Layers,
  ScanSearch,
  Crosshair,
  BookOpen,
  MessagesSquare,
  FileText,
  Settings2,
  PanelLeft,
  Search,
  Moon,
  Sun,
  Bell,
  ChevronDown,
  SlidersHorizontal,
  CalendarDays,
  Crown,
  ShieldCheck,
  X,
  ArrowUpRight,
  Check,
  Menu,
  Palette,
  Monitor,
  type LucideIcon,
} from "lucide-react";
import "@fontsource-variable/geist";
import "./style.css";
import "./pages.css";
import { Brand, Home, PublicBar } from "./Home";
import { useWorkspace } from "./model";
import { Settlements } from "./Settlements";
import { Markets } from "./Markets";
import { Sectors } from "./Sectors";
import { Screener } from "./Screener";
import { StockPage } from "./StockPage";
import { Research, Academy, Community, Membership } from "./Insights";
import { PredictionsPage } from "./Predictions";
import { status } from "./predictionData";
import { Studio } from "./Studio";

import { stocks, type Stock } from "./data";
import { Dashboard } from "./Dashboard";
import { Logo, Change } from "./Panels";

const groups: [string, [string, LucideIcon, string][]][] = [
  [
    "Workspace",
    [
      ["Home", ChartCandlestick, "#home"],
      ["My Dashboard", LayoutDashboard, "#dashboard"],
      ["Markets", ChartCandlestick, "#markets"],
      ["Sectors", ChartPie, "#sectors"],
      ["Watchlist", Star, "#watchlist"],
      ["Settlements", Layers, "#settlements"],
      ["Screener", ScanSearch, "#screener"],
    ],
  ],
  [
    "Insights",
    [
      ["Predictions", Crosshair, "#predictions"],
      ["Research", FileText, "#research"],
      ["Academy", BookOpen, "#academy"],
      ["Community", MessagesSquare, "#community"],
      ["Membership", Crown, "#membership"],
    ],
  ],
];
const themes = ["Light", "Dark", "System"];
const colors = ["Blue", "Teal", "Violet"];
const colorsHex = ["#315ffd", "#007e78", "#764bea"];
const settings = [
  ["Owner Studio", ShieldCheck, "#studio"],
  ["Settings", Settings2, "Appearance"],
] as const;
const navItems = [...groups.flatMap(([, items]) => items), ...settings];
function App() {
  const [mode, setMode] = useState(localStorage.getItem("theme") || "Light");
  const [accent, setAccent] = useState(
    Number(localStorage.getItem("accent") || 0),
  );
  const [compact, setCompact] = useState(false);
  const [mobile, drawer] = useState(false);

  const [screen, open] = useState("");
  const [active, activate] = useState(location.hash || "#home");
  const [query, search] = useState("");
  const w = useWorkspace();
  const { watch, toggle } = w;
  const [page, id = "", sub = "", date, period] = active.slice(1).split("/");
  const personal = ["dashboard", "watchlist", "studio", "community"].includes(
    page,
  );
  const [member, setMember] = useState(
    sessionStorage.getItem("farsan-preview") === "on",
  );
  const name = navItems.find((item) => item[2] === "#" + page)?.[0];
  const title =
    page === "home"
      ? "Market Overview"
      : page === "stock"
        ? id + " overview"
        : page === "membership"
          ? "Membership"
          : page === "dashboard"
            ? "My Dashboard"
            : name || "Market Overview";
  const screenKey =
    page === "predictions"
      ? page + "/" + (id || "all")
      : ["settlements", "sectors"].includes(page)
        ? page
        : active;
  useEffect(() => {
    document.title = title + " · Farsan PSX";
    window.scrollTo(0, 0);
  }, [screenKey, title]);
  const [selected, setSelected] = useState<Stock>(stocks[0]);
  const [unread, setUnread] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const sync = () => {
      activate(location.hash || "#home");
      open("");
      drawer(false);
    };
    const keyboard = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        drawer(false);
        open("Search");
      }
    };
    window.addEventListener("hashchange", sync);
    window.addEventListener("keydown", keyboard);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("keydown", keyboard);
    };
  }, []);
  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      const night = mode === "Dark" || (mode === "System" && system.matches);
      document.documentElement.dataset.theme = night ? "dark" : "light";
      document.documentElement.dataset.color = colors[accent];
      document
        .querySelector("meta[name=theme-color]")
        ?.setAttribute("content", night ? "#10141e" : "#f5f7fb");
    };
    sync();
    localStorage.setItem("theme", mode);
    localStorage.setItem("accent", String(accent));
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, [mode, accent]);
  useEffect(() => {
    if (screen) {
      dialog.current?.showModal();
      if (screen === "Search") dialog.current?.querySelector("input")?.focus();
    } else {
      dialog.current?.close();
      search("");
    }
  }, [screen]);
  useEffect(() => {
    if (mobile) menu.current?.showModal();
    else menu.current?.close();
  }, [mobile]);
  function detail(s: Stock) {
    setSelected(s);
    open("Stock preview");
  }
  function visit(name: string) {
    drawer(false);
    open(name);
  }
  function item([name, Icon, url]: readonly [string, LucideIcon, string]) {
    const body = (
      <>
        <Icon />
        <span>{name}</span>
        {name === "Predictions" && (
          <em>{w.ideas.filter((i) => status(i) === "Active").length}</em>
        )}
      </>
    );
    return url.startsWith("#") ? (
      <a
        key={name}
        href={url}
        className="nav-item"
        aria-current={
          "#" + (page === "stock" ? "markets" : page) === url
            ? "page"
            : undefined
        }
        onClick={() => drawer(false)}
      >
        {body}
      </a>
    ) : (
      <button
        key={name}
        className="nav-item"
        onClick={() => visit(name === "Settings" ? url : name)}
      >
        {body}
      </button>
    );
  }
  function toggleTheme() {
    setMode(
      document.documentElement.dataset.theme === "dark" ? "Light" : "Dark",
    );
  }

  const filtered = stocks.filter((s) =>
    (s[0] + " " + s[1]).toLowerCase().includes(query.trim().toLowerCase()),
  );
  const sidebar = (
    <>
      <div className="brand">
        <Brand />
        <button
          aria-label="Close menu"
          className="icon mobile"
          onClick={() => drawer(false)}
        >
          <X />
        </button>
      </div>
      <nav>
        {groups.map(([title, items]) => (
          <div className="nav-group" key={title}>
            <small>{title}</small>
            {items.map(item)}
          </div>
        ))}
      </nav>
      <div className="side-end">
        <a className="upgrade" href="#membership" onClick={() => drawer(false)}>
          <svg
            aria-hidden
            className="waves"
            viewBox="0 0 200 130"
            preserveAspectRatio="none"
          >
            {Array.from({ length: 24 }, (_, i) => (
              <path
                key={i}
                d={
                  "M" +
                  (20 + i * 4) +
                  " 150 Q 175 " +
                  (139 - i * 5) +
                  " 216 " +
                  (62 - i * 3)
                }
                stroke="currentColor"
                opacity=".24"
                fill="none"
              />
            ))}
          </svg>
          <Crown />
          <strong>Farsan Pro</strong>
          <span>Get premium insights and full course access.</span>
          <b>
            {w.pro ? "Manage plan" : "Upgrade to Pro"} <ArrowUpRight />
          </b>
        </a>
        {settings.map(item)}
      </div>
    </>
  );
  return (
    <div
      className={
        personal ? (compact ? "app compact" : "app") : "app public-app"
      }
    >
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      {personal && <aside>{sidebar}</aside>}
      <dialog
        ref={menu}
        className="drawer"
        aria-label="Navigation"
        onCancel={() => drawer(false)}
        onClick={(e) => {
          if (e.target === menu.current) drawer(false);
        }}
      >
        <div>{sidebar}</div>
      </dialog>
      <div className="content">
        {personal ? (
          <header>
            <button
              className="icon mobile"
              aria-label="Open menu"
              onClick={() => drawer(true)}
            >
              <Menu />
            </button>
            <button
              className="icon collapse"
              aria-label="Toggle sidebar"
              onClick={() => setCompact(!compact)}
            >
              <PanelLeft />
            </button>
            <button
              className="search"
              aria-label="Search stocks"
              onClick={() => open("Search")}
            >
              <Search />
              <span>Search stocks or companies…</span>
              <kbd>⌘ K</kbd>
            </button>
            <div className="session">
              <i />
              Market Open<small>14:30 PKT</small>
            </div>
            <div className="tools">
              <button
                className="icon theme"
                aria-label="Toggle light and dark"
                onClick={toggleTheme}
              >
                <Moon className="moon" />
                <Sun className="sun" />
              </button>
              <button
                className="icon relative"
                aria-label="Notifications"
                onClick={() => {
                  open("Notifications");
                  setUnread(false);
                }}
              >
                <Bell />
                {unread && <i />}
              </button>
              <button
                className="profile"
                aria-label="Profile"
                onClick={() => open("My profile")}
              >
                <img width="36" height="36" src="./profile.svg" alt="" />
                <span>
                  <b>Ali Raza</b>
                  <small>{w.pro ? "Pro member" : "Free member"}</small>
                </span>
                <ChevronDown />
              </button>
            </div>
          </header>
        ) : (
          <PublicBar
            page={page}
            toggleTheme={toggleTheme}
            menu={() => drawer(true)}
            open={open}
            member={member}
          />
        )}
        <main id="main" tabIndex={-1}>
          {!["home", "stock", "screener", "sectors", "predictions"].includes(
            page,
          ) && (
            <div className="page-title row">
              <div className="flex">
                <h1>{title}</h1>
                <small className="demo">Demo data</small>
              </div>
              <div className="flex">
                {page !== "settlements" && (
                  <span className="date">
                    <CalendarDays />
                    Wed, 18 Jun 2025
                  </span>
                )}
                <button
                  className="outline"
                  aria-label="Customize appearance"
                  onClick={() => open("Appearance")}
                >
                  <SlidersHorizontal />
                  <span>Customize</span>
                </button>
              </div>
            </div>
          )}
          <div key={screenKey} data-screen={active.slice(1)} className="page">
            {page === "sectors" ? (
              <Sectors id={id} range={sub} />
            ) : page === "screener" ? (
              <Screener w={w} id={id} />
            ) : ["markets", "watchlist"].includes(page) ? (
              <Markets w={w} page={page} sectorId={id} />
            ) : page === "stock" ? (
              <StockPage w={w} symbol={id} tab={sub} />
            ) : page === "settlements" ? (
              <Settlements symbol={id} tab={sub} date={date} period={period} />
            ) : page === "predictions" ? (
              <PredictionsPage w={w} symbol={id} selectedId={sub} />
            ) : page === "research" ? (
              <Research w={w} id={id} />
            ) : page === "academy" ? (
              <Academy w={w} id={id} index={sub} />
            ) : page === "community" ? (
              <Community />
            ) : page === "membership" ? (
              <Membership w={w} />
            ) : page === "studio" ? (
              <Studio w={w} kind={id} selectedId={sub} />
            ) : page === "dashboard" ? (
              <Dashboard
                w={w}
                detail={detail}
                edit={() => open("My Watchlist")}
              />
            ) : (
              <Home w={w} customize={() => open("Appearance")} />
            )}
          </div>
          <footer>
            <nav className="foot-links">
              <a href="#home">Home</a>
              <a href="#dashboard">My Dashboard</a>
              <a href="#membership">Membership</a>
              <a href="#community">Community</a>
              <a href="#studio">Owner Studio</a>
            </nav>
            Farsan PSX · Simulated market data for educational use
          </footer>
        </main>
      </div>
      <dialog
        aria-labelledby="modal-title"
        ref={dialog}
        className="modal"
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <div className="modal-body">
          <div className="row">
            <h2 id="modal-title">{screen}</h2>
            <button
              className="icon"
              aria-label="Close"
              onClick={() => open("")}
            >
              <X />
            </button>
          </div>
          {screen === "Log in" || screen === "Register" ? (
            <>
              <p>
                Explore the{" "}
                {screen === "Register" ? "free membership" : "member dashboard"}{" "}
                preview as Ali Raza. No account is created or credentials
                required.
              </p>
              <button
                className="primary"
                onClick={() => {
                  sessionStorage.setItem("farsan-preview", "on");
                  setMember(true);
                  open("");
                  location.hash = "dashboard";
                }}
              >
                Open My Dashboard
              </button>
            </>
          ) : screen === "Appearance" ? (
            <>
              <h3>Theme</h3>
              <div className="options">
                {themes.map((t, i) => {
                  const Icon = [Sun, Moon, Monitor][i];
                  return (
                    <button
                      key={t}
                      aria-pressed={mode === t}
                      onClick={() => setMode(t)}
                    >
                      <Icon />
                      {t}
                    </button>
                  );
                })}
              </div>
              <h3>Accent color</h3>
              <div className="options">
                {colors.map((t, i) => (
                  <button
                    key={t}
                    aria-pressed={accent === i}
                    onClick={() => setAccent(i)}
                  >
                    <i style={{ background: colorsHex[i] }} />
                    {t}
                  </button>
                ))}
              </div>
              <button className="primary" onClick={() => open("")}>
                Done
              </button>
            </>
          ) : screen === "My Watchlist" || screen === "Search" ? (
            <>
              <input
                name="symbol"
                aria-label="Filter stocks"
                autoComplete="off"
                type="search"
                value={query}
                placeholder="Search by symbol or company…"
                onChange={(e) => search(e.target.value)}
              />
              <div className="results">
                {filtered.map((s) => (
                  <button
                    className="result"
                    key={s[0]}
                    onClick={() =>
                      screen === "Search" ? detail(s) : toggle(s[0])
                    }
                  >
                    <Logo ticker={s[0]} />
                    <b>{s[0]}</b>
                    <small>{s[1]}</small>
                    {screen === "Search" ? (
                      <Change value={s[3]} />
                    ) : watch.includes(s[0]) ? (
                      <Check className="positive" />
                    ) : (
                      <Star />
                    )}
                  </button>
                ))}
                {!filtered.length && <p>No matching stocks. Try HBL or PPL.</p>}
              </div>
            </>
          ) : screen === "Stock preview" ? (
            <>
              <h3 className="flex">
                <Logo ticker={selected[0]} />
                {selected[0]} · {selected[1]}
              </h3>
              <p>
                Rs. {selected[2]} &nbsp; <Change value={selected[3]} /> &nbsp; ·
                &nbsp; Volume {selected[4]}M
              </p>
              <a
                className="link"
                href={"#stock/" + selected[0]}
                onClick={() => open("")}
              >
                Open stock details <ArrowUpRight />
              </a>
              <button className="primary" onClick={() => toggle(selected[0])}>
                {watch.includes(selected[0])
                  ? "Remove from watchlist"
                  : "Add to watchlist"}
              </button>
            </>
          ) : screen === "Notifications" ? (
            <>
              <p>
                New sample prediction for {w.ideas[0].symbol} ·{" "}
                {w.ideas[0].time}
              </p>
              <a className="link" href="#predictions" onClick={() => open("")}>
                View predictions
              </a>
            </>
          ) : (
            <>
              <p>Ali Raza · {w.pro ? "Pro member" : "Free member"}</p>
              <button className="link" onClick={() => open("Appearance")}>
                <Palette /> Customize dashboard
              </button>
              <br />
              <a className="link" href="#membership" onClick={() => open("")}>
                Membership
              </a>
              {member && (
                <button
                  className="link"
                  style={{ marginTop: 16 }}
                  onClick={() => {
                    sessionStorage.removeItem("farsan-preview");
                    setMember(false);
                    open("");
                    location.hash = "home";
                  }}
                >
                  Exit member preview
                </button>
              )}
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
