function on_paint(gr) {
    if (!Paint.pend) Paint.full = true;   // Windows asked, not us. thanks b*ll gates and microcuck. method: draw everything
    Paint.pend = false;
    let t = Date.now(), wasFull = Paint.full || !Paint.r;
    mainApp.draw(gr); Paint.done();
    let d = Date.now() - t;
    Paint.note(d, wasFull);
    if (PERF) {
        _pf.n++; _pf.sum += d; if (d > _pf.max) _pf.max = d;
        if (_pf.n >= 60) {
            console.log("paint avg " + (_pf.sum / _pf.n).toFixed(1) + " ms, worst " + _pf.max +
                " | left " + (_pp.L / _pf.n).toFixed(1) + " center " + (_pp.C / _pf.n).toFixed(1) +
                " right " + (_pp.R / _pf.n).toFixed(1) + " | tab " + AppState.viewMode);
            _pf = { n: 0, sum: 0, max: 0 };
            _pp = { L: 0, C: 0, R: 0 };
        }
    }
}
function on_size() {
    if (!(window.Width > 0 && window.Height > 0)) return; // hidden/minimised: keep the last good layout
    mainApp.resize(window.Width, window.Height);
    Paint.all();
}
function on_mouse_lbtn_down(x, y) { mainApp.mouseDown(x, y); }
function on_mouse_lbtn_dblclk(x, y) { mainApp.dblClick(x, y); }
function on_mouse_rbtn_up(x, y) { return mainApp.rightClick(x, y); }
function on_mouse_lbtn_up(x, y) { mainApp.mouseUp(x, y); }
  function on_mouse_move(x, y) { MemCfg.touch(); mainApp.mouseMove(x, y); }
function on_mouse_leave() { mainApp.mouseLeave(); }
function on_mouse_wheel(step) { mainApp.mouseWheel(step); }
  function on_key_down(vkey) { MemCfg.touch(); mainApp.keyDown(vkey); }
