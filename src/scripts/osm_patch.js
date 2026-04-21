(function() {
    console.log("Map Quizzer: Universal Layer Manager Active.");

    let labelsHidden = false;
    let activeMaps = new Set();
    let noLabelLayers = new Map(); // mapInstance -> TileLayerInstance

    function updateLayersForMap(map) {
        let noLabelLayer = noLabelLayers.get(map);
        
        if (labelsHidden) {
            if (!noLabelLayer) {
                console.log("Map Quizzer: Creating No-Labels layer.");
                noLabelLayer = L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png", {
                    attribution: '© CartoDB',
                    zIndex: 10000
                });
                noLabelLayer.addTo(map);
                noLabelLayers.set(map, noLabelLayer);
            }
            noLabelLayer.setOpacity(1);
            
            // Hide EVERY other layer that looks like a map base
            map.eachLayer(l => {
                if (l !== noLabelLayer && l.setOpacity) {
                   // If it's a tile layer or vector grid, hide it
                   if (l._url || l.options.layers || l.options.vectorTileLayerStyles) {
                       l.setOpacity(0);
                   }
                }
            });
        } else {
            if (noLabelLayer) noLabelLayer.setOpacity(0);
            // Show original layers
            map.eachLayer(l => {
                if (l !== noLabelLayer && l.setOpacity) {
                   if (l._url || l.options.layers || l.options.vectorTileLayerStyles) {
                       l.setOpacity(1);
                   }
                }
            });
        }
    }

    function setupHooks() {
        if (!window.L || !window.L.Map) return;

        // Catch maps when they are created or used
        const protos = [L.Map.prototype.initialize, L.Map.prototype.setView, L.Map.prototype.onAdd];
        protos.forEach(p => {
            const original = p;
            p = function() {
                const r = original.apply(this, arguments);
                activeMaps.add(this);
                updateLayersForMap(this);
                return r;
            };
        });

        // Backup: periodic check for new maps
        setInterval(() => {
            if (window._osm_map) activeMaps.add(window._osm_map);
            // Scan DOM for maps
            document.querySelectorAll('.leaflet-container').forEach(el => {
                // If we can find the map instance from the element (Leaflet often stores it)
                if (el._leaflet_map) activeMaps.add(el._leaflet_map);
            });
            if (labelsHidden) activeMaps.forEach(m => updateLayersForMap(m));
        }, 1000);

        console.log("Map Quizzer: Universal Hooks Installed.");
    }

    window.addEventListener('mapQuizzerStateChanged', (e) => {
        labelsHidden = e.detail.enabled;
        activeMaps.forEach(m => updateLayersForMap(m));
    });

    if (window.L) setupHooks();
    else {
        const i = setInterval(() => { if (window.L) { setupHooks(); clearInterval(i); } }, 100);
        setTimeout(() => clearInterval(i), 5000);
    }
})();
