
// LVS is the default name; LSV is still accepted (case-insensitive) (it's also because i was a fucking illiterate idiot.) (time to keep)
const PROTECTED_PLAYLIST_NAME  = "Library Viewer Selection";
const PROTECTED_PLAYLIST_ALIAS = "Library Selection Viewer";
const PROTECTED_NAMES = [PROTECTED_PLAYLIST_NAME, PROTECTED_PLAYLIST_ALIAS];
function isProtectedName(n) {
    n = String(n || "").toLowerCase();
    return n === PROTECTED_NAMES[0].toLowerCase() || n === PROTECTED_NAMES[1].toLowerCase();
}
function findProtectedIndex() {
    for (let k = 0; k < PROTECTED_NAMES.length; k++) {
        let i = findPlaylistIndex(PROTECTED_NAMES[k]);
        if (i >= 0) return i;
    }
    for (let i = 0; i < plman.PlaylistCount; i++) if (isProtectedName(plman.GetPlaylistName(i))) return i;
    return -1;
}
const FAV_NAME = "<3";
const QUEUE_NAME = "Up Next";
const RADIO_NAME = "Radio";
function isQueuePlaylist(idx) { return idx >= 0 && idx < plman.PlaylistCount && plman.GetPlaylistName(idx) === QUEUE_NAME; }
function isHiddenPlaylist(idx) { return isFavPlaylist(idx) || isQueuePlaylist(idx) || isRadioPlaylist(idx); }
function isRadioPlaylist(idx) { return idx >= 0 && idx < plman.PlaylistCount && plman.GetPlaylistName(idx) === RADIO_NAME; }
function ensureQueuePlaylist() {
    let i = findPlaylistIndex(QUEUE_NAME);
    if (i >= 0) return i;
    try { return plman.CreatePlaylist(plman.PlaylistCount, QUEUE_NAME); } catch (e) { ErrLog.note("ensureQueuePlaylist:1549", e); return -1; }
}
const QueueMgr = {
    sig: null, busy: false, n: 0,
    sigOf(list) { let a = []; for (let i = 0; i < list.length; i++) a.push(list[i].Path + "|" + list[i].SubSong); return a.join("\n"); },
    native() { let o = []; try { let hl = plman.GetPlaybackQueueHandles(); for (let i = 0; i < hl.Count; i++) o.push(hl[i]); } catch (e) { ErrLog.note("QueueMgr.native:1554", e); } return o; },
    items() {
        let i = findPlaylistIndex(QUEUE_NAME), o = [];
        if (i < 0) return o;
        try { let hl = plman.GetPlaylistItems(i); for (let k = 0; k < hl.Count; k++) o.push(hl[k]); } catch (e) { ErrLog.note("QueueMgr.items:1558", e); }
        return o;
    },
    toList(arr) { let hl = fb.CreateHandleList(); arr.forEach(h => hl.Add(h)); return hl; },
    writeNative(list) {
        this.busy = true;
        try { plman.FlushPlaybackQueue(); list.forEach(h => plman.AddItemToPlaybackQueue(h)); } catch (e) { ErrLog.note("QueueMgr.writeNative:1564", e); }
        this.busy = false;
        this.sig = this.sigOf(list);
    },
    writePlaylist(list) {
        let i = ensureQueuePlaylist();
        if (i < 0) return;
        this.busy = true;
        try { plman.ClearPlaylist(i); if (list.length) plman.InsertPlaylistItems(i, 0, this.toList(list)); } catch (e) { ErrLog.note("QueueMgr.writePlaylist:1572", e); }
        this.busy = false;
        this.sig = this.sigOf(list);
    },
    refresh() {
        this.n = this.native().length;
        try { mainApp.center.requestAutoRefresh(); } catch (e) { ErrLog.note("QueueMgr.refresh:1578", e); }
        try { Paint.all(); } catch (e) { ErrLog.note("QueueMgr.refresh:1579", e); }
    },
    init() {
        let nat = this.native();
        if (nat.length || findPlaylistIndex(QUEUE_NAME) >= 0) this.writePlaylist(nat);
        this.n = nat.length;
    },
    settle() { let nat = this.native(); if (this.sigOf(nat) !== this.sig) this.writePlaylist(nat); },
    onPlaylist(pl) {
        if (this.busy || !isQueuePlaylist(pl)) return;
        let list = this.items();
        if (this.sigOf(list) === this.sig) return;
        this.writeNative(list);
        this.refresh();
    },
    onNative() {
        if (this.busy) return;
        let nat = this.native();
        if (this.sigOf(nat) !== this.sig) this.writePlaylist(nat);
        this.refresh();
    },
    add(handles, next) {
        if (!handles || !handles.Count) return 0;
        let i = ensureQueuePlaylist();
        if (i < 0) return 0;
        this.settle();
        let list = this.items(), add = [];
        for (let k = 0; k < handles.Count; k++) add.push(handles[k]);
        list = next ? add.concat(list) : list.concat(add);
        this.writePlaylist(list);
        this.writeNative(list);
        this.refresh();
        return add.length;
    },
    removeAt(idx) {
        this.settle();
        let list = this.items();
        if (idx < 0 || idx >= list.length) return null;
        let gone = list.splice(idx, 1)[0];
        this.writePlaylist(list);
        this.writeNative(list);
        this.refresh();
        return gone;
    },
    clear() {
        this.writePlaylist([]);
        this.writeNative([]);
        this.refresh();
    },
    playAt(idx) {
        this.settle();
        let list = this.items();
        if (idx < 0 || idx >= list.length) return;
        list = list.slice(idx);
        this.writePlaylist(list);
        this.writeNative(list);
        try { fb.Next(); } catch (e) { ErrLog.note("QueueMgr.playAt:1635", e); }
        this.refresh();
    }
};
function isProtectedPlaylist(idx) { return idx >= 0 && idx < plman.PlaylistCount && isProtectedName(plman.GetPlaylistName(idx));
}

