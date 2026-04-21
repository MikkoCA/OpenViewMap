# Map Quizzer Pro

A Chrome extension that hides map labels on OpenStreetMap and Google Maps for geography practice and quizzing.

## Features

- **Hide labels on OpenStreetMap** -- swaps raster tiles with label-free CartoDB Voyager tiles and strips text layers from vector map styles (Shortbread, MapTiler).
- **Hide labels on Google Maps** -- toggles Google's native label visibility control.
- **Floating UI panel** -- in-page toggle accessible by clicking the extension icon, with state persistence across reloads.
- **Vector map interceptor** -- intercepts `style.json` fetch requests in the MAIN world to programmatically remove symbol layers from vector tile styles.
- **CSP bypass** -- uses `declarativeNetRequest` to remove Content-Security-Policy headers on OSM so the injected scripts can run.

## Supported Sites

| Site | Domain |
|------|--------|
| OpenStreetMap | `openstreetmap.org` |
| Google Maps | `google.com/maps`, `google.fi/maps` |

## Installation

1. Clone the repository:
   ```
   git clone https://github.com/MikkoCA/OpenViewMap.git
   ```
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `OpenViewMap` folder.
5. The extension icon appears in the toolbar.

## Usage

1. Navigate to OpenStreetMap or Google Maps.
2. Click the extension icon to open the floating panel.
3. Toggle **Hide Map Labels** on/off.
4. Alternatively, use the popup by right-clicking the extension icon and selecting the site-specific toggle.

## Project Structure

```
OpenViewMap/
  manifest.json              # Chrome Extension manifest (MV3)
  src/
    scripts/
      background.js          # Service worker: CSP bypass rules, icon click handler
      content.js             # Content script: tile swapping, UI panel, state management
      inject.js              # MAIN world script: fetch interceptor for vector styles
      osm_patch.js           # Leaflet layer manager: overlay no-label tile layer
    styles/
      content.css            # Floating panel styles, label-hiding CSS rules
    popup/
      popup.html             # Extension popup UI
      popup.js               # Popup toggle logic
  tester/                    # Puppeteer-based integration tests
```

## How It Works

### OpenStreetMap (Raster Tiles)
A `MutationObserver` watches for new `<img>` elements in the Leaflet tile pane. When labels are hidden, tile URLs are rewritten to point to CartoDB's `voyager_nolabels` tileset.

### OpenStreetMap (Vector Tiles)
The `inject.js` script runs in the page's MAIN world and monkey-patches `window.fetch`. When a vector style JSON is fetched, all layers with `type: "symbol"` are stripped before the response reaches MapLibre GL.

### Google Maps
The extension locates Google's internal label toggle button (`button[jsaction="layerswitcher.intent.labels"]`) and programmatically clicks it to match the desired state.

## Testing

Tests use Puppeteer and are located in the `tester/` directory.

```bash
cd tester
npm install
node test_osm.js
node test_gmaps.js
```

## License

MIT
