const AlbumView = {
    expand: false,
    load() { try { this.expand = !!window.GetProperty("Album.Expand", false); } catch (e) { ErrLog.note("AlbumView.load:10247", e); } },
    set(v) { this.expand = !!v; try { window.SetProperty("Album.Expand", this.expand); } catch (e) { ErrLog.note("AlbumView.set:10248", e); } }
};
AlbumView.load();

class SongRow {
    constructor(src, idx, pos) {
        this.src = src; this.idx = idx; this.pos = pos;
        this._h = null; this._key = null;
        this.title = ""; this.artist = ""; this.album = ""; this.len = ""; this.lenSec = 0;
        this.disc = 0; this.track = 0; this.filled = false;
    }
    get handle() { return this._h || (this._h = this.src[this.idx]); }
    get key() { return this._key === null ? (this._key = this.handle.Path + "|" + this.handle.SubSong) : this._key; }
}

function playQueueFrom(rows, start) {
    let name = "Play Queue", q = findPlaylistIndex(name);
	    if (q >= 0 && q === plman.ActivePlaylist && rows[start] && rows[start].pos > 0) {
        plman.ExecutePlaylistDefaultAction(q, rows[start].pos - 1);
        return;
		}
    if (q < 0) q = plman.CreatePlaylist(plman.PlaylistCount, name);
    let list = fb.CreateHandleList();
    rows.forEach(r => list.Add(r.handle));
    plman.ClearPlaylist(q);
    plman.InsertPlaylistItems(q, 0, list);
    plman.ExecutePlaylistDefaultAction(q, Math.max(0, start));
}
