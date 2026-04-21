const puppeteer = require('puppeteer');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    });

    const page = await browser.newPage();
    
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));

    await page.goto('https://www.openstreetmap.org/#map=15/60.17150/24.94140', { waitUntil: 'networkidle2' });

    const result = await page.evaluate(() => {
        const tiles = Array.from(document.querySelectorAll('.leaflet-tile-pane img')).map(img => img.src);
        
        const testMatch = (src) => {
            const match = src.match(/\/(\d+)\/(\d+)\/(\d+)\.(?:png|webp|pbf|mvt)/);
            return match ? { matched: true, z: match[1], x: match[2], y: match[3] } : { matched: false };
        };

        return tiles.map(src => ({
            src,
            ...testMatch(src)
        })).slice(0, 5); // Just first 5
    });

    console.log(JSON.stringify(result, null, 2));

    await browser.close();
})();
