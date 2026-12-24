const MEM_LEVELS = {
    off:        { disposeEvicted: false, disposeGif: false, disposeBackdrop: false, purgeOnTerminalClose: false, purgeOnPlaylistSwitch: false, idleMinutes: 0 },
    gentle:     { disposeEvicted: true,  disposeGif: true,  disposeBackdrop: true,  purgeOnTerminalClose: false, purgeOnPlaylistSwitch: false, idleMinutes: 0 },
    normal:     { disposeEvicted: true,  disposeGif: true,  disposeBackdrop: true,  purgeOnTerminalClose: true,  purgeOnPlaylistSwitch: false, idleMinutes: 0 },
    aggressive: { disposeEvicted: true,  disposeGif: true,  disposeBackdrop: true,  purgeOnTerminalClose: true,  purgeOnPlaylistSwitch: true,  idleMinutes: 5 }
};
const MEM_FLAGS = ["disposeEvicted", "disposeGif", "disposeBackdrop", "purgeOnTerminalClose", "purgeOnPlaylistSwitch"];
const MEM_INFO = {
    disposeEvicted: "dispose album covers when they fall out of the cache",
    disposeGif: "dispose GIF frames / images when f2k-art1/2 is replaced or cleared",
    disposeBackdrop: "dispose the old terminal backdrop image",
    purgeOnTerminalClose: "light purge (marquee + text-width caches) when the terminal closes",
    purgeOnPlaylistSwitch: "FULL purge (all covers too) on every playlist switch"
};
const MemCfg = {
    level: "normal",
    disposeEvicted: true, disposeGif: true, disposeBackdrop: true,
    purgeOnTerminalClose: true, purgeOnPlaylistSwitch: false, idleMinutes: 0,
    lastTouch: Date.now(), idleDone: false, timer: null,
    apply(name) { let p = MEM_LEVELS[name]; Object.keys(p).forEach(k => { this[k] = p[k]; }); this.level = name; },
    load() {
        try {
            let s = JSON.parse(window.GetProperty("Mem.Cfg", "{}"));
            if (s && hasOwn(MEM_LEVELS, s.level)) {
                this.apply(s.level);
                MEM_FLAGS.forEach(k => { if (typeof s[k] === "boolean") this[k] = s[k]; });
                this.idleMinutes = ART1_clampNum(s.idleMinutes, 0, 120, this.idleMinutes);
            }
        } catch (e) { ErrLog.note("MemCfg.load:4658", e); }
    },
    save() {
        try {
            let o = { level: this.level, idleMinutes: this.idleMinutes };
            MEM_FLAGS.forEach(k => { o[k] = this[k]; });
            window.SetProperty("Mem.Cfg", JSON.stringify(o));
        } catch (e) { ErrLog.note("MemCfg.save:4665", e); }
    },
    touch() { this.lastTouch = Date.now(); this.idleDone = false; },
    light() { Marquee.imgs.forEach(v => disposeImg(v)); Marquee.flush(); _twCache.clear(); },
    full() { this.light(); artCacheFlush(); artQueueReset(); Paint.all(); },
    event(name) {
        if (name === "terminalClose" && this.purgeOnTerminalClose) this.light();
        else if (name === "playlistSwitch" && this.purgeOnPlaylistSwitch) this.full();
    },
    freeSlot(a, force) {
        if ((!this.disposeGif && !force) || !a) return;
        try { (a.frames || []).forEach(f => disposeImg(f)); disposeImg(a.img); } catch (e) { ErrLog.note("MemCfg.freeSlot:4676", e); }
    },
    sync() {
        if (this.idleMinutes > 0 && !this.timer && typeof setInterval === "function") {
            this.timer = setInterval(() => {
                if (this.idleMinutes <= 0) { this.sync(); return; }
                if (!this.idleDone && Date.now() - this.lastTouch > this.idleMinutes * 60000) { this.idleDone = true; this.full(); }
            }, 30000);
        } else if (this.idleMinutes <= 0 && this.timer) { clearInterval(this.timer); this.timer = null; }
    }
};
MemCfg.load();
MemCfg.sync();
