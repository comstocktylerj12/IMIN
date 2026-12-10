# Archive: retired design-system files

These files are kept for reference only. They aren't loaded by the app or the style guide, and they're outside audit scope. They are not deleted.

| File | Retired | Why | Decision |
|---|---|---|---|
| `components.css` | 2026-12-07 | The `ds-` component layer (`.ds-btn--primary`…) was never loaded by the app. The real components are in `styles.css` and `shared.jsx`. | D-008 |
| `ds-audit/style-guide-legacy.html` | 2026-12-07 | The old static guide demonstrated the `ds-` classes, not the app's real ones. It has been replaced by the live `style-guide.html`. | D-008 |
| `handoff_components.jsx`, `handoff_doc.jsx` | 2026-12-07 | Never loaded by `index.html`. They still reference the removed hue aliases (`--blue`). | D-013 |
| `review.jsx` | 2026-12-08 | The evidence-coding workbench (relevance per case, issue codes) was replaced by the new Triage workflow in `triage.jsx`. It is no longer loaded by `index.html`. | D-037 |
