const TAG_FIELDS = [
    { k: "artist",      tf: "$meta_sep(artist,||)",       d: "track artist" },
    { k: "albumartist", tf: "$meta_sep(album artist,||)", d: "album artist" },
    { k: "album",       tf: "[%album%]",                  d: "album name" },
    { k: "genre",       tf: "$meta_sep(genre,||)",        d: "genre" },
    { k: "year",        tf: "[%date%]", year: true,       d: "release year" },
    { k: "composer",    tf: "$meta_sep(composer,||)",     d: "composer" },
    { k: "label",       tf: "[%label%]",                  d: "record label" },
    { k: "codec",       tf: "[%codec%]",                  d: "file type" },
    { k: "title",       tf: "[%title%]",                  d: "song title" }
];
const TAG_ALIAS = { artist: "artist", ar: "artist", albumartist: "albumartist", aa: "albumartist", album: "album", al: "album",
    genre: "genre", g: "genre", year: "year", y: "year", date: "year", composer: "composer", label: "label", codec: "codec", title: "title", t: "title" };
function tagField(k) {
    let n = hasOwn(TAG_ALIAS, k) ? TAG_ALIAS[k] : "";
    for (let i = 0; i < TAG_FIELDS.length; i++) if (TAG_FIELDS[i].k === n) return TAG_FIELDS[i];
    return null;
}

const TagIndex = {
    key: "", maps: new Map(), tfs: {},
    sig() {
        let pc = plman.ActivePlaylist, f = mainApp.center.currentFilter();
        return pc + "|" + (pc >= 0 ? plman.PlaylistItemCount(pc) : 0) + "|" + (f ? f.type + f.artist + (f.album || "") : "");
    },
    clear() { this.key = ""; this.maps.clear(); },
    values(field) {
        let k = this.sig();
        if (k !== this.key) { this.key = k; this.maps.clear(); }
        if (this.maps.has(field.k)) return this.maps.get(field.k);
        let out = [];
        try {
            let items = mainApp.center.getBaseItems();
            if (items) {
                let tf = this.tfs[field.k] || (this.tfs[field.k] = fb.TitleFormat(field.tf));
                let counts = new Map(), n = Math.min(items.Count, 40000), evals = tf.EvalWithMetadbs(items);
                for (let i = 0; i < n; i++) {
                    let v = String(evals[i] || "");
                    if (!v) continue;
                    if (field.year) { v = v.slice(0, 4); if (!/^\d{4}$/.test(v)) continue; }
                    v.split("||").forEach(p => { p = p.replace(/"/g, "").trim(); if (p) counts.set(p, (counts.get(p) || 0) + 1); });
                }
                counts.forEach((c, name) => out.push({ v: name, n: c }));
                out.sort((a, b) => (b.n - a.n) || (a.v.toLowerCase() < b.v.toLowerCase() ? -1 : 1));
            }
        } catch (e) { ErrLog.note("TagIndex.values:9975", e); }
        this.maps.set(field.k, out);
        return out;
    }
};
