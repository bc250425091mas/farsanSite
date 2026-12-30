# farsanSite UI and UX

Apply this workflow to every user-facing page and shared component. Read the relevant SKILL.md files under .agents/skills/ for each stage.

1. Identify the visitor's main task and the action that completes it. Review adjacent pages, brand assets and shared components first.
2. Use ui-ux-pro-max for design decisions. Run its search from the repository root with `python3 .agents/skills/ui-ux-pro-max/scripts/search.py "project keywords" --design-system`. Treat suggestions as starting points. On the first UI implementation, document the chosen visual direction in design-system/MASTER.md and define shared tokens in the site's styling layer. Reuse that system across routes and update it when conventions change.
3. Use frontend-design for hierarchy, imagery and composition. Keep typography, semantic colors, spacing, radius and motion consistent. Reuse navigation, buttons, fields and feedback patterns. Make the primary action clear and provide useful loading, empty, success and recovery states where applicable.
4. Use responsive-design to build mobile first. Keep controls comfortable to tap, use semantic landmarks and labels, preserve keyboard order and visible focus, and meet WCAG 2.2 AA contrast. Use brief transitions to explain state changes and honor reduced motion.
5. Review changed UI files with web-design-guidelines. Run website-smoke-test on affected journeys, including a second route when shared components change. Check narrow and wide layouts, keyboard use and overflow. Report checks run, defects and any verification gaps.
