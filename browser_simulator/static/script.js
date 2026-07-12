document.addEventListener('DOMContentLoaded', () => {

    // CHROME UI ELEMENTS
    const backBtn = document.getElementById('back-btn');
    const forwardBtn = document.getElementById('forward-btn');
    const urlInput = document.getElementById('url-input');
    const chromeTabsContainer = document.getElementById('chrome-tabs-container');
    const addTabBtn = document.getElementById('add-tab-btn');

    // VISUALIZATION ELEMENTS
    const backStackContainer = document.getElementById('back-stack-container');
    const forwardStackContainer = document.getElementById('forward-stack-container');
    const llContainer = document.getElementById('ll-container');
    const queueContainer = document.getElementById('queue-container');
    const historyArray = document.getElementById('history-array');
    
    // VIEWPORT ELEMENTS
    const viewWebpage = document.getElementById('view-webpage');
    const viewHistory = document.getElementById('view-history');
    const webpageTitle = document.getElementById('webpage-title');

    // DOWNLOAD & SEARCH CONTROLS
    const dlInput = document.getElementById('dl-input');
    const dlAddBtn = document.getElementById('dl-add-btn');
    const dlProcessBtn = document.getElementById('dl-process-btn');
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const searchStatus = document.getElementById('search-status');

    // TRIE AUTOCOMPLETE ELEMENTS
    const autocompleteSuggestions = document.getElementById('autocomplete-suggestions');
    let trieNetwork = null;
    let trieNodes = new vis.DataSet([]);
    let trieEdges = new vis.DataSet([]);

    // Initialize vis-network
    function initTrieNetwork() {
        const container = document.getElementById('trie-network');
        const data = { nodes: trieNodes, edges: trieEdges };
        const options = {
            layout: { hierarchical: { direction: 'UD', sortMethod: 'directed', nodeSpacing: 50, levelSeparation: 50 } },
            nodes: { shape: 'circle', size: 15, font: { color: 'white', face: 'Inter' }, color: { background: '#1a73e8', border: '#1a73e8' } },
            edges: { color: { color: '#ccc' }, smooth: { type: 'cubicBezier', forceDirection: 'vertical' } },
            physics: false,
            interaction: { zoomView: true, dragView: true }
        };
        trieNetwork = new vis.Network(container, data, options);
    }
    initTrieNetwork();

    // INITIAL LOAD
    fetchState();

    // --- EVENT LISTENERS ---

    // 1. Navigation
    urlInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            autocompleteSuggestions.style.display = 'none';
            navigateToUrl();
        }
    });

    urlInput.addEventListener('input', (e) => {
        const prefix = e.target.value.trim();
        if (prefix.length === 0) {
            autocompleteSuggestions.style.display = 'none';
            renderTrieGraph({ nodes: [], edges: [] }, []);
            return;
        }

        fetch(`/api/autocomplete?prefix=${encodeURIComponent(prefix)}`)
            .then(res => res.json())
            .then(data => {
                renderSuggestions(data.suggestions);
                renderTrieGraph(data.trie_graph, data.path_ids);
            });
    });

    function renderSuggestions(suggestions) {
        if (suggestions.length === 0) {
            autocompleteSuggestions.style.display = 'none';
            return;
        }
        autocompleteSuggestions.innerHTML = '';
        suggestions.forEach(sug => {
            const div = document.createElement('div');
            div.className = 'suggestion-item';
            div.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i> <span>${sug}</span>`;
            div.onmousedown = () => {
                urlInput.value = sug;
                autocompleteSuggestions.style.display = 'none';
                navigateToUrl();
            };
            autocompleteSuggestions.appendChild(div);
        });
        autocompleteSuggestions.style.display = 'block';
    }

    function renderTrieGraph(graphData, pathIds) {
        if (!graphData.nodes || graphData.nodes.length === 0) return;
        
        const visNodes = graphData.nodes.map(n => {
            const isHighlighted = pathIds.includes(n.id);
            return {
                id: n.id,
                label: n.label,
                level: n.level,
                color: {
                    background: isHighlighted ? '#ea4335' : (n.is_end ? '#34a853' : '#1a73e8'),
                    border: isHighlighted ? '#ea4335' : (n.is_end ? '#34a853' : '#1a73e8')
                },
                font: { size: isHighlighted ? 18 : 14 }
            };
        });

        const visEdges = graphData.edges.map(e => {
            const isHighlighted = pathIds.includes(e.from) && pathIds.includes(e.to);
            return {
                from: e.from,
                to: e.to,
                color: { color: isHighlighted ? '#ea4335' : '#ccc', opacity: isHighlighted ? 1 : 0.5 },
                width: isHighlighted ? 3 : 1
            };
        });

        trieNodes.clear();
        trieNodes.add(visNodes);
        trieEdges.clear();
        trieEdges.add(visEdges);
        
        if (trieNetwork) trieNetwork.fit();
    }

    function navigateToUrl() {
        let url = urlInput.value.trim();
        if (!url) return;

        // Chrome UI Switcher
        if (url === 'chrome://history') {
            viewWebpage.classList.remove('active');
            viewWebpage.style.display = 'none';
            viewHistory.classList.add('active');
            viewHistory.style.display = 'flex';
            urlInput.value = 'chrome://history';
            return; // Don't add internal pages to history backend
        } else {
            viewHistory.classList.remove('active');
            viewHistory.style.display = 'none';
            viewWebpage.classList.add('active');
            viewWebpage.style.display = 'flex';
            
            if (!url.startsWith('http') && !url.includes('://')) url = 'https://' + url;
            urlInput.value = url;
            webpageTitle.innerText = url;
        }

        postData('/navigate', { url });
    }

    backBtn.addEventListener('click', () => postData('/back', {}));
    forwardBtn.addEventListener('click', () => postData('/forward', {}));

    // 2. Tabs
    addTabBtn.addEventListener('click', () => {
        const tabName = prompt("Enter Tab Name:", "New Tab");
        if (tabName) postData('/add_tab', { tab_name: tabName });
    });

    window.closeTab = function(tabName) {
        postData('/close_tab', { tab_name: tabName });
    };

    // 3. Downloads
    dlAddBtn.addEventListener('click', () => {
        const name = dlInput.value.trim() || `file_${Math.floor(Math.random()*100)}.zip`;
        postData('/add_download', { file_name: name });
        dlInput.value = '';
    });

    dlProcessBtn.addEventListener('click', () => {
        fetch('/process_download', { method: 'POST' })
            .then(res => res.json())
            .then(data => renderState(data.state));
    });

    // 4. Search & History
    document.getElementById('open-history-btn').addEventListener('click', () => {
        urlInput.value = 'chrome://history';
        navigateToUrl();
    });

    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });

    function performSearch() {
        const query = searchInput.value.trim();
        if (query) {
            fetch('/search', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ query })
            })
            .then(res => res.json())
            .then(data => {
                animateSearch(data.result, data.state.history);
            });
        }
    }

    // --- API & RENDER LOGIC ---
    function postData(endpoint, payload) {
        fetch(endpoint, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => renderState(data));
    }

    function fetchState() {
        fetch('/state').then(res => res.json()).then(data => renderState(data));
    }

    function renderState(state) {
        // Update URL Bar
        if (urlInput.value !== 'chrome://history') {
            urlInput.value = state.current_url;
            webpageTitle.innerText = state.current_url || "New Tab";
        }
        backBtn.disabled = state.back_stack.length === 0;
        forwardBtn.disabled = state.forward_stack.length === 0;

        // Render Stacks
        renderStack(backStackContainer, state.back_stack, "back");
        renderStack(forwardStackContainer, state.forward_stack, "forward");

        // Render Tabs
        renderTabs(state.tabs, state.current_url);
        renderLinkedList(state.tabs, state.current_url);

        // Render Queue
        renderQueue(state.queue);

        // Render History
        renderHistory(state.history);
        renderMockHistoryList(state.history);
    }

    function renderStack(container, items, type) {
        container.innerHTML = '';
        // If it's the back stack, the most recent item is the top
        items.forEach((item, index) => {
            const el = document.createElement('div');
            el.className = 'stack-item';
            
            // Highlight the top of the stack
            if (type === "back" && index === items.length - 1) {
                el.style.backgroundColor = '#1a73e8';
                el.style.color = 'white';
                el.style.fontWeight = 'bold';
            }

            try {
                el.textContent = new URL(item.startsWith('http') ? item : `https://${item}`).hostname.replace('www.','') || item;
            } catch(e) {
                el.textContent = item;
            }
            container.appendChild(el);
        });
    }

    function renderTabs(tabs, currentUrl) {
        chromeTabsContainer.innerHTML = '';
        
        // Extract just the domain from currentUrl to match tabs easily
        let currentDomain = "";
        try {
            currentDomain = new URL(currentUrl.startsWith('http') ? currentUrl : `https://${currentUrl}`).hostname.replace('www.', '').split('.')[0];
        } catch(e) {}
        if(currentUrl === 'chrome://history') currentDomain = "History";

        tabs.forEach(tab => {
            const el = document.createElement('div');
            // If the tab text roughly matches what we are viewing, make it active
            const isActive = tab.toLowerCase().includes(currentDomain.toLowerCase()) || currentDomain.toLowerCase().includes(tab.toLowerCase());
            
            el.className = `chrome-tab ${isActive ? 'active' : ''}`; 
            el.innerHTML = `
                <img src="https://www.google.com/favicon.ico" style="width: 14px; height: 14px;">
                <span>${tab}</span>
                <div class="close-tab" onclick="event.stopPropagation(); window.closeTab('${tab}')">&times;</div>
            `;
            chromeTabsContainer.appendChild(el);
        });
    }

    function renderLinkedList(tabs, currentUrl) {
        llContainer.innerHTML = '';
        
        let currentDomain = "";
        try {
            currentDomain = new URL(currentUrl.startsWith('http') ? currentUrl : `https://${currentUrl}`).hostname.replace('www.', '').split('.')[0];
        } catch(e) {}
        if(currentUrl === 'chrome://history') currentDomain = "History";

        tabs.forEach((tab, index) => {
            const isActive = tab.toLowerCase().includes(currentDomain.toLowerCase()) || currentDomain.toLowerCase().includes(tab.toLowerCase());
            
            const node = document.createElement('div');
            node.className = 'll-node';
            if (isActive) {
                node.style.backgroundColor = '#e6f4ea';
                node.style.borderColor = '#188038';
                node.innerHTML = `<strong>Current Tab</strong><br>${tab}`;
            } else {
                node.innerHTML = `<strong>Node</strong><br>${tab}`;
            }
            
            llContainer.appendChild(node);

            if (index < tabs.length - 1) {
                const pointer = document.createElement('div');
                pointer.className = 'll-pointer';
                pointer.innerHTML = '<i class="fa-solid fa-arrows-left-right"></i>';
                llContainer.appendChild(pointer);
            }
        });
    }

    function renderQueue(items) {
        queueContainer.innerHTML = '';
        items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'queue-item';
            el.textContent = item;
            queueContainer.appendChild(el);
        });
    }

    function renderHistory(items) {
        historyArray.innerHTML = '';
        items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'history-item';
            el.textContent = item;
            historyArray.appendChild(el);
        });
    }

    function renderMockHistoryList(items) {
        const mockList = document.getElementById('history-mock-list');
        if (!mockList) return;
        mockList.innerHTML = '';
        
        [...items].reverse().forEach(item => {
            const el = document.createElement('div');
            el.style.cssText = "display: flex; align-items: center; gap: 15px; padding: 10px; border-radius: 4px; border-bottom: 1px solid #eee;";
            el.innerHTML = `
                <i class="fa-regular fa-clock" style="color: #5f6368;"></i>
                <div style="flex: 1; color: #202124; font-size: 0.95rem;">${item}</div>
                <i class="fa-solid fa-ellipsis-vertical" style="color: #5f6368;"></i>
            `;
            mockList.appendChild(el);
        });
    }

    function animateSearch(result, historyData) {
        renderHistory(historyData);
        const children = historyArray.children;
        searchStatus.textContent = `Searching...`;
        
        let step = 0;
        const interval = setInterval(() => {
            if (step > 0) children[result.steps[step-1]].classList.remove('scanning');
            
            if (step < result.steps.length) {
                const idx = result.steps[step];
                children[idx].classList.add('scanning');
                step++;
            } else {
                clearInterval(interval);
                if (result.found) {
                    children[result.index].classList.remove('scanning');
                    children[result.index].classList.add('found');
                    searchStatus.textContent = `Found at index ${result.index}`;
                } else {
                    searchStatus.textContent = "Not found in history.";
                }
            }
        }, 300);
    }
});
