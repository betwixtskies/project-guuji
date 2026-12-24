
const ArtDisk = {
    miss: new Set(), budget: 8, more: false,
    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\artcache"; },
    file(path) { return this.dir() + "\\" + art1Hash(path + "|" + AppState.artRes + "|" + artResPx()) + ".png"; },
    load(path) {
        if (this.miss.has(path) || artResPx() <= 0) return null;
        try {
            let f = this.file(path);
            if (art1Fso().FileExists(f)) {
                let img = null;
                try { img = R.Image(f); } catch (e2) { ErrLog.note("ArtDisk.load:4700", e2); img = null; }
                if (img && img.Width > 0) return img;
                try { art1Fso().DeleteFile(f, true); } catch (e3) { ErrLog.note("ArtDisk.load:4702", e3); }
            }
        } catch (e) { ErrLog.note("ArtDisk.load:4704", e); }
        if (this.miss.size > 5000) this.miss.clear();
        this.miss.add(path);
        return null;
    },
    save(path, img) {
        if (!img || artResPx() <= 0) return;
        try {
            let fso = art1Fso();
            fsoMkdirP(fso, this.dir());
            let f = this.file(path);
            if (!fso.FileExists(f)) {
                let t = f + ".tmp";
                try { if (fso.FileExists(t)) fso.DeleteFile(t, true); } catch (e1) { ErrLog.note("ArtDisk.save:4717", e1); }
                img.SaveAs(t, "image/png");
                if (fso.FileExists(t)) fso.MoveFile(t, f);
            }
            this.miss.delete(path);
        } catch (e) { ErrLog.note("ArtDisk.save:4722", e); }
    },
    clear() {
        try { let fso = art1Fso(), d = this.dir(); if (fso.FolderExists(d)) fso.DeleteFolder(d, true); } catch (e) { ErrLog.note("ArtDisk.clear:4725", e); }
        this.miss.clear();
    }
};


const ArtScrape = {
    gone: new Set(), busy: false,
    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\artscrape"; },
    info(h) {
        let a = "", b = "";
        try { a = TF.albumArtist.EvalWithMetadb(h) || TF.artist.EvalWithMetadb(h); b = TF.album.EvalWithMetadb(h); } catch (e) { ErrLog.note("ArtScrape.info:4771", e); }
        return { artist: String(a || "").trim(), album: String(b || "").trim() };
    },
    id(i) { return art1Hash(i.artist.toLowerCase() + "|" + i.album.toLowerCase()); },
    local(h) {
        try {
            let i = this.info(h);
            if (!i.album) return null;
            let f = this.dir() + "\\" + this.id(i) + ".jpg";
            if (this.gone.has(f)) return null;
            if (art1Fso().FileExists(f)) {
                let img = R.Image(f);
                if (img && img.Width > 0) return img;
            }
            this.gone.add(f);
        } catch (e) { ErrLog.note("ArtScrape.local:4786", e); }
        return null;
    },
    readMisses() {
        let m = {};
        try {
            let p = this.dir() + "\\misses.txt";
            if (art1Fso().FileExists(p)) (readTextUtf8(p) || "").split(/\r?\n/).forEach(l => { l = l.trim(); if (l) m[l] = 1; });
        } catch (e) { ErrLog.note("ArtScrape.readMisses:4794", e); }
        return m;
    },
    scan(items, limit, retry) {
        let seen = {}, todo = [], miss = retry ? {} : this.readMisses(), fso = art1Fso(), checked = 0;
        for (let i = 0; i < items.Count && todo.length < limit && checked < 3000; i++) {
            let h = items[i], inf = this.info(h);
            if (!inf.album) continue;
            let id = this.id(inf);
            if (seen[id]) continue;
            seen[id] = 1;
            if (miss[id]) continue;
            if (fso.FileExists(this.dir() + "\\" + id + ".jpg")) continue;
            checked++;
            let has = null;
            try { has = utils.GetAlbumArtV2(h, 0, false); } catch (e) { ErrLog.note("ArtScrape.scan:4809", e); has = null; }
            if (has) { try { if (typeof has.Dispose === "function") has.Dispose(); } catch (e) { ErrLog.note("ArtScrape.scan:4810", e); } has = null; continue; }
            todo.push({ id: id, artist: inf.artist, album: inf.album });
        }
        return todo;
    },
    run(todo, done) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("ArtScrape.run:4817", e); done("file / shell access is unavailable here."); return; }
        if (typeof setInterval !== "function") { done("timers are not available in this panel."); return; }
        let dir = this.dir(), q = dir + "\\queue.tsv", flag = dir + "\\done.flag", ps = dir + "\\scrape.ps1";
        try {
            fsoMkdirP(fso, dir);
            if (fso.FileExists(flag)) fso.DeleteFile(flag, true);
            let clean = s => String(s).replace(/[\t\r\n]+/g, " ");
            writeTextFile(q, todo.map(t => t.id + "\t" + clean(t.artist) + "\t" + clean(t.album)).join("\r\n") + "\r\n", true);
            runPsHelper("art-scrape.ps1", [q, dir]);
        } catch (e) { ErrLog.note("ArtScrape.run:4826", e); done(e.message); return; }
        let t0 = Date.now(), n = todo.length, timer = setInterval(() => {
            let fin = false, msg = "", res = "";
            try {
                if (fso.FileExists(flag)) { fin = true; res = art1ReadText(flag).replace(/\s+$/, ""); }
                else if (Date.now() - t0 > 60000 + n * 20000) { fin = true; msg = "timed out."; }
            } catch (e) { ErrLog.note("ArtScrape.timer:4832", e); fin = true; msg = e.message; }
            if (fin) { clearInterval(timer); done(msg, res); }
        }, 500);
    },
    refresh() {
        this.gone.clear();
        AppState.artCache.forEach((v, k) => { if (!v.image) { AppState.artCacheBytes -= v.bytes; AppState.artCache.delete(k); } });
        AppState.artPending.clear();
        artQueueReset();
        dropNowArt(); AppState.artPath = "";
        try { mainApp.right.updateMetadata(); } catch (e) { ErrLog.note("ArtScrape.refresh:4842", e); }
        Paint.all();
    }
};
