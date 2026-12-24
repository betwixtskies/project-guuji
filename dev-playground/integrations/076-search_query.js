
const SEARCH_FIELDS = { artist: "artist", ar: "artist", albumartist: "album artist", aa: "album artist", album: "album", al: "album",
    title: "title", t: "title", genre: "genre", g: "genre", year: "date", date: "date", y: "date", track: "tracknumber", disc: "discnumber",
    composer: "composer", comment: "comment", label: "label", codec: "%codec%", path: "%path%", file: "%filename%", bitrate: "%bitrate%", rating: "rating" };

function sqField(f) { return f.charAt(0) === "%" ? f : "%" + f + "%"; }
function sqPlain(v) {
    return "(" + ["artist", "album", "title", "album artist"].map(x => "%" + x + "% HAS \"" + v + "\"").join(" OR ") + ")";
}
function buildSearchQuery(text) {
    let s = String(text || "").trim();
    if (!s) return s;
    if (/^(q:|=)/.test(s)) return s.replace(/^(q:|=)\s*/, "");
    if (/\s(HAS|IS|EQUAL|GREATER|LESS|MISSING|PRESENT)\s|%\w+%|\$\w+\(/.test(s)) { try { fb.GetQueryItems(fb.CreateHandleList(), s); return s; } catch (e) { ErrLog.note("buildSearchQuery:6067", e); } }
    let out = [], re = /(-?)(?:([A-Za-z_]\w*)(>=|<=|:|=|>|<))?("[^"]*"|\S+)/g, m;
    while ((m = re.exec(s)) !== null) {
        let neg = m[1] === "-", k = m[2] ? m[2].toLowerCase() : "", op = m[3] || "", val = m[4].replace(/"/g, "").trim(), term = "";
        if (!val) continue;
        if (!k) term = sqPlain(val);
        else if (k === "has" || k === "no") {
            let ff = hasOwn(SEARCH_FIELDS, val.toLowerCase()) ? SEARCH_FIELDS[val.toLowerCase()] : val;
            if (!/^[%\w ]+$/.test(ff)) continue;
            term = sqField(ff) + (((k === "no") !== neg) ? " MISSING" : " PRESENT");
            neg = false;
        } else {
            let f = sqField(hasOwn(SEARCH_FIELDS, k) ? SEARCH_FIELDS[k] : k), rg;
            let num = v => /^\d+(\.\d+)?$/.test(v) ? v : '"' + v + '"';
            if (f === "%date%" && op === ":" && (rg = /^(\d{4})-(\d{4})$/.exec(val))) {
                term = "(%date% GREATER " + (+rg[1] - 1) + " AND %date% LESS " + (+rg[2] + 1) + ")";
            } else {
                let alts = val.split("|").filter(Boolean).map(a => {
                    if (op === ":") return f + ' HAS "' + a + '"';
                    if (op === "=") return f + ' IS "' + a + '"';
                    if (op === ">") return f + " GREATER " + num(a);
                    if (op === "<") return f + " LESS " + num(a);
                    if (op === ">=") return "(" + f + " GREATER " + num(a) + " OR " + f + " EQUAL " + num(a) + ")";
                    return "(" + f + " LESS " + num(a) + " OR " + f + " EQUAL " + num(a) + ")";
                });
                term = alts.length > 1 ? "(" + alts.join(" OR ") + ")" : (alts[0] || "");
            }
        }
        if (!term) continue;
        out.push(neg ? "NOT (" + term + ")" : "(" + term + ")");
    }
    return out.length ? out.join(" AND ") : s;
}
function queryItemsSmart(list, text) {
    try { return fb.GetQueryItems(list, buildSearchQuery(text)); } catch (e) { ErrLog.note("queryItemsSmart:6101", e); }
    return fb.GetQueryItems(list, text);
}