// advanced tag search and automatic tag search soon to implement (a small search icon, not sure)
const TF = {
    title: fb.TitleFormat("$if($meta(title),$meta(title),%filename%)"),
    metaTitle: fb.TitleFormat("[%title%]"),
    artist: fb.TitleFormat("$if2(%artist%,Unknown artist)"),
    album: fb.TitleFormat("$if2(%album%,Unknown album)"),
    albumArtist: fb.TitleFormat("$if2(%album artist%,$if2(%artist%,Unknown artist))"),
    length: fb.TitleFormat("%length%"),
    discNumber: fb.TitleFormat("%discnumber%"),
    trackNumber: fb.TitleFormat("%tracknumber%"),
    albumGain: fb.TitleFormat("[%replaygain_album_gain%]"),
    trackGain: fb.TitleFormat("[%replaygain_track_gain%]"),
	fbVersion: fb.TitleFormat("%_foobar2000_version%"),
    lyrics: fb.TitleFormat("[%lyrics%]"),
    unsyncedLyrics: fb.TitleFormat("[%unsyncedlyrics%]"),
    lyricsAlt: fb.TitleFormat("[$if2(%syncedlyrics%,$if2(%lyric%,%unsynced lyrics%))]"),
    fileName: fb.TitleFormat("%filename%"),
    line: fb.TitleFormat("[%artist% - ][%album% - ]$if($meta(title),$meta(title),%filename%)"),
    year: fb.TitleFormat("[$year(%date%)]"),
    genre: fb.TitleFormat("[%genre%]"),
    lengthSec: fb.TitleFormat("%length_seconds_fp%"),
    pathSub: fb.TitleFormat("%_path_raw%|%_subsong%")
};

function numericTag(tf, handle) {
    let n = parseInt(tf.EvalWithMetadb(handle), 10);
    return isNaN(n) ? 0 : n;
}

