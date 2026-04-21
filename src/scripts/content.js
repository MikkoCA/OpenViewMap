const isOSM = window.location.hostname.includes("openstreetmap.org");
const isGMap = window.location.hostname.includes("google") && window.location.pathname.startsWith("/maps");

console.log("Map Quizzer Pro: Dynamic Swapper Active on", window.location.hostname);

let labelsHidden = false;

// The fetch interceptor for Vector Maps is now injected natively via manifest.json into the MAIN world
// We only dispatch the state change event to sync from our ISOLATED context to their MAIN context

function swapOSMTile(img) {
    if (!labelsHidden) return;

    const src = img.src;
    if (img.dataset.swapped === src) return;

    const match = src.match(/\/(\d+)\/(\d+)\/(\d+)(?:@\w+)?\.(?:png|webp|pbf|mvt)/i);
    if (match) {
        const [_, z, x, y] = match;
        const newSrc = `https://a.basemaps.cartocdn.com/rastertiles/voyager_nolabels/${z}/${x}/${y}.png`;
        
        if (src !== newSrc) {
            img.dataset.swapped = newSrc;
            img.src = newSrc;
            console.log("Map Quizzer: Tile swapped ->", z, x, y);
        }
    }
}

function updateLabelVisibility(enabled) {
    labelsHidden = enabled;

    if (isOSM) {
        window.sessionStorage.setItem('mq_hideLabels', enabled ? "true" : "false");
        
        if (enabled) {
            document.documentElement.classList.add("hide-map-labels");
            const tiles = document.querySelectorAll('.leaflet-tile-pane img');
            tiles.forEach(swapOSMTile);
        } else {
            document.documentElement.classList.remove("hide-map-labels");
        }
        window.dispatchEvent(new CustomEvent('mapQuizzerStateChanged', { detail: { enabled } }));
    }

    if (isGMap) {
        const labelButton = document.querySelector('button[jsaction="layerswitcher.intent.labels"]');
        if (labelButton) {
            const isCurrentlyHidden = labelButton.getAttribute('aria-checked') === 'false';
            if (enabled !== isCurrentlyHidden) {
                labelButton.click();
            }
        }
    }
}

if (isOSM) {
    const observer = new MutationObserver((mutations) => {
        if (!labelsHidden) return;
        for (const mutation of mutations) {
            if (mutation.type === 'attributes') {
                if (mutation.target.nodeName === 'IMG') {
                    swapOSMTile(mutation.target);
                }
            } else if (mutation.type === 'childList') {
                for (const node of mutation.addedNodes) {
                    if (node.nodeName === 'IMG') swapOSMTile(node);
                    else if (node.querySelectorAll) {
                        node.querySelectorAll('img').forEach(swapOSMTile);
                    }
                }
            }
        }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
}

const storageKey = isOSM ? 'osm_labels' : (isGMap ? 'gmaps_labels' : null);
if (storageKey) {
    chrome.storage.local.get([storageKey], (result) => {
        updateLabelVisibility(result[storageKey] || false);
    });
}

chrome.storage.onChanged.addListener((changes) => {
    if (storageKey && changes[storageKey]) {
        if (isOSM) {
            window.sessionStorage.setItem('mq_hideLabels', changes[storageKey].newValue ? "true" : "false");
            window.location.reload();
        } else {
            updateLabelVisibility(changes[storageKey].newValue);
        }
        
        // Sync UI toggle if it exists
        const uiToggle = document.getElementById('mqp-label-toggle');
        if (uiToggle) {
            uiToggle.checked = changes[storageKey].newValue;
        }
    }
});

// UI Panel Injection
function injectUIPanel() {
    if (document.getElementById('mqp-floating-panel')) return; // Already injected
    
    if (!storageKey) return; // Do not inject on unsupported sites

    const panelHTML = `
        <div id="mqp-floating-panel">
            <div class="mqp-header">
                <span>Map Quizzer Pro</span>
                <span id="mqp-close" title="Close Panel">&times;</span>
            </div>
            <div class="mqp-content">
                <span class="mqp-text">Hide Map Labels</span>
                <label class="mqp-switch">
                    <input type="checkbox" id="mqp-label-toggle">
                    <span class="mqp-slider"></span>
                </label>
            </div>
        </div>
    `;
    
    document.documentElement.insertAdjacentHTML('beforeend', panelHTML);
    
    // Wire up events
    const panel = document.getElementById('mqp-floating-panel');
    const closeBtn = document.getElementById('mqp-close');
    const toggle = document.getElementById('mqp-label-toggle');
    
    closeBtn.addEventListener('click', () => {
        panel.classList.remove('mqp-visible');
        window.sessionStorage.setItem('mq_panelOpen', "false");
    });
    
    toggle.addEventListener('change', (e) => {
        chrome.storage.local.set({ [storageKey]: e.target.checked });
    });
    
    // Intial State Sync
    chrome.storage.local.get([storageKey], (res) => {
        toggle.checked = res[storageKey] || false;
    });
}

// Background script messenger listener
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "toggle_ui_panel") {
        let panel = document.getElementById('mqp-floating-panel');
        if (!panel) {
            injectUIPanel();
            panel = document.getElementById('mqp-floating-panel');
            requestAnimationFrame(() => {
                panel.classList.add('mqp-visible');
                window.sessionStorage.setItem('mq_panelOpen', "true");
            });
        } else {
            const isVisible = panel.classList.toggle('mqp-visible');
            window.sessionStorage.setItem('mq_panelOpen', isVisible ? "true" : "false");
        }
    }
});

// Restore panel state if it was open before a reload
if (window.sessionStorage.getItem('mq_panelOpen') === "true") {
    injectUIPanel();
    // Allow DOM to settle before adding the visible class for smooth appearance
    requestAnimationFrame(() => {
        const panel = document.getElementById('mqp-floating-panel');
        if (panel) panel.classList.add('mqp-visible');
    });
}
