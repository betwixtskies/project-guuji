
let terminalTimer = null;
function setTerminalOpen(open) {
    AppState.terminalOpen = open;
    if (open) {
        if (!AppState.welcomeDone) {
            AppState.welcomeDone = true;
            if (AppState.terminalLogs.length === AppState.welcomeN) AppState.terminalLogs = buildTerminalWelcome();
        }
        invalidateTermBackdrop(); try { PopupMgr.cancelAllDrags(); } catch (e) { ErrLog.note("setTerminalOpen:4525", e); } DragSnap.end();
    }
    else { if (MemCfg.disposeBackdrop) disposeImg(AppState.termBackdrop); AppState.termBackdrop = null; MemCfg.event("terminalClose"); }
    try {
        if (mainApp && mainApp.terminal) {
            mainApp.terminal.clearSelection(); mainApp.terminal.inAnchor = null;
            if (!open) mainApp.terminal.setDrawerOpen(false);
            if (!open && mainApp.terminal.pending) { mainApp.terminal.pending = null; mainApp.terminal.log("[*] Cancelled."); }
        }
    } catch (e) { ErrLog.note("setTerminalOpen:4534", e); }
    if (open) {
        if (typeof setInterval === "function" && !terminalTimer) {
            terminalTimer = setInterval(() => {
                if (AppState.terminalOpen) Paint.rect(0, AppState.h - 110, AppState.w, 110);
                if (AppState.terminalOpen && mainApp.terminal._paneRects) { let f = mainApp.terminal._paneRects.find(r => r.sid === TermSessions.active.id); if (f) Paint.rect(f.x, f.y, f.w, f.h); }
            }, 500);
        }
    } else if (terminalTimer) {
        clearInterval(terminalTimer);
        terminalTimer = null;
    }
    syncAsciiTimer();
    Paint.all();
}
function openTerminal(buffer, cursor) {
    AppState.terminalBuffer = buffer || "";
    AppState.terminalCursor = cursor === undefined ? AppState.terminalBuffer.length : cursor;
    setTerminalOpen(true);
}
