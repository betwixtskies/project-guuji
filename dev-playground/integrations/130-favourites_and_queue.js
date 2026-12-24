
function loadDefaultArt() {
    let p = window.GetProperty("Art3.Path", "");
    if (p) setDefaultArt(p);
}

function isFavPlaylist(idx) {
    return idx >= 0 && idx < plman.PlaylistCount && plman.GetPlaylistName(idx) === FAV_NAME;
}
function ensureFavPlaylist() {
    let i = findPlaylistIndex(FAV_NAME);
    if (i >= 0) return i;
    try { return plman.CreatePlaylist(plman.PlaylistCount, FAV_NAME); } catch (e) { ErrLog.note("ensureFavPlaylist:29644", e); return -1; }
}
function visiblePlaylists() {
    let a = [];
    for (let i = 0; i < plman.PlaylistCount; i++) if (!isHiddenPlaylist(i)) a.push(i);
    return a;
}
const Favs = {
    find(h) {
        let i = findPlaylistIndex(FAV_NAME);
        if (i < 0 || !h) return -1;
        try { return plman.GetPlaylistItems(i).Find(h); } catch (e) { ErrLog.note("Favs.find:29655", e); return -1; }
    },
    isNowPlayingFav() {
        let h = fb.GetNowPlaying();
        if (!h) return false;
        let k = h.Path + "|" + h.SubSong, now = Date.now();
        if (this._k !== k || now - this._t > 1000) { this._k = k; this._t = now; this._v = this.find(h) >= 0; }
        return this._v;
    },
    toggleNowPlaying() {
        let h = fb.GetNowPlaying();
        if (!h) return false;
        let i = ensureFavPlaylist();
        if (i < 0) return false;
        let pos = this.find(h), name = "";
        this._k = null;
        try { name = TF.title.EvalWithMetadb(h); } catch (e) { ErrLog.note("Favs.toggleNowPlaying:29671", e); }
        if (pos >= 0) {
            plman.ClearPlaylistSelection(i);
            plman.SetPlaylistSelectionSingle(i, pos, true);
            plman.RemovePlaylistSelection(i);
            mainApp.left.flash('Removed from <3: ' + name);
        } else {
            let l = fb.CreateHandleList();
            l.Add(h);
            plman.InsertPlaylistItems(i, plman.PlaylistItemCount(i), l);
            mainApp.left.flash('Added to <3: ' + name);
        }
        return true;
    }
};
let _hiddenPrevPlaylist = -1;
function openHiddenPlaylist(i) {
    if (i < 0) return;
    let C = mainApp.center, cur = plman.ActivePlaylist;
    // already there? go back to where we were
    if (cur === i) {
        let back = _hiddenPrevPlaylist;
        if (back < 0 || back >= plman.PlaylistCount || isHiddenPlaylist(back)) {
            let vis = visiblePlaylists();
            back = vis.length ? vis[0] : -1;
        }
        if (back >= 0) {
            C.clearFilters();
            C.searchBox.text = ""; C.searchBox.cursorPos = 0; C.searchBox.anchor = null;
            plman.ActivePlaylist = back;
            C.scroll.pos = 0;
            C.updateList();
            Paint.all();
        }
        return;
    }
    if (!isHiddenPlaylist(cur)) _hiddenPrevPlaylist = cur;
    C.clearFilters();
    C.searchBox.text = ""; C.searchBox.cursorPos = 0; C.searchBox.anchor = null;
    plman.ActivePlaylist = i;
    C.scroll.pos = 0;
    C.updateList();
    Paint.all();
}
function openFavourites() { openHiddenPlaylist(ensureFavPlaylist()); }
function openQueue() { QueueMgr.settle(); openHiddenPlaylist(ensureQueuePlaylist()); }
function queueBtnRect(L) { let h = favHeartRect(L); return { x: h.x - h.w - 2, y: h.y, w: h.w, h: h.h }; }
function drawQueueBtn(gr, L, c) {
    let r = queueBtnRect(L), n = QueueMgr.n, open = isQueuePlaylist(plman.ActivePlaylist);
    if (AppState.art) roundBox(gr, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10, withAlpha(c.bg, 150), 0);
    TextQ.apply(gr, true);
    let col = (open || n > 0) ? c.accent : c.text;
    gr.DrawString("☰", FONTS.Heart, col, r.x, r.y - 3, r.w, r.h, DT_CC);
    if (n > 0) gr.DrawString(n > 99 ? "99+" : String(n), FONTS.Small, col, r.x, r.y + r.h - 15, r.w, 14, DT_CC);
}
function favHeartRect(L) { return { x: L.infoX + L.infoW - 54, y: L.infoY + 6, w: 44, h: 44 }; }
function drawFavHeart(gr, L, c) {
    let r = favHeartRect(L), playing = false, on = false;
    try { playing = fb.IsPlaying; on = playing && Favs.isNowPlayingFav(); } catch (e) { ErrLog.note("drawFavHeart:29729", e); }
    if (AppState.art) roundBox(gr, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10, withAlpha(c.bg, 150), 0);
    let filled = (!playing || on);
    TextQ.apply(gr, true);
    gr.DrawString(filled ? "\u2665" : "\u2661", FONTS.Heart, filled ? c.accent : c.text, r.x, r.y, r.w, r.h, DT_CC);
}

LayoutMgr.load();
