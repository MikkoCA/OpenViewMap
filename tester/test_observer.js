const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    const extensionPath = path.resolve('e:/OpenViewMap');
    const browser = await puppeteer.launch({
        headless: "new",
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        args: [
            `--disable-extensions-except=${extensionPath}`,
            `--load-extension=${extensionPath}`
        ]
    });

    const page = await browser.newPage();
    
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('response', response => {
        if (response.url().includes('cartocdn.com')) {
            console.log('NETWORK: CartoCDN tile response! Status:', response.status());
        }
    });
    page.on('requestfailed', request => {
        if (request.url().includes('cartocdn.com')) {
            console.error('NETWORK: CartoCDN request FAILED:', request.failure().errorText);
        }
    });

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

    await new Promise(r => setTimeout(r, 5000));

    const osmPage = (await browser.pages()).find(p => p.url().includes('openstreetmap')) || page;
    const result = await osmPage.evaluate(() => {
        const tiles = Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => img.src);
        return {
            hasClass: document.documentElement.classList.contains("hide-map-labels"),
            tileCount: tiles.length,
            cartoCount: tiles.filter(src => src.includes('cartocdn.com')).length,
            swappedDataCount: document.querySelectorAll('img[data-swapped]').length,
            sample: tiles.slice(0, 5)
        };
    });

    console.log("Result:", JSON.stringify(result, null, 2));
    await osmPage.screenshot({ path: path.resolve('e:/OpenViewMap/tester/osm_observer_screenshot.png') });

    await browser.close();
})();
