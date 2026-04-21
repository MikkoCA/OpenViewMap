const puppeteer = require('puppeteer');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    });

    const page = await browser.newPage();
    
    console.log("Loading Google Maps...");
    await page.goto('https://www.google.com/maps/@60.1715,24.9414,15z', { waitUntil: 'networkidle2' });

    console.log("Looking for Layers button...");
    
    // Attempt to open the "More" layers panel if it exists
    console.log("Dumping all elements containing 'label'...");
    const elements = await page.evaluate(() => {
        const all = Array.from(document.querySelectorAll('*'));
        return all.filter(el => {
            if (el.tagName !== 'BUTTON' && el.tagName !== 'INPUT' && el.tagName !== 'DIV') return false;
            const text = (el.innerText || '').toLowerCase();
            const aria = (el.getAttribute('aria-label') || '').toLowerCase();
            const jsaction = (el.getAttribute('jsaction') || '').toLowerCase();
            return text.includes('label') || aria.includes('label') || jsaction.includes('label');
        }).map(el => ({
            tagName: el.tagName,
            text: el.innerText.trim(),
            jsaction: el.getAttribute('jsaction'),
            ariaLabel: el.getAttribute('aria-label'),
            className: el.className
        }));
    });

    console.log("Found:", JSON.stringify(elements, null, 2));

    await browser.close();
})();
