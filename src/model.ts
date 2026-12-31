import { useEffect, useState } from "react";
import { stocks, noise, type Stock } from "./data";

export function useLocal<T>(name: string, initial: T) {
  const key = "farsan.demo." + name;
  const [value, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, set] as const;
}

export const sectors = [
  "Oil & gas",
  "Oil & gas",
  "Banks",
  "Technology",
  "Banks",
  "Cement",
  "Power",
  "Telecom",
  "Power",
  "Banks",
  "Oil marketing",
  "Fertilizer",
];
export function metrics(s: Stock) {
  const i = stocks.indexOf(s);
  const sector = sectors[i];
  const pe = [7.5, 8.8, 5.2, 23.6, 9.2, 11.2, 0, 0, 6.5, 4.2, 5.8, 9.5][i];
  const yieldPct = [6.2, 4.2, 10.3, 1.5, 8.1, 3.7, 0, 0, 9.8, 5.2, 4.3, 11.3][
    i
  ];
  const ratio = [65, 32, 48, 74, 53, 59, 25, 18, 72, 44, 56, 61][i];
  const prior = Array.from({ length: 20 }, (_, j) =>
    Math.round(29 + noise(i * 25 + j + 2) * 39),
  );
  // The last completed report predates the dashboard session.
  const traded = [
    20.5, 10.2, 11.4, 7.9, 10.5, 9.6, 72.3, 63.9, 38.5, 28.9, 31.5, 22.8,
  ][i];
  const avg = prior.reduce((a, b) => a + b) / 20;
  return {
    sector,
    pe,
    yieldPct,
    ratio,
    prior,
    avg,
    traded,
    uin: (traded * ratio) / 100,
    shariah: [0, 1, 3, 4, 5, 8, 11].includes(i),
  };
}
export const findStock = (ticker?: string) =>
  stocks.find((s) => s[0] === ticker) ?? stocks[0];
