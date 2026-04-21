const osmToggle = document.getElementById('osmLabelsToggle');
const gmapsToggle = document.getElementById('gmapsLabelsToggle');

// Load stored states and update UI
chrome.storage.local.get(['osm_labels', 'gmaps_labels'], (result) => {
    osmToggle.checked = result.osm_labels || false;
    gmapsToggle.checked = result.gmaps_labels || false;
});

// OSM toggle listener
osmToggle.addEventListener('change', (event) => {
    const isEnabled = event.target.checked;
    chrome.storage.local.set({ osm_labels: isEnabled });
});

// Google Maps toggle listener
gmapsToggle.addEventListener('change', (event) => {
    const isEnabled = event.target.checked;
    chrome.storage.local.set({ gmaps_labels: isEnabled });
});
