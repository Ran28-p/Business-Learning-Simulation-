(function () {
    const functionActions = new Set([
        'addBiayaRincianRow', 'addBukanObjekRow', 'addBukanObjekRow1771', 'addBukanObjekRowS',
        'addBuktiPotongRow', 'addCabangRow', 'addDNLainnyaRowS', 'addFinalRowS', 'addHartaRow',
        'addHartaRowS', 'addHppRincianRow', 'addKeluargaRow', 'addKeluargaRowS',
        'addKoreksiNegatifRow', 'addKoreksiPositifRow', 'addKoreksiPositifRow1770',
        'addKreditPajakRow1771', 'addPekerjaanRow1770', 'addPekerjaanRowS', 'addPemegangSahamRow',
        'addPenghasilanFinalRow', 'addPenghasilanFinalRow1771', 'addPengurusRow', 'addUtangRow',
        'addUtangRowS', 'checkAnswers', 'checkForm1770Answers', 'checkForm1770SAnswers',
        'checkForm1770SSAnswers', 'checkForm1771Answers', 'downloadForm1770PDF',
        'downloadForm1770SPDF', 'downloadForm1770SSPDF', 'downloadForm1771PDF',
        'downloadResultPDF', 'exportData', 'importData', 'navigate', 'openForm1770Picker',
        'openForm1770SPicker', 'openForm1770SSPicker', 'openForm1771', 'openModeSelect',
        'recalcForm1770', 'recalcForm1770S', 'recalcForm1770SS', 'recalcForm1771',
        'runAnalisisTHR', 'runBandingTERvsProgresif', 'runSimulasiTER', 'startSimulation',
        'switchForm1770STab', 'switchForm1770Tab', 'switchForm1771Tab', 'toggleCardInfo',
        'toggleSidebar', 'toggleTheme',
    ]);

    function runAction(event) {
        const target = event.target;
        const element = target instanceof Element
            ? target.closest(`[data-action-event="${event.type}"][data-action]`)
            : null;
        if (!element) return;

        const action = element.dataset.action;
        if (action === 'print') {
            window.print();
            return;
        }
        if (action === 'open-window') {
            if (element.dataset.actionStopPropagation === 'true') event.stopPropagation();
            window.open(element.dataset.actionUrl, element.dataset.actionTarget || '_blank');
            return;
        }
        if (action === 'open-import-picker') {
            const fileInput = document.getElementById('import-file');
            if (!fileInput) {
                console.error('SPT: input #import-file tidak ditemukan.');
                return;
            }
            fileInput.click();
            return;
        }
        if (action === 'set-generator-mode') {
            appState.useGenerator = element.checked;
            return;
        }
        if (action === 'toggle-usaha-mode-1770') {
            toggleUsahaMode1770();
            recalcForm1770();
            return;
        }
        if (action === 'submit-simulation') {
            event.preventDefault();
            submitSimulation();
            return;
        }
        if (action === 'remove-form-row') {
            const row = document.getElementById(element.dataset.actionRowId);
            const recalculate = element.dataset.actionRecalculate;
            if (!row) {
                console.error(`SPT: baris formulir ${element.dataset.actionRowId} tidak ditemukan.`);
                return;
            }
            if (!functionActions.has(recalculate) || typeof window[recalculate] !== 'function') {
                console.error(`SPT: aksi hitung ulang tidak dikenal: ${recalculate}`);
                return;
            }
            row.remove();
            window[recalculate]();
            return;
        }
        if (!functionActions.has(action) || typeof window[action] !== 'function') {
            console.error(`SPT: aksi tidak dikenal: ${action}`);
            return;
        }

        const args = element.dataset.actionArgs ? JSON.parse(element.dataset.actionArgs) : [];
        if (!Array.isArray(args)) {
            console.error(`SPT: argumen aksi harus berupa array: ${action}`);
            return;
        }
        if (element.dataset.actionEventFirst === 'true') args.unshift(event);
        window[action](...args);
    }

    ['click', 'change', 'input', 'submit'].forEach((type) => {
        document.addEventListener(type, runAction);
    });
})();
