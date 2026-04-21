const puppeteer = require('puppeteer');

(async () => {
    const browser = await puppeteer.launch({
        headless: "new",
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    });

    const page = await browser.newPage();
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));

    console.log("Loading Google Maps...");
    await page.goto('https://www.google.com/maps', { waitUntil: 'networkidle2' });

    console.log("Searching for Paris...");
    await page.type('#searchboxinput', 'Paris');
    await page.click('#searchbox-searchbutton');
    
    console.log("Waiting for search results and marker...");
    await new Promise(r => setTimeout(r, 5000));

    console.log("Extracting DOM elements that look like map markers/labels...");
    const elements = await page.evaluate(() => {
        // Search pins in Google Maps are usually inside a specific container, or we can look for "Paris" text
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        let node;
        const results = [];
        
        while (node = walker.nextNode()) {
            if (node.nodeValue && node.nodeValue.trim() === 'Paris') {
                const parent = node.parentElement;
                // Exclude elements that are clearly in the left sidebar
                if (!parent.closest('#QA0Szd')) { // QA0Szd is usually the sidebar
                    results.push({
                        tagName: parent.tagName,
                        className: parent.className,
                        html: parent.outerHTML,
                        depth: 0 // to identify its hierarchy later
                    });
                }
            }
        }
        return results;
    });

    console.log("Found floating labels outside sidebar:", JSON.stringify(elements, null, 2));

    await browser.close();
})();
