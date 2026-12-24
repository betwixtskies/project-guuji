// le hotkeys (not gonna lie, i'm pretty much a dumbass for this...)
const HK_KEYS = { enter: 13, space: 32, tab: 9, esc: 27, up: 38, down: 40, left: 37, right: 39, home: 36, end: 35,
    pgup: 33, pgdn: 34, ins: 45, del: 46, bksp: 8, "[": 219, "]": 221, ";": 186, "=": 187, ",": 188, "-": 189, ".": 190, "/": 191, "\\": 220, "'": 222 };
const HK_RESERVED = ["ctrl+l", "ctrl+a", "ctrl+c", "ctrl+v", "ctrl+x", "ctrl+z", "ctrl+up", "ctrl+down"];
const Hotkeys = {
    list: [],
    load() {
        try {
            let a = JSON.parse(window.GetProperty("Hotkeys.Cfg", "[]"));
            if (Array.isArray(a)) this.list = a.filter(h => this.valid(h)).slice(0, 40);
        } catch (e) { ErrLog.note("Hotkeys.load:29163", e); }
    },
    save() { try { window.SetProperty("Hotkeys.Cfg", JSON.stringify(this.list)); } catch (e) { ErrLog.note("Hotkeys.save:29165", e); } },
    parse(str) {
        let parts = String(str || "").toLowerCase().replace(/\s+/g, "").split("+").filter(Boolean);
        let c = false, a = false, s = false, key = "", v = 0;
        for (let i = 0; i < parts.length; i++) {
            let p = parts[i];
            if (p === "ctrl" || p === "control") c = true;
            else if (p === "alt") a = true;
            else if (p === "shift") s = true;
            else if (key) return null;
            else key = p;
        }
        if (!key) return null;
        if (/^[a-z]$/.test(key)) v = key.charCodeAt(0) - 32;
        else if (/^[0-9]$/.test(key)) v = key.charCodeAt(0);
        else if (/^f([1-9]|1[0-2])$/.test(key)) v = 111 + parseInt(key.slice(1), 10);
        else if (hasOwn(HK_KEYS, key)) v = HK_KEYS[key];
        else return null;
        if (!(c || a) && !(v >= 112 && v <= 123)) return null;   // needs ctrl or alt, unless it's an f key huhuhu (also planning to make esc a reserved hotkey for terminal (exclusive))
        return { c: c, a: a, s: s, v: v, name: (c ? "ctrl+" : "") + (a ? "alt+" : "") + (s ? "shift+" : "") + key };
    },
    comboOf(vkey) {
        let key = "";
        if (vkey >= 65 && vkey <= 90) key = String.fromCharCode(vkey + 32);
        else if (vkey >= 48 && vkey <= 57) key = String.fromCharCode(vkey);
        else if (vkey >= 112 && vkey <= 123) key = "f" + (vkey - 111);
        else for (let k in HK_KEYS) if (HK_KEYS[k] === vkey) { key = k; break; }
        if (!key) return "";
        return (utils.IsKeyPressed(17) ? "ctrl+" : "") + (utils.IsKeyPressed(18) ? "alt+" : "") + (utils.IsKeyPressed(16) ? "shift+" : "") + key;
    },
    valid(h) {
        if (!h || typeof h.k !== "string" || typeof h.a !== "string" || !h.a || !this.parse(h.k)) return false;
        if (h.t === "fn") return hasOwn(SHORTCUT_FNS, h.a);
        if (h.t === "menu") return h.a.indexOf("/") > 0;
        return h.t === "cmd" && h.a.length <= 200 && !/[\x00-\x1f]/.test(h.a);
    },
    add(keyStr, type, arg) {
        let p = this.parse(keyStr);
        if (!p) return "Bad key. Use e.g. ctrl+alt+p, alt+f5, f9 (needs Ctrl or Alt unless it is an F-key).";
        if (HK_RESERVED.indexOf(p.name) >= 0) return p.name + " is reserved by the skin.";
        type = String(type || "").toLowerCase(); arg = String(arg || "").trim();
        let h = { k: p.name, t: type, a: type === "fn" ? arg.toLowerCase() : arg };
        if (!this.valid(h)) return type === "fn" ? "Unknown fn. See: shortcut fns" : (type === "menu" ? 'Menu path needs a menu AND an item, like "View/Console".' : "Use: fn <name> | menu \"Menu/Path\" | cmd <terminal command>");
        this.list = this.list.filter(x => x.k !== h.k);
        if (this.list.length >= 40) return "Limit is 40 hotkeys.";
        this.list.push(h); this.save();
        return "";
    },
    remove(i) { if (i < 0 || i >= this.list.length) return null; let h = this.list.splice(i, 1)[0]; this.save(); return h; },
    reset() { this.list = []; this.save(); },
    run(h) {
        let msg = "";
        try {
            if (h.t === "fn") { SHORTCUT_FNS[h.a].run(); msg = h.k + ": " + SHORTCUT_FNS[h.a].info; }
            else if (h.t === "menu") msg = runMenuPath(h.a) ? h.k + ": " + h.a : h.k + ": menu item not found (" + h.a + ")";
            else if (xshOnly()) msg = h.k + ": not allowed in an xsh tab";
            else { Shell.run(h.a, "sh", [], true); msg = h.k + ": " + h.a; }
        } catch (e) { ErrLog.note("Hotkeys.run:29222", e); msg = h.k + ": " + e.message; }
        try { mainApp.left.flash(msg); } catch (e) { ErrLog.note("Hotkeys.run:29223", e); }
        Paint.all();
    },
    handle(vkey) {
        if (!this.list.length || vkey === 16 || vkey === 17 || vkey === 18) return false;
        let c = utils.IsKeyPressed(17), a = utils.IsKeyPressed(18), s = utils.IsKeyPressed(16);
        for (let i = 0; i < this.list.length; i++) {
            let h = this.list[i], p = this.parse(h.k);
            if (p && p.v === vkey && p.c === c && p.a === a && p.s === s) { this.run(h); return true; }
        }
        return false;
    },
    addPrompt() {
        let k = "", act = "";
        try {
            k = utils.InputBox(window.ID, "Key combo (e.g. ctrl+alt+p, alt+f5, f9):", "Add hotkey", "", true);
            if (!String(k || "").trim()) return "";
            act = utils.InputBox(window.ID, 'Action:  fn <name>   |   menu "Menu/Path"   |   cmd <terminal command>\ne.g.  fn playpause', "Add hotkey", "fn playpause", true);
        } catch (e) { ErrLog.note("Hotkeys.addPrompt:29241", e); return ""; }
        let m = /^(fn|menu|cmd)\s+(.+)$/i.exec(String(act || "").trim());
        if (!m) return "Action must start with fn, menu or cmd.";
        let arg = m[2].trim().replace(/^"(.*)"$/, "$1");
        return this.add(k, m[1], arg) || ('Added ' + String(k).trim().toLowerCase());
    },
    menu(x, y) {
        let m = window.CreatePopupMenu();
        m.AppendMenuItem(0, 1, "Add hotkey...");
        if (this.list.length) {
            m.AppendMenuSeparator();
            this.list.forEach((h, i) => m.AppendMenuItem(0, 100 + i, "Remove   " + h.k + "   \u2192   " + h.t + " " + h.a));
            m.AppendMenuSeparator();
            m.AppendMenuItem(0, 2, "Remove all");
        }
        let r = m.TrackPopupMenu(x, y), msg = "";
        if (r === 1) msg = this.addPrompt();
        else if (r === 2) { this.reset(); msg = "Hotkeys cleared"; }
        else if (r >= 100) { let h = this.remove(r - 100); msg = h ? "Removed " + h.k : ""; }
        return msg;
    }
};
