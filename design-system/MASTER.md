# Farsan PSX interface

This English-only PSX prototype uses illustrative prices, reports, predictions, accounts and company marks. Login, registration, membership and alerts demonstrate the interface. There is no market feed, authentication, background monitoring, order entry, payment processing or remote publishing.

## Public market overview

[Desktop](home-1440.png) · [Phone](home-375.png) · [Dark mode](home-dark.png)

The root URL and `#home` open the market overview. Use the sticky horizontal navigation on public pages and move navigation into a drawer on smaller screens. Keep search within reach. Each wordmark returns home.

Start with the market status, demo label and four selectable indices. Pair the chart with market breadth and trading totals. Pair sortable movers with the interactive sector heatmap. Follow these with dated settlement highlights, investor flows, predictions, announcements, news and courses. Keep the skyline illustration in the Academy.

Preserve at least four complete stock rows at 1280 × 720 and two at 375 × 812. On narrow screens, shorten the chart, arrange indices in two columns and prioritize symbol, price, percentage change, volume and the watchlist action. Allow wide report tables to scroll inside their panels.

## Member and owner screens

[My Dashboard](light.png) · [Dark](dark.png) · [Phone](mobile.png) · [Teal](teal.png) · [Violet](violet.png) · [Appearance settings](accents.png) · [Side by side](comparison.png)

Use `#dashboard` for My Dashboard. Lead with the member’s sample portfolio and saved stocks. Keep followed predictions, price alerts, saved filters, course progress, notifications and membership here. Use the sidebar for personal tools and Owner Studio.

[Markets](markets-1280.png) · [Settlements](settlements-1280.png) · [Predictions](predictions-1280.png) · [Academy](academy-1280.png) · [Mobile Academy](academy-375.png) · [Owner Studio](studio-1280.png) · [Publish a prediction](studio-prediction-1280.png)

### Predictions and performance

[Prediction list](predictions-1440.png) · [Phone](predictions-375.png) · [Dark theme](predictions-dark.png) · [Record an update](prediction-update-1440.png) · [Performance](performance-1440.png)

Open `#predictions` to compare entry prices, stops and up to three targets. Select a symbol for the full rationale, price levels and dated history. On phones keep symbols pinned while the table scrolls and bring the selected detail into view. Link to a specific record by symbol and ID, for example `#predictions/HUBC/HUBC`. Follows use that same ID in Stock Details and My Dashboard.

Use `#studio/prediction` to draft an outlook. Publish it as active or awaiting entry. The stop must be below the entry and each successive target must be higher. In Owner Studio, select a published prediction or use the Owner Studio link on its detail panel. Confirm entry before recording hits. Use Target hit to keep the outlook active at an intermediate level and Target exit to close it. Confirmed updates append a dated note without changing the published levels. The demo calendar ends on 18 June 2025. The preview has no authentication or automatic price monitoring.

Use `#predictions/performance` to filter by closing date and horizon. Only records with an exit price are scored. Target accuracy measures the fraction that reached the first target, including later stop-outs. Each higher target uses only eligible scored records. Profitable exits measure prices above entry. Average return uses one exit per prediction, the midpoint of any entry zone and equal weighting. Results are illustrative and exclude fees, dividends, slippage and partial exits. Unscored closures remain visible.

### Sector analysis

[Desktop](sectors-1440.png) · [Phone](sectors-375.png) · [History in dark mode](sectors-dark.png) · [UIN settlements](sectors-settlements.png)

Open `#sectors` from the navigation, the home heatmap heading, Markets or the Stock Details comparison. A link such as `#sectors/Banks/1M` preserves the selected sector and return period. The heatmap tiles still open the filtered market list.

Rank all eight sectors by performance, settlement or historical return. Keep all eight rows visible at 1280 × 720. On phones, pin the sector name and scroll the other columns horizontally. Selecting a sector brings its chart and leading stocks into view. Each symbol links to Stock Details and its UIN percentage links to the settlement report.

Use the same prices and share counts as Stock Details. For each period, compare the sector’s aggregate market value to its starting value and weight the return by its starting share of the 12-stock sample. The sector contributions sum to the sample return before rounding. This is an illustrative portfolio, separate from the PSX indices. The comparison chart uses five-minute closes for 1D and daily closes otherwise.

