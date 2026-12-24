
// yemk-api runs from share\pkg\yemk-api. its pins live in Yemk.ApiPin, set by libpin pin
const ApiPkg = {
    name: "yemk-api",
    files: ["api.ps1", "common.ps1"],
    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\pkg\\" + this.name; },
    get() {
        try {
            let o = JSON.parse(window.GetProperty("Yemk.ApiPin", "{}"));
            return o && typeof o === "object" && !Array.isArray(o) ? o : {};
        } catch (e) { ErrLog.note("ApiPkg.get", e); return {}; }
    },
    save(o) { try { window.SetProperty("Yemk.ApiPin", JSON.stringify(o)); } catch (e) { ErrLog.note("ApiPkg.save", e); } },
    installed() {
        try { let fso = art1Fso(); return this.files.every(n => fso.FileExists(this.dir() + "\\" + n)); }
        catch (e) { ErrLog.note("ApiPkg.installed", e); return false; }
    },
    pin(cb) {
        LibPin.hashAll((h) => {
            let miss = this.files.filter(n => !h[n]);																																																																																													// OH MISS TAIAIAIAIL ANATA GA NIGETE SHIMAWANAI YOU NI, KONO O WO TSUKANDEEEEEEE
            if (miss.length) { cb("[--] yemk-api not pinned: missing " + miss.join(", ") + ". Run: yemk-pkg install yemk-api", false); return; }
            let pins = {}; this.files.forEach(n => pins[n] = h[n]);
            this.save(pins);
            cb("[OK] yemk-api pinned (" + this.files.join(", ") + ")", true);
        }, this.dir(), this.files);
    },
    verify(cb) {
        if (!this.installed()) { cb("yemk-api is not installed. Type: yemk-pkg install yemk-api", "bad"); return; }
        let pin = this.get();
        if (!this.files.every(n => pin[n])) { cb("yemk-api is not pinned yet. When you trust it, type: libpin pin", "unset"); return; }
        LibPin.hashAll((cur) => {
            for (const n of this.files) {
                if (!cur[n]) { cb(this.dir() + "\\" + n + " is missing or unreadable", "bad"); return; }
                if (cur[n] !== String(pin[n]).toLowerCase()) { cb(this.dir() + "\\" + n + " changed since you pinned it. If YOU edited it, type: libpin pin", "bad"); return; }
            }
            cb("", "ok");
        }, this.dir(), this.files);
    }
};
const BridgeMgr = {
    timer: null,
    tickN: 0,
    lastBgPaint: 0,
    ensureTimer() {
        if (this.timer || typeof setInterval !== "function") return;
        this.timer = setInterval(() => this.tick(), 30);
    },
    stopTimerIfIdle() {
        let any = TermSessions.list.some(s => s.bridge && s.bridge.active);
        if (!any && this.timer) { clearInterval(this.timer); this.timer = null; }
    },
    markBgPaint() {
        let now = Date.now();
        if (now - this.lastBgPaint > 350) { this.lastBgPaint = now; Paint.all(); }
    },
    tick() {
        this.tickN++;
        let bgDue = (this.tickN % 10) === 0;
        let bgStart = Date.now();
        let any = false;
        for (let i = 0; i < TermSessions.list.length; i++) {
            let s = TermSessions.list[i], b = s.bridge;
            if (!b || !b.active) continue;
            any = true;
            if (s === TermSessions.active) {
                b.poll(80);
            } else {
                b.keepAlive();
                if (bgDue && (Date.now() - bgStart) < 14) b.poll(20);
            }
        }
        if (!any && this.timer) { clearInterval(this.timer); this.timer = null; }
    },
    haltAll() {
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
        TermSessions.list.forEach(s => { if (s.bridge) { try { s.bridge.halt(true); } catch (e) { ErrLog.note("BridgeMgr.haltAll:17468", e); } } });
    },
};

const XshTab = {
    closeSoon(sess) {
        let n = 5;
        let step = () => {
            if (TermSessions.byId(sess.id) !== sess) return;
            if (n > 0) {
                mainApp.terminal.logTo(sess, "[xsh] closing this tab in " + n + "...");
                n--;
                if (typeof setTimeout === "function") setTimeout(step, 1000); else TermSessions.close(sess.id);
                return;
            }
            if (!TermSessions.close(sess.id) && typeof setTimeout === "function") setTimeout(step, 500);
        };
        step();
    }
};

