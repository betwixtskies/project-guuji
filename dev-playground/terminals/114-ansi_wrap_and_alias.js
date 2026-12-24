
function ansiWrap(a) {
    if (typeof a === "string" && a.indexOf("\x1b[") >= 0) {
        let e = parseAnsiRuns(a);
        return { text: e.text, runs: e.runs, color: COL_TERM_LOG };
    }
    return a;
}

const AliasCfg = {
    map: {},
    load() {
        try {
            let o = JSON.parse(window.GetProperty("Term.Aliases", "{}"));
            if (o && typeof o === "object" && !Array.isArray(o)) {
                Object.keys(o).forEach(k => {
                    if (/^[A-Za-z0-9_.\-]{1,24}$/.test(k) && typeof o[k] === "string" && o[k]) this.map[k] = o[k];
                });
            }
        } catch (e) { ErrLog.note("AliasCfg.load:18083", e); }
    },
    save() { try { window.SetProperty("Term.Aliases", JSON.stringify(this.map)); } catch (e) { ErrLog.note("AliasCfg.save:18085", e); } },
    expand(parts) {
        let n = String(parts[0] || "");
        if (!hasOwn(this.map, n)) return parts;
        return tokenizeCommand(this.map[n]).concat(parts.slice(1));
    }
};
AliasCfg.load();
