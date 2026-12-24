
const Profiles = {
    list: [],
    load() {
        try {
            let a = JSON.parse(window.GetProperty("Profiles.List", "[]"));
            if (Array.isArray(a)) this.list = a.filter(p => p && typeof p.name === "string");
        } catch (e) { ErrLog.note("Profiles.load:3915", e); }
    },
    save() { try { window.SetProperty("Profiles.List", JSON.stringify(this.list)); } catch (e) { ErrLog.note("Profiles.save:3917", e); } },
    find(name) {
        let l = String(name).toLowerCase();
        for (let i = 0; i < this.list.length; i++) if (this.list[i].name.toLowerCase() === l) return this.list[i];
        return null;
    },
    nextDefaultName() {
        let n = this.list.length + 1;
        while (this.find("Profile " + n)) n++;
        return "Profile " + n;
    }
};
Profiles.load();

function snapAscii() { return { style: AsciiCfg.style, customPath: AsciiCfg.customPath, anim: AsciiCfg.anim, speed: AsciiCfg.speed }; }
function snapArt(slot) {
    let s = (slot === 1 ? Art1 : Art2).snapshot();
    if (!s) return null;
    if (slot === 1) s.strip = mainApp.left.stripVisible; else s.bgOpacity = AppState.termOpacity;
    return s;
}

