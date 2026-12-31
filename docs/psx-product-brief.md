# PSX education and research platform

**Product decision for review.** Start with an educator who publishes courses and stock outlooks. Give members a way to examine the data behind each outlook, follow changes and review outcomes. Keep real-money execution out of the initial scope unless separately requested. No brand, paid tier or market feed has been selected.

## What to borrow from the market

Research was limited to accessible public documentation, archived screenshots and independent descriptions. Direct access to live competitor sites was blocked. Current pricing, entitlements, complete feature sets and latency remain unverified. The ideas below are design proposals. A missing feature in a screenshot is weak evidence of a competitive gap.

| Reference and evidence | Observation | Product implication |
| --- | --- | --- |
| [PSX Terminal screenshots](https://github.com/kaleemlab/psx-terminal/tree/8db5c56/screenshots) and [API documentation](https://github.com/kaleemlab/psx-terminal/blob/8db5c56/API.md), July 2025 | Breadth bar, sortable Hot/Gainers/Losers lists and separate symbol chart. Mobile stacks two numbers per column and uses bottom tabs. The API describes different timestamp units for REST and streaming. | Retain the quick scan, label units clearly and preserve list position on return. Open stock details beside a list on desktop. Normalize timestamps before combining history and streams. |
| [BSL KSE-100](https://www.bsl.com.pk/indices/kse-100/) and [KMI-30](https://www.bsl.com.pk/indices/kmi-30/) via [independent IndexPK code](https://github.com/zain18jan2000/IndexPK/blob/HEAD/scraper/psx_index_scraper.py) | The integration expects sector, price, daily move, index weight, market cap and volume. This is indirect evidence for the BSL domain. Confirm the exact Bhayani Securities product before drawing broader conclusions. | Let a member compare a featured stock with its sector and benchmark. Explain how a heavily weighted stock can lift an index even when most stocks fall. Date index membership and weights. |
| Sarmaaya via [index integration](https://github.com/Zia-Ur-Rahman-Borj/Sarmaya-Financials-MCP) and [fund table example](https://github.com/Affan-devs/smit-Hackathon) | Public integrations describe index performance across periods, statistics, constituents, and fund NAV and YTD data. | Give every figure a date, period, definition and relevant comparison. Put a lesson explaining the metric next to it. Defer funds until the PSX workflow works well. |
| [Investify methodology](https://github.com/investifypk/psx-fear-greed-index) | Explains eight sentiment inputs, history and missing observations. | Publish the calculation behind every label and expose missing inputs. Do not use an unexplained confidence score. |
| [FinHisaab research interface](https://github.com/malikk908/finhisaab-psx-mcp) | Documents screening, announcement extracts and separate treatment of dividends in returns. | Connect a thesis to the actual filing, with a clear distinction between reported facts, interpretation and subsequent results. |
| [PSX Data Portal](https://dps.psx.com.pk/) via [third-party documentation](https://github.com/ahmedraza-96/psx-mcp-server) | Developers describe prices, indices, fundamentals, dividends and announcements. | Use authoritative source links and reconciliation checks. Public availability alone does not grant data distribution rights. |

## The experience to prototype first

A student signs in after market close, sees a new outlook on a watched stock, checks the report date, compares settlement percentages with the previous 20 sessions, opens the relevant lesson at the right chapter and follows updates. A week later the student can see what changed and read the owner's review. The entire journey should work from one stock page.

- **Public** — instructor profile with verifiable credentials and disclosures, course syllabus and sample lesson, methodology and permitted research archive. Explain who each course serves and what students will learn.
- **Member home** — what changed since last visit, followed stocks, new reports and resume lesson. If data is late, show the latest confirmed report date and a pending state.
- **Markets** — quick symbol search, watchlist, sector and index context, price and volume charts, filings and a link to settlement history. Use the same permanent stock URL everywhere.
- **Outlooks** — active, awaiting trigger, closed, expired and withdrawn. Filter by symbol, sector, horizon and author. Display historical outcomes alongside current work.
- **Learn** — structured modules with video, transcript, chart examples, quizzes and progress. Deep-link lessons to historical examples frozen to the data available at that time.
- **Owner studio** — create a course, reorder lessons, preview as a member, draft a prediction, attach sources, select audience, schedule in Pakistan time and publish. A separate queue handles stale data, corrections and outlooks due for review.

On desktop use a sortable list, selected stock chart and a collapsible evidence panel. On mobile show one task at a time with Home, Markets, Outlooks, Settlements and Learn. Keep filters and scroll state. Use tabular numerals, restrained dark and light themes, explicit plus/minus signs and text alternatives for charts. Avoid flashing the whole table on a quote change.

## A trustworthy prediction record

1. Separate the owner, editors and members. The owner manages publishing rights. Editors can prepare course material and research. Record who published each item and require multi-factor authentication for privileged accounts.
2. Capture symbol and market, thesis, horizon, supporting report versions, risks, conflicts or holdings disclosure and a measurable outcome rule. For a conditional scenario specify when observation begins, what triggers it, what invalidates it and when it expires.
3. On publication save the original text, evidence, audience, server timestamp and rule version. Later updates append signed-in author and time. Display correction history. Withdrawals remain visible in the record with an explanation, subject to lawful removal requirements.
4. Evaluate using only prices available after publication and after any entry condition. If the daily high and low crossed both thresholds and the order is unknown, mark it ambiguous. Do not credit a win. Adjust for corporate actions consistently and distinguish a price touch from an executable fill.
5. Report sample size, wins, losses, open, untriggered, expired, withdrawn and ambiguous cases. Publish the denominator and horizon. If showing hypothetical returns, disclose fees, slippage, dividends and benchmark methodology. Never present these as actual customer returns.

**Review before publishing stock calls.** Ask qualified Pakistani securities counsel to assess the owner's activities and compensation under current SECP research analyst and investment advisory requirements, disclosures, advertising and record keeping. Check broker affiliation and conflicts. A disclaimer or a members-only page cannot settle those questions. The course experience can be built independently.

## Settlement research

For aggregate stock analysis, request a sample and data dictionary from [NCCPL](https://www.nccpl.com.pk/) or an authorized provider. An [independent research example](https://github.com/Programmer-4-life/psx-settlement-anomaly) describes stock-level UIN settlement ratios. Verify definitions, reporting scope and release times against the actual licensed report before implementation.

**Illustrative example only.** If the report defines volume percentage as UIN settlement volume divided by traded volume, 600,000 shares divided by 1,000,000 gives 60%. Compared with a 20-session median of 42%, the difference is +18 percentage points. Show both volumes, the date and the history. This does not establish who bought, whether institutions accumulated or where the price will go.

- Keep traded value and volume separate. Use matched market segments and dates. Display missing or zero-denominator percentages as unavailable. Use the preceding 20 valid sessions and show sample size.
- Distinguish trade date, effective settlement date, publication time and ingestion time. A report released after the close cannot support a prediction published that morning. Preserve revisions and exact source versions.
- Validate file date, duplicate rows, units, totals and symbol mappings before release. Test with late, missing, duplicated and corrected files. An authorized CSV upload with preview and approval is a useful first integration.
- Separate aggregate data from an exchange settlement calendar and from private cash obligations. Calendars require current clearing schedules and holiday exceptions. Private balances require separate consent, an authorized broker connection, reconciliation and per-account isolation. Never expose investor identifiers.
- Get written rights for each dataset covering display, members-only use, historical storage, derived metrics, alerts and exports. Confirm real-time versus delayed access and relevant fees. Do not assume a competitor's API or open-source code license includes market data rights.

## Technical recommendation

Build a modular TypeScript application with one managed PostgreSQL database and a separate background worker in the same repository. Start with daily report publication and add streaming if the use case and license justify the cost.

| Layer | Initial choice | Reason and decision boundary |
| --- | --- | --- |
| Website | Next.js App Router, TypeScript, Tailwind CSS, accessible components | Pre-render the public catalog, render member pages securely, hydrate only interactive charts, filters and lesson controls. |
| Owner publishing | Payload CMS integrated with Next.js and PostgreSQL | Configure course and research forms, drafts, previews, roles and media metadata. Use a dedicated publication action with immutable snapshots for research. Standard CMS history alone is insufficient. |
| Data | PostgreSQL, typed queries, indexed daily series, background jobs | Store prices and settlement rows by instrument, segment, date and revision. Keep exchange and currency on instruments for later expansion. Use exact decimals for money. Precompute common summaries after validation. |
| Charts and tables | [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts) and TanStack Table | Load the chart only on stock screens. Include required attribution. Serve precomputed candles for the visible period. Evaluate advanced chart licensing separately if drawings and custom indicators are central. |
| Video | Managed adaptive streaming such as Cloudflare Stream, private file storage | Authorize the learner server-side, then issue short-lived playback tokens. Serve lessons at appropriate quality on mobile data. Keep video delivery off the application server. |
| Hosting | Managed Node container and worker near the database, CDN for public assets | Compare actual latency from Karachi, Lahore and Islamabad before selecting a region. Keep user-specific responses out of shared caches. Test backups and restores. |
| Optional live data | Licensed feed into a persistent service with snapshot plus incremental updates | For daily reports use cache refresh on publication. For live quotes share upstream connections, subscribe only to visible symbols, batch display updates and recover gaps from a fresh snapshot. Add Redis when multiple instances need shared state. |

**Access model.** Separate identity, course enrollment, research access and staff permissions. Check access on the server for every protected request, including previews, attachments, notifications and video tokens. If selling access, grant it from verified payment events, handle duplicated callbacks and revoke appropriately for refunds. Avoid putting private research in public metadata or cached pages.

**Performance goals to test, not measured results.** At the 75th percentile on mobile target LCP ≤2.5 seconds, INP ≤200 ms and CLS ≤0.1. Aim for cached market queries below 250 ms at the server at p95. Measure data age separately from page speed. Test on a midrange Android phone on constrained 4G during a simulated report release. Test a cold visit, repeated stock switches, playback resume, concurrent publication, dropped network and recovery. Track authorized access failures, report lag and duplicate alerts.

## Delivery order and validation

1. **Feasibility.** Obtain one sample settlement report, one representative course and one example outlook. Confirm commercial rights, publication permissions and audience. Test a single static prototype with the owner and five prospective members.
2. **First working release.** Owner publishes a lesson and a linked outlook, imports an approved report and previews the member view. Members can search a stock, see dated evidence, resume a lesson, follow updates and inspect corrections. Validate with synthetic data before using licensed records.
3. **Retention.** Add saved filters, opt-in daily summaries, outcome dashboards, quizzes and member access automation. Measure repeat visits after a new report, course completion, publication time and the percentage of resolved outlooks with a review. Avoid optimizing for trade frequency.
4. **Expansion.** Consider intraday tools, richer screening, portfolio imports and additional markets only after usage supports them. Real orders would require a separately scoped licensed broker relationship and order controls.

**Prototype acceptance test.** Can the owner publish without a developer? Can a member find the latest report for a stock, explain the percentage and locate the original forecast in under a minute? Can a non-member access any restricted material by copying a URL? Can a corrected file change a past forecast silently? The last two answers must be no.