const PlaylistLocks = {
    names: new Set(),
    load() {
        try {
            let arr = JSON.parse(window.GetProperty("Playlist.Locks", "[]"));
            if (Array.isArray(arr)) arr.forEach(n => this.names.add(String(n)));
        } catch (e) { ErrLog.note("PlaylistLocks.load:1677", e); }
    },
    save() {
        try { window.SetProperty("Playlist.Locks", JSON.stringify(Array.from(this.names))); } catch (e) { ErrLog.note("PlaylistLocks.save:1680", e); }
    },
	isLocked(idx) {
		if (idx < 0 || idx >= plman.PlaylistCount) return false;
		let name = plman.GetPlaylistName(idx);
		if (isProtectedName(name)) return !SuTools.canEditProtected();
		return name === FAV_NAME || this.names.has(name);
	},
    toggle(idx) {
        if (idx < 0 || idx >= plman.PlaylistCount) return false;
        let name = plman.GetPlaylistName(idx);
        if (isProtectedName(name) || name === FAV_NAME) return false;
        if (this.names.has(name)) this.names.delete(name); else this.names.add(name);
        this.save();
        return true;
    },
    setByName(name, on) {
        if (isProtectedName(name) || name === FAV_NAME) return false;
        if (on) this.names.add(name); else this.names.delete(name);
        this.save();
        return true;
    },
    prune() {
        let present = new Set();
        for (let i = 0; i < plman.PlaylistCount; i++) present.add(plman.GetPlaylistName(i));
        let changed = false;
        Array.from(this.names).forEach(n => { if (!present.has(n)) { this.names.delete(n); changed = true; } });
        if (changed) this.save();
    }
};
PlaylistLocks.load();
function isLockedPlaylist(idx) { return PlaylistLocks.isLocked(idx); }
function renamePlaylistDialog(pc) {
    if (pc < 0 || pc >= plman.PlaylistCount) return;
    let L = mainApp.left;
    if (isFavPlaylist(pc)) { L.flash('"<3" cannot be renamed.'); return; }
    if (isQueuePlaylist(pc)) { L.flash('"Up Next" cannot be renamed.'); return; }
    if (isLockedPlaylist(pc)) { L.flash('"' + plman.GetPlaylistName(pc) + '" is locked. Unlock it first.'); return; }
    let old = plman.GetPlaylistName(pc), nn = "";
    try { nn = utils.InputBox(window.ID, "New name for this playlist:", "Rename playlist", old, true); }
    catch (e) { ErrLog.note("renamePlaylistDialog:1720", e); return; } // it's ok
    nn = String(nn || "").trim();
    if (!nn || nn === old) return;
    let clash = findPlaylistIndex(nn);
    if (clash >= 0 && clash !== pc) { L.flash('A playlist named "' + nn + '" already exists.'); return; }
	if (isProtectedPlaylist(pc) && !isProtectedName(nn)) forgetProtectedPlaylist();
    plman.RenamePlaylist(pc, nn);
    PlaylistFiles.rename(old, nn);
    L.flash('Renamed to "' + nn + '"');
    Paint.all();
}

function findPlaylistIndex(name) {
    for (let i = 0; i < plman.PlaylistCount; i++) if (plman.GetPlaylistName(i) === name) return i;
    return -1;
}

let _lsvLastIndex = -1;
let _lsvRestoring = false;
function forgetProtectedPlaylist() {
    _lsvLastIndex = -1;
    try { window.SetProperty("LSV.Seen", false); } catch (e) { ErrLog.note("forgetProtectedPlaylist:1741", e); }
}
function ensureProtectedPlaylist() {
    let idx = findProtectedIndex();
    if (idx >= 0) {
        _lsvLastIndex = idx;
        if (!window.GetProperty("LSV.Seen", false)) window.SetProperty("LSV.Seen", true);
        return;
    }
    if (!window.GetProperty("LSV.Seen", false) || _lsvRestoring) return;
    _lsvRestoring = true;
    try {
        let at = _lsvLastIndex >= 0 ? Math.min(_lsvLastIndex, plman.PlaylistCount) : plman.PlaylistCount;
        plman.CreatePlaylist(at, PROTECTED_PLAYLIST_NAME);
    } catch (e) { ErrLog.note("ensureProtectedPlaylist:1755", e); }
    _lsvRestoring = false;
}
