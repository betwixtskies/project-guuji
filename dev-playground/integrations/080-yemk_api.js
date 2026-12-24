


const YemkApi = {
    timer: null, busy: false,
    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\api"; },
    pid() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\api.pid"; },
    start() { if (!this.timer && typeof setInterval === "function") this.timer = setInterval(() => this.poll(), 200); },
    stop() { if (this.timer) { clearInterval(this.timer); this.timer = null; } },
    resume() { try { if (art1Fso().FileExists(this.pid())) mainApp.terminal.serverRunningAsync("api", (pid) => { if (pid) this.start(); }); } catch (e) { ErrLog.note("YemkApi.resume:6843", e); } },
    snap() {
        let h = null;
        try { h = fb.IsPlaying ? fb.GetNowPlaying() : null; } catch (e) { ErrLog.note("YemkApi.snap:6846", e); }
        let pc = plman.ActivePlaylist;
        return { ok: true, playing: !!fb.IsPlaying, paused: !!fb.IsPaused,
            title: h ? TF.title.EvalWithMetadb(h) : "", artist: h ? TF.artist.EvalWithMetadb(h) : "", album: h ? TF.album.EvalWithMetadb(h) : "",
            time: fb.IsPlaying ? (fb.PlaybackTime || 0) : 0, length: fb.IsPlaying ? (fb.PlaybackLength || 0) : 0,
            volume: volToPct(fb.Volume), order: getPlaybackOrder(), playlist: pc >= 0 ? plman.GetPlaylistName(pc) : "" };
    },
    handle(req) {
        let c = String(req.cmd || ""), a = req.args || {};
        if (c === "status" || c === "np") return this.snap();
        if (c === "play") { if (fb.IsPlaying && fb.IsPaused) fb.PlayOrPause(); else if (!fb.IsPlaying) fb.Play(); return this.snap(); }
        if (c === "pause") { if (fb.IsPlaying && !fb.IsPaused) fb.PlayOrPause(); return this.snap(); }
        if (c === "toggle") { fb.PlayOrPause(); return this.snap(); }
        if (c === "stop") { fb.Stop(); return this.snap(); }
        if (c === "next") { fb.Next(); return { ok: true }; }
        if (c === "prev") { fb.Prev(); return { ok: true }; }
        if (c === "volume") {
            if (a.v !== undefined) {
                let p = Number(a.v);
                if (isNaN(p) || p < 0 || p > 100) return { ok: false, error: "v must be 0-100" };
                fb.Volume = pctToVol(p);
            }
            return { ok: true, volume: volToPct(fb.Volume) };
        }
        if (c === "seek") {
            if (!fb.IsPlaying || !(fb.PlaybackLength > 0)) return { ok: false, error: "nothing seekable is playing" };
            let t = NaN;
            if (a.to !== undefined) t = Number(a.to); else if (a.by !== undefined) t = fb.PlaybackTime + Number(a.by);
            if (isNaN(t)) return { ok: false, error: "use to=SECONDS or by=SECONDS" };
            fb.PlaybackTime = Math.max(0, Math.min(fb.PlaybackLength - 1, t));
            return { ok: true, time: fb.PlaybackTime };
        }
        if (c === "lyrics") {
            let L = Lyrics, list = L.synced ? L.lines : L.plain, i = L.synced ? L.cur(L.nowMs()) : -1;
            return { ok: true, found: list.length > 0, synced: L.synced, index: i, line: i >= 0 ? list[i].text : "",
                next: (i + 1 < list.length && L.synced) ? list[i + 1].text : "", source: L.source, offset: L.offset + L.adj };
        }
        if (c === "playlists") {
            let vis = visiblePlaylists(), out = [];
            vis.forEach((idx, n) => out.push({ index: n + 1, name: plman.GetPlaylistName(idx), count: plman.PlaylistItemCount(idx), locked: isLockedPlaylist(idx) }));
            let act = vis.indexOf(plman.ActivePlaylist);
            return { ok: true, active: act >= 0 ? act + 1 : 0, playlists: out };
        }
        if (c === "search") {
            let q = String(a.q || "").trim();
            if (!q) return { ok: false, error: "q is required" };
            let n = Math.max(1, Math.min(50, parseInt(a.n, 10) || 20), 1), items;
            try { items = queryItemsSmart(fb.GetLibraryItems(), q); } catch (e) { ErrLog.note("YemkApi.handle:6893", e); return { ok: false, error: "bad query" }; }
            let res = [];
            for (let i = 0; i < Math.min(n, items.Count); i++) res.push(TF.line.EvalWithMetadb(items[i]));
            return { ok: true, total: items.Count, results: res };
        }
        return { ok: false, error: "unknown command" };
    },
    poll() {
        if (this.busy) return;
        this.busy = true;
        try {
            let fso = art1Fso();
            if (!fso.FileExists(this.pid())) { this.stop(); return; }
            let d = this.dir() + "\\in";
            if (!fso.FolderExists(d)) return;
            let files = [];
            for (let e = new Enumerator(fso.GetFolder(d).Files); !e.atEnd(); e.moveNext()) {
                let f = e.item();
                if (/^[0-9a-f]{32}\.json$/.test(f.Name) && files.length < 8) files.push({ id: f.Name.slice(0, 32), path: f.Path });
            }
            files.forEach(f => {
                let res;
                try { res = this.handle(JSON.parse(readTextUtf8(f.path) || "{}")); } catch (e2) { ErrLog.note("YemkApi.poll:6915", e2); res = { ok: false, error: String(e2.message) }; }
                try { fso.DeleteFile(f.path, true); } catch (e3) { ErrLog.note("YemkApi.poll:6916", e3); }
                let tmp = this.dir() + "\\out\\" + f.id + ".tmp";
                try { writeTextFile(tmp, JSON.stringify(res), true); fso.MoveFile(tmp, this.dir() + "\\out\\" + f.id + ".json"); } catch (e4) { ErrLog.note("YemkApi.poll:6918", e4); }
            });
        } catch (e) { ErrLog.note("YemkApi.poll:6920", e); } finally { this.busy = false; }
    }
};
