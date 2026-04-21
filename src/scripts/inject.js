// inject.js
// This script runs in the 'MAIN' world to natively intercept the page's fetch requests.

(function() {
    console.log("Map Quizzer Pro: Vector Map Native Interceptor Active");
    
    let hideLabels = window.sessionStorage.getItem('mq_hideLabels') === "true";
    
    // Update local variable when the content script signals a toggle
    window.addEventListener('mapQuizzerStateChanged', (e) => {
        hideLabels = e.detail.enabled;
    });

    const origFetch = window.fetch;
    window.fetch = async function(...args) {
        const reqUrl = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url);
        
        if (hideLabels && reqUrl && (reqUrl.includes('style.json') || reqUrl.includes('maptiler') || reqUrl.includes('shortbread'))) {
            try {
                const response = await origFetch.apply(this, args);
                
                // Inspect body by cloning response
                const clone = response.clone();
                const text = await clone.text();
                
                if (text.includes('"version"') && text.includes('"layers"')) {
                    const json = JSON.parse(text);
                    if (json.layers && Array.isArray(json.layers)) {
                        // Strip out text/symbol layers
                        json.layers = json.layers.filter(l => l.type !== 'symbol');
                        console.log("Map Quizzer: Stripped text labels from vector style:", reqUrl);
                        
                        // We MUST remove these headers when returning a modified body string vs compressed stream!
                        const newHeaders = new Headers(response.headers);
                        newHeaders.delete('content-encoding');
                        newHeaders.delete('content-length');
                        
                        return new Response(JSON.stringify(json), {
                            status: response.status,
                            statusText: response.statusText,
                            headers: newHeaders
                        });
                    }
                }
            } catch (e) {
                console.error("Map Quizzer: fetch interceptor error", e);
            }
        }
        
        // Pass immediately to original fetch function if not interceptable or labels not hidden
        return origFetch.apply(this, args);
    };
})();
