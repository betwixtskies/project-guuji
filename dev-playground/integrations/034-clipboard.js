
function clipboardSetPS(text) {
    try {
        let sh = getShell(), dir = stripSlash(F2kEnv.get("TMPDIR")), tmp = dir + "\\clip-" + Date.now() + ".txt";
        if (!pathVarSafe(tmp) || !cmdSafe(tmp)) return false;
        fsoMkdirP(art1Fso(), dir);
        writeTextFile(tmp, String(text), true);
        sh.Run('powershell.exe -NoProfile -WindowStyle Hidden -Command "Get-Content -Raw -Encoding UTF8 \'' + tmp + '\' | Set-Clipboard"', 0, true);
        try { art1Fso().DeleteFile(tmp, true); } catch (e) { ErrLog.note("clipboardSetPS:del", e); }
        return true;
    } catch (e) { ErrLog.note("clipboardSetPS", e); return false; }
}
function clipboardSet(text) {
    if (clipboardSetOld(text)) return true;
    return clipboardSetPS(text);
}
function clipboardSetOld(text) {
    try {
        if (typeof utils.SetClipboardText === "function") { utils.SetClipboardText(text); return true; }
    } catch (e) { ErrLog.note("clipboardSet:2572", e); }
    try {
        let doc = new ActiveXObject("htmlfile");
        doc.parentWindow.clipboardData.setData("Text", text);
        return true;
    } catch (e) { ErrLog.note("clipboardSet:2577", e); }
    return false;
}
function pasteLimitOn() { return window.GetProperty("Terminal.PasteLimit", "on") !== "off"; }
function clipboardGet() {
    try {
        if (typeof utils.GetClipboardText === "function") { let t = utils.GetClipboardText(); if (typeof t === "string") return t; }
    } catch (e) { ErrLog.note("clipboardGet:2583", e); }
    try {
        let doc = new ActiveXObject("htmlfile");
        let t = doc.parentWindow.clipboardData.getData("Text");
        if (typeof t === "string") return t;
    } catch (e) { ErrLog.note("clipboardGet:2588", e); }
    return null;
}
