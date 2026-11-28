# Frontend
Plain scripts share the `ATK` namespace (no ES modules, so the app runs from disk). Each page file sets `data-page`; `app.js` renders the shell, loads data, then calls `ATK.pages[page]`. Colours and spacing are CSS variables in `css/style.css`; dark mode is `[data-theme=dark]`. Thresholds and preferences live in `ATK.settings` (localStorage).
