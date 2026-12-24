
// one entry per column; minimum px at 100% text size, share of the spare width, drop priority (low goes first), sort field. i made sure "keep" columns are never dropped but uh
const COL_CATALOG = [
    { id: "num",    label: "#",        min: 34,  grow: 0.3, prio: 99, keep: true, sort: "" },
    { id: "title",  label: "Title",    min: 110, grow: 3.0, prio: 99, keep: true, sort: "title" },
    { id: "artist", label: "Artist",   min: 80,  grow: 2.0, prio: 7,  sort: "artist" },
    { id: "album",  label: "Album",    min: 80,  grow: 2.0, prio: 5,  sort: "album" },
    { id: "year",   label: "Year",     min: 48,  grow: 0.5, prio: 2,  sort: "year" },
    { id: "genre",  label: "Genre",    min: 72,  grow: 1.2, prio: 3,  sort: "genre" },
    { id: "len",    label: "Duration", min: 64,  grow: 0.9, prio: 8,  sort: "lenSec" }
];
const COL_BY_ID = {};
COL_CATALOG.forEach(c => { COL_BY_ID[c.id] = c; });
const COL_DEFAULTS = { artist: true, album: true, year: false, genre: false, len: true };
const ListCols = {
    on: Object.assign({}, COL_DEFAULTS), _key: "", _val: null,
    load() {
        try {
            let s = JSON.parse(window.GetProperty("List.Cols", "{}"));
            Object.keys(this.on).forEach(k => { if (s && typeof s[k] === "boolean") this.on[k] = s[k]; });
        } catch (e) { ErrLog.note("ListCols.load:10211", e); }
    },
    save() { try { window.SetProperty("List.Cols", JSON.stringify(this.on)); } catch (e) { ErrLog.note("ListCols.save:10213", e); } },
    set(id, v) { if (!hasOwn(this.on, id)) return false; this.on[id] = !!v; this.save(); this._key = ""; return true; },
    reset() { this.on = Object.assign({}, COL_DEFAULTS); this.save(); this._key = ""; },
    // sort used to be saved as 0..3; now it is a column id
    sortFromProp(v) {
        if (typeof v === "string" && hasOwn(COL_BY_ID, v) && COL_BY_ID[v].sort) return v;
        return ["title", "artist", "album", "len"][parseInt(v, 10)] || "title";
    },
    layout(listW, withNum, scale) {
        listW = Math.max(1, listW);
        let sc = Math.max(0.5, scale || 1);
        let key = [Math.round(listW), withNum ? 1 : 0, Math.round(sc * 100), JSON.stringify(this.on)].join("|");
        if (key === this._key) return this._val;
        let minOf = c => Math.round(c.min * sc), sum = a => a.reduce((s, c) => s + minOf(c), 0);
        let ids = COL_CATALOG.filter(c => c.id === "num" ? withNum : (c.keep || this.on[c.id]));
        while (sum(ids) > listW) {
            let drop = ids.filter(c => !c.keep).sort((a, b) => a.prio - b.prio)[0];
            if (!drop) break;
            ids = ids.filter(c => c !== drop);
        }
        let base = sum(ids), spare = Math.max(0, listW - base), grow = ids.reduce((s, c) => s + c.grow, 0), x = 0, out = [];
        ids.forEach((c, i) => {
            let w = base > listW ? listW * minOf(c) / base : minOf(c) + spare * c.grow / grow;
            let from = x / listW;
            x += w;
            out.push({ id: c.id, label: c.label, sort: c.sort, from: from, to: i === ids.length - 1 ? 1 : x / listW });
        });
        this._key = key; this._val = out;
        return out;
    }
};
ListCols.load();