const SETTINGS_FORMAT = "f2k-shrine-settings";
function permReadOk(p) { return typeof p === "string" && !!p && Perm.check(p, "r").ok; }
function collectSettings() {
    return {
        format: SETTINGS_FORMAT, version: 1, exported: new Date().toISOString(),
        theme: AppState.themeMode, colors: snapColours(), textScales: TextScale.snapshot(),
        ascii: snapAscii(), art1: snapArt(1), art2: snapArt(2),
        art3: { path: AppState.defaultArtPath, mode: Art3.mode, opacity: Art3.opacity },
        terminal: { opacity: AppState.termOpacity },
        albumRes: AppState.artRes, cacheBytes: AppState.artCacheMax,
        scroll: Object.assign({}, ScrollCfg.get()), dsp: Object.assign({}, DspMap.get()),
        view: { mode: AppState.viewMode, bottom: mainApp.left.bottomMode, strip: mainApp.left.stripVisible },
        bgArt: BgArt.snapshot(),
        spectrum: mainApp.spectrumPanel.snapshot(),
        layout: LayoutMgr.snapshot(), shortcuts: mainApp.shortcutPanel.snapshot(),
        radio: Radio.all(), profiles: Profiles.list
    };
}
function applySettings(o, replaceProfiles) {
    let did = [], isObj = v => v && typeof v === "object" && !Array.isArray(v);
    if (o.theme === "Light" || o.theme === "Dark") { AppState.themeMode = o.theme; window.SetProperty("Theme.Mode", o.theme); AppState.colors = THEMES[o.theme]; did.push("theme"); }
    if (isObj(o.colors)) { ThemeCustom.restore(o.colors); AppState.colors = THEMES[AppState.themeMode]; did.push("colors"); }
    if (isObj(o.textScales)) { TextScale.restore(o.textScales); did.push("text sizes"); }
    if (isObj(o.ascii) && ASCII_STYLES.indexOf(o.ascii.style) >= 0) {
        AsciiCfg.set(o.ascii.style, permReadOk(o.ascii.customPath) ? o.ascii.customPath : "");
        AsciiCfg.setAnim(o.ascii.anim, o.ascii.speed); syncAsciiTimer(); did.push("ascii");
    }
    if (isObj(o.art1) && permReadOk(o.art1.path) && Art1.restoreFrom(o.art1)) { if (typeof o.art1.strip === "boolean") mainApp.left.setStrip(o.art1.strip); did.push("art1"); }
    else if (hasOwn(o, "art1") && !o.art1) Art1.clear();
    if (isObj(o.art2) && permReadOk(o.art2.path) && Art2.restoreFrom(o.art2)) {
        if (typeof o.art2.bgOpacity === "number") { AppState.termOpacity = ART1_clampNum(o.art2.bgOpacity, 0, 1, 0.94); window.SetProperty("Term.Opacity", AppState.termOpacity); }
        did.push("art2");
    } else if (hasOwn(o, "art2") && !o.art2) Art2.clear();
    if (isObj(o.art3)) {
        if (ART3_MODES.indexOf(o.art3.mode) >= 0) Art3.mode = o.art3.mode;
        Art3.opacity = ART1_clampNum(o.art3.opacity, 0, 1, 1); Art3.save();
        if (permReadOk(o.art3.path) && !setDefaultArt(o.art3.path)) did.push("art3");
    else if (!o.art3.path) { let od = AppState.defaultArt; AppState.defaultArt = null; AppState.defaultArtPath = ""; window.SetProperty("Art3.Path", ""); if (od) { try { od.Dispose(); } catch (e) { ErrLog.note("applySettings:3976", e); } } }
    }
    if (isObj(o.terminal) && typeof o.terminal.opacity === "number") { AppState.termOpacity = ART1_clampNum(o.terminal.opacity, 0, 1, 0.94); window.SetProperty("Term.Opacity", AppState.termOpacity); invalidateTermBackdrop(); }
    if (typeof o.albumRes === "string" && hasOwn(ART_RES, o.albumRes)) {
        AppState.artRes = o.albumRes; window.SetProperty("Art.Res", o.albumRes);
        artCacheFlush(); artQueueReset(); did.push("album art");
    }
    if (typeof o.cacheBytes === "number") { AppState.artCacheMax = Math.round(clampCacheBytes(o.cacheBytes)); window.SetProperty("Cache.MaxBytes", AppState.artCacheMax); artCacheTrim(); }
    if (isObj(o.scroll)) {
        for (let k in SCROLL_LIMITS) if (typeof o.scroll[k] === "number") ScrollCfg.set(k, ART1_clampNum(o.scroll[k], SCROLL_LIMITS[k][0], SCROLL_LIMITS[k][1], SCROLL_DEFAULTS[k]));
        if (SCROLL_MODES.indexOf(o.scroll.mode) >= 0) ScrollCfg.set("mode", o.scroll.mode);
        did.push("scroll");
    }
    if (isObj(o.dsp)) { for (let k in DspMap.defaults) if (typeof o.dsp[k] === "string" && o.dsp[k]) DspMap.set(k, o.dsp[k]); did.push("dsp"); }
    if (isObj(o.view)) {
        if ([0, 1, 2].indexOf(o.view.mode) >= 0) { AppState.viewMode = o.view.mode; window.SetProperty("View.Mode", o.view.mode); mainApp.center.drillStack = []; }
        if (BOTTOM_MODES.indexOf(o.view.bottom) >= 0) { mainApp.left.bottomMode = o.view.bottom; window.SetProperty("Bottom.Mode", o.view.bottom); }
        if (typeof o.view.strip === "boolean") mainApp.left.setStrip(o.view.strip);
    }
    if (isObj(o.bgArt) && BgArt.restoreFrom(o.bgArt)) did.push("bg art");
    if (isObj(o.spectrum) && mainApp.spectrumPanel.restoreFrom(o.spectrum)) did.push("spectrum");
	if (isObj(o.layout)) { LayoutMgr.restore(o.layout); did.push("layout"); }
    if (Array.isArray(o.shortcuts)) { mainApp.shortcutPanel.restore(o.shortcuts); did.push("shortcuts"); }
    if (Array.isArray(o.radio)) {
        let n = 0;
        o.radio.slice(0, 200).forEach(s => { if (isObj(s) && typeof s.name === "string" && s.name && typeof s.url === "string" && /^(https?|mms|rtsp):\/\//i.test(s.url)) { Radio.add(s.name, s.url); n++; } });
        if (n) did.push(n + " radio stations");
    }
    if (Array.isArray(o.profiles)) {
        if (replaceProfiles) Profiles.list = [];
        o.profiles.slice(0, 60).forEach(p => {
            if (!isObj(p) || typeof p.name !== "string" || !p.name || p.name.length > 80) return;
            let ex = Profiles.find(p.name);
            if (ex) Profiles.list[Profiles.list.indexOf(ex)] = p;
            else if (Profiles.list.length < 30) Profiles.list.push(p);
        });
        Profiles.save(); did.push("profiles");
    }
    invalidateTermBackdrop();
    mainApp.center.updateList();
    Paint.all();
    return did;
}
