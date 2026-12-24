const TAB_PRESETS = [["Sakura", [255, 120, 170]], ["Torii", [225, 55, 75]], ["Ink", [140, 200, 255]],
    ["Moss", [140, 220, 150]], ["Gold", [235, 185, 75]], ["Paper", [165, 35, 85]]];
function contrastRatio(a, b) {
    let lum = c => { let v = c.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    let l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
const TabCol = {
    map: null, def: undefined, count: undefined,
    load() {
        if (this.map) return this.map;
        this.map = {};
        try {
            let o = JSON.parse(window.GetProperty("Tab.Colours", "{}"));
            if (o && typeof o === "object") Object.keys(o).forEach(k => { let c = o[k]; if (Array.isArray(c) && c.length === 3) this.map[k] = c.map(v => Math.max(0, Math.min(255, v | 0))); });
        } catch (e) { ErrLog.note("TabCol.load:394", e); }
        return this.map;
    },
    get(name) { return this.load()[name] || null; },
    set(name, rgb) {
        let m = this.load();
        if (rgb) m[name] = rgb.slice(0, 3).map(v => Math.max(0, Math.min(255, v | 0))); else delete m[name];
        try { window.SetProperty("Tab.Colours", JSON.stringify(m)); } catch (e) { ErrLog.note("TabCol.set:401", e); }
    },
    fallback() {
        if (this.def === undefined) {
            this.def = null;
            try { let c = JSON.parse(window.GetProperty("Tab.Default", "null")); if (Array.isArray(c) && c.length === 3) this.def = c.map(v => Math.max(0, Math.min(255, v | 0))); } catch (e) { ErrLog.note("TabCol.fallback:406", e); }
        }
        return this.def;
    },
    setDefault(rgb) {
        this.def = rgb ? rgb.slice(0, 3).map(v => Math.max(0, Math.min(255, v | 0))) : null;
        try { window.SetProperty("Tab.Default", JSON.stringify(this.def)); } catch (e) { ErrLog.note("TabCol.setDefault:412", e); }
    },
    paneCount() {
        if (this.count === undefined) { try { this.count = !!window.GetProperty("Tab.PaneCount", true); } catch (e) { ErrLog.note("TabCol.paneCount:415", e); this.count = true; } }
        return this.count;
    },
    togglePaneCount() { this.count = !this.paneCount(); try { window.SetProperty("Tab.PaneCount", this.count); } catch (e) { ErrLog.note("TabCol.togglePaneCount:418", e); } }
};