UIN figures always use the latest completed report. Divide total settled shares by total traded shares across the sector, then compare with the mean of the preceding 20 daily sector ratios. Display the report date separately from the quote date.

### Advanced stock screener

[Desktop](screener-1440.png) · [Phone](screener-375.png) · [Dark theme](screener-dark.png) · [Settlement filter](screener-settlements.png)

Open `#screener` to compare PSX stocks. Pick a preset or combine market, fundamental, settlement and technical filters. High settlement requires a UIN settlement ratio of at least 60% and a difference of at least 5 percentage points above the previous 20 sessions’ average. Keep quote and settlement dates visible separately.

Switch column groups without losing filters. A symbol opens Stock Details and its UIN percentage opens the corresponding settlement report. Export CSV uses the current matches and sort order. Keep nine full rows visible at 1280 × 720 in the default view. On phones, collapse filters and pin the symbol while scrolling the other columns.

Save filters stores a named screen in this browser, including the view and sort order. Reopen it from My Dashboard or Saved screens. Reset clears the current filters and preserves saved screens. Deleting a saved screen requires confirmation.

### Stock details

[Desktop](stock-1440.png) · [Mobile](stock-375.png) · [Dark theme](stock-dark.png) · [Financial results](stock-financials.png)

Use `#stock/HUBC` for the overview. Keep price, daily change, volume, market cap, the 52-week range and the watchlist control in a sticky header. Link each section by symbol, for example `#stock/HUBC/technicals`. On phones, scroll the section links horizontally and keep the active link visible.

Default to a three-month candle chart. The one-day view uses five-minute bars. Longer views use daily bars with optional 20- and 50-session simple moving averages. Hover, touch or use the arrow keys on the chart to inspect values. Returns compare the current quote with the closing price before the selected window. RSI and MACD use daily closes. Support and resistance use the rolling 20-session low and high.

Keep market and settlement dates distinct. Link the selected settlement period to the matching full report. Use the same browser storage as My Dashboard and Owner Studio for saved stocks, published ideas and follows. Prices, financials and notices are illustrative. Quarterly examples sum to the latest trailing year before display rounding.

### Settlement reports

[Stock rankings and UIN history](settlements-1440.png) · [Phone](settlements-375.png) · [Dark theme](settlements-dark.png) · [Foreign investor flows](fipi-1440.png)

Use `#settlements` to open the latest sample report. A link such as `#settlements/HUBC/UIN/2025-06-17/10` restores the symbol, report, date and session count. The default report is from 17 June 2025 and the market snapshot is from 18 June. Dates and amounts are illustrative. The sample calendar is not an official PSX calendar.

On desktop, keep the sortable stock list beside the selected symbol’s chart and dated table. On phones, place the chart first. The chart supports pointer, touch and arrow-key inspection. A dashed line marks the mean of the 20 sessions preceding the chosen report date. The 5D, 10D and 20D controls change the visible history while keeping that baseline fixed. Show differences in percentage points.

Compare settled and traded volume from the same session. FIPI and LIPI show aggregate purchases, sales and signed net flows in millions of Pakistani rupees. Export CSV uses the selected report and current stock filters. History CSV uses the displayed session window for one stock or investor report.

Try starring a stock on the homepage, opening its details, following the settlement link and opening the related lesson. Publish a sample prediction in Owner Studio, follow it in Predictions and review it on My Dashboard. Use sample content only. Changes stay in browser storage. Built-in lessons have slides. A newly added course accepts a public YouTube link and loads the player only on request.

## Shared styling and verification

Use Geist with tabular figures. White panels sit on a pale slate background. Blue marks actions and selected views. Pair green and red with signed values for gains and losses. Customize offers light and dark themes and blue, teal or violet accents. These choices persist in the browser.

Use the color and typography variables in `src/style.css`. The compact layout in `src/home.css` uses 16 px panel padding, 14 px gaps and 12 px corners on desktop. Reduce spacing before reducing type size. Retain keyboard focus and readable labels.

Run `npm ci` and `npm run dev` to review the site. Run `npm run build` for type checking and a static build. With the development server running on port 5173, run `npm test` for Chromium layout and interaction checks and to refresh these screenshots. Set `CHROMIUM_PATH` to override the browser path.
