const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    try {
        const extensionPath = path.resolve('e:/OpenViewMap');
        console.log("Launching Chrome with extension for multi-layer test...");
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

        async function verifyLayer(layerName, layerUrl) {
            console.log(`\nTesting layer: ${layerName}...`);
            await page.goto(layerUrl, { waitUntil: 'networkidle2' });
            
            // Activate extension for OSM if not already active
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

            await new Promise(r => setTimeout(r, 3000));
            
            const tiles = await page.evaluate(() => {
                return Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => img.src);
            });
            
            const redirected = tiles.some(src => src.includes('cartocdn.com'));
            console.log(`${layerName} Redirected: ${redirected}`);
            console.log(`${layerName} Sample tiles:`, tiles.slice(0, 2));

            const screenshotPath = path.resolve(`e:/OpenViewMap/tester/osm_${layerName.toLowerCase()}.png`);
            await page.screenshot({ path: screenshotPath });
            console.log(`${layerName} screenshot saved.`);
            return redirected;
        }

        // Test URLs for different layers
        await verifyLayer("Standard", "https://www.openstreetmap.org/#map=15/60.17150/24.94140");
        await verifyLayer("CyclOSM", "https://www.openstreetmap.org/#map=15/60.17150/24.94140&layers=Y");
        await verifyLayer("Transport", "https://www.openstreetmap.org/#map=15/60.17150/24.94140&layers=T");
        await verifyLayer("Humanitarian", "https://www.openstreetmap.org/#map=15/60.17150/24.94140&layers=H");

        await browser.close();
        console.log("\nMulti-layer test done.");
    } catch (e) {
        console.error("Test failed:", e);
        process.exit(1);
    }
})();
