const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    try {
        const extensionPath = path.resolve('e:/OpenViewMap');
        console.log("Launching Chrome for FINAL Layer Manager Test...");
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

        console.log("Opening OSM (CyclOSM Layer)...");
        await page.goto('https://www.openstreetmap.org/#map=15/60.17150/24.94140&layers=Y', { waitUntil: 'networkidle2' });
        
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

        // Give it time to load the new layer and hide the old one
        await new Promise(r => setTimeout(r, 10000));
        
        const osmPage = (await browser.pages()).find(p => p.url().includes('openstreetmap')) || page;
        const result = await osmPage.evaluate(() => {
            const tiles = Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => ({
                src: img.src,
                opacity: img.style.opacity,
                zIndex: img.parentElement.style.zIndex
            }));
            
            const cartoCount = tiles.filter(t => t.src.includes('cartocdn.com')).length;
            const osmCount = tiles.filter(t => t.src.includes('openstreetmap.org')).length;
            const osmHidden = tiles.filter(t => t.src.includes('openstreetmap.org') && (t.opacity === '0' || t.opacity === '0.0001')).length;

            return {
                cartoCount,
                osmCount,
                osmHiddenTotal: osmHidden,
                sample: tiles.slice(0, 2)
            };
        });

        console.log("Final Report:", JSON.stringify(result, null, 2));
        await osmPage.screenshot({ path: path.resolve('e:/OpenViewMap/tester/osm_final_fix.png') });

        await browser.close();
        console.log("Done.");
    } catch (e) {
        console.error("Test failed:", e);
        process.exit(1);
    }
})();
