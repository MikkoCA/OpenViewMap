const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    try {
        const extensionPath = path.resolve('e:/OpenViewMap');
        console.log("Launching Chrome with console logging...");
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

        // Capture all console logs from the page
        page.on('console', msg => {
            console.log(`PAGE [${msg.type()}]: ${msg.text()}`);
        });

        console.log("Opening OSM...");
        await page.goto('https://www.openstreetmap.org/#map=15/60.17150/24.94140', { waitUntil: 'networkidle2' });
        
        console.log("Activating Toggle...");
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

        console.log("Waiting for results...");
        await new Promise(r => setTimeout(r, 8000));
        
        const osmPage = (await browser.pages()).find(p => p.url().includes('openstreetmap')) || page;
        const result = await osmPage.evaluate(() => {
            const tiles = Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => img.src);
            const isRedirected = tiles.some(src => src.includes('cartocdn.com'));
            return {
                tileCount: tiles.length,
                isRedirected,
                sample: tiles.slice(0, 1)
            };
        });

        console.log("Final Evaluation:", JSON.stringify(result, null, 2));
        await osmPage.screenshot({ path: path.resolve('e:/OpenViewMap/tester/osm_debug.png') });

        await browser.close();
        console.log("Done.");
    } catch (e) {
        console.error("Test failed:", e);
        process.exit(1);
    }
})();
