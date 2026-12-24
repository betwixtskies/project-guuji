
function loadCmdHistory() {
    try {
        let a = JSON.parse(window.GetProperty("Term.History", "[]"));
        if (Array.isArray(a)) return a.map(String).slice(-50);
    } catch (e) { ErrLog.note("loadCmdHistory:1829", e); }
    return [];
}

function saveCmdHistory() {
    try { window.SetProperty("Term.History", JSON.stringify(AppState.terminalCmdHistory.slice(-50))); } catch (e) { ErrLog.note("saveCmdHistory:1834", e); }
}
