const puppeteer = require('puppeteer');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    });

    const page = await browser.newPage();
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));

    console.log("Loading OSM...");
    await page.goto('https://www.openstreetmap.org/#map=15/60.17150/24.94140', { waitUntil: 'networkidle2' });

    console.log("Clicking Vector Layer...");
    await page.click('.control-layers .control-button');
    await new Promise(r => setTimeout(r, 1000));
    
    // Find MapTiler radio
    await page.evaluate(() => {
        const radios = document.querySelectorAll('.base-layers input[type="radio"]');
        for (const input of radios) {
            if (input.nextElementSibling && input.nextElementSibling.innerText.includes('MapTiler')) {
                input.click();
            }
        }
    });

    await new Promise(r => setTimeout(r, 2000));

    const result = await page.evaluate(() => {
        return {
            maplibregl: !!window.maplibregl,
            mapboxgl: !!window.mapboxgl,
            L: !!window.L,
            leafletGL: !!window.L.mapboxGL, // Leaflet GL wrapper
            maplibreglKeys: window.maplibregl ? Object.keys(window.maplibregl) : []
        };
    });

    console.log(JSON.stringify(result, null, 2));

    await browser.close();
})();
