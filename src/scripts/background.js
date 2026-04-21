const OSM_CSP_BYPASS_ID = 11;

async function updateOSMRules(enabled) {
    console.log("Updating OSM CSP Bypass. State:", enabled ? "ENABLED" : "DISABLED");

    try {
        if (enabled) {
            await chrome.declarativeNetRequest.updateDynamicRules({
                removeRuleIds: [OSM_CSP_BYPASS_ID],
                addRules: [{
                    "id": OSM_CSP_BYPASS_ID,
                    "priority": 100,
                    "action": {
                        "type": "modifyHeaders",
                        "responseHeaders": [
                            { "header": "Content-Security-Policy", "operation": "remove" },
                            { "header": "X-Content-Security-Policy", "operation": "remove" }
                        ]
                    },
                    "condition": { "urlFilter": "||openstreetmap.org", "resourceTypes": ["main_frame", "sub_frame"] }
                }]
            });
            console.log("OSM CSP Bypass set.");
        } else {
            await chrome.declarativeNetRequest.updateDynamicRules({
                removeRuleIds: [OSM_CSP_BYPASS_ID]
            });
            console.log("OSM CSP Bypass cleared.");
        }
    } catch (e) {
        console.error("DNR Error:", e);
    }
}

chrome.storage.local.get(['osm_labels'], (result) => updateOSMRules(result.osm_labels || false));
chrome.storage.onChanged.addListener((changes) => {
    if (changes.osm_labels) updateOSMRules(changes.osm_labels.newValue);
});

chrome.action.onClicked.addListener((tab) => {
    chrome.tabs.sendMessage(tab.id, { action: "toggle_ui_panel" }).catch(err => {
        console.log("Map Quizzer: No content script found on this tab.");
    });
});
