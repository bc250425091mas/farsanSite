---
name: website-smoke-test
description: Use when checking a website before release or verifying that page loads, links, forms and responsive interactions work after changes.
---

# Website smoke test

1. Read the project instructions and scripts. Run the documented build and relevant tests. Start the local development server or reuse a verified running instance. For a plain static site, serve only the public files from their directory using python3 -m http.server 8000 --bind 127.0.0.1.
2. Request the target route and check for expected page content. Verify key stylesheet, script and image responses. Watch for fallback HTML returned for missing assets.
3. In an available browser, exercise navigation and the main user journey on mobile and desktop. Check keyboard focus, menu dismissal, form validation, console errors and failed requests. Use test data and avoid live submissions or purchases.
4. Reproduce failures with the smallest sequence of steps. Record the route, viewport, expected behavior and actual result. Separate passed, failed and unrun checks. HTTP checks alone cannot confirm interactive behavior.
5. Stop temporary servers you started solely for testing unless the user wants them running.
