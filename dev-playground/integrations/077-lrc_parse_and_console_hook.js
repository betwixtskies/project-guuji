
// lrcparse (will update via scrapers) (for scraper parts, i should consider other for fetching (romanisation is also a problem--i prefer lyrics in their native scripts (fonts might break for some languages, will fix))
function lrcParse(text) {
    let out = { lines: [], plain: [], offset: 0, meta: {} };
    String(text || "").replace(/^\uFEFF/, "").split(/\r\n|\r|\n/).forEach(raw => {
        let s = raw.trim(), times = [], m;
        if (!s) return;
        while ((m = /^\[([^\]]*)\]\s*/.exec(s)) !== null) {
            let tag = m[1], t = /^(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?$/.exec(tag), k;
            if (t) times.push((+t[1]) * 60000 + (+t[2]) * 1000 + (t[3] ? Math.round(parseFloat("0." + t[3]) * 1000) : 0));
            else if ((k = /^([A-Za-z#]+)\s*:\s*(.*)$/.exec(tag))) {
                out.meta[k[1].toLowerCase()] = k[2];
                if (k[1].toLowerCase() === "offset") out.offset = parseInt(k[2], 10) || 0;
            }
            s = s.slice(m[0].length);
        }
        let txt = s.replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, "").replace(/\s+/g, " ").trim(), words = null;
        if (times.length === 1 && /<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/.test(s)) {
            let re = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g, last = 0, ct = times[0], wm;
            words = [];
            let put = (seg, tm) => {
                seg = seg.replace(/\s+/g, " ");
                if (!seg) return;
                let prev = words[words.length - 1];
                if (!seg.trim()) { if (prev) prev.s += seg; return; }
                if (prev && /\s$/.test(prev.s)) seg = seg.replace(/^\s+/, "");
                if (!words.length) seg = seg.replace(/^\s+/, "");
                words.push({ t: tm, s: seg });
            };
            while ((wm = re.exec(s)) !== null) {
                put(s.slice(last, wm.index), ct);
                ct = (+wm[1]) * 60000 + (+wm[2]) * 1000 + (wm[3] ? Math.round(parseFloat("0." + wm[3]) * 1000) : 0);
                last = re.lastIndex;
            }
            put(s.slice(last), ct);
            if (words.length) words[words.length - 1].s = words[words.length - 1].s.replace(/\s+$/, "");
        }
        if (times.length) times.forEach(t => out.lines.push({ t: t, text: txt, n: out.lines.length, w: words && words.length > 1 ? words : null }));
        else if (txt) out.plain.push({ t: -1, text: txt });
    });
    out.lines.sort((a, b) => (a.t - b.t) || (a.n - b.n));
    let grouped = [];
    out.lines.forEach(l => {
        let p = grouped[grouped.length - 1];
        if (p && p.t === l.t && p.text && l.text) p.sub = (p.sub ? p.sub + " " : "") + l.text;
        else grouped.push(l);
    });
    out.lines = grouped;
    return out;
}


// i'll add more src but i'm not sure if they're always reliable
let _conMute = false, _conOrig = null, _conT = null;
const LrcNote = {
    panel: false, fcon: false, skin: false, term: false, hidden: false,
    load() {
        try {
            let s = JSON.parse(window.GetProperty("Lrc.Note", "{}"));
            ["panel", "fcon", "skin", "term", "hidden"].forEach(k => { if (typeof s[k] === "boolean") this[k] = s[k]; });
        } catch (e) { ErrLog.note("LrcNote.load:6236", e); }
    },
    save() { try { window.SetProperty("Lrc.Note", JSON.stringify({ panel: this.panel, fcon: this.fcon, skin: this.skin, term: this.term, hidden: this.hidden })); } catch (e) { ErrLog.note("LrcNote.save:6238", e); } },
    report(h, paths) {
        if (!(this.fcon || this.skin || this.term)) return;
        let name = "";
        try { name = TF.line.EvalWithMetadb(h); } catch (e) { ErrLog.note("LrcNote.report:6242", e); }
        let lines = ["[lrc] no lyrics found for: " + name, "[lrc] looked for:"];
        paths.forEach(p => lines.push("[lrc]   " + p));
        lines.push("[lrc]   the lyrics / unsyncedlyrics tag inside the file");
        this.send(lines);
    },
    send(lines) {
        if (this.fcon) { _conMute = true; try { lines.forEach(l => console.log(l)); } catch (e) { ErrLog.note("LrcNote.send:6249", e); } _conMute = false; }
        if (this.skin) lines.forEach(l => LogFile.append(l));
        if (this.term) {
            try {
                lines.forEach(l => pushTermLine(l));
                mainApp.terminal.trimLogs();
                if (AppState.terminalOpen) Paint.all();
            } catch (e) { ErrLog.note("LrcNote.send:6256", e); }
        }
    }
};
LrcNote.load();

const ConHook = {
    on: false,
    load() { try { this.on = !!window.GetProperty("Con.Hook", false); } catch (e) { ErrLog.note("ConHook.load:6264", e); } },
    save() { try { window.SetProperty("Con.Hook", this.on); } catch (e) { ErrLog.note("ConHook.save:6265", e); } },
    works() { return typeof _conOrig === "function" && console.log !== _conOrig; }
};
function applyConHook() {
    try {
        if (!_conOrig) _conOrig = console.log;
        if (!ConHook.on) { console.log = _conOrig; return; }
        console.log = function () {
            try { _conOrig.apply(console, arguments); } catch (e) { ErrLog.note("applyConHook:6273", e); }
            if (_conMute) return;
            try {
                let a = [];
                for (let i = 0; i < arguments.length; i++) a.push(String(arguments[i]));
                pushTermLine("[f2k] " + a.join(" ").slice(0, 300));
                mainApp.terminal.trimLogs();
                if (AppState.terminalOpen && typeof setTimeout === "function" && !_conT) _conT = setTimeout(() => { _conT = null; Paint.all(); }, 120);
            } catch (e) { ErrLog.note("applyConHook:6281", e); }
        };
    } catch (e) { ErrLog.note("applyConHook:6283", e); }
}
