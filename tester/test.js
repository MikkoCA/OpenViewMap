const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    try {
        const extensionPath = path.resolve('e:/OpenViewMap');
        
        console.log("Launching Chrome with extension...");
        const browser = await puppeteer.launch({
            headless: "new",
            executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            args: [
                `--disable-extensions-except=${extensionPath}`,
                `--load-extension=${extensionPath}`
            ]
        });

        const page = await browser.newPage();
        await page.setViewport({ width: 1280, height: 800 });

        console.log("Opening OpenStreetMap...");
        await page.goto('https://www.openstreetmap.org/#map=15/60.17150/24.94140', { waitUntil: 'networkidle0' });
        await new Promise(r => setTimeout(r, 2000));

        let tiles = await page.evaluate(() => {
            return Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => img.src);
        });
        console.log("Tiles before extension activation:", tiles.slice(0, 3));

        console.log("Locating Service Worker...");
        const targets = await browser.targets();
        const backgroundPageTarget = targets.find(t => t.type() === 'service_worker' || t.url().includes('background.js'));
        
        if (backgroundPageTarget) {
            console.log("Found Service Worker. Setting storage...");
            const worker = await backgroundPageTarget.worker();
            if (worker) {
                 await worker.evaluate(async () => {
                     return new Promise((resolve) => {
                         chrome.storage.local.set({ osm_labels: true }, resolve);
                     });
                 });
                 console.log("Storage set (osm_labels: true).");
            } else {
                 console.log("No worker available on target.");
            }
        } else {
            console.log("Service worker target not found. Fallback: opening popup.");
            // We need extension ID. We don't know it. We'll wait.
        }

        console.log("Waiting 4 seconds for page reload and tiles...");
        await new Promise(r => setTimeout(r, 4000));
        
        const pages = await browser.pages();
        const osmPage = pages.find(p => p.url().includes('openstreetmap')) || page;

        let redirectedTiles = await osmPage.evaluate(() => {
            return Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => img.src);
        });
        console.log("Tiles DOM src after activation:", redirectedTiles.slice(0, 3));

        const screenshotPath = path.resolve('e:/OpenViewMap/tester/osm_test.png');
        await osmPage.screenshot({ path: screenshotPath });
        console.log("Screenshot saved to", screenshotPath);

        await browser.close();
        console.log("Done.");
    } catch (e) {
        console.error("Test failed:", e);
        process.exit(1);
    }
})();