export type Idea = {
  id: string;
  symbol: string;
  entry: string;
  target: string;
  stop: string;
  time: string;
  period: string;
  reason: string;
  status: string;
};
export const examples: Idea[] = [
  [
    "HUBC",
    "142 – 145",
    "158.00",
    "136.00",
    "28 min ago",
    "Active",
    "The price has moved above a two-week range. Watch whether turnover holds and the close stays above the prior range.",
  ],
  [
    "OGDC",
    "228 – 232",
    "249.00",
    "221.00",
    "2 hrs ago",
    "Active",
    "A recovery in oil and gas names coincides with higher settled volume. A close below support would weaken this view.",
  ],
  [
    "SYS",
    "527 – 535",
    "566.00",
    "512.00",
    "Yesterday",
    "Active",
    "Higher lows suggest strengthening demand. Compare the next close with the sector before drawing conclusions.",
  ],
  [
    "HBL",
    "155 – 158",
    "166.00",
    "151.00",
    "11 Jun 2025",
    "Target reached",
    "The sample reached its target after a recovery in bank shares.",
  ],
  [
    "PPL",
    "191 – 194",
    "210.00",
    "185.00",
    "04 Jun 2025",
    "Stopped",
    "The price fell below the sample stop before reaching the target.",
  ],
].map(([symbol, entry, target, stop, time, status, reason]) => ({
  id: symbol,
  symbol,
  entry,
  target,
  stop,
  time,
  status,
  reason,
  period: "2–4 weeks",
}));
export type Lesson = { title: string; summary: string; video?: string };
export type Course = {
  id: string;
  title: string;
  summary: string;
  pro: boolean;
  lessons: Lesson[];
};
export const courses: Course[] = [
  {
    id: "basics",
    title: "Understanding the PSX",
    summary:
      "Read an index, follow a stock and compare its performance with the market.",
    pro: false,
    lessons: [
      {
        title: "How the KSE-100 works",
        summary:
          "An index combines price movements using company weights. If one stock has a 10% weight and rises 2%, its contribution is about 0.2 percentage points, assuming all other prices and weights stay fixed.",
      },
      {
        title: "Price and volume",
        summary:
          "Volume counts shares traded. Traded value counts rupees. Two shares with identical volume can have very different turnover in rupees.",
      },
      {
        title: "Building a watchlist",
        summary:
          "Choose a few symbols from different sectors. Compare them against the index over the same period, and keep a note of their next reporting dates.",
      },
    ],
  },
  {
    id: "flows",
    title: "Reading settlement data",
    summary:
      "Explore UIN reports and distinguish settlement activity from investor flows.",
    pro: false,
    lessons: [
      {
        title: "Settlement ratios",
        summary:
          "Divide UIN settled volume by traded volume for the same market and session. With 600,000 shares settled out of one million traded, the ratio is 60%. It does not identify the buyer.",
      },
      {
        title: "Comparing sessions",
        summary:
          "A move from 42% to 60% is an increase of 18 percentage points. Compare several sessions, and check whether a small volume denominator explains the change.",
      },
      {
        title: "FIPI and LIPI",
        summary:
          "FIPI groups foreign portfolio flows and LIPI groups local flows. Net buying equals purchases less sales. A sector figure cannot tell us which individual stock was bought.",
      },
    ],
  },
  {
    id: "risk",
    title: "Risk and trade planning",
    summary:
      "Build a written thesis with entry conditions, risk limits and a review date.",
    pro: true,
    lessons: [
      {
        title: "Defining invalidation",
        summary:
          "Describe in advance which observation would disprove the thesis. A price gap can cross a stop level without an execution at that level.",
      },
      {
        title: "Reviewing outcomes",
        summary:
          "Keep open, expired, untriggered and closed ideas separate. Compare all completed scenarios, including losses, over consistent periods.",
      },
    ],
  },
];
export type Article = {
  id: string;
  title: string;
  symbol: string;
  category: string;
  body: string;
};
export const articles: Article[] = [
  {
    id: "breadth",
    title: "Is the rally broad or concentrated?",
    symbol: "HBL",
    category: "Market brief",
    body: "The sample KSE-100 is up 1.05%. Both HBL and BOP are higher while MEBL is down. Looking at the number of rising companies alongside the weighted index helps separate broad participation from a move in a handful of large stocks.",
  },
  {
    id: "energy",
    title: "What the settlement figures say about power stocks",
    symbol: "HUBC",
    category: "Sector note",
    body: "HUBC shows a 72% UIN settlement ratio in this example. KEL has more shares traded but a smaller share settled. The difference illustrates why raw volume and the settlement percentage should be read together.",
  },
  {
    id: "filing",
    title: "Board meeting to consider financial results",
    symbol: "OGDC",
    category: "Announcement",
    body: "In this illustrative notice, the board will meet on 25 June to review quarterly results. A meeting notice gives a date only. Look for a separate results disclosure before recording dividends or earnings.",
  },
];
export function useWorkspace() {
  const [watch, setWatch] = useLocal<string[]>(
    "watch",
    stocks.slice(0, 6).map((s) => s[0]),
  );
  const [pro, setPro] = useLocal("pro", false);
  const [ideas, setIdeas] = useLocal("ideas", examples);
  const [library, setLibrary] = useLocal("courses", courses);
  const [research, setResearch] = useLocal("research", articles);
  const [done, setDone] = useLocal<string[]>("done", []);
  function toggle(ticker: string) {
    setWatch((w) =>
      w.includes(ticker) ? w.filter((s) => s !== ticker) : [...w, ticker],
    );
  }
  return {
    watch,
    toggle,
    pro,
    setPro,
    ideas,
    setIdeas,
    library,
    setLibrary,
    research,
    setResearch,
    done,
    setDone,
  };
}
export type Workspace = ReturnType<typeof useWorkspace>;
