// app.js

document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let currentJobCount = 1;
    let isSynthesizing = false;
    let generatedAssets = []; // Array of objects: { id, label, src, filter }
    let activeAssetIndex = -1;
    let currentZoom = 1;
    let panX = 0;
    let panY = 0;
    let isDragging = false;
    let startX, startY;

    let sessionHistory = []; // Array of objects representing previous runs

    // --- DOM Elements ---
    const btnGenerate = document.getElementById('btn-generate');
    const angleCheckboxes = document.querySelectorAll('.angle-checkbox');
    const resCheckboxes = document.querySelectorAll('.res-checkbox');
    const jobCountDisplay = document.getElementById('job-count');

    // Viewport
    const emptyState = document.getElementById('empty-state');
    const imageWrapper = document.getElementById('image-wrapper');
    const activeImage = document.getElementById('active-image');
    const synthesizingOverlay = document.getElementById('synthesizing-overlay');
    const syncStatus = document.getElementById('sync-status');
    const syncProgress = document.getElementById('sync-progress');
    const syncCounter = document.getElementById('sync-counter');

    // Controls
    const tabBridge = document.getElementById('tab-bridge');
    const postProcessBar = document.getElementById('post-process-bar');

    // History
    const historyContainer = document.getElementById('history-container');

    // --- Logic: Job Count Calculation ---
    function updateJobCount() {
        const angles = Array.from(angleCheckboxes).filter(cb => cb.checked).length;
        const resolutions = Array.from(resCheckboxes).filter(cb => cb.checked).length;
        currentJobCount = angles * resolutions;
        // Ensure at least 1 job if checkboxes are unchecked, or disable button. Simple approach:
        currentJobCount = Math.max(1, currentJobCount);
        jobCountDisplay.textContent = currentJobCount;
    }

    angleCheckboxes.forEach(cb => cb.addEventListener('change', updateJobCount));
    resCheckboxes.forEach(cb => cb.addEventListener('change', updateJobCount));
    updateJobCount(); // Initial calculation

    // --- Logic: Synthesis Pipeline (Mock) ---
    btnGenerate.addEventListener('click', async () => {
        if (isSynthesizing) return;

        const selectedAngles = Array.from(angleCheckboxes).filter(cb => cb.checked).map(cb => cb.value);
        const selectedResolutions = Array.from(resCheckboxes).filter(cb => cb.checked).map(cb => cb.value);

        if (selectedAngles.length === 0 || selectedResolutions.length === 0) {
            alert('Please select at least one angle and one resolution.');
            return;
        }

        isSynthesizing = true;
        btnGenerate.disabled = true;
        btnGenerate.classList.add('opacity-50', 'cursor-not-allowed');

        // UI transitions
        emptyState.classList.add('hidden');
        imageWrapper.classList.add('hidden');
        tabBridge.classList.add('hidden');
        postProcessBar.classList.add('hidden');
        synthesizingOverlay.classList.remove('hidden');
        synthesizingOverlay.classList.add('flex');

        generatedAssets = [];
        let completedJobs = 0;
        const totalJobs = selectedAngles.length * selectedResolutions.length;

        syncCounter.textContent = `0 / ${totalJobs} assets`;
        syncProgress.style.width = '0%';

        // Simulate API calls
        for (const res of selectedResolutions) {
            for (const angle of selectedAngles) {
                syncStatus.textContent = `${angle} (${res})`;

                // Simulate wait time (e.g., 800ms per image)
                await new Promise(r => setTimeout(r, 800));

                completedJobs++;
                const progressPercent = (completedJobs / totalJobs) * 100;
                syncProgress.style.width = `${progressPercent}%`;
                syncCounter.textContent = `${completedJobs} / ${totalJobs} assets`;

                // Generate a mock image using a canvas to represent different angles/resolutions
                const mockCanvas = document.createElement('canvas');
                mockCanvas.width = res === '4K' ? 1000 : 500; // Mock sizes
                mockCanvas.height = res === '4K' ? 1200 : 600;
                const ctx = mockCanvas.getContext('2d');

                // Gradient background
                const grad = ctx.createLinearGradient(0, 0, 0, mockCanvas.height);
                grad.addColorStop(0, '#27272a'); // zinc-800
                grad.addColorStop(1, '#09090b'); // zinc-950
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, mockCanvas.width, mockCanvas.height);

                // Mock text
                ctx.fillStyle = '#a1a1aa'; // zinc-400
                ctx.font = '24px Inter';
                ctx.textAlign = 'center';
                ctx.fillText(`SYNTHESIS COMPLETE`, mockCanvas.width/2, mockCanvas.height/2 - 20);
                ctx.fillStyle = '#f4f4f5'; // zinc-100
                ctx.font = 'bold 32px JetBrains Mono';
                ctx.fillText(`${angle} - ${res}`, mockCanvas.width/2, mockCanvas.height/2 + 20);

                const dataUrl = mockCanvas.toDataURL('image/jpeg');

                generatedAssets.push({
                    id: `asset-${Date.now()}-${completedJobs}`,
                    label: `${angle} ${res}`,
                    src: dataUrl,
                    filter: 'filter-original'
                });
            }
        }

        // Finish synthesis
        await new Promise(r => setTimeout(r, 500)); // Small pause at 100%

        isSynthesizing = false;
        btnGenerate.disabled = false;
        btnGenerate.classList.remove('opacity-50', 'cursor-not-allowed');
        synthesizingOverlay.classList.add('hidden');
        synthesizingOverlay.classList.remove('flex');

        // Setup Viewport for results
        setupTabs();
        setActiveAsset(0);

        imageWrapper.classList.remove('hidden');
        tabBridge.classList.remove('hidden');
        postProcessBar.classList.remove('hidden');

        // Log to history
        logSessionHistory({
            timestamp: new Date().toLocaleTimeString(),
            configStr: `${totalJobs} Assets (Eng: Gemini 2.5)`,
            assets: [...generatedAssets] // clone
        });
    });

    // --- Logic: Viewport Asset Navigation ---
    function setupTabs() {
        tabBridge.innerHTML = '';
        generatedAssets.forEach((asset, index) => {
            const btn = document.createElement('button');
            btn.className = `px-3 py-1 text-xs font-medium rounded-full transition-colors ${index === 0 ? 'bg-brand-accent text-white' : 'text-brand-muted hover:text-white'}`;
            btn.textContent = asset.label;
            btn.onclick = () => setActiveAsset(index);
            tabBridge.appendChild(btn);
        });
    }

    function setActiveAsset(index) {
        if (index < 0 || index >= generatedAssets.length) return;
        activeAssetIndex = index;
        const asset = generatedAssets[index];

        // Update Image
        activeImage.src = asset.src;
        activeImage.className = `max-h-full max-w-full object-contain shadow-2xl pointer-events-none select-none transition-[filter] duration-300 ${asset.filter}`;

        // Update Tabs UI
        Array.from(tabBridge.children).forEach((btn, i) => {
            if (i === index) {
                btn.className = 'px-3 py-1 text-xs font-medium rounded-full transition-colors bg-brand-accent text-white';
            } else {
                btn.className = 'px-3 py-1 text-xs font-medium rounded-full transition-colors text-brand-muted hover:text-white';
            }
        });

        // Update Filter Buttons UI
        document.querySelectorAll('.filter-btn').forEach(btn => {
            if (btn.dataset.filter === asset.filter) {
                btn.classList.add('border-brand-accent', 'bg-brand-accent/20', 'text-white');
                btn.classList.remove('border-transparent', 'text-brand-muted');
            } else {
                btn.classList.remove('border-brand-accent', 'bg-brand-accent/20', 'text-white');
                btn.classList.add('border-transparent', 'text-brand-muted');
            }
        });

        // Reset Pan/Zoom
        resetView();
    }

    function resetView() {
        currentZoom = 1;
        panX = 0;
        panY = 0;
        updateTransform();
    }

    function updateTransform() {
        imageWrapper.style.transform = `translate(${panX}px, ${panY}px) scale(${currentZoom})`;
    }

    // --- Viewport Interactivity: Zoom & Pan ---
    const btnZoomIn = document.getElementById('btn-zoom-in');
    const btnZoomOut = document.getElementById('btn-zoom-out');
    const btnZoomReset = document.getElementById('btn-zoom-reset');
    const canvasContainer = document.getElementById('canvas-container');

    btnZoomIn.addEventListener('click', () => {
        currentZoom = Math.min(currentZoom + 0.25, 3);
        updateTransform();
    });

    btnZoomOut.addEventListener('click', () => {
        currentZoom = Math.max(currentZoom - 0.25, 0.5);
        updateTransform();
    });

    btnZoomReset.addEventListener('click', resetView);

    canvasContainer.addEventListener('mousedown', (e) => {
        // Only allow panning if generated assets exist and we aren't clicking on controls
        if (generatedAssets.length === 0 || e.target.closest('button') || e.target.closest('#post-process-bar') || e.target.closest('#tab-bridge')) return;

        isDragging = true;
        startX = e.clientX - panX;
        startY = e.clientY - panY;
        canvasContainer.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        panX = e.clientX - startX;
        panY = e.clientY - startY;
        updateTransform();
    });

    window.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            canvasContainer.style.cursor = 'grab';
        }
    });

    // --- Viewport Interactivity: Filters & Reroll ---
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (activeAssetIndex === -1) return;
            const filterClass = e.target.dataset.filter;

            // Update active asset state
            generatedAssets[activeAssetIndex].filter = filterClass;

            // Re-apply to active asset
            setActiveAsset(activeAssetIndex);
        });
    });

    const btnReroll = document.getElementById('btn-reroll');
    btnReroll.addEventListener('click', async () => {
        if (activeAssetIndex === -1 || isSynthesizing) return;

        const rerollInput = document.getElementById('reroll-prompt');
        if (!rerollInput.value.trim()) {
            alert('Please enter a correction prompt.');
            return;
        }

        // Simulate single image reroll
        isSynthesizing = true;
        btnReroll.disabled = true;
        btnReroll.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Rerolling...';

        await new Promise(r => setTimeout(r, 1500));

        // Slightly alter the image text to show a "change"
        const activeAsset = generatedAssets[activeAssetIndex];
        const mockCanvas = document.createElement('canvas');
        mockCanvas.width = 500; mockCanvas.height = 600;
        const ctx = mockCanvas.getContext('2d');
        ctx.fillStyle = '#0f172a'; // slightly bluer dark bg
        ctx.fillRect(0, 0, mockCanvas.width, mockCanvas.height);
        ctx.fillStyle = '#a1a1aa'; ctx.font = '24px Inter'; ctx.textAlign = 'center';
        ctx.fillText(`REROLLED`, mockCanvas.width/2, mockCanvas.height/2 - 20);
        ctx.fillStyle = '#f4f4f5'; ctx.font = 'bold 32px JetBrains Mono';
        ctx.fillText(activeAsset.label, mockCanvas.width/2, mockCanvas.height/2 + 20);

        activeAsset.src = mockCanvas.toDataURL('image/jpeg');
        setActiveAsset(activeAssetIndex);

        isSynthesizing = false;
        btnReroll.disabled = false;
        btnReroll.innerHTML = '<i class="fa-solid fa-rotate-right mr-1 text-brand-accent"></i> Reroll Active';
        rerollInput.value = '';
    });


    // --- Session History Logging ---
    function logSessionHistory(job) {
        sessionHistory.unshift(job); // Add to beginning
        renderHistory();
    }

    function renderHistory() {
        if (sessionHistory.length === 0) {
            historyContainer.innerHTML = '<div class="text-center text-brand-muted text-xs mt-10 italic">No previous jobs in this session.</div>';
            return;
        }

        historyContainer.innerHTML = '';
        sessionHistory.forEach((job, index) => {
            const el = document.createElement('div');
            el.className = 'bg-brand-dark rounded border border-brand-border p-2 flex flex-col gap-2 hover:border-brand-muted transition-colors cursor-pointer group';

            // Preview thumbnails (show max 3)
            let thumbsHtml = '';
            const previewAssets = job.assets.slice(0, 3);
            previewAssets.forEach(a => {
                thumbsHtml += `<img src="${a.src}" class="w-8 h-8 object-cover rounded bg-brand-panel border border-brand-border/50">`;
            });
            if (job.assets.length > 3) {
                thumbsHtml += `<div class="w-8 h-8 rounded bg-brand-panel border border-brand-border/50 flex items-center justify-center text-[10px] text-brand-muted">+${job.assets.length - 3}</div>`;
            }

            el.innerHTML = `
                <div class="flex justify-between items-start">
                    <div class="text-[10px] text-brand-muted font-mono"><i class="fa-regular fa-clock mr-1"></i>${job.timestamp}</div>
                    <button class="text-[10px] text-brand-accent hover:text-brand-accentHover opacity-0 group-hover:opacity-100 transition-opacity restore-btn" data-index="${index}">Restore</button>
                </div>
                <div class="text-xs font-medium text-brand-text truncate">${job.configStr}</div>
                <div class="flex gap-1 mt-1">
                    ${thumbsHtml}
                </div>
            `;

            // Handle clicking the item to "view" it (just a simple restore for this mock)
            el.querySelector('.restore-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                restoreSession(index);
            });

            historyContainer.appendChild(el);
        });
    }

    function restoreSession(index) {
        const job = sessionHistory[index];
        if (!job) return;

        // In a real app, this would repopulate all right-panel inputs.
        // For the mock, we will just load the assets back into the viewport.
        generatedAssets = [...job.assets]; // Clone the history assets back into active state

        emptyState.classList.add('hidden');
        imageWrapper.classList.remove('hidden');
        tabBridge.classList.remove('hidden');
        postProcessBar.classList.remove('hidden');

        setupTabs();
        setActiveAsset(0);

        // Flash UI feedback
        historyContainer.children[index].classList.add('ring-1', 'ring-brand-accent');
        setTimeout(() => {
            historyContainer.children[index]?.classList.remove('ring-1', 'ring-brand-accent');
        }, 300);
    }

    // --- Export & Packaging ---
    const btnDownloadActive = document.getElementById('btn-download-active');
    const btnPackageZip = document.getElementById('btn-package-zip');

    btnDownloadActive.addEventListener('click', () => {
        if (activeAssetIndex === -1) return;

        const asset = generatedAssets[activeAssetIndex];

        // In a real application, you'd apply the CSS filter via canvas manipulating before saving.
        // For this mock, we are just saving the base image.
        saveAs(asset.src, `mode-studio-${asset.label.replace(/\s+/g, '-').toLowerCase()}.jpg`);
    });

    btnPackageZip.addEventListener('click', async () => {
        if (generatedAssets.length === 0) return;

        btnPackageZip.disabled = true;
        const originalText = btnPackageZip.innerHTML;
        btnPackageZip.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1"></i> Packaging...';

        const zip = new JSZip();
        const imgFolder = zip.folder("mode-studio-assets");

        for (let i = 0; i < generatedAssets.length; i++) {
            const asset = generatedAssets[i];
            // Remove the data:image/jpeg;base64, part
            const base64Data = asset.src.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
            imgFolder.file(`mode-studio-${asset.label.replace(/\s+/g, '-').toLowerCase()}.jpg`, base64Data, {base64: true});
        }

        // Add a manifest or config file
        const configText = `Mode Studio - Batch Generation Manifest\nDate: ${new Date().toLocaleString()}\nAssets: ${generatedAssets.length}\nEngine: Gemini 2.5 Pro\n`;
        zip.file("manifest.txt", configText);

        try {
            const content = await zip.generateAsync({type:"blob"});
            saveAs(content, "mode-studio-batch.zip");
        } catch (e) {
            console.error("Error creating ZIP:", e);
            alert("Failed to package zip file.");
        } finally {
            btnPackageZip.disabled = false;
            btnPackageZip.innerHTML = originalText;
        }
    });

});