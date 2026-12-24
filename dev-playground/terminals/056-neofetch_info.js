function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
let _libCache = { t: 0, n: -1 };
function libraryCount() {
    let now = Date.now();
    if (_libCache.n >= 0 && now - _libCache.t < 15000) return _libCache.n;
    try { let l = fb.GetLibraryItems(); _libCache = { t: now, n: l ? l.Count : -1 }; } catch (e) { ErrLog.note("libraryCount:4267", e); return -1; }
    return _libCache.n;
}
function nowPlayingText() {
    try {
        if (!fb.IsPlaying) return "nothing";
        let t = String(TF.line.Eval() || "");
        if (t.length > 48) t = t.slice(0, 47) + "...";
        return (fb.IsPaused ? "[paused] " : "") + t;
    } catch (e) { ErrLog.note("nowPlayingText:4276", e); return "n/a"; }
}

function uptimeText() {
    let secs = Math.floor((Date.now() - AppState.startTime) / 1000);
    return Math.floor(secs / 3600) + "h " + Math.floor((secs % 3600) / 60) + "m " + (secs % 60) + "s";
}
function uptimeEndText() { return "Uptime (session ended): " + uptimeText(); }

function neofetchInfoRows(pad) {
    let pc = plman.ActivePlaylist;
    let info = getSystemInfo();
    let hw = (typeof probeGpus === "function") ? probeGpus() : null;
    let uptime = uptimeText();
    let songs = libraryCount();

    let rows = [
        { head: true, value: pad + "yae@shrine-widget" },
        { head: true, value: pad + "-----------------" },
        { label: pad + "OS", value: info.os },
        { label: pad + "Client", value: info.client },
        { label: pad + "Render", value: RenderMode.label() }
    ];

    if (hw && hw.gpus.length > 1) {
        rows.push({ label: pad + "CPU", value: hw.cpu });
        for (let i = 0; i < hw.gpus.length; i++) {
            let g = hw.gpus[i];
            let tags = [];
            if (g.role === "igpu" || g.role === "dgpu") tags.push(g.role === "dgpu" ? "dGPU" : "iGPU");
            if (g.hasDisplay) tags.push("display");
            if (RenderMode.active === "d2d" && hw.renderGpu === g) tags.push("D2D");
            rows.push({
                label: pad + "GPU",
                value: g.name + (tags.length ? " [" + tags.join(", ") + "]" : "")
            });
        }
    } else {
        rows.push({ label: pad + "CPU + GPU", value: getHardwareInfo() });
    }

    rows.push(
        { label: pad + "Theme", value: TermStyle.presetName() },
        { label: pad + "Playlists", value: String(visiblePlaylists().length) },
        { label: pad + "Active Playlist", value: pc >= 0 ? plman.GetPlaylistName(pc) + " (" + plman.PlaylistItemCount(pc) + " tracks)" : "none" },
        { label: pad + "Songs", value: songs >= 0 ? fmtInt(songs) + " (library)" : "n/a" },
        { label: pad + "Album Art", value: artResLabel() },
        { label: pad + "Art Cache", value: formatBytes(AppState.artCacheBytes) + " / " + formatBytes(AppState.artCacheMax) + " (" + AppState.artCache.size + " covers)" },
        { label: pad + "Playing", value: nowPlayingText() },
        { label: pad + "Uptime", value: uptime }
    );

    return rows;
}