function on_char(code) { mainApp.char(code); }
function on_playback_new_track() {
    invalidateTermBackdrop();
    try { mainApp.detailsPanel.invalidate(); } catch (e) { ErrLog.note("on_playback_new_track:29829", e); }
    AppState.trackChangeTime = Date.now(); mainApp.right.updateMetadata(); BgArt.invalidate();
    if (BgArt.enabled) Paint.all(); else mainApp.right.repaintAll();
    Lyrics.load();
    try { Bio.load(); } catch (e) { ErrLog.note("on_playback_new_track:29833", e); }
	try { mainApp.spectrumPanel.sync(); } catch (e) { ErrLog.note("on_playback_new_track:29834", e); }
}
function on_playback_pause(state) { mainApp.right.repaintControls(); Lyrics.sync(); try { mainApp.spectrumPanel.sync(); } catch (e) { ErrLog.note("on_playback_pause:29836", e); } }
function on_playback_starting(cmd, is_paused) { mainApp.right.repaintControls(); Lyrics.sync(); try { mainApp.spectrumPanel.sync(); } catch (e) { ErrLog.note("on_playback_starting:29837", e); } }
function on_playback_stop() { try { mainApp.detailsPanel.invalidate(); } catch (e) { ErrLog.note("on_playback_stop:29838", e); } dropNowArt(); AppState.artPath = ""; BgArt.invalidate(); mainApp.right.updateMetadata(); if (BgArt.enabled) Paint.all(); else mainApp.right.repaintAll(); Lyrics.load(); try { Bio.load(); } catch (e) { ErrLog.note("on_playback_stop:29838", e); } try { mainApp.spectrumPanel.sync(); } catch (e) { ErrLog.note("on_playback_stop:29838", e); } }
function on_playback_order_changed(new_order) {
    if (typeof new_order === "number") _orderShadow = new_order;
    mainApp.right.repaintControls();
}
function on_playback_time() {
    if (AppState.terminalOpen) { if (!terminalTimer) Paint.all(); return; }
    try { mainApp.detailsPanel.tick(); } catch (e) { ErrLog.note("on_playback_time:29845", e); }
    let a = mainApp.right.seekArea;
    if (a) Paint.rect(a.x - 2, a.y - 2, a.w + 4, a.h + 4);
    else Paint.all();
}
function on_get_album_art_done(metadb, art_id, image) {
    if (!metadb) return;
    let path = metadb.Path;
    AppState.artPending.delete(path);

    if (image && !(image.Width > 0 && image.Height > 0)) { try { image.Dispose(); } catch (e) { ErrLog.note("on_get_album_art_done:29855", e); } image = null; }
    if (image) image = R.adopt(image);
    if (!image) image = ArtScrape.local(metadb);
    if (path === AppState.artPath) { if (AppState.art && AppState.art !== image) dropNowArt(); AppState.art = image || null; BgArt.invalidate(); try { AutoAccent.update(); } catch (e) { ErrLog.note("on_get_album_art_done:29858", e); } }
    let thumb = makeThumb(image);
    artCachePut(path, thumb);
    if (image && thumb) ArtDisk.save(path, thumb);

	if (image && thumb !== image && path !== AppState.artPath) { try { image.Dispose(); } catch (e) { ErrLog.note("on_get_album_art_done:29863", e); } } scheduleArtRepaint(path === AppState.artPath);
}
function on_playlist_switch() {
    MemCfg.event("playlistSwitch");
    invalidateTermBackdrop();
    let C = mainApp.center;
    if (C._keepDrill) C._keepDrill = false; else C.clearFilters();
    C.lsvSel.clear(); C.anchor = -1;
	LayoutMgr.compute();
    C.updateList(); Paint.all();
}
function on_playback_queue_changed(origin) { QueueMgr.onNative(); }
function on_playlist_items_added(pl) { playlistContentChanged(pl); }
function on_playlist_items_removed(pl) { playlistContentChanged(pl); }
function on_playlist_items_reordered(pl) { playlistContentChanged(pl); }
function playlistContentChanged(pl) {
    QueueMgr.onPlaylist(pl);
    if (pl === undefined || pl === plman.ActivePlaylist) mainApp.center.requestAutoRefresh();
    else Paint.all();
}
function on_playlists_changed() {
    invalidateTermBackdrop();
    PlaylistLocks.prune();
    if (typeof setTimeout === "function") setTimeout(ensureProtectedPlaylist, 30); else ensureProtectedPlaylist();
	LayoutMgr.compute();
    Paint.all();
}
function libraryChanged() { TagIndex.clear(); if (isProtectedPlaylist(plman.ActivePlaylist)) mainApp.center.requestAutoRefresh(); }
function on_library_items_added() { libraryChanged(); }
function on_library_items_removed() { libraryChanged(); }
function on_library_items_changed() { libraryChanged(); }
function on_item_focus_change() { try { if (!fb.IsPlaying) mainApp.detailsPanel.invalidate(); } catch (e) { ErrLog.note("on_item_focus_change:29894", e); } }
function on_metadb_changed() { try { mainApp.detailsPanel.invalidate(); } catch (e) { ErrLog.note("on_metadb_changed:29895", e); } try { mainApp.right.updateMetadata(); mainApp.right.repaintAll(); } catch (e) { ErrLog.note("on_metadb_changed:29895", e); } }
function on_playback_dynamic_info_track() { try { AppState.trackChangeTime = Date.now(); mainApp.right.updateMetadata(); mainApp.right.repaintAll(); } catch (e) { ErrLog.note("on_playback_dynamic_info_track:29896", e); } }
function on_script_unload() { // lmfao manual it is
    try { LrcNote.save(); } catch (e) { ErrLog.note("on_script_unload:29898", e); }
    try { let s = mainApp.left._lyStrip; if (s && s.img) s.img.Dispose(); } catch (e) { ErrLog.note("on_script_unload:29899", e); }
    try { mainApp.left.lyStopTick(); } catch (e) { ErrLog.note("on_script_unload:29900", e); }
    try { Preload.stop(); } catch (e) { ErrLog.note("on_script_unload:29901", e); }
    try {
        let fso = art1Fso(), sh = getShell(), vdir = stripSlash(F2kEnv.get("PREFIX")) + "\\var\\";
        [["serve.pid", "powershell.exe"], ["ftpd.pid", "powershell.exe"], ["api.pid", "powershell.exe"], ["honeypot.pid", "powershell.exe"], ["tunnel.pid", "cloudflared.exe"]].forEach(x => {
            try {
                let pf = vdir + x[0];
                if (!fso.FileExists(pf)) return;
                let pid = parseInt(art1ReadText(pf), 10);
                if (pid > 0) sh.Run('taskkill /F /T /FI "PID eq ' + pid + '" /FI "IMAGENAME eq ' + x[1] + '"', 0, false);
                fso.DeleteFile(pf, true);
            } catch (e1) { ErrLog.note("on_script_unload:29911", e1); }
        });
        try { window.SetProperty("F2k.Servers", "{}"); } catch (e2) { ErrLog.note("on_script_unload:29913", e2); }
    } catch (e) { ErrLog.note("on_script_unload:29914", e); }
    try { if (AppState.castPrevVol !== undefined) { fb.Volume = AppState.castPrevVol; AppState.castPrevVol = undefined; } } catch (e) { ErrLog.note("on_script_unload:29915", e); }
    try { Bridge.haltAll(); } catch (e) { ErrLog.note("on_script_unload:29916", e); }
    try { LogFile.flush(); } catch (e) { ErrLog.note("on_script_unload:29917", e); }
    try { [terminalTimer, asciiTimer, neoLiveTimer, artPumpTimer, artRepaintTimer].forEach(t => { if (t) { clearInterval(t); clearTimeout(t); } }); } catch (e) { ErrLog.note("on_script_unload:29918", e); }
    try { [Lyrics.timer, Lyrics.scrollTimer, YemkApi.timer, MemCfg.timer].forEach(t => { if (t) { clearInterval(t); clearTimeout(t); } }); } catch (e) { ErrLog.note("on_script_unload:29919", e); }
    try { if (AppState.srvPump) Object.keys(AppState.srvPump).forEach(k => clearInterval(AppState.srvPump[k].timer)); } catch (e) { ErrLog.note("on_script_unload:29920", e); }
    try { if (SmoothScroll.timer) { clearTimeout(SmoothScroll.timer); SmoothScroll.timer = null; } SmoothScroll.active.clear(); } catch (e) { ErrLog.note("on_script_unload:29921", e); }
    try { Art1.stop(); } catch (e) { ErrLog.note("on_script_unload:29922", e); }
    try { Art2.stop(); } catch (e) { ErrLog.note("on_script_unload:29923", e); }
    try { if (AppState.sleepTimer) { clearTimeout(AppState.sleepTimer); AppState.sleepTimer = null; } } catch (e) { ErrLog.note("on_script_unload:29924", e); }
    try { if (LogFile.timer) { clearTimeout(LogFile.timer); LogFile.timer = null; } } catch (e) { ErrLog.note("on_script_unload:29925", e); }
    try { [mainApp.center._mTimer, mainApp.center._filterDebounce, mainApp.center._autoRefresh, mainApp.center._hT].forEach(t => { if (t) { clearInterval(t); clearTimeout(t); } }); } catch (e) { ErrLog.note("on_script_unload:29926", e); }
    try { if (mainApp.right._iTimer) { clearInterval(mainApp.right._iTimer); mainApp.right._iTimer = null; } } catch (e) { ErrLog.note("on_script_unload:29927", e); }
    try { if (mainApp.center.searchBox._bt) { clearInterval(mainApp.center.searchBox._bt); mainApp.center.searchBox._bt = null; } } catch (e) { ErrLog.note("on_script_unload:29928", e); }
    try { if (mainApp.left._flashTimer) { clearInterval(mainApp.left._flashTimer); mainApp.left._flashTimer = null; } } catch (e) { ErrLog.note("on_script_unload:29929", e); }
    try { clearFontCache(); } catch (e) { ErrLog.note("on_script_unload:29930", e); }
    try { if (_npScaled && _npScaled.img) disposeImg(_npScaled.img); _npScaled = { src: null, size: 0, img: null }; } catch (e) { ErrLog.note("on_script_unload:29931", e); }
    try { MemCfg.light(); } catch (e) { ErrLog.note("on_script_unload:29932", e); }
    try { dropNowArt(); } catch (e) { ErrLog.note("on_script_unload:29933", e); }
    try { if (BgArt._timer) { clearTimeout(BgArt._timer); BgArt._timer = null; } } catch (e) { ErrLog.note("on_script_unload:29934", e); }
	try { if (mainApp.spectrumPanel && mainApp.spectrumPanel.timer) { clearInterval(mainApp.spectrumPanel.timer); mainApp.spectrumPanel.timer = null; } } catch (e) { ErrLog.note("on_script_unload:29935", e); }
    try { if (mainApp.center && mainApp.center._clipImg) { mainApp.center._clipImg.Dispose(); mainApp.center._clipImg = null; } } catch (e) { ErrLog.note("on_script_unload:29936", e); }
    try { if (mainApp.profilePopup && mainApp.profilePopup._flashTimer) { clearTimeout(mainApp.profilePopup._flashTimer); mainApp.profilePopup._flashTimer = null; } } catch (e) { ErrLog.note("on_script_unload:29937", e); }
    try { DragSnap.end(); } catch (e) { ErrLog.note("on_script_unload:29938", e); }
    try { if (mainApp.left && mainApp.left._art1Buf) { mainApp.left._art1Buf.Dispose(); mainApp.left._art1Buf = null; } } catch (e) { ErrLog.note("on_script_unload:29939", e); }
    try { if (BgArt.img) { BgArt.img.Dispose(); BgArt.img = null; } } catch (e) { ErrLog.note("on_script_unload:29940", e); }
    try { if (BgArt.baked) { BgArt.baked.Dispose(); BgArt.baked = null; BgArt.bakedRaw = null; BgArt.bakedKey = ""; } } catch (e) { ErrLog.note("on_script_unload:29941", e); }
    try { if (PopupGlass.img) { PopupGlass.img.Dispose(); PopupGlass.img = null; } } catch (e) { ErrLog.note("on_script_unload:29942", e); }
    try { let t = mainApp.terminal; if (t) { if (t._drawerTimer) { clearInterval(t._drawerTimer); t._drawerTimer = null; } if (t._holdTimer) { clearTimeout(t._holdTimer); t._holdTimer = null; } if (t._drawerBuf) { t._drawerBuf.Dispose(); t._drawerBuf = null; } } if (t && t._mi) { if (t._mgr) { try { t._mi.ReleaseGraphics(t._mgr); } catch (e1) { ErrLog.note("on_script_unload:29943", e1); } } t._mi.Dispose(); } if (t) { t._mi = null; t._mgr = null; } } catch (e) { ErrLog.note("on_script_unload:29943", e); }
    try { if (AppState.termBackdrop) { AppState.termBackdrop.Dispose(); AppState.termBackdrop = null; } } catch (e) { ErrLog.note("on_script_unload:29944", e); }
    try { if (AppState.defaultArt) AppState.defaultArt.Dispose(); } catch (e) { ErrLog.note("on_script_unload:29945", e); }
    try { MemCfg.freeSlot(AppState.art1, true); MemCfg.freeSlot(AppState.art2, true); } catch (e) { ErrLog.note("on_script_unload:29946", e); }
    try { if (Paint.settleT) { clearTimeout(Paint.settleT); Paint.settleT = null; } } catch (e) { ErrLog.note("on_script_unload:29947", e); }
    try { artCacheFlush(); } catch (e) { ErrLog.note("on_script_unload:29948", e); }
    try { let lf = mainApp.left._lyF; if (lf) Object.keys(lf).forEach(k => { try { lf[k].Dispose(); } catch (e) { ErrLog.note("on_script_unload:29949", e); } }); } catch (e) { ErrLog.note("on_script_unload:29949", e); }
}