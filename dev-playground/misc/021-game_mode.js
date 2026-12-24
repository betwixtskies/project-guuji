const GAME_EXES = ["GenshinImpact.exe", "YuanShen.exe"];
const GM_HOLD = [["spectrum", "Spectrum"], ["bg", "Art blur background"], ["anim", "Scrolling text"], ["preload", "Art preload"], ["lyrics", "Online lyrics"]];
const GameMode = {
    on: false, manual: false, auto: false, autoHit: false, ignore: false, timer: null, busy: false,
    fpsCap: 30, cacheCap: 48 * 1048576,
    held: { spectrum: true, bg: true, anim: true, preload: true, lyrics: true },
    games: GAME_EXES.slice(),
    holds(k) { return this.on && !!this.held[k]; },
    load() {
        try { this.manual = !!window.GetProperty("Game.Mode", false); this.auto = !!window.GetProperty("Game.Auto", false); } catch (e) { ErrLog.note("GameMode.load:1416", e); }
        try {
            let s = JSON.parse(window.GetProperty("Game.Cfg", "{}"));
            if (s && typeof s === "object") {
                Object.keys(this.held).forEach(k => { if (s.held && typeof s.held[k] === "boolean") this.held[k] = s.held[k]; });
                this.fpsCap = Math.round(ART1_clampNum(s.fps, 15, 60, 30));
                this.cacheCap = Math.round(ART1_clampNum(s.cacheMb, 16, 256, 48)) * 1048576;
                if (Array.isArray(s.games)) this.games = s.games.map(String).filter(x => /^[A-Za-z0-9_.\- ]{1,60}\.exe$/i.test(x)).slice(0, 30);
            }
        } catch (e) { ErrLog.note("GameMode.load:1425", e); }
        this.on = this.manual;
    },
    save() {
        try {
            window.SetProperty("Game.Mode", this.manual); window.SetProperty("Game.Auto", this.auto);
            window.SetProperty("Game.Cfg", JSON.stringify({ held: this.held, fps: this.fpsCap, cacheMb: Math.round(this.cacheCap / 1048576), games: this.games }));
        } catch (e) { ErrLog.note("GameMode.save:1432", e); }
    },
    cacheLimit(max) { return this.on ? Math.min(max, this.cacheCap) : max; },
    setManual(want) { this.manual = !!want; if (!want) this.ignore = this.autoHit; this.save(); this.refresh(); },
    setAuto(want) { this.auto = !!want; if (!want) { this.autoHit = false; this.ignore = false; } this.save(); this.syncAuto(); this.refresh(); },
    refresh() {
        let want = this.manual || (this.auto && this.autoHit && !this.ignore);
        if (want !== this.on) this.apply(want);
    },
    reapply() {
        if (!this.on) return;
        try { SpectrumFeeder.startTried = false; } catch (e) { ErrLog.note("GameMode.reapply:1443", e); }
        this.apply(true);
    },
    apply(want) {
        this.on = want;
        if (want) {
            if (this.held.preload) { try { Preload.stop(); } catch (e) { ErrLog.note("GameMode.apply:1449", e); } }
            if (this.held.spectrum) {
                try { if (SpectrumFeeder.running()) SpectrumFeeder.kill(); } catch (e) { ErrLog.note("GameMode.apply:1451", e); }
                try { mainApp.spectrumPanel.levels.fill(0); mainApp.spectrumPanel.peaks.fill(0); mainApp.spectrumPanel._bridgeVals = null; } catch (e) { ErrLog.note("GameMode.apply:1452", e); }
            }
            try { MemCfg.light(); artCacheTrim(); } catch (e) { ErrLog.note("GameMode.apply:1454", e); }
        } else {
            try { SpectrumFeeder.startTried = false; } catch (e) { ErrLog.note("GameMode.apply:1456", e); }
        }
        try { BgArt.invalidate(); PopupGlass.invalidate(); } catch (e) { ErrLog.note("GameMode.apply:1458", e); }
        try { if (Lyrics.timer) { clearInterval(Lyrics.timer); Lyrics.timer = null; } Lyrics.sync(); } catch (e) { ErrLog.note("GameMode.apply:1459", e); }
        try { let sp = mainApp.spectrumPanel; if (sp.timer) { clearInterval(sp.timer); sp.timer = null; } sp.sync(); } catch (e) { ErrLog.note("GameMode.apply:1460", e); }
        try { Paint.all(); } catch (e) { ErrLog.note("GameMode.apply:1461", e); }
    },
    syncAuto() {
        if (this.auto && !this.timer && typeof setInterval === "function") {
            this.timer = setInterval(() => this.poll(), 30000);
            if (typeof setTimeout === "function") setTimeout(() => this.poll(), 4000);
        } else if (!this.auto && this.timer) { clearInterval(this.timer); this.timer = null; }
    },
    poll() {
        if (this.busy || !this.auto) return;
        this.busy = true;
        runCmdCaptureAsync("tasklist /NH /FO CSV", t => {
            this.busy = false;
            let low = String(t || "").toLowerCase();
            if (!this.auto || !low) return;
            let running = this.games.some(x => low.indexOf('"' + String(x).toLowerCase() + '"') >= 0);
            if (!running) this.ignore = false;
            this.autoHit = running;
            this.refresh();
        }, 15000);
    }
};
GameMode.load();
