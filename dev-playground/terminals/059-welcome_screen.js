
const ClearCfg = {
    neo: true,
    load() { try { this.neo = !!window.GetProperty("Clear.Neo", true); } catch (e) { ErrLog.note("ClearCfg.load", e); } },
    setNeo(v) { this.neo = !!v; try { window.SetProperty("Clear.Neo", this.neo); } catch (e) { ErrLog.note("ClearCfg.setNeo", e); } }
};
ClearCfg.load();
function buildClearedWelcome() { // LET'S FUCKIN GOOOOO
    return buildWelcomeTail().map(e => { if (e && typeof e === "object") e.noNeo = true; return e; });
}

function neofetchEntries(forceLayout) {
    let e = neofetchEntriesRaw(forceLayout), n = e.length;
    NeoLive.gen++;
    e.forEach((x, i) => { if (x && typeof x === "object") { x.row = i; x.rows = n; x.gen = NeoLive.gen; } });
    return e;
}
function neoFitsTerminal(entries) {
    let cols = 80;
    try { cols = mainApp.terminal.wrapMax(); } catch (e) { ErrLog.note("neoFitsTerminal:4560", e); }
    return entries.every(e => cellCount(entryText(e)) <= cols);
}
function neofetchEntriesRaw(forceLayout) { // wow organised
    let style = AsciiCfg.style, stk = (forceLayout || AsciiCfg.layout) === "stacked";
    let custom = null;
    if (style === "custom") { custom = AsciiCfg.customLines(); if (!custom) style = "sakura"; }

    if (style === "modern") return stk ? buildStacked(MODERN_LINES, MODERN_COLORS, neofetchInfoRows(""))
                                     : buildSideBySide(MODERN_LINES, MODERN_COLORS, neofetchInfoRows("  "));
    if (style === "modern_small") return stk ? buildStacked(MODERN_SMALL_LINES, MODERN_SMALL_COLORS, neofetchInfoRows(""))
                                     : buildSideBySide(MODERN_SMALL_LINES, MODERN_SMALL_COLORS, neofetchInfoRows("  "));
    if (style === "both") return stk ? buildStacked(MODERN_LINES, MODERN_COLORS, null).concat(buildStacked(SAKURA_ART, SAKURA_COLORS, neofetchInfoRows("")))
                                     : buildThreeColumn(MODERN_LINES, MODERN_COLORS, SAKURA_ART, SAKURA_COLORS, neofetchInfoRows(""));
    if (style === "custom") {
        let col = gradientFor(custom.length);
        if (!stk) {
            let side = buildSideBySide(custom, col, neofetchInfoRows("  "));
            if (neoFitsTerminal(side)) return side;
        }
        return buildStacked(custom, col, neofetchInfoRows(""));
    }
    return stk ? buildStacked(SAKURA_ART, SAKURA_COLORS, neofetchInfoRows(""))
               : buildSideBySide(SAKURA_ART, SAKURA_COLORS, neofetchInfoRows("            "));
}
function pushTermLine(x) { if (mainApp && mainApp.terminal) mainApp.terminal.pushLog(x); else AppState.terminalLogs.push(x); }
function xshOnly() { return !!(TermSessions.active && TermSessions.active.dedicated); }
function buildWelcomeTail() {
    let lines = [];
	lines.push({ text: "", colKey: "log", welcome: true });
    lines.push({ text: "\u9CF4\u795E\u5927\u793E\u3078\u3088\u3046\u3053\u305D\u304A\u8D8A\u3057\u304F\u3060\u3055\u3044\u307E\u3057\u305F\uFF01", colKey: "gold", welcome: true });
    lines.push({ text: "Welcome to the Grand Narukami Shrine!", colKey: "pink", welcome: true });
    lines.push({ text: "", colKey: "log", welcome: true });
    lines.push({ text: ">> >> >> Type \"help\" for available commands << << <<", colKey: "log", welcome: true });
    return lines;
}
function buildWelcomeRaw(layout) {
    return neofetchEntries(layout).map(e => { if (e && typeof e === "object") e.welcome = true; return e; }).concat(buildWelcomeTail());
}
function welcomeSources(cols) {
    let pref = AsciiCfg.layout === "stacked" ? "stacked" : "side", alt = pref === "side" ? "stacked" : "side";
    let fits = l => neofetchEntriesRaw(l).every(e => cellCount(entryText(e)) <= cols);
    return buildWelcomeRaw(fits(pref) || !fits(alt) ? pref : alt);
}
function neoRowsWidth(layout) {
    let w = 0;
    neofetchEntriesRaw(layout).forEach(e => { w = Math.max(w, cellCount(entryText(e))); });
    return w;
}
function buildTerminalWelcome() {
    let lines = [];
    let T = null;
    try { T = mainApp.terminal; } catch (e) { ErrLog.note("buildTerminalWelcome:4512", e); }
    welcomeSources(T ? T.wrapMax() : 80).forEach(e => { (T ? T.wrappyWrap(e) : [e]).forEach(x => lines.push(x)); });
    return lines;
}
