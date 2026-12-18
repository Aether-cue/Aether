# Aether

**Aether** is a web-first, free, open-source 2D/3D game editor built on top of [GDevelop](https://github.com/4ian/GDevelop). It is designed to run directly in the browser (and install as a PWA) **without accounts, paywalls, or AI features**, with local browser storage and free bundled extensions.

## Live & Branch

- **Active branch:** `aether/web-free-assets-no-ai`
- **Deployment:** Automatically built, tested, and published to GitHub Pages via [`.github/workflows/deploy-web-pages.yml`](.github/workflows/deploy-web-pages.yml) on every push to `aether/web-free-assets-no-ai`.

## Key Differences from Upstream GDevelop

- **No accounts, subscriptions, or AI:** Authentication flows, paid asset store/templates, and Ask AI are disabled in the web app.
- **Browser-local project storage:** Projects are saved locally in IndexedDB with ZIP import/export (`game.json` + resources) in [`newIDE/app/src/ProjectsStorage/BrowserLocalStorageProvider/`](newIDE/app/src/ProjectsStorage/BrowserLocalStorageProvider/).
- **Bundled extensions & runtime:** Official GDevelop extensions, 34 attributed community extensions, the GDJS preview runtime, and the local Piskel pixel-art editor are bundled directly in the GitHub Pages build.
- **Builda & Agent exports:**
  - **PC (Automatic):** Uses the free `Aether Builda Bridge` browser extension ([`newIDE/app/scripts/aether-builda-bridge/`](newIDE/app/scripts/aether-builda-bridge/), packaged as `downloads/aether-builda-bridge.zip` during CI) to pass `builda-game.zip` to `ai.builda.game` without any backend or paid proxy.
  - **Mobile / AI Agent (Manus / CLI):** Generates `builda-agent-package.zip` (`builda-game.zip` + `BUILD_WITH_AGENT.md`) and platform agent export packages (`aether-agent-package.zip` + `BUILD_FOR_AGENT.md`).
- **Web UI & Mobile:** Includes `Material You` and `Material You Black` web themes, PWA install view, and mobile portrait scene editor improvements.

## Architecture

| Directory | Description |
| --- | --- |
| `Core` | Core C++ classes describing game structure and IDE tools. |
| `GDJS` | TypeScript HTML5/WebGL game engine (PixiJS + Three.js). |
| `GDevelop.js` | WebAssembly/JS bindings of `Core`, `GDJS`, and `Extensions`. |
| `newIDE` | React-based game editor, web app, and browser exporters. |
| `Extensions` | Built-in engine extensions (2D/3D physics, behaviors, objects). |

## Local Development

```bash
cd newIDE/app
npm install
npm start
```

To package the `Aether Builda Bridge` browser extension locally:

```bash
cd newIDE/app
node scripts/package-builda-extension.js
```

## License & Attribution

- Aether is based on **GDevelop** by Florian Rival and contributors.
- `Core`, `GDJS`, `newIDE`, and `Extensions` are under the **MIT license** (see [LICENSE.md](LICENSE.md)).
- The name GDevelop and its logo are the exclusive property of Florian Rival.
- Community extensions bundled in `newIDE/app/scripts/community-extensions/` include their individual licenses and attributions.
