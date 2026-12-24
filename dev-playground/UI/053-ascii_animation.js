
const ASCII_ANIMS = ["none", "wave", "pulse", "shimmer", "rainbow"];
const AsciiCfg = {
    style: "sakura", customPath: "", anim: "none", speed: 1, layout: "side", colour: "gradient", level: "basic", opacity: 1, indent: 0, gap: 4, info: true, gradOn: false, gradTop: [255, 214, 232], gradBot: [225, 90, 150],
    load() {
        try {
            let s = JSON.parse(window.GetProperty("Ascii.Cfg", "{}"));
            if (s && ASCII_STYLES.indexOf(s.style) >= 0) this.style = s.style;
            if (s && typeof s.customPath === "string") this.customPath = s.customPath;
            if (s && (s.layout === "side" || s.layout === "stacked")) this.layout = s.layout; if (s && ["gradient", "accent", "gold", "text"].indexOf(s.colour) >= 0) this.colour = s.colour; if (s) AsciiUI.loadExtra(s);
            if (s) this.setAnim(s.anim, s.speed, true);
        } catch (e) { ErrLog.note("AsciiCfg.load:3850", e); }
    },
    save() { try { window.SetProperty("Ascii.Cfg", JSON.stringify(Object.assign({ style: this.style, customPath: this.customPath, anim: this.anim, speed: this.speed, layout: this.layout, colour: this.colour }, AsciiUI.extra()))); } catch (e) { ErrLog.note("AsciiCfg.save:3852", e); } },
    set(style, path) { this.style = style; if (path !== undefined) this.customPath = path; this.save(); },
    setAnim(a, speed, quiet) {
        this.anim = ASCII_ANIMS.indexOf(a) >= 0 ? a : "none";
        this.speed = ART1_clampNum(speed, 0.1, 5, this.speed || 1);
        if (!quiet) this.save();
    },
    reset() { this.style = "sakura"; this.customPath = ""; this.anim = "none"; this.speed = 1; this.layout = "side"; this.colour = "gradient"; AsciiUI.loadExtra({}); this.save(); },
    customLines() { return this.customPath ? readAsciiFile(this.customPath) : null; }
};
AsciiCfg.load();

function hsvToRgb(h, s, v) {
    h = ((h % 360) + 360) % 360;
    let c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return RGB(Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255));
}
function asciiAnimColor(base, row, rows, which) {
    if (AsciiCfg.gradOn) base = lerpColor(AsciiCfg.gradTop, AsciiCfg.gradBot, rows <= 1 ? 0 : Math.min(1, Math.max(0, row / (rows - 1))));
    let m = AsciiCfg.anim;
    if (m === "none") return base;
    let t = Date.now() / 1000 * AsciiCfg.speed, n = Math.max(1, rows);
    if (m === "wave")    return lerpColor(ART_GRAD_A, ART_GRAD_B, (Math.sin(t * 2.2 - row * 0.45 + which * 1.3) + 1) / 2);
    if (m === "pulse")   return mixCol(base, RGB(255, 255, 255), (Math.sin(t * 2) + 1) / 2 * 0.55);
    if (m === "shimmer") { let pos = (t * 6) % (n + 8) - 4; return mixCol(base, RGB(255, 255, 255), Math.max(0, 1 - Math.abs(row - pos) / 3) * 0.85); }
    return hsvToRgb(t * 60 + row * 14 + which * 90, 0.45, 1);
}

let neoLiveTimer = null;
function syncNeoLiveTimer() {
    let want = AppState.terminalOpen && NeoLive.on && typeof setInterval === "function";
    if (want && !neoLiveTimer) {
        neoLiveTimer = setInterval(() => {
            if (!AppState.terminalOpen || !NeoLive.on) { syncNeoLiveTimer(); return; }
            let t = mainApp.terminal;
            if (!t.neoVisible || !t.geom) return;
            Paint.rect(0, t.geom.top, AppState.w - 30, t.geom.visible * t.geom.lineH);
        }, 1000);
    } else if (!want && neoLiveTimer) { clearInterval(neoLiveTimer); neoLiveTimer = null; }
}

let asciiTimer = null;
function syncAsciiTimer() {
    syncNeoLiveTimer();
    let want = AppState.terminalOpen && AsciiCfg.anim !== "none" && typeof setInterval === "function";
    if (want && !asciiTimer) {
        asciiTimer = setInterval(() => {
            if (!AppState.terminalOpen || AsciiCfg.anim === "none") { syncAsciiTimer(); return; }
            let t = mainApp.terminal;
            if (!t.neoVisible || !t.geom) return;
            Paint.rect(0, t.geom.top, AppState.w - 30, t.geom.visible * t.geom.lineH);
        }, 70);
    } else if (!want && asciiTimer) { clearInterval(asciiTimer); asciiTimer = null; }
}
