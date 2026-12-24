const HelperCfg = {
    enabled() { return !!window.GetProperty("Helper.Enabled", false); },
    setEnabled(v) { window.SetProperty("Helper.Enabled", !!v); },
    setupDone() { return !!window.GetProperty("Helper.Setup", false); },
    markSetup() { window.SetProperty("Helper.Setup", true); },
    needsSetup() { return !this.setupDone() && !String(window.GetProperty("Xsh.BridgePin", "")); },
    hiddenExplicit() { let v = String(window.GetProperty("Helper.Hidden", "")); return v === "on" || v === "off"; },
    hidden() {
        let v = String(window.GetProperty("Helper.Hidden", ""));
        if (v === "on") return true;
        if (v === "off") return false;
        return !!Root.on;
    },
    setHidden(v) { window.SetProperty("Helper.Hidden", v ? "on" : "off"); },
    asks() { return window.GetProperty("Helper.Ask", "on") !== "off"; },
    setAsks(v) { window.SetProperty("Helper.Ask", v ? "on" : "off"); },
    defaultShell() { let v = String(window.GetProperty("Helper.Default", "cmd")); return HELPER_SHELLS.indexOf(v) >= 0 ? v : "cmd"; },
    setDefaultShell(v) { if (HELPER_SHELLS.indexOf(v) >= 0) window.SetProperty("Helper.Default", v); },
    sessionMax() {
        if (this._max === undefined) {
            let n = parseInt(window.GetProperty("Session.Max", 12), 10);
            this._max = isNaN(n) ? 12 : Math.max(4, Math.min(32, n));
        }
        return this._max;
    },
    setSessionMax(n) {
        n = Math.max(4, Math.min(32, Math.round(n)));
        this._max = n;
        window.SetProperty("Session.Max", n);
        return n;
    },
    check() {
        let out = [], hasBridge = false, pin = String(window.GetProperty("Xsh.BridgePin", ""));
        try { hasBridge = art1Fso().FileExists(Bridge.exe()); } catch (e) { ErrLog.note("HelperCfg.check:812", e); }
        out.push((hasBridge ? "[OK] " : "[--] ") + "f2kbridge.exe " + (hasBridge ? "found" : "not found at " + Bridge.exe() + " (type: yemk-pkg install f2kbridge)"));
        out.push((pin ? "[OK] " : "[--] ") + "bridge pinned " + (pin ? "" : "(run: xsh bridge pin)"));
        HELPER_SHELLS.forEach(k => {
            let p = helperExe(k);
            out.push((p ? "[OK] " : "[--] ") + HELPER_LABEL[k] + ": " + (p || "not found"));
        });
        out.push("     elevated: " + (Root.on ? (Root.admin ? "yes" : "no") : "not checked (enter root to check)"));
        return out;
    }
};
const HelperMgr = {
    label(kind) { return HELPER_LABEL[kind] || kind; },
    find(owner, kind) {
        if (!owner) return null;
        for (let i = 0; i < TermSessions.list.length; i++) {
            let s = TermSessions.list[i];
            if (s.helper === kind && s.ownerId === owner.id && s.bridge && s.bridge.active) return s;
        }
        return null;
    },
    forOwner(ownerId) { return TermSessions.list.filter(s => s.helper && s.ownerId === ownerId); },
    dropFor(ownerId) { this.forOwner(ownerId).forEach(h => TermSessions.close(h.id)); },
    focusOwner(h) {
        let o = TermSessions.byId(h.ownerId);
        if (!o) return;
        if (!TermSessions.switchTo(o.id)) { mainApp.terminal.log("[!] Could not switch back to the tab right now."); return; }
        mainApp.terminal.log("[*] Back in this tab. " + HELPER_LABEL[h.helper] + " is still running (open it from the drawer).");
    },
    focusLater(id) {
        if (typeof setTimeout === "function") setTimeout(() => TermSessions.switchTo(id), 0);
        else TermSessions.switchTo(id);
    },
    cmdLine(kind, exe) {
        let q = '"' + exe + '"';
        if (kind === "powershell") return q + " -NoLogo -NoProfile";
        if (kind === "gb") return q + " --login -i";
        return q;
    },
    start(owner, kind, exe, cwd, hidden, done) {
        const T = mainApp.terminal, label = HELPER_LABEL[kind];
        Bridge.verify((why) => {
            if (why) { T.logTo(owner, "[!] " + label + ": " + why); Paint.all(); return; }
            if (TermSessions.byId(owner.id) !== owner) return;              // the tab closed while the pin was checked
            if (HelperMgr.find(owner, kind)) { T.logTo(owner, "[*] " + label + " started meanwhile."); return; }
            let h = TermSessions.create(label + " (" + owner.name + ")", true, true);
            if (!h) { T.logTo(owner, "[!] " + label + ": no free session slot (session max " + HelperCfg.sessionMax() + ")."); return; }
            h.helper = kind;
            h.ownerId = owner.id;
            let env = ["TERM=xterm-256color"];
            if (kind === "gb") env.push("CHERE_INVOKING=1");
            if (!Bridge.attachTo(h, label, HelperMgr.cmdLine(kind, exe), cwd, env)) {
                let last = h.logs.length ? entryText(h.logs[h.logs.length - 1]) : "";
                T.logTo(owner, "[!] " + label + " did not start." + (last ? " Last message: " + last : ""));
                TermSessions.close(h.id);
                Paint.all();
                return;
            }
            T.logTo(owner, "[helper] " + label + " started" + (hidden ? ", hidden: open it from the drawer." : "."));
            if (!hidden) TermSessions.switchTo(h.id);
            if (done) done(h);
            Paint.all();
        });
    },
    onEnded(h, msg) {
        let owner = TermSessions.byId(h.ownerId), text = String(msg || "ended").replace(/^\[xsh\]\s*/, "");
        if (owner) mainApp.terminal.logTo(owner, "[helper] " + HELPER_LABEL[h.helper] + ": " + text);
        TermSessions.close(h.id);
        Paint.all();
    }
};
const HelperCapture = {
    IDLE_MS: 350,
    ESC_ANY: /\x1b(\[[0-?]*[ -\/]*[@-~]|\][^\x07\x1b]*(\x07|\x1b\\)|[@-Z\\-_])/g, // XD good luck doing escape stuff XDXDDDDDDDDD
    ESC_WHOLE: /^\x1b(\[[0-?]*[ -\/]*[@-~]|\][^\x07\x1b]*(\x07|\x1b\\)|[@-Z\\-_])/,
    PROMPTS: [/^(\(.*\)\s*)?PS [^>]*>$/, /^[A-Za-z]:\\[^>]*>$/, /(^|\s)[$#]$/],
    HEADERS: /^\S+@\S+\s+(MINGW\d*|UCRT\d*|CLANG\d*|MSYS)\b/,
    state(h) {
        if (!h.mirror) h.mirror = { echoes: [], buf: "", bufAt: 0, cr: false, esc: "", busy: false };
        return h.mirror;
    },
    liveOwner(h) {
        if (!h || !h.helper) return null;
        let owner = TermSessions.byId(h.ownerId);
        if (!owner) return null;
        if (owner.attachId === h.id) return owner;
        return h.mirror && h.mirror.busy ? owner : null;
    },
    send(h, line) {
        if (!h || !h.bridge || !h.bridge.active) return false;
        let text = String(line), m = this.state(h);
        if (text.trim()) { m.echoes.push(text.trim()); if (m.echoes.length > 8) m.echoes.shift(); }
        m.busy = true;
        h.bridge.send(text + "\r");
        return true;
    },
    interrupt(h) { h.bridge.send("\x03"); },
    stream(h, text) {
        let owner = this.liveOwner(h);
        if (!owner) { if (h && h.mirror) { h.mirror.buf = ""; h.mirror.cr = false; h.mirror.esc = ""; } return; }
        let m = this.state(h), s = m.esc + String(text);
        m.esc = "";
        let k = s.lastIndexOf("\x1b");
        if (k >= 0 && s.length - k < 200 && !this.ESC_WHOLE.test(s.slice(k))) { m.esc = s.slice(k); s = s.slice(0, k); }
        s = s.replace(/\x1b(\[[0-?]*[ -\/]*[@-ln-~]|\][^\x07\x1b]*(\x07|\x1b\\)|[@-Z\\-_])/g, "");
        let shown = false;
        for (let i = 0; i < s.length; i++) {
            let c = s.charAt(i);
            if (c === "\x1b") { let sg = /^\x1b\[[0-9;]*m/.exec(s.slice(i)); if (sg) { m.buf += sg[0]; i += sg[0].length - 1; continue; } }
            if (c === "\r") { m.cr = true; continue; }
            if (c === "\n") { m.cr = false; if (this.commit(h, owner)) shown = true; continue; }
            if (m.cr) { m.buf = ""; m.cr = false; }
            if (c === "\b") m.buf = m.buf.slice(0, -1);
            else if (c === "\t") m.buf += " ".repeat(8 - (m.buf.length % 8));
            else if (c >= " " && c !== "\x7f") m.buf += c;
        }
        if (m.buf) m.bufAt = Date.now();
        if (shown) this.paint();
    },
    commit(h, owner) {
        let m = h.mirror, line = m.buf.replace(/\s+$/, "");
        m.buf = "";
        if (this.HEADERS.test(line)) return false;
        if (m.echoes.length && line.endsWith(m.echoes[0])) { m.echoes.shift(); return false; }
        let cut = this.promptTail(line);
        if (cut) { m.busy = false; line = cut.head; }
        this.emit(owner, line, cut ? line : styled);
        return true;
    },
    idle(h, force) {
        let m = h && h.mirror;
        if (!m || !m.buf) return;
        if (!force && Date.now() - m.bufAt < this.IDLE_MS) return;
        let owner = this.liveOwner(h), styled = m.buf.replace(/\s+$/, ""), line = styled.replace(/\x1b\[[0-9;]*m/g, "");
        m.buf = ""; m.cr = false;
        if (!owner || !line) return;
        if (this.HEADERS.test(line)) return;
        if (this.isPrompt(line)) { m.busy = false; return; }
        let cut = this.promptTail(line);
        if (cut) { m.busy = false; line = cut.head; }
        if (m.echoes.length && line.endsWith(m.echoes[0])) { m.echoes.shift(); return; }
        this.emit(owner, line, cut ? line : styled);
        this.paint();
    },
    isPrompt(t) { return this.PROMPTS.some(rx => rx.test(t)); },
    promptTail(line) {
        let m = /^(.*[^\s])([A-Za-z]:\\[^>]*>)$/.exec(line);
        return m ? { head: m[1] } : null;
    },
    emit(owner, line, styled) {
        let shown = line;
        if (styled && styled !== line && /\x1b\[/.test(styled)) { let e = parseAnsiRuns(styled); shown = { text: e.text, runs: e.runs, color: COL_TERM_LOG }; }
        let T = mainApp.terminal;
        T.pushLogTo(owner, shown);
        try { LogFile.append(line); } catch (e) { ErrLog.note("HelperCapture.emit:963", e); }
        if (owner !== TermSessions.active) owner.unread = true;
        T.trimLogsFor(owner);
    },
    paint() { if (AppState.terminalOpen) Paint.all(); }
};