function sshToolForBridge(name) {
    let root = "";

    try {
        root = String(
            getShell().ExpandEnvironmentStrings("%SystemRoot%") || ""
        );
    } catch (e) { ErrLog.note("sshToolForBridge:17496", e); }

    if (!root || root.indexOf("%") >= 0)
        root = "C:\\Windows";

    return root + "\\Sysnative\\OpenSSH\\" + name;
}
function createBridgeSession(sess) {
    return {
        sess: sess,
        active: false, name: "", dir: "", state: "", t0: 0, flushT: null,
        sIn: 0, sOut: 1, pend: "", carry: "", byteCarry: [], lastBeat: 0, lastSz: 0,
        cols: 80, rows: 24, cells: [], ents: [], cr: 0, cc: 0, sv: null, alt: false, mainSave: null, appCursor: false, lastCh: "",
        top: 0, bot: 23, wrapNext: false,
        get T() { return mainApp.terminal; },
        pad(n) { return ("00000000" + n).slice(-8); },
        beat() { try { art1Fso().CreateTextFile(this.dir + "\\alive.txt", true).Close(); } catch (e) { ErrLog.note("beat:17512", e); } },
        keepAlive() {
            if (!this.active) return;
            let now = Date.now();
            if (now - this.lastBeat > 2000) { this.lastBeat = now; this.beat(); }
        },
        attach(name, cmdLine, cwd, env) {
            let T = this.T, fso, sh;
            if (typeof setInterval !== "function") { T.errTo(this.sess, "[!] xsh: timers are not available in this panel."); return false; }
            try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("attach:17521", e); T.errTo(this.sess, "[!] xsh: no file / shell access."); return false; }
            if (/[\r\n\x00]/.test(cmdLine) || !pathVarSafe(cwd)) { T.errTo(this.sess, "[!] xsh: unsafe command or folder."); return false; }
            let cw = T.cw > 0 ? T.cw : 8;
            let rw = T.termRightEdge ? T.termRightEdge() : AppState.w;
            this.cols = Math.max(40, Math.min(220, Math.floor((rw - 70) / cw)));
            this.rows = Math.max(8, T.geom ? T.geom.visible - 1 : 24);
            let id = Date.now() + "-" + this.sess.id + "-" + Math.floor(Math.random() * 1000), base = Bridge.baseDir(), dir = base + "\\" + id;
            try {
                Bridge.sweep(fso, base);
                fsoMkdirP(fso, dir + "\\in");
                fsoMkdirP(fso, dir + "\\out");
                writeTextFile(dir + "\\session.txt", [this.cols, this.rows, cwd, cmdLine].concat(env).join("\n") + "\n", true);
                this.dir = dir;
                this.beat();
                sh.Run('"' + Bridge.exe() + '" "' + dir + '"', 0, false);
            } catch (e) { ErrLog.note("attach:17536", e); this.dir = ""; T.errTo(this.sess, "[!] xsh: " + e.message); return false; }
            this.name = name; this.active = true; this.state = "starting"; this.t0 = Date.now();
            this.sIn = 0; this.sOut = 1; this.pend = ""; this.carry = ""; this.byteCarry = []; this.lastBeat = Date.now(); this.lastSz = 0;
            this.appCursor = false; this.lastCh = "";
            T.logTo(this.sess, "[xsh] attaching to " + name + " ...   Ctrl+] detaches (and ends the session).");
            this.gridInit();
            BridgeMgr.ensureTimer();
            return true;
        },
        halt(now) {
            if (this.flushT) { clearTimeout(this.flushT); this.flushT = null; }
            this.active = false;
            if (this.dir) {
                let d = this.dir;
                this.dir = "";
                try { writeTextFile(d + "\\stop.flag", "1", false); } catch (e) { ErrLog.note("halt:17551", e); }
                if (now || typeof setTimeout !== "function") bridgeKillTree(d);
                else setTimeout(() => bridgeKillTree(d), 400);
                if (typeof setTimeout === "function") setTimeout(() => { try { art1Fso().DeleteFolder(d, true); } catch (e) { ErrLog.note("halt:17554", e); } }, 5000);
            }
            this.alt = false; this.mainSave = null;
            BridgeMgr.stopTimerIfIdle();
        },
        end(msg) {
            this.halt();
            HelperCapture.idle(this.sess, true);
            if (this.sess.helper) { HelperMgr.onEnded(this.sess, msg); return; }
            this.T.logTo(this.sess, msg);
            if (this.sess.dedicated && msg.indexOf("[!]") !== 0) XshTab.closeSoon(this.sess);
            if (this.sess === TermSessions.active) {
                this.T._userScrolled = false;
                Paint.all();
            } else {
                this.sess.userScrolled = false;
                this.sess.unread = true;
                if (AppState.terminalOpen && this.T.drawerOpen) BridgeMgr.markBgPaint();
            }
        },
        stop() { this.end("[xsh] detached, session ended."); },
        poll(maxChunks) {
            if (!this.active) { this.halt(); return; }
            let fso = art1Fso(), d = this.dir, cap = maxChunks || 80;
            try {
                this.keepAlive();
                if (this.state === "starting") {
                    if (fso.FileExists(d + "\\error.txt")) {
                        this.end("[!] xsh: bridge failed: " + String(readTextUtf8(d + "\\error.txt") || "unknown").replace(/\s+$/, ""));
                        return;
                    }
                    if (fso.FileExists(d + "\\ready.txt")) this.state = "run";
                    else if (Date.now() - this.t0 > 10000) { this.end("[!] xsh: bridge did not start in 10 s."); return; }
                }
                let exited = fso.FileExists(d + "\\exit.txt"), n = 0;
                while (n < cap) {
                    let p = d + "\\out\\" + this.pad(this.sOut) + ".chunk";
                    if (!fso.FileExists(p)) break;
                    let b = readBinaryBytes(p), t;
                    if (b === null) { this.byteCarry = []; t = readTextUtf8(p); }
                    else t = this.decodeBytes(b, false);
                    try { fso.DeleteFile(p, true); } catch (e) { ErrLog.note("poll:17595", e); }
                    this.sOut++; n++;
                    if (t) { this.feed(t); if (!this.autoView()) HelperCapture.stream(this.sess, t); }
                }
                if (this.sess.helper && !this.sess.autoFull) HelperCapture.idle(this.sess, false);
                if (this.sess === TermSessions.active) this.checkSize(false);
                if (exited && n < cap) {
                    let tail = this.decodeBytes([], true);
                    if (tail) { this.feed(tail); if (!this.autoView()) HelperCapture.stream(this.sess, tail); }
                    let code = String(readTextUtf8(d + "\\exit.txt") || "?").replace(/\s+$/, "");
                    this.end("[xsh] session ended (exit " + code + ")");
                }
            } catch (e) { ErrLog.note("poll:17607", e); }
        },
        autoView() {
            let h = this.sess, owner = h.helper ? TermSessions.byId(h.ownerId) : null;
            if (!owner || owner.attachId !== h.id) { h.autoFull = false; return false; }
            if (this.alt && !h.autoFull) { h.autoFull = true; TermSessions.switchTo(h.id); }
            else if (!this.alt && h.autoFull) { h.autoFull = false; if (TermSessions.active === h) TermSessions.switchTo(owner.id); }
            return !!h.autoFull;
        },
        checkSize(force) {
            if (TermSessions.inSplit(this.sess)) return;
            if (this.sess !== TermSessions.active && !force) return;
            let T = this.T;
            if (!(T.cw > 0) || (!force && Date.now() - this.lastSz < 500)) return;
            this.lastSz = Date.now();
            let rw = T.termRightEdge ? T.termRightEdge() : AppState.w;
            let c = Math.max(40, Math.min(220, Math.floor((rw - 70) / T.cw)));
            let r = T.geom && T.geom.visible ? Math.max(8, Math.min(120, T.geom.visible - 1)) : this.rows;
            this.applySize(c, r);
        },
        applySize(c, r) {
            if (c === this.cols && r === this.rows) return;
            if (c !== this.cols) {
                this.cols = c;
                this.cells.forEach(row => { if (row.length > c) row.length = c; });
                if (this.mainSave) this.mainSave.cells.forEach(row => { if (row.length > c) row.length = c; });
                this.cc = Math.min(this.cc, c - 1);
                this.wrapNext = false;
            }
            if (r !== this.rows) this.resizeRows(r);
            this.flushIn();
            try {
                let p = this.dir + "\\in\\" + this.pad(++this.sIn);
                writeTextFile(p + ".tmp", this.cols + " " + this.rows, false);
                art1Fso().MoveFile(p + ".tmp", p + ".rz");
            } catch (e) { ErrLog.note("applySize:17635", e); }
        },
        resizeRows(n) {
            let diff = n - this.rows;
            if (diff < 0) {
                let drop = -diff;
                this.cells.splice(0, drop);
                this.ents.splice(0, drop);
                this.cr = Math.max(0, this.cr - drop);
                if (this.mainSave) {
                    this.mainSave.cells.splice(0, Math.min(drop, this.mainSave.cells.length));
                    this.mainSave.cr = Math.max(0, this.mainSave.cr - drop);
                }
            } else {
                for (let i = 0; i < diff; i++) {
                    this.cells.push([]);
                    let e = { text: "", color: COL_TERM_LOG };
                    this.ents.push(e);
                    this.sess.logs.push(e);
                    if (this.mainSave) this.mainSave.cells.push([]);
                }
            }
            this.rows = n;
            while (this.cells.length < n) this.cells.push([]);
            while (this.ents.length < n) {
                let e = { text: "", color: COL_TERM_LOG };
                this.ents.push(e);
                this.sess.logs.push(e);
            }
            this.cells.length = n;
            this.ents.length = n;
            this.cr = Math.max(0, Math.min(n - 1, this.cr));
            this.top = 0;
            this.bot = n - 1;
            this.wrapNext = false;
            if (this.sv) this.sv.r = Math.max(0, Math.min(n - 1, this.sv.r));
            if (this.mainSave) {
                this.mainSave.cells.length = n;
                this.mainSave.cr = Math.max(0, Math.min(n - 1, this.mainSave.cr));
            }
            this.sync();
        },
    decodeBytes(bytes, flush) {
        let a = this.byteCarry.concat(bytes || []), out = "", i = 0;
        while (i < a.length) {
            let b0 = a[i] & 255, len = 0, cp = 0;
            if (b0 < 0x80) { out += String.fromCharCode(b0); i++; continue; }
            if (b0 >= 0xC2 && b0 <= 0xDF) { len = 2; cp = b0 & 31; }
            else if (b0 >= 0xE0 && b0 <= 0xEF) { len = 3; cp = b0 & 15; }
            else if (b0 >= 0xF0 && b0 <= 0xF4) { len = 4; cp = b0 & 7; }
            else { out += "\uFFFD"; i++; continue; }
            if (i + len > a.length) {
                if (!flush) break;
                out += "\uFFFD";
                i = a.length;
                break;
            }
            let valid = true;
            for (let k = 1; k < len; k++) {
                let b = a[i + k] & 255;
                if ((b & 0xC0) !== 0x80) { valid = false; break; }
                cp = (cp << 6) | (b & 63);
            }
            if (valid && ((len === 2 && cp < 0x80) || (len === 3 && cp < 0x800) || (len === 4 && cp < 0x10000) || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF))) valid = false;
            if (!valid) { out += "\uFFFD"; i++; continue; }
            if (cp <= 0xFFFF) out += String.fromCharCode(cp);
            else { cp -= 0x10000; out += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023)); }
            i += len;
        }
        this.byteCarry = a.slice(i);
        if (flush && this.byteCarry.length) { out += "\uFFFD"; this.byteCarry = []; }
        return out;
    },

    send(s) {
        if (!this.active || !s) return;
        this.pend += s;
        if (this.pend.length > 200000) this.pend = this.pend.slice(-200000);
        if (typeof setTimeout !== "function") { this.flushIn(); return; }
        if (!this.flushT) this.flushT = setTimeout(() => { this.flushT = null; this.flushIn(); }, 8);
    },
    flushIn() {
        if (!this.active || !this.pend) return;
        let s = this.pend;
        this.pend = "";
        try {
            let p = this.dir + "\\in\\" + this.pad(++this.sIn);
            writeTextFile(p + ".tmp", s, true);
            art1Fso().MoveFile(p + ".tmp", p + ".in");
        } catch (e) { ErrLog.note("flushIn:17724", e); }
    },
    key(vkey, ctrl, shift) {
        if (!this.active) return false;
        let alt = utils.IsKeyPressed(18), arrows = { 37: "D", 38: "A", 39: "C", 40: "B" };
        if (ctrl && (vkey === 187 || vkey === 107 || vkey === 189 || vkey === 109 || vkey === 48 || vkey === 96)) return false;
        if (ctrl && vkey === 221) {
            if (this.sess.helper) { HelperMgr.focusOwner(this.sess); return true; } 
            this.stop();
            return true;
        }
        if (ctrl && vkey === 67 && !alt) {
            let t = this.T.getSelectionText();
            if (t) { clipboardSet(t); this.T.clearSelection(); } else this.send("\x03");
            return true;
        }
        if (ctrl && vkey === 86 && !alt) {
            let t = clipboardGet();
            if (t) this.send(t.replace(/\r?\n/g, "\r").slice(0, 8000));
            return true;
        }
        if (hasOwn(arrows, vkey)) {
            let mod = (shift ? 1 : 0) + (alt ? 2 : 0) + (ctrl ? 4 : 0);
            this.send(mod ? "\x1b[1;" + (mod + 1) + arrows[vkey] : (this.appCursor ? "\x1bO" + arrows[vkey] : "\x1b[" + arrows[vkey]));
            return true;
        }
        let fn = { 112: "P", 113: "Q", 114: "R", 115: "S", 116: "15~", 117: "17~", 118: "18~", 119: "19~", 120: "20~", 121: "21~", 122: "23~", 123: "24~" };
        if (hasOwn(fn, vkey)) {
            let mod = (shift ? 1 : 0) + (alt ? 2 : 0) + (ctrl ? 4 : 0), seq;
            if (vkey <= 115) seq = mod ? "\x1b[1;" + (mod + 1) + fn[vkey] : "\x1bO" + fn[vkey];
            else seq = mod ? "\x1b[" + fn[vkey].replace("~", ";" + (mod + 1) + "~") : "\x1b[" + fn[vkey];
            this.send(seq);
            return true;
        }
        if (alt && ((vkey >= 65 && vkey <= 90) || (vkey >= 48 && vkey <= 57) || [186,187,188,189,190,191,192,219,220,221,222].indexOf(vkey) >= 0)) {
            this.send("\x1b");
            return true;
        }
        if (ctrl && vkey >= 65 && vkey <= 90) { this.send(String.fromCharCode(vkey - 64)); return true; }
        let m = { 13: "\r", 8: "\x7f", 9: shift ? "\x1b[Z" : "\t", 27: "\x1b",
                  36: this.appCursor ? "\x1bOH" : "\x1b[H", 35: this.appCursor ? "\x1bOF" : "\x1b[F",
                  46: "\x1b[3~", 33: "\x1b[5~", 34: "\x1b[6~", 45: "\x1b[2~" };
        if (hasOwn(m, vkey)) this.send(m[vkey]);
        return true;
    },
    drawLabel(gr, x, y, h) {
            let rw = this.T && this.T.termRightEdge ? this.T.termRightEdge() : AppState.w;
            gr.DrawString("[" + this.name + "]  Ctrl+] = detach", termFixedFont(), COL_TERM_GOLD, x, y, rw - x - 20, h, 0x1000);
            return rw + 2000;
        },

	gridInit() {
		let logs = this.sess.logs;
		this.cells = []; this.ents = [];
		for (let r = 0; r < this.rows; r++) {
			let e = { text: "", color: COL_TERM_LOG };
			this.cells.push([]); this.ents.push(e); logs.push(e);
		}
		this.cr = 0; this.cc = 0; this.top = 0; this.bot = this.rows - 1;
		this.sv = null; this.alt = false; this.mainSave = null; this.wrapNext = false;
		this.st = { fg: 0, bold: false };
	},
    rowText(r) { return this.cells[r].map(ansiCh).join("").replace(/\s+$/, ""); },
	fillEnt(r) {
    let row = this.cells[r], e = this.ents[r], end = row.length, runs = [], cur = null, any = false, textPos = 0;
    while (end > 0 && ansiCh(row[end - 1]) === " " && ansiCode(row[end - 1]) === 0) end--;
    for (let i = 0; i < end; i++) {
        let c = row[i] === undefined ? " " : row[i], a = ansiCode(c), ch = ansiCh(c);
        if (!ch) continue;
        if (a) any = true;
        if (cur && cur.a === a) cur.text += ch;
        else { cur = { a: a, text: ch, col: textPos }; runs.push(cur); }
        textPos += ch.length;
    }
    e.text = this.rowText(r);
    if (any) e.runs = runs.map(x => { let c = ansiStyleColors(x.a); return { text: x.text, col: x.col, color: c.color, bg: c.bg }; });
    else delete e.runs;
},
    sync() { for (let r = 0; r < this.rows; r++) this.fillEnt(r); },
    finish() {
        let logs = this.sess.logs, last = this.ents[this.ents.length - 1];
        if (last && logs.lastIndexOf(last) < 0) this.ents.forEach(e => logs.push(e));
        this.sync();
        this.T.trimLogsFor(this.sess);
        if (this.sess === TermSessions.active) {
            this.T._userScrolled = false;
            if (AppState.terminalOpen) Paint.all();
        } else {
            this.sess.userScrolled = false;
            this.sess.unread = true;
            if (AppState.terminalOpen && this.T.drawerOpen) BridgeMgr.markBgPaint();
        }
    },
    scroll(n, up) {
        let logs = this.sess.logs;
        n = Math.min(n, this.rows);
        for (let k = 0; k < n; k++) {
            if (up) {
                if (!this.alt && this.top === 0 && this.bot === this.rows - 1) {
                    this.fillEnt(0);
                    this.cells.shift(); this.cells.push([]);
                    this.ents.shift();
                    let e = { text: "", color: COL_TERM_LOG };
                    this.ents.push(e); logs.push(e);
                } else {
                    this.cells.splice(this.top, 1);
                    this.cells.splice(this.bot, 0, []);
                }
            } else {
                this.cells.splice(this.bot, 1);
                this.cells.splice(this.top, 0, []);
            }
        }
    },
    lineFeed() {
        this.wrapNext = false;
        if (this.cr === this.bot) this.scroll(1, true);
        else if (this.cr < this.rows - 1) this.cr++;
    },
    put(ch) {
        let width = cellCount(ch), row = this.cells[this.cr];
        let prevAt = this.wrapNext ? this.cc : this.cc - 1;
        while (prevAt >= 0 && row[prevAt] && ansiCh(row[prevAt]) === "") prevAt--;
        if (width <= 0) {
            if (prevAt >= 0) row[prevAt] = ansiCell(ansiCh(row[prevAt]) + ch, ansiCode(row[prevAt]));
            return;
        }
        if (prevAt >= 0) {
            let prevText = ansiCh(row[prevAt]);
            if (prevText.charAt(prevText.length - 1) === "\u200D") {
                row[prevAt] = ansiCell(prevText + ch, ansiCode(row[prevAt]));
                this.lastCh = prevText + ch;
                return;
            }
        }
        width = Math.min(this.cols, width);
        if (this.wrapNext || this.cc + width > this.cols) { this.cc = 0; this.lineFeed(); row = this.cells[this.cr]; }
        while (row.length < this.cc + width) row.push(" ");
        for (let k = 0; k < width; k++) {
            let at = this.cc + k, old = row[at];
            if (old && ansiCh(old) === "" && at > 0) {
                let prev = row[at - 1];
                if (prev && cellCount(ansiCh(prev)) > 1) row[at - 1] = ansiCell(" ", ansiCode(prev));
            } else if (old && cellCount(ansiCh(old)) > 1 && row[at + 1] && ansiCh(row[at + 1]) === "") row[at + 1] = ansiCell(" ", ansiCode(old));
            row[at] = " ";
        }
        let a = ansiAttr(this.st);
        row[this.cc] = ansiCell(ch, a);
        for (let k = 1; k < width; k++) row[this.cc + k] = ansiCell("", a);
        this.lastCh = ch;
        if (this.cc + width >= this.cols) { this.cc = this.cols - 1; this.wrapNext = true; }
        else this.cc += width;
    },
    setAlt(on) {
        if (on === this.alt) return;
        if (on) {
            this.mainSave = { cells: this.cells.map(r => r.slice()), cr: this.cr, cc: this.cc };
            for (let r = 0; r < this.rows; r++) this.cells[r] = [];
            this.cr = 0; this.cc = 0; this.alt = true;
        } else {
            if (this.mainSave) { this.cells = this.mainSave.cells; this.cr = this.mainSave.cr; this.cc = this.mainSave.cc; }
            this.mainSave = null; this.alt = false;
            this.top = 0; this.bot = this.rows - 1;
        }
        this.wrapNext = false;
    },
    csi(p, f) {
        let prefix = p.charAt(0), priv = /^[?>=]/.test(p);
        let a = p.replace(/^[?>=]/, "").split(";").map(x => parseInt(x, 10));
        let z = isNaN(a[0]) ? 0 : a[0], n = z < 1 ? 1 : z;
        let R = this.rows, C = this.cols;
        let pr = v => (isNaN(v) || v < 1 ? 1 : v);
        if (prefix === ">" && f === "c") { this.send("\x1b[>0;1;0c"); return; }
        if (priv) {
            if (f === "h" || f === "l") {
                for (let i = 0; i < a.length; i++) {
                    if (prefix === "?" && a[i] === 1) this.appCursor = f === "h";
                    else if (a[i] === 1049 || a[i] === 1047 || a[i] === 47) this.setAlt(f === "h");
                }
            }
            return;
        }
        switch (f) {
            case "A": this.cr = Math.max(0, this.cr - n); break;
            case "B": case "e": this.cr = Math.min(R - 1, this.cr + n); break;
            case "C": case "a": this.cc = Math.min(C - 1, this.cc + n); break;
            case "D": this.cc = Math.max(0, this.cc - n); break;
            case "E": this.cr = Math.min(R - 1, this.cr + n); this.cc = 0; break;
            case "F": this.cr = Math.max(0, this.cr - n); this.cc = 0; break;
            case "G": case "`": this.cc = Math.min(C - 1, n - 1); break;
            case "d": this.cr = Math.min(R - 1, n - 1); break;
            case "H": case "f": this.cr = Math.min(R - 1, pr(a[0]) - 1); this.cc = Math.min(C - 1, pr(a[1]) - 1); break;
            case "J": {
                let row = this.cells[this.cr];
                if (z === 0) { row.length = Math.min(row.length, this.cc); for (let r = this.cr + 1; r < R; r++) this.cells[r] = []; }
                else if (z === 1) { for (let r = 0; r < this.cr; r++) this.cells[r] = []; for (let i = 0; i <= this.cc; i++) row[i] = " "; }
                else { for (let r = 0; r < R; r++) this.cells[r] = []; }
                break;
            }
            case "K": {
                let row = this.cells[this.cr];
                if (z === 0) row.length = Math.min(row.length, this.cc);
                else if (z === 1) { for (let i = 0; i <= this.cc; i++) row[i] = " "; }
                else this.cells[this.cr] = [];
                break;
            }
            case "L": if (this.cr >= this.top && this.cr <= this.bot) { for (let k = 0; k < Math.min(n, R); k++) { this.cells.splice(this.bot, 1); this.cells.splice(this.cr, 0, []); } } break;
            case "M": if (this.cr >= this.top && this.cr <= this.bot) { for (let k = 0; k < Math.min(n, R); k++) { this.cells.splice(this.cr, 1); this.cells.splice(this.bot, 0, []); } } break;
            case "P": this.cells[this.cr].splice(this.cc, n); break;
            case "@": { let row = this.cells[this.cr]; while (row.length < this.cc) row.push(" "); for (let k = 0; k < Math.min(n, C); k++) row.splice(this.cc, 0, " "); break; }
            case "X": { let row = this.cells[this.cr]; while (row.length < this.cc) row.push(" "); for (let k = 0; k < n; k++) row[this.cc + k] = " "; break; }
            case "S": this.scroll(n, true); break;
            case "T": this.scroll(n, false); break;
            case "r": {
                let t = pr(a[0]) - 1, b = (isNaN(a[1]) || a[1] < 1 ? R : a[1]) - 1;
                if (t < b && b < R) { this.top = t; this.bot = b; } else { this.top = 0; this.bot = R - 1; }
                this.cr = 0; this.cc = 0;
                break;
            }
            case "s": this.sv = { r: this.cr, c: this.cc }; break;
            case "u": if (this.sv) { this.cr = this.sv.r; this.cc = this.sv.c; } break;
            case "n": if (z === 6) this.send("\x1b[" + (this.cr + 1) + ";" + (this.cc + 1) + "R"); break;
            case "b": if (this.lastCh) for (let k = 0; k < Math.min(n, 10000); k++) this.put(this.lastCh); break;
            case "c": if (z === 0) this.send("\x1b[?1;2c"); break;
			case "m": ansiSgr(this.st, a); break;
        }
        if ("ABCDEFGHaedf`".indexOf(f) >= 0) this.wrapNext = false;
    },
    feed(text) {
        let s = this.carry + text, i = 0, n = s.length;
        this.carry = "";
        while (i < n) {
            let code = s.charCodeAt(i);
            if (code >= 0xD800 && code <= 0xDBFF) {
                if (i + 1 >= n) { this.carry = s.slice(i); break; }
                let lo = s.charCodeAt(i + 1);
                if (lo >= 0xDC00 && lo <= 0xDFFF) { this.put(s.slice(i, i + 2)); i += 2; continue; }
            }
            if (code === 27) {
                if (i + 1 >= n) { this.carry = s.slice(i); break; }
                let d = s.charAt(i + 1);
                if (d === "[") {
                    let j = i + 2;
                    while (j < n) { let cj = s.charCodeAt(j); if (cj >= 64 && cj <= 126) break; j++; }
                    if (j >= n) { this.carry = s.slice(i); break; }
                    this.csi(s.slice(i + 2, j), s.charAt(j));
                    i = j + 1;
                } else if (d === "]" || d === "P") {
                    let j = i + 2, end = -1;
                    while (j < n) {
                        let cj = s.charCodeAt(j);
                        if (d === "]" && cj === 7) { end = j + 1; break; }
                        if (cj === 156) { end = j + 1; break; }
                        if (cj === 27 && j + 1 < n && s.charAt(j + 1) === "\\") { end = j + 2; break; }
                        j++;
                    }
                    if (end < 0) { this.carry = s.slice(i); break; }
                    i = end;
                } else if (d === "(" || d === ")" || d === "*" || d === "+" || d === "#") {
                    if (i + 2 >= n) { this.carry = s.slice(i); break; }
                    i += 3;
                } else {
                    if (d === "7") this.sv = { r: this.cr, c: this.cc };
                    else if (d === "8" && this.sv) { this.cr = this.sv.r; this.cc = this.sv.c; this.wrapNext = false; }
                    else if (d === "M") { if (this.cr === this.top) this.scroll(1, false); else if (this.cr > 0) this.cr--; }
                    else if (d === "D") this.lineFeed();
                    else if (d === "E") { this.cc = 0; this.lineFeed(); }
                    i += 2;
                }
                continue;
            }
            if (code === 13) { this.cc = 0; this.wrapNext = false; }
            else if (code === 10 || code === 11 || code === 12) this.lineFeed();
            else if (code === 8) { if (this.cc > 0) this.cc--; this.wrapNext = false; }
            else if (code === 9) { this.cc = Math.min(this.cols - 1, (Math.floor(this.cc / 8) + 1) * 8); this.wrapNext = false; }
            else if (code >= 32 && code !== 127) this.put(s.charAt(i));
            i++;
        }
        if (this.carry.length > 4096) this.carry = "";
        this.finish();
    }
    };
}
function bridgeKillTree(dir) {
    let ps = "Get-CimInstance Win32_Process -Filter \"Name='f2kbridge.exe'\" | Where-Object { $_.CommandLine -and $_.CommandLine.ToLower().Contains(" +
             psq(String(dir).toLowerCase()) + ") } | ForEach-Object { taskkill.exe /F /T /PID $_.ProcessId | Out-Null }";
    try { getShell().Run("powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand " + psEncode(ps), 0, false); } catch (e) { ErrLog.note("bridgeKillTree:18010", e); }
}
const Bridge = {
    get cur() { return TermSessions.active ? TermSessions.active.bridge : null; },
    get active() { return !!(this.cur && this.cur.active); },
    get name() { return this.cur ? this.cur.name : ""; },
    baseDir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\bridge"; },
    exe() { return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\pkg\\f2kbridge\\f2kbridge.exe"; },
    hash(cb) {
        let exe = this.exe();
        if (!pathVarSafe(exe) || !cmdSafe(exe)) { cb(""); return; }
        runCmdCaptureAsync('certutil -hashfile "' + exe + '" SHA256', (t) => {
            let l = String(t || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
            let h = l.length >= 2 ? l[1].replace(/\s+/g, "").toLowerCase() : "";
            cb(/^[0-9a-f]{64}$/.test(h) ? h : "");
        });
    },
    verify(cb) {
        let exe = this.exe(), ok = false;
        try { ok = art1Fso().FileExists(exe); } catch (e) { ErrLog.note("Bridge.verify:18030", e); }
        if (!ok) { cb("f2kbridge.exe not found at " + exe, "unset"); return; }
        let pin = String(window.GetProperty("Xsh.BridgePin", "")).toLowerCase();
        if (!pin) { cb("bridge exe is not pinned yet. When you trust your build, type: xsh bridge pin", "unset"); return; }
        this.hash((h) => {
            if (!h) cb("could not hash the bridge exe", "bad");
            else if (h !== pin) cb("bridge exe changed since you pinned it. If YOU rebuilt it, type: xsh bridge pin", "bad");
            else cb("", "ok");
        });
    },
    sweep(fso, base) {
        try {
            if (!fso.FolderExists(base)) return;
            let subs = [];
            for (let e = new Enumerator(fso.GetFolder(base).SubFolders); !e.atEnd(); e.moveNext()) subs.push(e.item());
            subs.forEach(f => {
                try { if (Date.now() - new Date(f.DateLastModified).getTime() > 86400000) fso.DeleteFolder(f.Path, true); } catch (e) { ErrLog.note("Bridge.sweep:18046", e); }
            });
        } catch (e) { ErrLog.note("Bridge.sweep:18048", e); }
    },
    attachTo(sess, name, cmdLine, cwd, env) {
        if (!sess || (sess.bridge && sess.bridge.active)) return false;
        let b = createBridgeSession(sess);
        sess.bridge = b;
        return b.attach(name, cmdLine, cwd, env);
    },
    attach(name, cmdLine, cwd, env) { return this.attachTo(TermSessions.active, name, cmdLine, cwd, env); },
    halt() { if (this.cur) this.cur.halt(); },
    haltAll() { BridgeMgr.haltAll(); },
    stop() { if (this.cur) this.cur.stop(); },
    key(vkey, ctrl, shift) { return !!(this.cur && this.cur.key(vkey, ctrl, shift)); },
    send(s) { if (this.cur) this.cur.send(s); },
    drawLabel(gr, x, y, h) { return this.cur ? this.cur.drawLabel(gr, x, y, h) : AppState.w + 2000; }
};
