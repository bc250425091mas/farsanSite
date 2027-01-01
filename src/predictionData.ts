// Match the site's fixed market snapshot. Owner updates are observations, never orders.
export const asOf = "2025-06-18";
export const horizons = ["2–4 weeks", "1 week", "3 months"];
export type Action =
  | "Entry confirmed"
  | "Target hit"
  | "Target exit"
  | "Stopped"
  | "Manual exit"
  | "Expired"
  | "Withdrawn"
  | "Ambiguous"
  | "Note";
export type Update = {
  action: Action;
  date: string;
  note: string;
  price?: number;
};
export type Idea = {
  id: string;
  symbol: string;
  entry: string;
  targets: number[];
  stop: string;
  published: string;
  time: string;
  period: string;
  reason: string;
  pending?: boolean;
  updates: Update[];
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export const dateLabel = (day: string) => dateFormat.format(new Date(day));
export const ideaLink = (i: Idea) => "#predictions/" + i.symbol + "/" + i.id;
export const manageLink = (i: Idea) => "#studio/manage/" + i.id;
export const entryPrice = (i: Idea) => {
  const zone = i.entry.split("–").map(Number);
  return (zone[0] + zone.at(-1)!) / 2;
};
export function status(i: Idea) {
  switch (i.updates.at(-1)?.action) {
    case "Target exit":
      return "Target reached";
    case "Manual exit":
      return "Closed";
    case "Stopped":
      return "Stopped";
    case "Withdrawn":
      return "Withdrawn";
    case "Expired":
      return "Expired";
    case "Ambiguous":
      return "Ambiguous";
  }
  return i.pending && !i.updates.some((u) => u.action === "Entry confirmed")
    ? "Awaiting entry"
    : "Active";
}
export function openIdea(i: Idea) {
  return ["Active", "Awaiting entry"].includes(status(i));
}
export function exitPrice(i: Idea) {
  return openIdea(i) ? undefined : i.updates.at(-1)?.price;
}
export function hitCount(i: Idea) {
  const peak = Math.max(0, ...i.updates.map((u) => u.price ?? 0));
  return i.targets.filter((t) => peak >= t).length;
}
export function returnPct(i: Idea) {
  const exit = exitPrice(i);
  return exit === undefined ? undefined : (exit / entryPrice(i) - 1) * 100;
}
export function performance(ideas: Idea[]) {
  const closed = ideas
    .filter((i) => !openIdea(i))
    .sort((a, b) =>
      b.updates.at(-1)!.date.localeCompare(a.updates.at(-1)!.date),
    );
  const scored = closed.filter((i) => exitPrice(i) !== undefined);
  const returns = scored.map((i) => returnPct(i)!);
  const hits = scored.filter((i) => hitCount(i) > 0).length;
  const wins = returns.filter((n) => n > 0).length;
  const losses = returns.filter((n) => n < 0).length;
  const mean = returns.length
    ? returns.reduce((a, b) => a + b, 0) / returns.length
    : undefined;
  return {
    closed,
    scored,
    hits,
    mean,
    wins,
    losses,
    active: ideas.filter((i) => status(i) === "Active").length,
    waiting: ideas.filter((i) => status(i) === "Awaiting entry").length,
  };
}
export function validateLevels(entry: number, stop: number, targets: number[]) {
  if (!(stop > 0 && stop < entry))
    return "Enter a positive stop loss below the entry price.";
  if (
    !targets.length ||
    targets.some(
      (price, index) => !(price > (index ? targets[index - 1] : entry)),
    )
  )
    return "Set target 1 above entry, then add higher targets in order.";
  return "";
}
function sample(
  symbol: string,
  entry: string,
  targets: number[],
  stop: number,
  published: string,
  reason: string,
  updates: Update[] = [],
  period = horizons[0],
  time = dateLabel(published),
): Idea {
  return {
    id: symbol,
    symbol,
    entry,
    targets,
    stop: stop.toFixed(2),
    published,
    reason,
    period,
    time,
    updates,
  };
}
export const examples: Idea[] = [
  sample(
    "HUBC",
    "142 – 145",
    [158, 165, 172],
    136,
    asOf,
    "The price has moved above a two-week range. Watch whether turnover holds and the close stays above the prior range.",
    [],
    horizons[0],
    "28 min ago",
  ),
  sample(
    "OGDC",
    "228 – 232",
    [249, 258],
    221,
    asOf,
    "A recovery in oil and gas names coincides with higher settled volume. A close below support would weaken this view.",
    [],
    horizons[0],
    "2 hrs ago",
  ),
  sample(
    "SYS",
    "527 – 535",
    [566, 584, 605],
    512,
    "2025-06-17",
    "Higher lows suggest strengthening demand. Compare the next close with the sector before drawing conclusions.",
    [],
    horizons[0],
    "Yesterday",
  ),
  sample(
    "LUCK",
    "336",
    [350, 368, 382],
    323,
    "2025-06-12",
    "Watch for a breakout above the previous high on rising cement sector volumes.",
    [
      {
        action: "Target hit",
        price: 350,
        date: "2025-06-17",
        note: "First level reached. The next target remains open.",
      },
    ],
  ),
  sample(
    "HBL",
    "155 – 158",
    [166],
    151,
    "2025-06-11",
    "A recovery in bank shares may support a retest of the recent high.",
    [
      {
        action: "Target exit",
        price: 166,
        date: "2025-06-17",
        note: "Closed at the first target after the banking sector recovered.",
      },
    ],
  ),
  sample(
    "PPL",
    "191 – 194",
    [210, 218],
    185,
    "2025-06-04",
    "Look for support near the previous breakout level in oil and gas.",
    [
      {
        action: "Stopped",
        price: 185,
        date: "2025-06-12",
        note: "Support failed before the first target.",
      },
    ],
  ),
  sample(
    "FFC",
    "374",
    [390, 405, 420],
    360,
    "2025-05-23",
    "A higher low and improving turnover could support a rebound.",
    [
      {
        action: "Target hit",
        price: 390,
        date: "2025-05-29",
        note: "Turnover improved at the first target.",
      },
      {
        action: "Target exit",
        price: 405,
        date: "2025-06-03",
        note: "Closed at the second target as momentum slowed.",
      },
    ],
  ),
  sample(
    "PSO",
    "392",
    [415, 430],
    378,
    "2025-05-12",
    "The sector recovery could extend above resistance.",
    [
      {
        action: "Manual exit",
        price: 398,
        date: "2025-05-22",
        note: "Closed below target after turnover weakened.",
      },
    ],
  ),
  sample(
    "MEBL",
    "271",
    [284, 298],
    259,
    "2025-04-16",
    "A move through resistance could extend the recovery.",
    [
      {
        action: "Stopped",
        price: 259,
        date: "2025-04-23",
        note: "The price fell below support.",
      },
    ],
    "1 week",
  ),
  sample(
    "BOP",
    "11.50",
    [12, 12.6, 13.2],
    11,
    "2025-03-20",
    "Rising banking sector turnover may support a longer recovery.",
    [
      {
        action: "Target exit",
        price: 13.2,
        date: "2025-04-03",
        note: "All three targets reached.",
      },
    ],
    "3 months",
  ),
  sample(
    "KEL",
    "4.70",
    [5.05, 5.3],
    4.45,
    "2025-02-17",
    "Watch for a return to the previous trading range.",
    [
      {
        action: "Target exit",
        price: 5.05,
        date: "2025-02-24",
        note: "Closed at the first target.",
      },
    ],
    "1 week",
  ),
];

// Older previews stored one target and a status. Preserve owner posts and follow IDs.
type Legacy = Omit<Idea, "targets" | "published" | "updates"> & {
  target: string;
  status: string;
};
export function upgradeIdeas(saved: (Legacy | Idea)[]) {
  if (saved.every((i) => "targets" in i)) return saved as Idea[];
  const migrated = saved.map((i) => {
    if ("targets" in i) return i;
    const example = examples.find((e) => e.id === i.id);
    if (
      example &&
      example.symbol === i.symbol &&
      i.entry === example.entry &&
      Number(i.target) === example.targets[0]
    )
      return { ...example, reason: i.reason, period: i.period };
    const { target, status: old, ...rest } = i;
    const updates: Update[] = [];
    if (old === "Stopped" || old === "Target reached")
      updates.push({
        action: old === "Stopped" ? "Stopped" : "Target exit",
        price: old === "Stopped" ? +i.stop : +target,
        date: asOf,
        note: "Imported from the earlier preview.",
      });
    return { ...rest, targets: [+target], published: asOf, updates };
  });
  return [
    ...migrated,
    ...examples.filter((e) => !migrated.some((i) => i.id === e.id)),
  ];
}
