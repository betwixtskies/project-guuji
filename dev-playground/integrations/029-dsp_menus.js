

const DspMap = {
    defaults: { eq: "View/DSP/Equalizer", reverb: "View/DSP/Reverb", dspm: "Playback/DSP settings/Preferences" },
    map: null,
    get() {
        if (!this.map) {
            this.map = Object.assign({}, this.defaults);
            try {
                let saved = JSON.parse(window.GetProperty("Dsp.Map", "{}"));
                for (let k in saved) if (hasOwn(this.defaults, k) && typeof saved[k] === "string" && saved[k]) this.map[k] = saved[k];
            } catch (e) { ErrLog.note("DspMap.get:2022", e); }
        }
        return this.map;
    },
    save() { try { window.SetProperty("Dsp.Map", JSON.stringify(this.map)); } catch (e) { ErrLog.note("DspMap.save:2026", e); } },
    set(k, v) { this.get()[k] = v; this.save(); },
    reset() { this.map = Object.assign({}, this.defaults); this.save(); }
};
function runMenuPath(path) {
    path = String(path || "").replace(/\s*\/\s*/g, "/").replace(/^\/+|\/+$/g, "");
    if (path.indexOf("/") < 0) return false;
    if (!path) return false;
    try { return !!fb.RunMainMenuCommand(path); } catch (e) { ErrLog.note("runMenuPath:2034", e); return false; }
}

const DSP_FALLBACKS = {
    eq: ["View/DSP/Equalizer", "View/Equalizer", "Playback/Equalizer"],
    reverb: ["View/DSP/Reverb", "Playback/DSP/Reverb", "View/Effect DSP/Reverb"],
    dspm: ["Playback/DSP settings/Preferences", "Playback/DSP/Settings", "Playback/DSP Manager", "View/DSP/Settings", "Playback/DSP settings"]
};
function runDspMode(k) {
    let cfg = DspMap.get()[k];
    let tried = [cfg].concat((DSP_FALLBACKS[k] || []).filter(p => p !== cfg));
    for (let i = 0; i < tried.length; i++) {
        if (runMenuPath(tried[i])) { if (tried[i] !== cfg) DspMap.set(k, tried[i]); return tried[i]; }
    }
    return "";
}
function openPreferences() {
    try { if (typeof fb.ShowPreferences === "function") { fb.ShowPreferences(); return true; } } catch (e) { ErrLog.note("openPreferences:2051", e); }
    return runMenuPath("File/Preferences");
}
function openDspSettings() {
    let paths = ["Playback/DSP/Settings", "View/DSP"];
    for (let i = 0; i < paths.length; i++) if (runMenuPath(paths[i])) return paths[i];
    return "";
}
function openDspManager() {
    let ran = runDspMode("dspm");
    if (ran) return "foobar2000 accepted: " + ran;
    if (openPreferences()) return "Opened Preferences. Click Playback > DSP Manager.";
    return "Could not open the DSP Manager.";
}
