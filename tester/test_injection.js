const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    try {
        const extensionPath = path.resolve('e:/OpenViewMap');
        console.log("Launching Chrome with extension for Injection Test...");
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

        console.log("Opening OSM...");
        await page.goto('https://www.openstreetmap.org/#map=15/60.17150/24.94140', { waitUntil: 'networkidle2' });
        
        console.log("Activating Toggle...");
        // Use browser script injection to toggle the storage
        const targets = await browser.targets();
        const backgroundPageTarget = targets.find(t => t.type() === 'service_worker');
        if (backgroundPageTarget) {
            const worker = await backgroundPageTarget.worker();
            await worker.evaluate(async () => {
                return new Promise((resolve) => {
                    chrome.storage.local.set({ osm_labels: true }, resolve);
                });
            });
        }

        // Wait for reload and injection
        await new Promise(r => setTimeout(r, 5000));
        
        // Re-open page after reload
        const pages = await browser.pages();
        const osmPage = pages.find(p => p.url().includes('openstreetmap')) || page;

        console.log("Checking for injected script and tile URLs...");
        const result = await osmPage.evaluate(() => {
            const tiles = Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => img.src);
            const isRedirected = tiles.some(src => src.includes('cartocdn.com'));
            return {
                tileCount: tiles.length,
                isRedirected,
                sample: tiles.slice(0, 1)
            };
        });

        console.log("Injection Result:", JSON.stringify(result, null, 2));

        const screenshotPath = path.resolve('e:/OpenViewMap/tester/osm_injection_verify.png');
        await osmPage.screenshot({ path: screenshotPath });
        console.log("Screenshot saved to", screenshotPath);

        await browser.close();
        console.log("Done.");
    } catch (e) {
        console.error("Test failed:", e);
        process.exit(1);
    }
})();
