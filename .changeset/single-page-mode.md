---
'@scalar/api-reference': minor
---

Add a single-page mode for screens where the sidebar is visible (1000px and wider). Only one controller is expanded at a time, scrolling no longer changes the anchor or expands the next section, and the content area shows only the selected entry: a tag shows its description without its operations, and an operation shows on its own. The description built from `info.description` stays one block, so any of its headings shows the whole description and scrolls to the heading. Narrow screens keep the scrolling layout.
