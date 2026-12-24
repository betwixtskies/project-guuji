const Shell = { // you've met me at the very UI point of my life, now you shall meet the very POSIX point of my life
    vars: {}, args: [], name: "sh", rc: 0, flow: "", depth: 0, inSub: 0, level: 0, steps: 0, errSink: null, fds: {}, execSinks: [], refs: {}, optA: false, optV: false, srcLines: null, srcShown: 0,
    cap: null, stdin: null, loopIn: null, funcs: {}, funcMeta: {}, locals: null,
    arrays: {}, assoc: {}, ro: {}, attrs: {}, exports: {}, cond: 0, optE: false, optU: false, optX: false, optPf: false,
    optF: false, optC: false, optN: false, optHash: true, optHistory: true, optComments: true, optT: false, optK: false, optP: false,
    disabledBuiltins: {}, sessionAliases: null, lastArg: "sh", shlvl: 1, cmdNum: 1, randSeed: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) & 0x7fffffff,
    shopt: { array_expand_once: false, assoc_expand_once: false, autocd: false, bash_source_fullpath: false, cdable_vars: false, cdspell: false, compat31: false, compat32: false, compat40: false, compat41: false, compat42: false, compat43: false, compat44: false, dirspell: false, dotglob: false, execfail: false, expand_aliases: true, extdebug: false, extglob: false, extquote: true, failglob: false, globasciiranges: true, globskipdots: true, globstar: false, histappend: false, inherit_errexit: false, interactive_comments: true, lastpipe: false, localvar_inherit: false, localvar_unset: false, no_empty_cmd_completion: false, nocaseglob: false, nocasematch: false, nullglob: false, patsub_replacement: true, promptvars: true, shift_verbose: false, sourcepath: true, varredir_close: false, xpg_echo: false }, callLines: [], bashCmd: "", execStr: "", compSpecs: {}, opts2: {}, argFrames: [], sigTraps: {},
    optProps: { allexport: "optA", errexit: "optE", hashall: "optHash", history: "optHistory", "interactive-comments": "optComments", keyword: "optK", noclobber: "optC", noexec: "optN", noglob: "optF", nounset: "optU", onecmd: "optT", physical: "optP", pipefail: "optPf", verbose: "optV", xtrace: "optX" },
    optNames: ["allexport", "braceexpand", "emacs", "errexit", "errtrace", "functrace", "hashall", "histexpand", "history", "ignoreeof", "interactive-comments", "keyword", "monitor", "noclobber", "noexec", "noglob", "nolog", "notify", "nounset", "onecmd", "physical", "pipefail", "posix", "privileged", "verbose", "vi", "xtrace"],
    sigNames: ["EXIT", "HUP", "INT", "QUIT", "ILL", "TRAP", "ABRT", "BUS", "FPE", "KILL", "USR1", "SEGV", "USR2", "PIPE", "ALRM", "TERM", "STKFLT", "CHLD", "CONT", "STOP", "TSTP", "TTIN", "TTOU", "URG", "XCPU", "XFSZ", "VTALRM", "PROF", "WINCH", "IO", "PWR", "SYS"],
    shoptQuiet: ["checkwinsize"],
    shoptUnsupported: ["checkhash", "checkjobs", "checkwinsize", "cmdhist", "complete_fullquote", "direxpand", "force_fignore", "gnu_errfmt", "histreedit", "histverify", "hostcomplete", "huponexit", "lithist", "login_shell", "mailwarn", "noexpand_translation", "progcomp", "progcomp_alias", "restricted_shell"],
    helpTable: {
        ":": [":", "Null command; always succeeds."],
        ".": [". filename [arguments]", "Run commands from a file in the current shell."],
        "[": ["[ arg... ]", "Evaluate a conditional expression."],
        "[[": ["[[ expression ]]", "Evaluate a conditional command."],
        alias: ["alias [-p] [name[=value] ... ]", "Define or display aliases."],
        bg: ["bg [job_spec ...]", "Move jobs to the background. [not available on this host]"],
        bind: ["bind [-lpsvPSVX] ...", "Set Readline key bindings. [not available on this host]"],
        break: ["break [n]", "Exit from for, while, or until loops."],
        builtin: ["builtin [shell-builtin [arg ...]]", "Run a shell builtin."],
        caller: ["caller [expr]", "Return the context of the current subroutine call."],
        cd: ["cd [dir]", "Change the shell working directory."],
        command: ["command [-pVv] command [arg ...]", "Run a command without function lookup, or describe it."],
        compgen: ["compgen [-abcdefjkv] [-A action] [-W wordlist] [-P prefix] [-S suffix] [word]", "Display possible completions."],
        complete: ["complete [-abcdefkv] [-A action] [-F function] [-W wordlist] [-pr] [name ...]", "Specify how arguments are completed."],
        compopt: ["compopt [-o|+o option] [name ...]", "Modify or display completion options."],
        continue: ["continue [n]", "Resume the next iteration of a loop."],
        declare: ["declare [-aAilnrux] [-p] [name[=value] ...]", "Set variable values and attributes."],
        dirs: ["dirs", "Display the directory stack."],
        disown: ["disown [-ar] [jobspec ...]", "Remove jobs from the job table. [not available on this host]"],
        echo: ["echo [-neE] [arg ...]", "Write arguments to standard output."],
        enable: ["enable [-n] [name ...]", "Enable and disable shell builtins."],
        eval: ["eval [arg ...]", "Execute arguments as a shell command."],
        exec: ["exec [command [argument ...]] [redirection ...]", "Replace the shell with a command. Here the command runs, then the script stops."],
        exit: ["exit [n]", "Exit the shell."],
        export: ["export [-n] [name[=value] ...] or export -p", "Set the export attribute for variables."],
        false: ["false", "Return an unsuccessful result."],
        fc: ["fc [-lnr] [first] [last] or fc -s [pat=rep] [command]", "Display or re-run commands from the history list."],
        fg: ["fg [job_spec]", "Move a job to the foreground. [not available on this host]"],
        getopts: ["getopts optstring name [arg ...]", "Parse option arguments."],
        hash: ["hash [-lrtd] [name ...]", "Remember or display program locations."],
        help: ["help [-dms] [pattern ...]", "Display information about builtin commands."],
        history: ["history [-c] [-d offset] [n] or history -s arg [arg ...]", "Display or manipulate the history list."],
        jobs: ["jobs [-lnprs] [jobspec ...]", "Display status of jobs. [no job table on this host]"],
        kill: ["kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]", "Send a signal to a job or process."],
        let: ["let arg [arg ...]", "Evaluate arithmetic expressions."],
        local: ["local [option] name[=value] ...", "Define local variables."],
        logout: ["logout [n]", "Exit a login shell. [not a login shell here]"],
        mapfile: ["mapfile [-d delim] [-n count] [-O origin] [-s count] [-t] [array]", "Read lines from standard input into an indexed array."],
        popd: ["popd", "Remove an entry from the directory stack."],
        printf: ["printf [-v var] format [arguments]", "Format and print arguments."],
        pushd: ["pushd [dir]", "Add a directory to the directory stack."],
        pwd: ["pwd", "Print the name of the current working directory."],
        read: ["read [-r] [-d delim] [-n nchars] [-N nchars] [-p prompt] [-t timeout] [-u fd] [-a array] [name ...]", "Read a line from standard input and split it into fields."],
        readarray: ["readarray [-d delim] [-n count] [-O origin] [-s count] [-t] [array]", "Read lines from standard input into an indexed array."],
        readonly: ["readonly [-p] [name[=value] ...]", "Mark shell variables as unchangeable."],
        return: ["return [n]", "Return from a shell function."],
        set: ["set [-abefhkmnptuvxBCEHPT] [-o option-name] [--] [arg ...]", "Set or unset shell options and positional parameters."],
        shift: ["shift [n]", "Shift positional parameters."],
        shopt: ["shopt [-pqsu] [-o] [optname ...]", "Set and unset shell options."],
        source: ["source filename [arguments]", "Run commands from a file in the current shell."],
        suspend: ["suspend [-f]", "Suspend shell execution. [not available on this host]"],
        test: ["test [expr]", "Evaluate a conditional expression."],
        time: ["time [-p] pipeline", "Report time consumed by a pipeline."],
        times: ["times", "Display process times."],
        trap: ["trap [-lp] [[arg] signal_spec ...]", "Trap signals and other events."],
        true: ["true", "Return a successful result."],
        type: ["type [-afptP] name [name ...]", "Display information about command type."],
        typeset: ["typeset [-aAilnrux] [-p] name[=value] ...", "Set variable values and attributes."],
        ulimit: ["ulimit [-SHabcdefiklmnpqrstuvxPT] [limit]", "Show resource limits. Setting is not supported here."],
        umask: ["umask [-p] [-S] [mode]", "Show the file mode mask. Setting is not supported here."],
        unalias: ["unalias [-a] name [name ...]", "Remove each name from the list of defined aliases."],
        unset: ["unset [-f] [-v] [-n] [name ...]", "Unset values and attributes of shell variables and functions."],
        wait: ["wait [pid ...]", "Wait for job completion. [no background jobs on this host]"]
    }, // this shit felt like writing an essay, not some fucking code
    bashBuiltins: [":", ".", "[", "alias", "bg", "bind", "break", "builtin", "caller", "cd", "command", "compgen", "complete", "compopt", "continue", "declare", "dirs", "disown", "echo", "enable", "eval", "exec", "exit", "export", "false", "fc", "fg", "getopts", "hash", "help", "history", "jobs", "kill", "let", "local", "logout", "mapfile", "popd", "printf", "pushd", "pwd", "read", "readarray", "readonly", "return", "set", "shift", "shopt", "source", "suspend", "test", "times", "trap", "true", "type", "typeset", "ulimit", "umask", "unalias", "unset", "wait"],
    specialBuiltins: [":", ".", "break", "continue", "eval", "exec", "exit", "export", "readonly", "return", "set", "shift", "times", "trap", "unset"],
    internalUtils: ["sh", "bash", "seq", "expr", "sed", "sleep"],
    keywords: ["if", "then", "elif", "else", "fi", "case", "esac", "for", "select", "while", "until", "do", "done", "in", "function", "time", "{", "}", "!", "[[", "]]", "coproc"],
    builtinNames: [":", ".", "[", "alias", "bg", "bind", "break", "builtin", "caller", "cd", "command", "compgen", "complete", "continue", "declare", "dirs", "disown", "echo", "enable", "eval", "exec", "exit", "export", "false", "fc", "fg", "getopts", "hash", "help", "history", "jobs", "kill", "let", "local", "logout", "mapfile", "popd", "printf", "pushd", "pwd", "read", "readarray", "readonly", "return", "set", "shift", "shopt", "source", "suspend", "test", "times", "trap", "true", "type", "typeset", "ulimit", "umask", "unalias", "unset", "wait"],
    pipestatus: [0], funcStack: [], sourceStack: [], lineno: 1, hashMap: {}, _procOut: null, _procTmp: null,
    trapExit: null, trapErr: null, trapInt: null, trapDebug: null, trapReturn: null,
    inTrap: false, secs0: Date.now(), pid: 0, _optSub: 0, _optLast: "", _optGen: 0, _optLastGen: -1,
    get T() { return mainApp.terminal; },
    consumeStdin() {
        if (this.stdin === null) return null;
        let s = this.stdin.slice();
        if (this.stdin.noNl) s.noNl = true;
        if (this.stdin === this.loopIn) this.loopIn.length = 0;
        return s;
    },
    ifsJoin(arr) {
        let ifs = this.val("IFS", true);
        return arr.join(ifs.length ? ifs.charAt(0) : "");
    },
    splitIfsRaw(str) {
        let ifs = this.val("IFS", true);
        if (ifs === "") return { list: str === "" ? [] : [str], leadWs: false, trailWs: false };
        let escRx = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (/^\s+$/.test(ifs)) {
            let wsRe = new RegExp("[" + escRx(ifs) + "]");
            let leadWs = str.length > 0 && wsRe.test(str.charAt(0));
            let trailWs = str.length > 0 && wsRe.test(str.charAt(str.length - 1));
            let list = str.trim().split(new RegExp("[" + escRx(ifs) + "]+")).filter(Boolean);
            return { list: list, leadWs: leadWs, trailWs: trailWs };
        }
        let ws = ifs.replace(/\S/g, ""), nw = ifs.replace(/\s/g, "");
        let wsRe = ws ? new RegExp("^[" + escRx(ws) + "]+") : null;
        let wsEndRe = ws ? new RegExp("[" + escRx(ws) + "]+$") : null;
        let leadWs = !!(wsRe && wsRe.test(str));
        let trailWs = !!(wsEndRe && wsEndRe.test(str));
        let s0 = ws ? str.replace(new RegExp("^[" + escRx(ws) + "]+|[" + escRx(ws) + "]+$", "g"), "") : str;
        if (s0 === "") return { list: [], leadWs: leadWs, trailWs: trailWs };
        let wPat = ws ? "[" + escRx(ws) + "]*" : "";
        let sep = new RegExp(wPat + "[" + escRx(nw) + "]" + wPat + (ws ? "|[" + escRx(ws) + "]+" : ""));
        let parts = s0.split(sep);
        if (parts.length > 1 && parts[parts.length - 1] === "" && new RegExp("[" + escRx(nw) + "]$").test(s0)) {
            parts.pop(); trailWs = true;
        }
        return { list: parts, leadWs: leadWs, trailWs: trailWs };
    },
    sparseKeys(ar) {
        let ks = [];
        for (let k in ar) if (hasOwn(ar, k) && /^\d+$/.test(k)) ks.push(+k);
        ks.sort((a, b) => a - b);
        return ks;
    },
    arrMaxLen(ar) {
        let ks = this.sparseKeys(ar);
        return ks.length ? ks[ks.length - 1] + 1 : 0;
    },
    cloneArr(ar) {
        let r = [];
        for (let k in ar) if (hasOwn(ar, k)) r[k] = ar[k];
        return r;
    },
    hostType() {
        let a = String(winEnv("PROCESSOR_ARCHITECTURE") || "").toUpperCase();
        if (a === "AMD64" || a === "X64") return "x86_64";
        if (a === "ARM64") return "aarch64";
        if (a === "X86") return "i686";
        return "x86_64";
    },
    machType() { return this.hostType() + "-pc-win32"; },
    dirStack() { return [this.T.shellCwd()].concat((AppState.dirStack || []).slice().reverse()); },
    bashVersInfo() { return ["0", "2", "0", "1", "guuji", this.machType()]; },
    getAliases() { return this.sessionAliases !== null ? this.sessionAliases : AliasCfg.map; },
    isBuiltin(c) { return this.bashBuiltins.indexOf(c) >= 0 && !this.disabledBuiltins[c]; },
    setSpecialScalar(name, v) {
        if (name === "RANDOM") { this.randSeed = (parseInt(v, 10) || 0) & 0x7fffffff; delete this.vars.RANDOM; return true; }
        if (name === "SECONDS") { this.secs0 = Date.now() - (parseInt(v, 10) || 0) * 1000; delete this.vars.SECONDS; return true; }
        if (name === "BASH_ARGV0") { this.name = String(v); delete this.vars.BASH_ARGV0; return true; }
        if (name === "SHLVL") { this.shlvl = parseInt(v, 10) || 0; delete this.vars.SHLVL; return true; }
        return false;
    },
    deref(n) {
        let seen = {}, cur = n;
        while (hasOwn(this.refs, cur)) {
            if (seen[cur]) { this.T.err("[!] sh: " + cur + ": circular name reference"); return cur; }
            seen[cur] = true;
            cur = this.refs[cur];
        }
        return cur;
    },
    optFlags() {
        let f = "";
        if (this.optA) f += "a";
        if (this.optE) f += "e";
        if (this.optF) f += "f";
        if (this.optHash) f += "h";
        if (this.optK) f += "k";
        if (this.optN) f += "n";
        if (this.optP) f += "P";
        if (this.optT) f += "t";
        if (this.optU) f += "u";
        if (this.optV) f += "v";
        if (this.optX) f += "x";
        return f + (this.opts2.nobrace ? "" : "B") + (this.opts2.errtrace ? "E" : "") + (this.opts2.functrace ? "T" : "") + (this.optC ? "C" : "") + (this.opts2.nohist ? "" : "H");
    },
    val(n, soft) {
        n = this.deref(n);
        let rm = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(n);
        if (rm) {
            if (rm[2] === "@" || rm[2] === "*") {
                let sp = this.expandSpread(rm[1] + "[@]") || [];
                return rm[2] === "*" ? this.ifsJoin(sp) : sp.join(" ");
            }
            return this.getElem(rm[1], rm[2], false, soft);
        }
        if (n === "-") return this.optFlags();
        if (n === "!") return "";
        if (n === "_") return this.lastArg;
        if (n === "BASH_LINENO") return this.callLines.length ? String(this.callLines[0]) : "0";
        if (n === "?") return String(this.rc);
        if (n === "#") return String(this.args.length);
        if (n === "@") return this.args.join(" ");
        if (n === "*") return this.ifsJoin(this.args);
        if (n === "$") return String(this.pid || (this.pid = 1000 + Math.floor(Math.random() * 60000)));
        if (/^\d+$/.test(n)) {
            if (n === "0") return this.name;
            let idx = +n - 1;
            if (idx >= this.args.length && this.optU && !soft) throw new Error("$" + n + ": unbound variable");
            return this.args[idx] === undefined ? "" : String(this.args[idx]);
        }
        if (n === "PWD") return this.T.shellCwd();
        if (n === "OLDPWD") return AppState.shellPrev || "";
        if (n === "UID" || n === "EUID") return Root.on ? "0" : "1000";
        if (n === "USER") return Root.on ? "root" : "guest";
        if (n === "HOSTNAME") return winEnv("COMPUTERNAME") || "localhost";
        if (n === "HOSTTYPE") return this.hostType();
        if (n === "OSTYPE") return "win32";
        if (n === "MACHTYPE") return this.machType();
        if (n === "SHLVL") return String(this.shlvl);
        if (n === "EPOCHSECONDS") return String(Math.floor(Date.now() / 1000));
        if (n === "EPOCHREALTIME") return (Date.now() / 1000).toFixed(6);
        if (n === "RANDOM") {
            this.randSeed = (Math.imul(this.randSeed, 1103515245) + 12345) & 0x7fffffff;
            return String((this.randSeed >> 16) & 32767);
        }
		if (n === "SRANDOM") {
            if (typeof crypto !== "undefined" && crypto && typeof crypto.getRandomValues === "function") {
                let buf = new Uint32Array(1);
                crypto.getRandomValues(buf);
                return String(buf[0]);
            }
            this._srand = ((this._srand || ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0)) + 0x9e3779b9) >>> 0;
            let z = this._srand;
            z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
            z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
            return String((z ^ (z >>> 16)) >>> 0);
        }
        if (n === "SECONDS") return String(Math.floor((Date.now() - this.secs0) / 1000));
        if (n === "BASH_VERSION") return "1.0.0-fake-bash-guuji";
        if (n === "BASH_VERSINFO") return this.bashVersInfo()[0];
        if (n === "DIRSTACK") return this.T.shellCwd();
        if (n === "PPID") return "1";
        if (n === "BASHPID") return String((this.pid || (this.pid = 1000 + Math.floor(Math.random() * 60000))) + this.inSub);
        if (n === "BASH_SUBSHELL") return String(this.inSub);
        if (n === "BASH_COMMAND") return this.bashCmd;
        if (n === "BASH_EXECUTION_STRING") return this.execStr;
        if (n === "BASH_ARGV0") return this.name;
        if (n === "SHELLOPTS") return this.shellOpts();
        if (n === "BASHOPTS") return this.bashOpts();
        if (n === "LINENO") return String(this.lineno || 1);
        if (n === "FUNCNAME") return this.funcStack.length ? this.funcStack[0] : "";
        if (n === "BASH_SOURCE") return this.sourceStack.length ? this.sourceStack[0] : this.name;
        if (n === "IFS") return hasOwn(this.vars, "IFS") ? this.vars.IFS : " \t\n";
        if (n === "PIPESTATUS") return String(this.pipestatus[0] || 0);
		if (this.localUnset && hasOwn(this.localUnset, n)) {
            if (this.optU && !soft) throw new Error(n + ": unbound variable");
            return "";
        }
        if (hasOwn(this.vars, n)) return this.vars[n];
        if (hasOwn(this.arrays, n)) return hasOwn(this.arrays[n], 0) ? String(this.arrays[n][0]) : "";
        let v = F2kEnv.get(n);
        if (v === null && this.optU && !soft) throw new Error(n + ": unbound variable");
        return v === null ? "" : v;
    },
    arith(e) {
        this._arithErr = false;
        this._arithDepth = (this._arithDepth || 0) + 1;
        if (this._arithDepth > 64) { this._arithDepth--; this._arithErr = true; return "0"; }
        try {
        let s = this.expand(String(e), false), i = 0, self = this, skip = 0;
        if (s.length > 16384) { this._arithErr = true; return "0"; }
        const hasBI = typeof BigInt === "function";
        const I = n => hasBI ? BigInt(n) : Math.trunc(n);
        const mask = v => hasBI ? BigInt.asIntN(64, v) : Math.trunc(v);
        const ZERO = I(0), ONE = I(1);
        const ws = () => { while (i < s.length && /\s/.test(s.charAt(i))) i++; };
        const parseBase = (baseStr, digStr) => {
            let base = parseInt(baseStr, 10);
            if (base < 2 || base > 64) throw 0;
            let acc = ZERO, bI = I(base);
            for (let k = 0; k < digStr.length; k++) {
                let ch = digStr.charAt(k), cc = ch.charCodeAt(0), d = -1;
                if (cc >= 48 && cc <= 57) d = cc - 48;
                else if (cc >= 97 && cc <= 122) d = cc - 87;
                else if (cc >= 65 && cc <= 90) d = base <= 36 ? cc - 55 : cc - 29;
                else if (ch === "@") d = 62;
                else if (ch === "_") d = 63;
                if (d < 0 || d >= base) throw 0;
                acc = mask(acc * bI + I(d));
            }
            return acc;
        };
        const evalStrVal = (sv) => {
            sv = String(sv || "").trim();
            if (sv === "") return ZERO;
            let v = self.arith(sv);
            if (self._arithErr) throw 0;
            return hasBI ? BigInt(v) : Number(v);
        };
        const getv = ref => {
            let sv = "";
            if (typeof ref === "object" && ref.idx !== undefined) {
                if (hasOwn(self.assoc, ref.n)) {
                    let key = self.expand(ref.idx, false).replace(/^["']|["']$/g, "");
                    sv = hasOwn(self.assoc[ref.n], key) ? String(self.assoc[ref.n][key]) : "";
                } else {
                    let ar = self.arrays[self.deref(ref.n)] || [], k = parseInt(self.arith(ref.idx), 10);
                    if (self._arithErr) throw 0;
                    if (k < 0) k += self.arrMaxLen(ar);
                    sv = (k >= 0 && hasOwn(ar, k)) ? String(ar[k]) : "";
                }
            } else {
                sv = String(self.val(typeof ref === "object" ? ref.n : ref, true));
            }
            return evalStrVal(sv);
        };
        const setv = (ref, v) => {
            v = mask(v);
            if (skip) return v;
            let name = self.deref(typeof ref === "object" ? ref.n : ref);
            if (self.ro[name]) { self.T.err("[!] sh: " + name + ": readonly variable"); return getv(ref); }
            if (typeof ref === "object" && ref.idx !== undefined) {
                if (hasOwn(self.assoc, name)) {
                    let key = self.expand(ref.idx, false).replace(/^["']|["']$/g, "");
                    self.assoc[name][key] = String(v);
                } else {
                    let ar = self.arrays[name] || (self.arrays[name] = []), k = parseInt(self.arith(ref.idx), 10);
                    if (self._arithErr) throw 0;
                    if (k < 0) k += self.arrMaxLen(ar);
                    if (isNaN(k) || k < 0 || k > 2147483647) throw 0;
                    ar[k] = String(v);
                }
                return v;
            }
            if (!self.setSpecialScalar(name, String(v))) self.vars[name] = String(v);
            return v;
        };
        const rv = x => (typeof x === "object" ? getv(x) : x);
        const calc = (o, a, b) => {
            switch (o) {
                case "**": if (b < ZERO) throw 0; return mask(hasBI ? (a ** b) : Math.pow(a, b));
                case "*": return mask(a * b);
                case "/": if (b === ZERO) { if (skip) return ZERO; throw 0; } return hasBI ? mask(a / b) : Math.trunc(a / b);
                case "%": if (b === ZERO) { if (skip) return ZERO; throw 0; } return mask(a % b);
                case "+": return mask(a + b);
                case "-": return mask(a - b);
                case "<<": return mask(a << b);
                case ">>": return mask(a >> b);
                case "<": return a < b ? ONE : ZERO;
                case "<=": return a <= b ? ONE : ZERO;
                case ">": return a > b ? ONE : ZERO;
                case ">=": return a >= b ? ONE : ZERO;
                case "==": return a === b ? ONE : ZERO;
                case "!=": return a !== b ? ONE : ZERO;
                case "&": return mask(a & b);
                case "^": return mask(a ^ b);
                case "|": return mask(a | b);
                case "&&": return (a !== ZERO && b !== ZERO) ? ONE : ZERO;
                case "||": return (a !== ZERO || b !== ZERO) ? ONE : ZERO;
            }
            return ZERO;
        };
        let comma, assign;
        const primary = () => {
            ws();
            let c = s.charAt(i), m;
            if (c === "(") { i++; let v = rv(comma()); ws(); if (s.charAt(i) !== ")") throw 0; i++; return v; }
            if ((m = /^0[xX][0-9a-fA-F]+/.exec(s.slice(i)))) { i += m[0].length; return mask(hasBI ? BigInt(m[0]) : parseInt(m[0], 16)); }
            if ((m = /^(\d{1,2})#([0-9a-zA-Z@_]+)/.exec(s.slice(i)))) { i += m[0].length; return parseBase(m[1], m[2]); }
            if ((m = /^0\d+/.exec(s.slice(i)))) { if (!/^0[0-7]+$/.test(m[0])) throw 0; i += m[0].length; return mask(hasBI ? BigInt("0o" + m[0].slice(1)) : parseInt(m[0], 8)); }
            if ((m = /^\d+/.exec(s.slice(i)))) { i += m[0].length; return mask(hasBI ? BigInt(m[0]) : parseInt(m[0], 10)); }
            if ((m = /^[A-Za-z_]\w*/.exec(s.slice(i)))) {
                i += m[0].length;
                if (s.charAt(i) === "[") {
                    let bd = 1, j = i + 1;
                    while (j < s.length && bd > 0) { if (s.charAt(j) === "[") bd++; else if (s.charAt(j) === "]") bd--; j++; }
                    if (bd !== 0) throw 0;
                    let idxStr = s.slice(i + 1, j - 1);
                    i = j;
                    return { n: m[0], idx: idxStr };
                }
                return { n: m[0] };
            }
            throw 0;
        };
        const post = () => {
            let p = primary();
            ws();
            let t = s.substr(i, 2);
            if (typeof p === "object" && (t === "++" || t === "--")) { i += 2; let old = getv(p); setv(p, old + (t === "++" ? ONE : -ONE)); return old; }
            return p;
        };
        const unary = () => {
            ws();
            let t = s.substr(i, 2), c = s.charAt(i);
            if (t === "++" || t === "--") { i += 2; let x = unary(); if (typeof x !== "object") throw 0; return setv(x, getv(x) + (t === "++" ? ONE : -ONE)); }
            if (c === "!") { i++; return rv(unary()) !== ZERO ? ZERO : ONE; }
            if (c === "~") { i++; return mask(~rv(unary())); }
            if (c === "-") { i++; return mask(-rv(unary())); }
            if (c === "+") { i++; return rv(unary()); }
            return post();
        };
        const pw = () => {
            let l = unary();
            ws();
            if (s.substr(i, 2) === "**" && s.charAt(i + 2) !== "=") {
                i += 2;
                return calc("**", rv(l), rv(pw()));
            }
            return l;
        };
        const bin = (next, defs) => () => {
            let l = next();
            for (;;) {
                ws();
                let hit = null;
                for (let q = 0; q < defs.length && !hit; q++) {
                    let t = defs[q][0];
                    if (s.substr(i, t.length) !== t) continue;
                    let nx = s.charAt(i + t.length);
                    if (nx !== "" && defs[q][1].indexOf(nx) >= 0) continue;
                    hit = t;
                }
                if (!hit) return l;
                i += hit.length;
                if (hit === "&&" || hit === "||") {
                    let lv = rv(l);
                    if ((hit === "&&" && lv === ZERO) || (hit === "||" && lv !== ZERO)) { skip++; try { rv(next()); } finally { skip--; } l = lv !== ZERO ? ONE : ZERO; }
                    else l = rv(next()) !== ZERO ? ONE : ZERO;
                } else l = calc(hit, rv(l), rv(next()));
            }
        };
        const mul = bin(pw, [["*", "*="], ["/", "="], ["%", "="]]);
        const add = bin(mul, [["+", "="], ["-", "="]]);
        const shift = bin(add, [["<<", "="], [">>", "="]]);
        const rel = bin(shift, [["<=", ""], [">=", ""], ["<", "<"], [">", ">"]]);
        const eq = bin(rel, [["==", ""], ["!=", ""]]);
        const band = bin(eq, [["&", "&="]]);
        const bxor = bin(band, [["^", "="]]);
        const bor = bin(bxor, [["|", "|="]]);
        const land = bin(bor, [["&&", ""]]);
        const lor = bin(land, [["||", ""]]);
        const ternary = () => {
            let c = lor();
            ws();
            if (s.charAt(i) === "?") {
                let cond = rv(c) !== ZERO;
                i++;
                let a;
                if (!cond) { skip++; try { a = rv(assign()); } finally { skip--; } } else a = rv(assign());
                ws();
                if (s.charAt(i) !== ":") throw 0;
                i++;
                let b;
                if (cond) { skip++; try { b = rv(assign()); } finally { skip--; } } else b = rv(assign());
                return cond ? a : b;
            }
            return c;
        };
        assign = () => {
            let l = ternary();
            ws();
            let m = /^(\*\*=|<<=|>>=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|=(?!=))/.exec(s.slice(i));
            if (m && typeof l === "object") {
                i += m[0].length;
                let r = rv(assign()), v = m[0] === "=" ? r : calc(m[0].slice(0, -1), getv(l), r);
                return setv(l, v);
            }
            return l;
        };
        comma = () => {
            let v = assign();
            for (;;) { ws(); if (s.charAt(i) === ",") { i++; v = assign(); } else return v; }
        };
        try {
            ws();
            if (i >= s.length) return "0";
            let r = rv(comma());
            ws();
            if (i !== s.length) { this._arithErr = true; return "0"; }
            return String(mask(r));
        } catch (x) { ErrLog.note("Shell.arith:13034", x); this._arithErr = true; return "0"; }
        } finally { this._arithDepth--; }
    },
    subSnap() {
        let cpA = o => { let r = {}; Object.keys(o).forEach(k => { r[k] = this.cloneArr(o[k]); }); return r; };
        let cpO = o => { let r = {}; Object.keys(o).forEach(k => { r[k] = Object.assign({}, o[k]); }); return r; };
        return {
            vars: Object.assign({}, this.vars), arrays: cpA(this.arrays), assoc: cpO(this.assoc),
            ro: Object.assign({}, this.ro), attrs: cpO(this.attrs), exports: Object.assign({}, this.exports), funcs: Object.assign({}, this.funcs), funcMeta: cpO(this.funcMeta), shopt: Object.assign({}, this.shopt),
            optE: this.optE, optU: this.optU, optX: this.optX, optPf: this.optPf, opts2: Object.assign({}, this.opts2),
            optF: this.optF, optC: this.optC, optN: this.optN, optHash: this.optHash, optHistory: this.optHistory, optComments: this.optComments, optT: this.optT, optK: this.optK, optP: this.optP,
            cond: this.cond, optA: this.optA, optV: this.optV, refs: Object.assign({}, this.refs),
            disabledBuiltins: Object.assign({}, this.disabledBuiltins), hashMap: cpO(this.hashMap), compSpecs: cpO(this.compSpecs),
            sessionAliases: this.sessionAliases !== null ? Object.assign({}, this.sessionAliases) : null,
            args: this.args.slice(), name: this.name, randSeed: this.randSeed, secs0: this.secs0, lastArg: this.lastArg, shlvl: this.shlvl,
            funcStack: this.funcStack.slice(), sourceStack: this.sourceStack.slice(), callLines: this.callLines.slice(), argFrames: this.argFrames.map(x => x.slice()),
            _optSub: this._optSub, _optLast: this._optLast, _optGen: this._optGen, _optLastGen: this._optLastGen,
            trapExit: this.trapExit, trapErr: this.trapErr, trapInt: this.trapInt, trapDebug: this.trapDebug, trapReturn: this.trapReturn, sigTraps: Object.assign({}, this.sigTraps), subTraps: this.subTraps ? Object.assign({}, this.subTraps) : null,
            cwd: AppState.shellCwd, prevCwd: AppState.shellPrev, dirStack: (AppState.dirStack || []).slice(), inSub: this.inSub, fds: Object.assign({}, this.fds)
        };
    },
    subRestore(sv) {
        if (sv.skip) return;
        this.vars = sv.vars; this.arrays = sv.arrays; this.assoc = sv.assoc;
        this.ro = sv.ro; this.attrs = sv.attrs; this.exports = sv.exports; this.funcs = sv.funcs; this.funcMeta = sv.funcMeta; this.shopt = sv.shopt;
        this.optE = sv.optE; this.optU = sv.optU; this.optX = sv.optX; this.optPf = sv.optPf; this.opts2 = sv.opts2;
        this.optA = sv.optA; this.optV = sv.optV; this.refs = sv.refs; this.optF = sv.optF; this.optC = sv.optC; this.optN = sv.optN;
        this.optHash = sv.optHash; this.optHistory = sv.optHistory; this.optComments = sv.optComments; this.optT = sv.optT; this.optK = sv.optK; this.optP = sv.optP;
        this.disabledBuiltins = sv.disabledBuiltins; this.hashMap = sv.hashMap; this.compSpecs = sv.compSpecs; this.sessionAliases = sv.sessionAliases;
        this.args = sv.args; this.name = sv.name; this.randSeed = sv.randSeed; this.secs0 = sv.secs0; this.lastArg = sv.lastArg; this.shlvl = sv.shlvl;
        this.funcStack = sv.funcStack; this.sourceStack = sv.sourceStack; this.callLines = sv.callLines; this.argFrames = sv.argFrames;
        this.cond = sv.cond;
        this._optSub = sv._optSub; this._optLast = sv._optLast; this._optGen = sv._optGen; this._optLastGen = sv._optLastGen;
        this.trapExit = sv.trapExit; this.trapErr = sv.trapErr; this.trapInt = sv.trapInt; this.sigTraps = sv.sigTraps;
        this.trapDebug = sv.trapDebug; this.trapReturn = sv.trapReturn; this.subTraps = sv.subTraps;
        AppState.shellCwd = sv.cwd; AppState.shellPrev = sv.prevCwd; AppState.dirStack = sv.dirStack; this.inSub = sv.inSub; this.fds = sv.fds;
    },
    snapSession() {
        return Object.assign(this.subSnap(), {
            rc: this.rc, cmdNum: this.cmdNum, pid: this.pid,
            pipestatus: this.pipestatus.slice(), lineno: this.lineno,
            bashCmd: this.bashCmd, execStr: this.execStr,
            lsFolder: !!AppState.lsFolder
        });
    },
    restoreSession(sv) {
        this.subRestore(sv);
        this.rc = sv.rc || 0;
        this.cmdNum = sv.cmdNum || 1;
        this.pid = sv.pid || 0;
        this.pipestatus = Array.isArray(sv.pipestatus) ? sv.pipestatus.slice() : [0];
        this.lineno = sv.lineno || 1;
        this.bashCmd = sv.bashCmd || "";
        this.execStr = sv.execStr || "";
        AppState.lsFolder = !!sv.lsFolder;
    },
    freshSessionSnap() {
        return {
            vars: {}, arrays: {}, assoc: {}, ro: {}, attrs: {}, exports: {}, funcs: {}, funcMeta: {},
            shopt: { array_expand_once: false, assoc_expand_once: false, autocd: false, bash_source_fullpath: false, cdable_vars: false, cdspell: false, compat31: false, compat32: false, compat40: false, compat41: false, compat42: false, compat43: false, compat44: false, dirspell: false, dotglob: false, execfail: false, expand_aliases: true, extdebug: false, extglob: false, extquote: true, failglob: false, globasciiranges: true, globskipdots: true, globstar: false, histappend: false, inherit_errexit: false, interactive_comments: true, lastpipe: false, localvar_inherit: false, localvar_unset: false, no_empty_cmd_completion: false, nocaseglob: false, nocasematch: false, nullglob: false, patsub_replacement: true, promptvars: true, shift_verbose: false, sourcepath: true, varredir_close: false, xpg_echo: false },
            optE: false, optU: false, optX: false, optPf: false, opts2: {},
            optF: false, optC: false, optN: false, optHash: true, optHistory: true, optComments: true, optT: false, optK: false, optP: false,
            cond: 0, optA: false, optV: false, refs: {},
            disabledBuiltins: {}, hashMap: {}, compSpecs: {}, sessionAliases: null,
            args: [], name: "sh", randSeed: (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) & 0x7fffffff,
            secs0: Date.now(), lastArg: "sh", shlvl: 1,
            funcStack: [], sourceStack: [], callLines: [], argFrames: [],
            _optSub: 0, _optLast: "", _optGen: 0, _optLastGen: -1,
            trapExit: null, trapErr: null, trapInt: null, trapDebug: null, trapReturn: null, sigTraps: {},
            cwd: "", prevCwd: "", dirStack: [], inSub: 0, fds: {},
            rc: 0, cmdNum: 1, pid: 0, pipestatus: [0], lineno: 1, bashCmd: "", execStr: "", lsFolder: false
        };
    },
    sub(c, quoted) {
        let fm = /^\s*<\s*((?:"[^"]*"|'[^']*'|\S)+)\s*$/.exec(c);
        if (fm) {
            let tks = this.lex(fm[1]), tgt = tks.length && tks[0].w !== undefined ? tks[0].w : "";
            let lines = tgt ? this.fileLines(tgt) : null;
            this._subRan = true;
            this.rc = lines ? 0 : 1;
            return lines ? lines.join(quoted ? "\n" : " ") : "";
        }
        let prev = this.cap, sv = this.subSnap(), held = [], pe = this.errSink, mark = this.execSinks.length;
        if (!this.shopt.inherit_errexit) this.optE = false;
        this.inSub++;
        this.cap = held;
        this.subTraps = Object.assign({}, this.subTraps || {});
        if (this.trapExit !== null) this.subTraps[0] = this.trapExit;
        if (this.trapErr !== null) this.subTraps.ERR = this.trapErr;
        if (this.trapDebug !== null) this.subTraps.DEBUG = this.trapDebug;
        if (this.trapReturn !== null) this.subTraps.RETURN = this.trapReturn;
        this.trapExit = null;
        if (!this.opts2.errtrace) this.trapErr = null;
        if (!this.opts2.functrace) { this.trapDebug = null; this.trapReturn = null; }
        let out;
        try {
            this.run(c, this.name, this.args, false);
            if (this.trapExit) { let te = this.trapExit, rc0 = this.rc; this.trapExit = null; this.run(te, this.name, this.args, false); this.rc = rc0; }
        } finally { this.closeExecSinks(mark); out = held.map(entryText); this.cap = prev; this.errSink = pe; this.subRestore(sv); this._subRan = true; }
        while (out.length && out[out.length - 1] === "") out.pop();
        return out.join("\n");
    },
	noforkSub(c, replyMode, quoted) {
        if (replyMode) {
            delete this.vars.REPLY;
            this.run(c, this.name, this.args, false, true);
            return this.val("REPLY", true);
        }
        let prev = this.cap, held = [];
        this.cap = held;
        let out;
        try {
            this.run(c, this.name, this.args, false, true);
        } finally {
            out = held.map(entryText);
            this.cap = prev;
            this._subRan = true;
        }
        while (out.length && out[out.length - 1] === "") out.pop();
        return out.join("\n");
    },
    findBraceEnd(s, start) {
        let bd = 1, q = "";
        for (let k = start; k < s.length; k++) {
            let ch = s.charAt(k);
            if (q) {
                if (q === '"' && ch === "\\" && k + 1 < s.length) { k++; continue; }
                if (ch === q) q = "";
                continue;
            }
            if (ch === "\\" && k + 1 < s.length) { k++; continue; }
            if (ch === "'" || ch === '"') { q = ch; continue; }
            if (ch === "{") bd++;
            else if (ch === "}" && --bd === 0) return k;
        }
        return -1;
    },
    expand(s, quoted) {
        s = String(s);
        let out = "", i = 0, n = s.length;
        while (i < n) {
            let c = s.charAt(i);
            if (c === "`") {
                let j = i + 1, inner = "";
                while (j < n && s.charAt(j) !== "`") {
                    if (s.charAt(j) === "\\" && j + 1 < n) {
                        let nx = s.charAt(j + 1);
                        if (nx === "`" || nx === "\\" || nx === "$" || (quoted && nx === '"')) { inner += nx; j += 2; continue; }
                    }
                    inner += s.charAt(j++);
                }
                if (j < n) { out += this.sub(inner, quoted); i = j + 1; continue; }
            }
            if (c !== "$") { out += c; i++; continue; }
            if (s.charAt(i + 1) === "'" && (!quoted || this.shopt.extquote)) {
                let j = i + 2;
                while (j < n && s.charAt(j) !== "'") { if (s.charAt(j) === "\\" && j + 1 < n) j += 2; else j++; }
                if (j < n) { out += this.ansiC(s.slice(i + 2, j), true); i = j + 1; continue; }
            }
            if (s.charAt(i + 1) === "(") {
                let e = this.close(s, i + 1);
                if (s.charAt(e - 1) === ")") {
                    if (s.charAt(i + 2) === "(" && s.charAt(e - 2) === ")" && e - i >= 5) {
                        if (this.close(s, i + 2) === e - 1) {
                            let av = this.arith(s.slice(i + 3, e - 2));
                            if (this._arithErr) throw new Error("arithmetic syntax error");
                            out += av;
                        } else {
                            let av = this.arith(s.slice(i + 3, e - 2));
                            out += this._arithErr ? this.sub(s.slice(i + 2, e - 1), quoted) : av;
                        }
                    } else out += this.sub(s.slice(i + 2, e - 1), quoted);
                    i = e; continue;
                }
            }
            if (s.charAt(i + 1) === "{") {
                let end = this.findBraceEnd(s, i + 2);
                if (end > i + 2) {
					let body = s.slice(i + 2, end);
                    if (/^(?:[ \t\n]|(?:\||\(|\{))/.test(body)) {
                        let isReply = body.charAt(0) === "|";
                        out += this.noforkSub(isReply ? body.slice(1) : body, isReply, quoted);
                        i = end + 1; continue;
                    }
                    let r = this.paramExp(s.slice(i + 2, end), quoted);
                    if (r !== null) { out += r; i = end + 1; continue; }
                }
            }
            let m = /^(?:\{(\w+)\}|(\d|[?#@*$\-!]|[A-Za-z_]\w*))/.exec(s.slice(i + 1));
            if (m) { out += this.val(m[1] !== undefined ? m[1] : m[2]); i += 1 + m[0].length; continue; }
            out += c; i++;
        }
        return out;
    },
    close(s, j) {
        let d = 0, q = "", cs = [];
        for (; j < s.length; j++) {
            let c = s.charAt(j);
            if (q) { if (q === '"' && c === "\\" && j + 1 < s.length) { j++; continue; } if (c === q) q = ""; continue; }
            if (c === "\\" && j + 1 < s.length) { j++; continue; }
            if (c === "'" || c === '"') { q = c; continue; }
            if (c === "#" && (j === 0 || /[\s;|&(]/.test(s.charAt(j - 1)))) { while (j < s.length && s.charAt(j) !== "\n") j++; continue; }
            let top = cs.length ? cs[cs.length - 1] : null;
            if (top && top.d === d && top.st === "pat" && c === "(") { top.patParen = (top.patParen || 0) + 1; continue; }
            if (top && top.d === d && top.st === "pat" && c === ")") {
                if (top.patParen > 0) top.patParen--;
                top.st = "body";
                continue;
            }
            if (top && top.d === d && top.st === "body" && s.substr(j, 2) === ";;") {
                top.st = "pat";
                j += s.charAt(j + 2) === "&" ? 2 : 1;
                continue;
            }
            if (top && top.d === d && top.st === "body" && s.substr(j, 2) === ";&") {
                top.st = "pat";
                j += 1;
                continue;
            }
            if (c === "(") d++;
            else if (c === ")" && --d === 0) return j + 1;
            else if (/[A-Za-z_]/.test(c) && (j === 0 || /[\s;|&(]/.test(s.charAt(j - 1)))) {
                let wm = /^[A-Za-z_]\w*/.exec(s.slice(j));
                if (wm) {
                    let w = wm[0], nxt = s.charAt(j + w.length);
                    if (nxt === "" || /[\s;|&)]/.test(nxt)) {
                        if (w === "case") cs.push({ d: d, st: "need_in", patParen: 0 });
                        else if (w === "in" && top && top.d === d && top.st === "need_in") top.st = "pat";
                        else if (w === "esac" && top && top.d === d) cs.pop();
                    }
                    j += w.length - 1;
                }
            }
        }
        return s.length;
    },
    split(s, seps) {
        let out = [], cur = "", q = "", i = 0, prev = "", ln = 1, startLn = 1;
        while (i < s.length) {
            let c = s.charAt(i);
            if (q) {
                if (q === '"' && c === "\\" && i + 1 < s.length) { if (s.charAt(i + 1) === "\n") ln++; cur += c + s.charAt(i + 1); i += 2; continue; }
                if (q === '"' && c === "$" && s.charAt(i + 1) === "(") { let e = this.close(s, i + 1); cur += s.slice(i, e); i = e; continue; }
                if (c === "\n") ln++;
                cur += c; if (c === q) q = ""; i++; continue;
            }
            if (c === "\\" && s.charAt(i + 1) === "\n") { ln++; i += 2; continue; }
            if (c === "\\" && i + 1 < s.length) { cur += c + s.charAt(i + 1); i += 2; continue; }
            if (c === "`" || (c === "$" && s.charAt(i + 1) === "'")) {
                let end = c === "`" ? "`" : "'", k = i + (c === "`" ? 1 : 2);
                while (k < s.length && s.charAt(k) !== end) k += s.charAt(k) === "\\" ? 2 : 1;
                if (k >= s.length) throw new Error("syntax error: unexpected EOF while looking for matching `" + end + "'");
                cur += s.slice(i, k + 1); i = k + 1; continue;
            }
            if (c === "$" && s.charAt(i + 1) === "{") {
                let be = this.findBraceEnd(s, i + 2);
                if (be > 0) { cur += s.slice(i, be + 1); i = be + 1; continue; }
                if (s.indexOf("}", i + 2) < 0) throw new Error("syntax error: unexpected EOF while looking for matching `}'");
            }
            if (c === "'" || c === '"') { q = c; cur += c; i++; continue; }
            if (c === "[" && s.charAt(i + 1) === "[" && (i === 0 || /[\s;|&(]/.test(s.charAt(i - 1)))) {
                let end = -1, qb = "", br = 0;
                for (let k = i + 2; k < s.length; k++) {
                    let ch = s.charAt(k);
                    if (qb) { if (qb === '"' && ch === "\\") { k++; continue; } if (ch === qb) qb = ""; continue; }
                    if (ch === "\\" && k + 1 < s.length) { k++; continue; }
                    if (ch === "'" || ch === '"') { qb = ch; continue; }
                    if (ch === "[") { br++; continue; }
                    if (ch === "]") {
                        if (br > 0) { br--; continue; }
                        if (s.charAt(k + 1) === "]") { end = k; break; }
                    }
                }
                if (end > i) { cur += s.slice(i, end + 2); i = end + 2; continue; }
            }
            if (c === "(" && s.charAt(i + 1) === "(" && (i === 0 || /[\s;|&(]/.test(s.charAt(i - 1)))) {
                let e2 = this.close(s, i);
                if (e2 > i + 3 && s.charAt(e2 - 1) === ")" && s.charAt(e2 - 2) === ")") { cur += s.slice(i, e2); i = e2; continue; }
            }
            if (c === "$" && s.charAt(i + 1) === "(") {
                let e = this.close(s, i + 1);
                if (e >= s.length && s.charAt(e - 1) !== ")") throw new Error("syntax error: unexpected EOF while looking for matching `)'");
                cur += s.slice(i, e); i = e; continue;
            }
			if ((c === "<" || c === ">") && s.charAt(i + 1) === "(") { let e = this.close(s, i + 1); cur += s.slice(i, e); i = e; continue; }
            if (c === "&" && seps.indexOf("\n") >= 0 && !(i > 0 && "&|><;".indexOf(s.charAt(i - 1)) >= 0) && /^(?:$|[\s;)#])/.test(s.slice(i + 1))) {
                throw new Error("syntax error: background jobs (&) are not supported here (quote the & to use it as text)");
            }
            if (this.shopt.extglob && "@?*+!".indexOf(c) >= 0 && s.charAt(i + 1) === "(") { let e = this.close(s, i + 1); cur += s.slice(i, e); i = e; continue; }
            if (c === "#" && (this.depth > 0 || this.optComments) && (cur === "" || /\s/.test(cur.charAt(cur.length - 1))) && !(/^\s*colou?rs?\b/i.test(cur) && /^[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[\s;|&]|$)/.test(s.slice(i + 1)))) { while (i < s.length && s.charAt(i) !== "\n") i++; continue; }
            let sep = seps.filter(x => s.substr(i, x.length) === x).sort((a, b) => b.length - a.length)[0];
            if (sep === "|" && i > 0 && s.charAt(i - 1) === ">") sep = null;
            if (sep === "|" && s.charAt(i + 1) === "&") {
                out.push({ op: prev, t: cur + " 2>&1", ln: startLn });
                prev = sep; cur = ""; i += 2; startLn = ln;
                continue;
            }
            if (sep) {
                if (sep === "\n") ln++;
                out.push({ op: prev, t: cur, ln: startLn });
                prev = sep; cur = ""; i += sep.length; startLn = ln;
                continue;
            }
            cur += c; i++;
        }
        if (q) throw new Error("syntax error: unexpected EOF while looking for matching `" + q + "'");
        out.push({ op: prev, t: cur, ln: startLn });
        return out;
    },
    joinLines(parts) {
        let lines = [], hold = null, prevT = "";
        const near = tok => new Error("syntax error near unexpected token `" + tok + "'");
        for (let k = 0; k < parts.length; k++) {
            let x = parts[k], op = x.op, t = x.t.trim(), ln = x.ln;
            if (op === ";" && !prevT) throw near(";");
            prevT = t;
            if (hold) {
                if (op && op !== "\n") throw near(op);
                if (!t) continue;
                t = hold.t + " " + t; op = hold.op; ln = hold.ln; hold = null;
            }
            let chain = this.split(t, ["||", "&&", "|"]);
            if (chain.length > 1) {
                for (let j = 0; j < chain.length - 1; j++) if (!chain[j].t.trim()) throw near(chain[j + 1].op);
                if (!chain[chain.length - 1].t.trim()) { hold = { t: t, op: op, ln: ln }; continue; }
            }
            if (op === ";;" || op === ";&" || op === ";;&") lines.push({ t: op, ln: ln });
            lines.push({ t: t, ln: ln });
        }
        if (hold) throw new Error("syntax error: unexpected end of file");
        return lines;
    },
    ansiC(s, dollar) {
        let rx = dollar ? /\\([\\'"?abeEfnrtv]|[0-7]{1,3}|x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|U[0-9a-fA-F]{1,8}|c[\s\S])/g
            : /\\([\\'"abefnrtv]|0[0-7]{0,3}|x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|U[0-9a-fA-F]{1,8})/g;
        return String(s).replace(rx, (m, g) => {
            if (g === "n") return "\n"; if (g === "t") return "\t"; if (g === "r") return "\r";
            if (g === "a") return "\x07"; if (g === "b") return "\b"; if (g === "e" || g === "E") return "\x1b";
            if (g === "f") return "\f"; if (g === "v") return "\v";
            if (g === "\\" || g === "'" || g === '"' || g === "?") return g;
            if (g.charAt(0) === "x" || g.charAt(0) === "u") return String.fromCharCode(parseInt(g.slice(1), 16));
            if (g.charAt(0) === "U") {
                let cp = parseInt(g.slice(1), 16);
                if (cp > 0x10FFFF) return m;
                if (cp < 0x10000) return String.fromCharCode(cp);
                cp -= 0x10000;
                return String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 0x3FF));
            }
            if (g.charAt(0) === "c" && g.length === 2) return String.fromCharCode(g.charAt(1).toUpperCase().charCodeAt(0) & 31);
            return String.fromCharCode(parseInt(g, 8));
        });
    },
    expandBracesRaw(s) {
        if (this.opts2.nobrace) return s;
        let out = "", i = 0, n = s.length, firstWord = true;
        while (i < n) {
            let c = s.charAt(i);
            if (/\s/.test(c)) { out += c; i++; continue; }
            if (firstWord && s.substr(i, 2) === "[[") return s;
            if ((c === ">" || c === "<") && s.substr(i, 3) === "<<<") { out += "<<<"; i += 3; continue; }
            if (c === ">" || c === "<") { out += c; i++; continue; }
            let start = i, q = "", hasBrace = false;
            while (i < n && (q || !/\s/.test(s.charAt(i)))) {
                let ch = s.charAt(i);
                if (q) {
                    if (q === '"' && ch === "\\" && i + 1 < n) { i += 2; continue; }
                    if (q === '"' && ch === "$" && s.charAt(i + 1) === "(") { i = this.close(s, i + 1); continue; }
                    if (q === '"' && ch === "$" && s.charAt(i + 1) === "{") { let be = this.findBraceEnd(s, i + 2); i = be > 0 ? be + 1 : i + 2; continue; }
                    if (ch === q) q = "";
                    i++; continue;
                }
                if (ch === "\\" && i + 1 < n) { i += 2; continue; }
                if (ch === "'" || ch === '"') { q = ch; i++; continue; }
                if (ch === "$" && s.charAt(i + 1) === "(") { i = this.close(s, i + 1); continue; }
                if (ch === "$" && s.charAt(i + 1) === "{") { let be = this.findBraceEnd(s, i + 2); i = be > 0 ? be + 1 : i + 2; continue; }
                if (ch === "{") hasBrace = true;
                i++;
            }
            let rawTok = s.slice(start, i);
            firstWord = false;
            if (!hasBrace || /^[A-Za-z_]\w*(?:\[[^\]]*\])?\+?=/.test(rawTok)) { out += rawTok; continue; }
            out += this.braceExpand(rawTok).join(" ");
        }
        return out;
    },
    modValue(v, rest) {
        let m;
        if ((m = /^(##|#|%%|%)([\s\S]*)$/.exec(rest))) return this.trimPat(v, m[2], m[1].charAt(0) === "#", m[1].length === 2);
        if ((m = /^(\/\/?)([\s\S]*)$/.exec(rest))) {
            let pr = this.splitPatRep(m[2]);
            return this.replacePat(v, pr.pat, pr.rep, m[1] === "//", false);
        }
        if ((m = /^(\^\^|,,|\^|,)([\s\S]*)$/.exec(rest))) {
            let op = m[1], rx = m[2] ? this.patExpand(m[2], false).re(false, this.shopt.nocasematch, "") : null;
            let up = op.charAt(0) === "^";
            let cvt = ch => !rx || rx.test(ch) ? (up ? ch.toUpperCase() : ch.toLowerCase()) : ch;
            if (op.length === 1) return v ? cvt(v.charAt(0)) + v.slice(1) : "";
            return v.split("").map(cvt).join("");
        }
        if ((m = /^@([QULulE])$/.exec(rest))) return this.applyTransform(v, m[1]);
        return v;
    },
    attrFlags(n) {
        n = this.deref(n);
        let at = this.attrs[n] || {}, f = "";
        if (hasOwn(this.arrays, n)) f += "a";
        if (hasOwn(this.assoc, n)) f += "A";
        if (at.i) f += "i";
        if (at.l) f += "l";
        if (this.ro[n]) f += "r";
        if (at.u) f += "u";
        if (this.exports[n]) f += "x";
        return f;
    },
    keyValues(n) {
        n = this.deref(n);
        let out = [];
        if (n === "DIRSTACK") this.dirStack().forEach((v, k) => out.push(String(k), String(v)));
        else if (n === "BASH_VERSINFO") this.bashVersInfo().forEach((v, k) => out.push(String(k), String(v)));
        else if (hasOwn(this.assoc, n)) Object.keys(this.assoc[n]).forEach(k => out.push(k, String(this.assoc[n][k])));
        else {
            let ar = this.arrays[n] || [];
            this.sparseKeys(ar).forEach(k => out.push(String(k), String(ar[k])));
        }
        return out;
    },
    wideExp(expr) {
        let m = /^(@|\*|[A-Za-z_]\w*\[[@*]\])(:?[-=+?]|##|#|%%|%|\/\/?|\^\^|\^|,,|,|@[QULulEaAKkP])([\s\S]*)$/.exec(expr);
        if (!m) return null;
        let base = m[1] === "*" ? "@" : m[1].replace("[*]", "[@]"), star = m[1].indexOf("*") >= 0;
        let name = base === "@" ? "" : base.slice(0, -3), op = m[2], word = m[3];
        let list = this.expandSpread(base) || [], out;
        if (/^:?[-=+?]$/.test(op)) {
            let bad = op.charAt(0) === ":" ? list.join(" ") === "" : !list.length, o = op.charAt(op.length - 1);
            if (o === "+") out = bad ? [] : [this.expand(word, false)];
            else if (!bad) out = list;
            else if (o === "-") out = [this.expand(word, false)];
            else throw new Error((name || "@") + ": " + (this.expand(word, false) || "parameter null or not set"));
        } else if (op === "@a") out = name ? list.map(() => this.attrFlags(name)) : [];
        else if (op === "@A") out = name ? [this.declString(name)] : [];
        else if (op === "@P") out = list.map(v => this.promptExpand(v));
        else if (op === "@k") out = name ? this.keyValues(name) : list;
        else if (op === "@K") {
            let kv = name ? this.keyValues(name) : [], parts = [];
            for (let i = 0; i < kv.length; i += 2) {
                let kq = /^[A-Za-z0-9_]+$/.test(kv[i]) ? kv[i] : this.applyTransform(kv[i], "Q");
                parts.push(kq + ' "' + kv[i + 1].replace(/["\\$`]/g, "\\$&") + '"');
            }
            out = name ? [parts.join(" ")] : list.map(v => this.applyTransform(v, "Q"));
        } else out = list.map(v => this.modValue(v, op + word));
        return { list: out, star: star };
    },
    expandSpread(expr) {
        if (expr === "@") return this.args.slice();
        let pre = /^(!?)([A-Za-z_]\w*)(\[[\s\S]*)$/.exec(expr);
        if (pre) expr = pre[1] + this.deref(pre[2]) + pre[3];
        let wide = this.wideExp(expr);
        if (wide) return wide.star ? (wide.list.length ? [this.ifsJoin(wide.list)] : []) : wide.list;
        let km;
        if ((km = /^!([A-Za-z_]\w*)\[@\]$/.exec(expr))) {
            let nm = km[1];
            if (nm === "PIPESTATUS") return this.pipestatus.map((_, i) => String(i));
            if (nm === "FUNCNAME") return this.funcStack.map((_, i) => String(i));
            if (nm === "BASH_SOURCE") return this.sourceStack.map((_, i) => String(i));
            if (nm === "BASH_LINENO") return this.callLines.map((_, i) => String(i));
            if (nm === "DIRSTACK") return this.dirStack().map((_, i) => String(i));
            if (nm === "BASH_VERSINFO") return this.bashVersInfo().map((_, i) => String(i));
            if (hasOwn(this.assoc, nm)) return Object.keys(this.assoc[nm]);
            return this.sparseKeys(this.arrays[nm] || []).map(String);
        }
        let m;
        if ((m = /^([A-Za-z_]\w*)\[@\]$/.exec(expr))) {
            if (m[1] === "PIPESTATUS") return this.pipestatus.map(String);
            if (m[1] === "FUNCNAME") return this.funcStack.slice();
            if (m[1] === "BASH_SOURCE") return this.sourceStack.slice();
            if (m[1] === "BASH_LINENO") return this.callLines.map(String);
            if (m[1] === "DIRSTACK") return this.dirStack();
            if (m[1] === "BASH_VERSINFO") return this.bashVersInfo();
            if (hasOwn(this.assoc, m[1])) { let a = this.assoc[m[1]]; return Object.keys(a).map(k => a[k]); }
            let ar = this.arrays[m[1]] || [];
            return this.sparseKeys(ar).map(k => String(ar[k]));
        }
        if ((m = /^(@|[A-Za-z_]\w*\[@\]):([^:]*)(?::([\s\S]*))?$/.exec(expr))) {
            if (m[1] !== "@") {
                let an = m[1].slice(0, -3);
                if (hasOwn(this.arrays, an) && ["PIPESTATUS", "FUNCNAME", "BASH_SOURCE", "BASH_LINENO", "DIRSTACK", "BASH_VERSINFO"].indexOf(an) < 0) {
                    let ar = this.arrays[an], ks = this.sparseKeys(ar);
                    let off = m[2].trim() === "" ? 0 : parseInt(this.arith(m[2]), 10);
                    if (off < 0) off = Math.max(0, this.arrMaxLen(ar) + off);
                    ks = ks.filter(k => k >= off);
                    if (m[3] !== undefined) {
                        let len = parseInt(this.arith(m[3]), 10);
                        ks = len < 0 ? [] : ks.slice(0, len);
                    }
                    return ks.map(k => String(ar[k]));
                }
            }
            let list = m[1] === "@" ? [this.name].concat(this.args) : this.expandSpread(m[1]);
            let off = m[2].trim() === "" ? (m[1] === "@" ? 1 : 0) : parseInt(this.arith(m[2]), 10);
            if (off < 0) off = Math.max(0, list.length + off);
            list = list.slice(off);
            if (m[3] !== undefined) {
                let len = parseInt(this.arith(m[3]), 10);
                if (len < 0) return [];
                list = list.slice(0, len);
            }
            return list;
        }
        if ((m = /^(@|[A-Za-z_]\w*\[@\])@([QqUuLl])$/.exec(expr))) {
            let list = this.expandSpread(m[1]), op = m[2];
            return list.map(v => this.applyTransform(v, op));
        }
        if ((m = /^([A-Za-z_]\w*\[@\])(\/\/?)([\s\S]*)$/.exec(expr))) {
            let list = this.expandSpread(m[1]), pr = this.splitPatRep(m[3]);
            return list.map(v => this.replacePat(v, pr.pat, pr.rep, m[2] === "//", false));
        }
        return null;
    },
    lex(s, opts) {
        opts = opts || {};
        let out = [], i = 0, n = s.length;
        const declCmds = ["local", "export", "readonly", "declare", "typeset"];
        while (i < n) {
            let c = s.charAt(i);
            if (/\s/.test(c)) { i++; continue; }
            let hereWord = !!(out.length && out[out.length - 1].op === "<<<");
            let noSplit = !!opts.noSplit || hereWord;
            let inExt = !!(out.length && out[0].w === "[[");
            if ((c === "<" || c === ">") && s.charAt(i + 1) === "(" && !inExt && !noSplit) {
                let e = this.close(s, i + 1), inner = s.slice(i + 2, e - 1);
                let td = stripSlash(F2kEnv.get("TMPDIR")), tmp = td + "\\psub-" + Date.now() + "-" + Math.floor(Math.random() * 1e6) + ".tmp";
                try { fsoMkdirP(art1Fso(), td); } catch (ex) { ErrLog.note("Shell.lex:13564", ex); }
                if (c === "<") {
                    let out = this.sub(inner, false);
                    try { writeTextFile(tmp, out ? out + "\r\n" : "", true); } catch (ex) { ErrLog.note("Shell.lex:13567", ex); }
                } else {
                    try { art1Fso().CreateTextFile(tmp, true, false).Close(); } catch (ex) { ErrLog.note("Shell.lex:13569", ex); }
                    (this._procOut = this._procOut || []).push({ tmp: tmp, cmd: inner });
                }
                (this._procTmp = this._procTmp || []).push(tmp);
                out.push({ w: tmp, qd: true });
                i = e; continue;
            }
            if ((c === ">" || c === "<") && !inExt && !noSplit) {
                let op = c, adj = i > 0 && !/\s/.test(s.charAt(i - 1));
                if (c === ">" && s.charAt(i + 1) === ">") { op = ">>"; i++; }
                else if (c === ">" && s.charAt(i + 1) === "|") { op = ">|"; i++; }
                else if (c === "<" && s.substr(i, 3) === "<<<") { op = "<<<"; i += 2; }
                out.push({ op: op, adj: adj }); i++; continue;
            }
            if (c === "&" && s.charAt(i + 1) === ">" && !inExt && !noSplit) {
                let op = s.substr(i, 3) === "&>>" ? "&>>" : "&>";
                out.push({ op: op, adj: false }); i += op.length; continue;
            }
            let declIdx = 0;
            while (declIdx < out.length && (out[declIdx].w === "command" || out[declIdx].w === "builtin" || (declIdx > 0 && /^-[pVv]+$|^--$/.test(out[declIdx].w)))) declIdx++;
            let isDeclAssign = !inExt && !noSplit && out.length > declIdx && declCmds.indexOf(out[declIdx].w) >= 0 && /^[A-Za-z_]\w*(?:\[[^\]]*\])?\+?=/.test(s.slice(i));
            let segs = [""], extPats = [""], globs = [false], hasLit = false, anyQd = false, arrParen = 0, trailEmpty = false, keep = {};
            const flushTrail = () => { if (trailEmpty) { segs.push(""); extPats.push(""); globs.push(false); trailEmpty = false; } };
            const appendLit = (txt, isGlob, isQd) => {
                flushTrail();
                segs[segs.length - 1] += txt;
                if (inExt) extPats[extPats.length - 1] += isQd ? String(txt).replace(/[\\*?[\]@!+()]/g, "\\$&") : String(txt);
                if (isGlob) globs[globs.length - 1] = true;
                hasLit = true;
            };
            const appendList = (items) => {
                if (!items.length) return;
                flushTrail();
                segs[segs.length - 1] += items[0];
                for (let q = 1; q < items.length; q++) { segs.push(items[q]); extPats.push(""); globs.push(false); }
                hasLit = true;
            };
            const appendSplit = (val) => {
                let sp = this.splitIfsRaw(val);
                if (sp.leadWs && (hasLit || segs[segs.length - 1] !== "" || trailEmpty)) { flushTrail(); segs.push(""); extPats.push(""); globs.push(false); }
                for (let qi = 0; qi < sp.list.length; qi++) {
                    if (qi > 0) { segs.push(""); extPats.push(""); globs.push(false); }
                    else flushTrail();
                    segs[segs.length - 1] += sp.list[qi];
                    if (sp.list[qi] === "") keep[segs.length - 1] = true;
                    if (!this.optF && /[*?\[]/.test(sp.list[qi])) globs[globs.length - 1] = true;
                }
                if (sp.trailWs && (sp.list.length || hasLit || segs[segs.length - 1] !== "")) trailEmpty = true;
            };
            while (i < n && (arrParen > 0 || !/\s/.test(s.charAt(i)))) {
                c = s.charAt(i);
                if (c === "~" && !inExt && arrParen === 0) {
                    let cur = segs[segs.length - 1];
                    let atStart = (cur === "" && !hasLit && !anyQd) || /^[A-Za-z_]\w*(?:\[[^\]]*\])?\+?=$/.test(cur) || (opts.assign && cur.charAt(cur.length - 1) === ":");
                    let tm = atStart ? /^~([+-]?\d*|[A-Za-z_][A-Za-z0-9_.\-]*)(?=$|[\s\/\\<>]|:)/.exec(s.slice(i)) : null;
                    if (tm) {
                        let spec = tm[1], home = "";
                        if (spec === "") home = this.val("HOME", true);
                        else if (spec === "+") home = this.val("PWD", true);
                        else if (spec === "-") home = this.val("OLDPWD", true);
                        else if (/^([+-]?)(\d+)$/.test(spec)) {
                            let dm = /^([+-]?)(\d+)$/.exec(spec), ds = this.dirStack(), idx = +dm[2];
                            let at = dm[1] === "-" ? (ds.length - 1 - idx) : idx;
                            if (at >= 0 && at < ds.length) home = ds[at];
                        } else {
                            let me = winEnv("USERNAME") || this.val("USER", true);
                            if (me && spec.toLowerCase() === me.toLowerCase()) home = winEnv("USERPROFILE") || this.val("HOME", true);
                        }
                        if (home) { appendLit(home, false); i += tm[0].length; continue; }
                    }
                }
                if (arrParen === 0 && (c === ">" || c === "<") && !inExt && (!noSplit || hereWord)) break;
                if (c === "\\" && s.charAt(i + 1) === "\n") { i += 2; continue; }
                if (c === "\\" && i + 1 < n) {
                    if (inExt) {
                        let nx = s.charAt(i + 1);
                        appendLit((nx === " " || nx === "\t") ? nx : ("\\" + nx), false, nx === " " || nx === "\t");
                    } else {
                        appendLit(s.charAt(i + 1), false, true);
                        anyQd = true;
                    }
                    i += 2; continue;
                }
                if (c === "$" && s.charAt(i + 1) === "'") {
                    let j = i + 2;
                    while (j < n && s.charAt(j) !== "'") { if (s.charAt(j) === "\\" && j + 1 < n) j += 2; else j++; }
                    appendLit(this.ansiC(s.slice(i + 2, j), true), false, true);
                    anyQd = true;
                    i = j + 1; continue;
                }
                if (c === "'" || c === '"') {
                    let j = i + 1;
                    if (c === "'") { j = s.indexOf("'", j); if (j < 0) j = n; }
                    else while (j < n && s.charAt(j) !== '"') {
                        if (s.charAt(j) === "\\" && j + 1 < n) { j += 2; continue; }
                        if (s.charAt(j) === "$" && s.charAt(j + 1) === "(") { j = this.close(s, j + 1); continue; }
                        if (s.charAt(j) === "$" && s.charAt(j + 1) === "{") { let be = this.findBraceEnd(s, j + 2); j = be > 0 ? be + 1 : j + 2; continue; }
                        j++;
                    }
                    if (j > n) j = n;
                    anyQd = true;
                    if (c === "'") {
                        appendLit(s.slice(i + 1, j), false, true);
                    } else {
                        let raw = s.slice(i + 1, j), k = 0, usedEmptySpread = false;
                        while (k < raw.length) {
                            let ch = raw.charAt(k);
                            if (ch === "\\" && (raw.charAt(k + 1) === "\\" || raw.charAt(k + 1) === '"' || raw.charAt(k + 1) === "$" || raw.charAt(k + 1) === "`")) {
                                appendLit(raw.charAt(k + 1), false, true); k += 2;
                            } else if (ch === "`") {
                                let bj = k + 1, bIn = "";
                                while (bj < raw.length && raw.charAt(bj) !== "`") {
                                    if (raw.charAt(bj) === "\\" && bj + 1 < raw.length && "`\\$\"".indexOf(raw.charAt(bj + 1)) >= 0) { bIn += raw.charAt(bj + 1); bj += 2; continue; }
                                    bIn += raw.charAt(bj++);
                                }
                                if (bj < raw.length) { appendLit(this.sub(bIn, true), false, true); k = bj + 1; }
                                else { appendLit("`", false, true); k++; }
                            } else if (ch === "$") {
                                let end = k + 1;
                                if (raw.charAt(k + 1) === "(") end = this.close(raw, k + 1);
                                else if (raw.charAt(k + 1) === "{") { let be = this.findBraceEnd(raw, k + 2); end = be > 0 ? be + 1 : k + 2; }
                                else end = k + 1 + (/^(?:\d|[?#@*$\-!]|[A-Za-z_]\w*)/.exec(raw.slice(k + 1)) || [""])[0].length;
                                if (end <= k + 1) end = k + 1;
                                let tokStr = raw.slice(k, end);
                                let sp = null;
                                if (tokStr === "$@") sp = this.expandSpread("@");
                                else if (/^\$\{[\s\S]+\}$/.test(tokStr)) sp = this.expandSpread(tokStr.slice(2, -1));
                                else if (/^\$[A-Za-z_]\w*$/.test(tokStr)) { let dn = this.deref(tokStr.slice(1)); if (/\[[@*]\]$/.test(dn)) sp = this.expandSpread(dn); }
                                if (sp !== null && !noSplit) {
                                    if (sp.length) appendList(sp);
                                    else usedEmptySpread = true;
                                } else {
                                    appendLit(this.expand(tokStr, true), false, true);
                                }
                                k = end;
                            } else {
                                appendLit(ch, false, true); k++;
                            }
                        }
                        if (raw === "" || (!usedEmptySpread && !hasLit)) hasLit = true;
                    }
                    i = j + 1; continue;
                }
                if (isDeclAssign && arrParen === 0 && c === "(" && /^[A-Za-z_]\w*(?:\[[^\]]*\])?\+?=$/.test(segs[segs.length - 1])) {
                    let e = this.close(s, i);
                    appendLit(s.slice(i, e), false, false);
                    i = e; continue;
                }
                if (c === "(" && (isDeclAssign || (arrParen === 0 && /^[A-Za-z_]\w*(?:\[[^\]]*\])?\+?=\($/.test(segs[segs.length - 1] + "(")))) {
                    arrParen++;
                    appendLit(c, false, false);
                    i++; continue;
                }
                if (arrParen > 0 && c === ")") {
                    arrParen--;
                    appendLit(c, false, false);
                    i++; continue;
                }
                if (arrParen > 0 && /\s/.test(c)) {
                    appendLit(c, false, false);
                    i++; continue;
                }
                if (c === "`") {
                    let bj = i + 1, bIn = "";
                    while (bj < n && s.charAt(bj) !== "`") {
                        if (s.charAt(bj) === "\\" && bj + 1 < n && "`\\$".indexOf(s.charAt(bj + 1)) >= 0) { bIn += s.charAt(bj + 1); bj += 2; continue; }
                        bIn += s.charAt(bj++);
                    }
                    let subVal = bj < n ? this.sub(bIn, false) : "`";
                    if (bj < n) i = bj + 1; else i++;
                    if (noSplit || inExt || isDeclAssign) appendLit(subVal, false, false);
                    else appendSplit(subVal);
                    continue;
                }
                if (c === "$") {
                    let end = i + 1;
                    if (s.charAt(i + 1) === "(") end = this.close(s, i + 1);
                    else if (s.charAt(i + 1) === "{") { let be = this.findBraceEnd(s, i + 2); end = be > 0 ? be + 1 : i + 2; }
                    else end = i + 1 + (/^(?:\d|[?#@*$\-!]|[A-Za-z_]\w*)/.exec(s.slice(i + 1)) || [""])[0].length;
                    let tokStr = s.slice(i, end);
                    i = end;
                    let sp = null;
                    if (!noSplit && !inExt && !isDeclAssign) {
                        if (tokStr === "$@" || (tokStr === "$*" && this.val("IFS", true) !== "")) sp = this.args.slice();
                        else if (/^\$\{[\s\S]+\}$/.test(tokStr)) {
                            let innerE = tokStr.slice(2, -1);
                            if (innerE === "*" && this.val("IFS", true) !== "") sp = this.args.slice();
                            else if (/^(?:!)?[A-Za-z_]\w*\[\*\]$/.test(innerE) && this.val("IFS", true) !== "") sp = this.expandSpread(innerE.replace("[*]", "[@]"));
                            else sp = this.expandSpread(innerE);
                        }
                    }
                    if (sp !== null) {
                        sp.forEach((item, idx) => {
                            if (idx > 0 && (hasLit || segs[segs.length - 1] !== "" || trailEmpty)) { flushTrail(); segs.push(""); extPats.push(""); globs.push(false); }
                            appendSplit(item);
                        });
                    } else {
                        let val = this.expand(tokStr, false);
                        if (noSplit || inExt || isDeclAssign) appendLit(val, false, false);
                        else appendSplit(val);
                    }
                    continue;
                }
                let isG = !this.optF && !inExt && !noSplit && !isDeclAssign && (c === "*" || c === "?" || c === "[" || (this.shopt.extglob && "@!+".indexOf(c) >= 0 && s.charAt(i + 1) === "("));
                appendLit(c, isG, false);
                i++;
            }
            for (let si = 0; si < segs.length; si++) {
                let w = segs[si];
                if (w === "" && !hasLit && !inExt && !noSplit && !keep[si]) continue;
                let hasGlobPat = /[*?]|\[.+\]/.test(w) || (this.shopt.extglob && /[@!+*?]\(/.test(w));
                if (globs[si] && !this.optF && !inExt && !noSplit && hasGlobPat) {
                    let gh = this.globWords([w]);
                    gh.forEach(gw => out.push({ w: gw, qd: anyQd }));
                } else {
                    out.push({ w: w, qd: anyQd, extPat: inExt ? extPats[si] : undefined });
                }
            }
        }
        return out;
    },
    words(s) {
        let r = [];
        this.lex(this.expandBracesRaw(s)).forEach(t => {
            if (t.w !== undefined) r.push(t.w);
        });
        return r;
    },
    fileLines(spec) {
        if (spec === "/dev/null") return [];
        let p = this.T.fsResolve(spec), t = null;
        if (!this.T.fsAllow(p, "r", "sh")) return null;
        try { if (art1Fso().FileExists(p)) t = readTextUtf8(p); } catch (e) { ErrLog.note("Shell.fileLines:13801", e); }
        if (t === null) return null;
        let l = t.split(/\r?\n/);
        if (l.length && l[l.length - 1] === "") l.pop();
        if (t.length > 0 && !/\n$/.test(t)) l.noNl = true;
        return l;
    },
    nullSink() {
        let d = [];
        d.discard = true;
        return d;
    },
    openSink(spec, op) {
        let T = this.T, p = T.fsResolve(spec), fso = art1Fso();
        if (!T.fsAllow(p, "w", "sh")) return null;
        try {
            if (fso.FolderExists(p)) { T.err("[!] sh: " + spec + ": Is a directory"); return null; }
            let dir = p.replace(/[\\\/][^\\\/]*$/, "");
            if (dir && dir !== p && !/:$/.test(dir) && !fso.FolderExists(dir)) { T.err("[!] sh: " + spec + ": No such file or directory"); return null; }
            if (op === ">" && this.optC && fso.FileExists(p)) { T.err("[!] sh: " + spec + ": cannot overwrite existing file"); return null; }
        } catch (e) { ErrLog.note("Shell.openSink:13821", e); T.err("[!] sh: " + spec + ": " + e.message); return null; }
        let sink = [];
        sink.path = p; sink.label = spec; sink.append = op === ">>"; sink.fresh = true;
        return sink;
    },
    rwSyncLines(sk) {
        let rest = sk.buf.slice(sk.off);
        let l = rest ? rest.split(/\r?\n/) : [];
        if (l.length && l[l.length - 1] === "") l.pop();
        if (rest.length > 0 && !/\n$/.test(rest)) l.noNl = true;
        sk.lines = l;
    },
    rwReadLine(sk, delim) {
        if (sk.off >= sk.buf.length) return null;
        let dl = delim === undefined ? "\n" : delim;
        let at = sk.buf.indexOf(dl, sk.off), line;
        if (at < 0) { line = sk.buf.slice(sk.off); sk.off = sk.buf.length; }
        else { line = sk.buf.slice(sk.off, at); sk.off = at + dl.length; }
        this.rwSyncLines(sk);
        return line.replace(/\r$/, "");
    },
    flushSink(sink) {
        if (sink.discard) { sink.length = 0; sink.noNl = false; return; }
        if (sink.rw) {
            if (sink.length) {
                let data = sink.map(entryText).join("\n") + (sink.noNl ? "" : "\n");
                let pre = sink.buf.slice(0, sink.off), post = sink.buf.slice(sink.off + data.length);
                sink.buf = pre + data + post;
                sink.off += data.length;
                sink.length = 0; sink.noNl = false; sink.dirty = true;
                this.rwSyncLines(sink);
            }
            if (sink.dirty) {
                try { writeTextFile(sink.path, sink.buf.replace(/\r?\n/g, "\r\n"), true); sink.dirty = false; }
                catch (e) { ErrLog.note("Shell.flushSink:13855", e); this.T.err("[!] sh: " + sink.label + ": " + e.message); this.rc = 1; }
            }
            return;
        }
        if (!sink.path || (!sink.fresh && !sink.length)) return;
        let T = this.T;
        try {
            let exists = art1Fso().FileExists(sink.path);
            if (sink.append && !sink.length && exists) { sink.fresh = false; return; }
            let text = sink.map(entryText).join("\r\n") + (sink.length && !sink.noNl ? "\r\n" : "");
            if (exists && (sink.append || !sink.fresh)) {
                let old = readTextUtf8(sink.path);
                if (old === null) { T.err("[!] sh: " + sink.label + ": cannot read the file to append"); this.rc = 1; return; }
                text = old + text;
            }
            writeTextFile(sink.path, text, true);
            sink.length = 0; sink.noNl = false; sink.fresh = false;
        } catch (e) { ErrLog.note("Shell.flushSink:13872", e); sink.length = 0; T.err("[!] sh: " + sink.label + ": " + e.message); this.rc = 1; }
    },
    openRedirs(list, base) {
        let T = this.T, t = Object.assign({}, this.fds), io = { t: t, inp: undefined, files: [], ok: true, named: [] };
        t[1] = base[1]; t[2] = base[2];
        let svErr = this.errSink;
        const fail = msg => { if (msg) T.err(msg); io.ok = false; };
        const toFile = (spec, op) => {
            if (spec === "/dev/null") return "null";
            if (spec === "/dev/stdout") return t[1];
            if (spec === "/dev/stderr") return t[2];
            if (spec === "/dev/tty") return null;
            let sink = this.openSink(spec, op);
            if (!sink) { io.ok = false; return undefined; }
            io.files.push(sink);
            return sink;
        };
        for (let r of list) {
            if (!io.ok) break;
            this.errSink = t[2];
            let w = String(r.w), op = r.op, fd = r.fd;
            if (r.varName) {
                if (this.ro[r.varName]) { fail("[!] sh: " + r.varName + ": readonly variable"); continue; }
                if ((op === ">" || op === "<") && !r.qd && w === "&-") {
                    let ov = parseInt(this.val(r.varName, true), 10);
                    if (ov >= 3 && ov in t) delete t[ov]; else fail("[!] sh: " + r.varName + ": ambiguous redirect");
                    continue;
                }
                let nfd = 10;
                while (nfd in t) nfd++;
                fd = nfd; this.vars[r.varName] = String(nfd); io.named.push(nfd);
            }
            if (r.rw && op === "<") {
                if (w === "/dev/null") { if (fd === 0) io.inp = []; else t[fd] = "null"; continue; }
                let rwSink = this.openSink(w, ">>");
                if (!rwSink) { io.ok = false; continue; }
                rwSink.fresh = false; rwSink.rw = true; rwSink.off = 0; rwSink.dirty = false;
                let had = false;
                try { had = art1Fso().FileExists(rwSink.path); } catch (e) { ErrLog.note("Shell.openRedirs:13910", e); }
                if (!had) { try { writeTextFile(rwSink.path, "", true); } catch (e) { ErrLog.note("Shell.openRedirs:13911", e); fail("[!] sh: " + w + ": " + e.message); continue; } }
                let raw = had ? readTextUtf8(rwSink.path) : "";
                if (raw === null) { fail("[!] sh: " + w + ": No such file"); continue; }
                rwSink.buf = raw.replace(/\r\n/g, "\n");
                this.rwSyncLines(rwSink);
                io.files.push(rwSink);
                if (fd === 0) io.inp = rwSink.lines; else t[fd] = rwSink;
                continue;
            }
            if (op === "<<<") {
                let lines = w.split(/\r?\n/);
                if (fd === 0) io.inp = lines; else t[fd] = { lines: lines };
                continue;
            }
            let dup = (op === ">" || op === "<") && !r.qd ? /^&(\d+|-)$/.exec(w) : null;
            if (dup) {
                if (dup[1] === "-") {
                    if (fd === 0) io.inp = [];
                    else if (fd < 3) t[fd] = "null";
                    else delete t[fd];
                    continue;
                }
                let m = +dup[1];
                if (m === 0) continue;
                if (!(m in t)) { fail("[!] sh: " + m + ": Bad file descriptor"); continue; }
                let v = t[m];
                if (v && v.lines && fd === 0) io.inp = v.lines; else t[fd] = v;
                continue;
            }
            let both = op === "&>" || op === "&>>";
            if (op === ">" && !r.explicit && !r.qd && /^&./.test(w)) { both = true; w = w.slice(1); }
            if (op === "<") {
                let lines = w === "/dev/null" ? [] : this.fileLines(w);
                if (!lines) { fail("[!] sh: " + w + ": No such file"); continue; }
                if (fd === 0) io.inp = lines; else t[fd] = { lines: lines };
                continue;
            }
            let target = toFile(w, op === "&>>" || op === ">>" ? ">>" : (op === ">|" ? ">|" : ">"));
            if (!io.ok) continue;
            if (both) { t[1] = target; t[2] = target; }
            else t[fd] = target;
        }
        this.errSink = svErr;
        return io;
    },
    useFds(t) {
        let rest = Object.assign({}, t);
        delete rest[1]; delete rest[2];
        this.fds = rest;
        this.cap = t[1] === "null" ? this.nullSink() : t[1];
        this.errSink = t[2];
    },
    closeExecSinks(mark) {
        this.execSinks.splice(mark).forEach(x => this.flushSink(x));
    },
    parseRedirs(toks) {
        let argv = [], list = [];
        for (let k = 0; k < toks.length; k++) {
            let t = toks[k], opTok = t, fd = null, vn = null;
            if (!t.op && !t.qd && /^\d+$/.test(t.w) && +t.w <= 1024 && toks[k + 1] && toks[k + 1].op && toks[k + 1].adj && toks[k + 1].op.charAt(0) !== "&") { fd = +t.w; opTok = toks[++k]; }
            if (!opTok.op && !t.qd && /^\{[A-Za-z_]\w*\}$/.test(t.w) && toks[k + 1] && toks[k + 1].op && toks[k + 1].adj && toks[k + 1].op.charAt(0) !== "&") { vn = t.w.slice(1, -1); opTok = toks[++k]; }
            if (!opTok.op) { argv.push(t); continue; }
            let nx = toks[++k];
            let rw = false;
            if (opTok.op === "<" && nx && nx.op === ">" && nx.adj) { rw = true; nx = toks[++k]; }
            if (!nx || nx.op !== undefined) throw new Error("syntax error near unexpected token `newline'");
            list.push({ fd: fd !== null ? fd : (opTok.op.charAt(0) === "<" ? 0 : 1), explicit: fd !== null, op: opTok.op, w: nx.w, qd: nx.qd, rw: rw, varName: vn });
        }
        return { argv: argv, list: list };
    },
    scanLeadingAssigns(text) {
        let i = 0, n = text.length, pre = [];
        while (i < n) {
            while (i < n && /\s/.test(text.charAt(i))) i++;
            let m = /^([A-Za-z_]\w*)(?:\[([^\]]*)\])?(\+?)=/.exec(text.slice(i));
            if (!m) break;
            let j = i + m[0].length, isArr = false;
            if (text.charAt(j) === "(") {
                let e = this.close(text, j);
                j = e; isArr = true;
            } else {
                let q = "";
                while (j < n && (q || !/\s/.test(text.charAt(j)))) {
                    let ch = text.charAt(j);
                    if (q) {
                        if (q === '"' && ch === "\\" && j + 1 < n) { j += 2; continue; }
                        if (q === '"' && ch === "$" && text.charAt(j + 1) === "(") { j = this.close(text, j + 1); continue; }
                        if (q === '"' && ch === "$" && text.charAt(j + 1) === "{") { let be = this.findBraceEnd(text, j + 2); j = be > 0 ? be + 1 : j + 2; continue; }
                        if (ch === q) q = "";
                        j++; continue;
                    }
                    if (ch === "\\" && j + 1 < n) { j += 2; continue; }
                    if (ch === ">" || ch === "<") break;
                    if (ch === "'" || ch === '"') { q = ch; j++; continue; }
                    if (ch === "$" && text.charAt(j + 1) === "(") { j = this.close(text, j + 1); continue; }
                    if (ch === "$" && text.charAt(j + 1) === "{") { let be = this.findBraceEnd(text, j + 2); j = be > 0 ? be + 1 : j + 2; continue; }
                    j++;
                }
            }
            pre.push({ name: this.deref(m[1]), idx: m[2], app: m[3] === "+", rawRhs: text.slice(i + m[0].length, j), isArr: isArr });
            i = j;
        }
        return { pre: pre, rest: text.slice(i) };
    },
    runCmd(text, stdin, last) {
        let svSub = this._subRan; this._subRan = false;
        let T = this.T;
        let pe0 = this.errSink, svPOut = this._procOut, svPTmp = this._procTmp; this._procOut = null; this._procTmp = null;
        try {
        let am0;
        if ((am0 = /^\s*\(\(([\s\S]*)\)\)\s*$/.exec(text))) {
            let r0 = this.arith(am0[1]);
            this.rc = (this._arithErr || r0 === "0") ? 1 : 0;
            this._subRan = svSub; return [];
        }
        let scanned = this.scanLeadingAssigns(text);
        let restTrim = scanned.rest.trim();
        let hasCmd = restTrim !== "" && !/^[<>]|^&>|^2>|^1>/.test(restTrim);
        if (!hasCmd && scanned.pre.length) {
            let assignErr = false;
            for (let pi = 0; pi < scanned.pre.length; pi++) {
                let p = scanned.pre[pi];
                if (p.isArr) {
                    if (this.ro[p.name]) { T.err("[!] sh: " + p.name + ": readonly variable"); this.rc = 1; this._subRan = svSub; return []; }
                    let inner = p.rawRhs.slice(1, -1);
                    if (hasOwn(this.assoc, p.name)) {
                        if (!p.app) this.assoc[p.name] = {};
                        delete this.vars[p.name];
                        this.words(inner).forEach(w => {
                            let kv = /^\[([^\]]+)\]=([\s\S]*)$/.exec(w);
                            if (kv) this.assoc[p.name][kv[1].replace(/^["']|["']$/g, "")] = kv[2]; // ok holy fuck i need node.js for this i think
                        });
                    } else if (/^\s*\[/.test(inner)) {
                        let ws = this.words(inner), kvs = ws.map(w => /^\[([^\]]+)\]=([\s\S]*)$/.exec(w)).filter(Boolean);
                        let looksNum = kvs.length > 0 && kvs.every(kv => !/^["']/.test(kv[1]) && !this._arithErr && /^-?\d+$/.test(this.arith(kv[1])));
                        if (looksNum) {
                            if (!p.app) this.arrays[p.name] = [];
                            let ar = this.arrays[p.name] || (this.arrays[p.name] = []);
                            delete this.vars[p.name];
                            kvs.forEach(kv => {
                                let k = parseInt(this.arith(kv[1]), 10);
                                if (k < 0) k += this.arrMaxLen(ar);
                                if (k >= 0 && k <= 2147483647) ar[k] = kv[2];
                            });
                        } else {
                            if (!p.app) this.assoc[p.name] = {};
                            delete this.vars[p.name];
                            kvs.forEach(kv => { this.assoc[p.name][kv[1].replace(/^["']|["']$/g, "")] = kv[2]; });
                        }
                    } else {
                        this.arrays[p.name] = (p.app ? (this.arrays[p.name] || []) : []).concat(this.words(inner));
                        delete this.vars[p.name];
                    }
                } else {
                    let tks = this.lex(p.rawRhs, { noSplit: true, assign: true });
                    let val = tks.length ? tks.map(x => x.w).join("") : "";
                    if (this.assign([p.name, val, p.idx, p.app]) === false) assignErr = true;
                }
            }
            if (!restTrim) {
                if (!this._subRan && !assignErr) this.rc = 0;
                this._subRan = svSub; return [];
            }
            text = scanned.rest;
            scanned.pre = [];
        } else if (hasCmd && scanned.pre.length) {
            text = scanned.rest;
        }
        let expText = this.expandBracesRaw(text);
        let toks = this.lex(expText);
        let pr = this.parseRedirs(toks);
        let tokObjs = pr.argv;
        let argv = tokObjs.map(t => t.w);
        if (this.optN) { this._subRan = svSub; this.rc = 0; return []; }
        let pipeOut = last ? this.cap : [];
        let inp = stdin !== null ? stdin : this.loopIn;
        let io = this.openRedirs(pr.list, { 1: pipeOut, 2: this.errSink });
        if (!io.ok) { this.rc = 1; this._subRan = svSub; return last ? [] : pipeOut; }
        if (io.inp !== undefined) inp = io.inp;
        let execExit = false;
        if (argv[0] === "exec") {
            if (argv.length === 1) {
                this.useFds(io.t);
                if (io.inp !== undefined) this.loopIn = io.inp;
                io.files.forEach(x => { this.flushSink(x); this.execSinks.push(x); });
                this._subRan = svSub; this.rc = 0; return last ? [] : pipeOut;
            }
            tokObjs = tokObjs.slice(1); argv = argv.slice(1); execExit = true;
        }
        if (!argv.length) {
            if (!this._subRan) this.rc = 0;
            this._subRan = svSub;
            let data = io.inp !== undefined ? io.inp : stdin;
            if (data) {
                if (io.t[1] === null) data.forEach(e => T.out(e));
                else if (io.t[1] !== "null") data.forEach(e => io.t[1].push(e));
            }
            io.files.forEach(x => this.flushSink(x));
            return last ? [] : pipeOut;
        }
        this._subRan = svSub;
        this._prevRc = this.rc;
        if (this.optK) {
            let keptTok = [], keptArg = [];
            for (let ki = 0; ki < tokObjs.length; ki++) {
                let km = !tokObjs[ki].qd ? /^([A-Za-z_]\w*)=(.*)$/.exec(argv[ki]) : null;
                if (km && ki > 0) scanned.pre.push({ name: this.deref(km[1]), idx: undefined, app: false, rawRhs: km[2], _litVal: km[2], isArr: false });
                else { keptTok.push(tokObjs[ki]); keptArg.push(argv[ki]); }
            }
            tokObjs = keptTok; argv = keptArg;
        }
        if (this.optX) T.pushLog("+ " + argv.join(" "));
        let saved = [];
        for (let pi = 0; pi < scanned.pre.length; pi++) {
            let p = scanned.pre[pi];
            if (p.idx !== undefined || p.app || p.isArr) continue;
            if (this.ro[p.name]) {
                saved.reverse().forEach(s => { if (s[1]) this.vars[s[0]] = s[2]; else delete this.vars[s[0]]; });
                T.err("[!] sh: " + p.name + ": readonly variable");
                this.rc = 1; return [];
            }
            let val = p._litVal !== undefined ? p._litVal : (function () { let tks = this.lex(p.rawRhs, { noSplit: true, assign: true }); return tks.length ? tks.map(x => x.w).join("") : ""; }).call(this);
            saved.push([p.name, hasOwn(this.vars, p.name), this.vars[p.name]]);
            this.vars[p.name] = val;
        }
        let pc = this.cap, pi = this.stdin, pd = this.direct, pe = this.errSink, pf = this.fds, pl = this.loopIn;
        this.useFds(io.t);
        this.stdin = inp; this.rc = 0;
        this.direct = !!last && pipeOut === null && this.cap === null;
        this._extTokens = argv[0] === "[[" ? tokObjs : null;
        try {
            let alMap = this.getAliases();
            let expanded = !T._inAlias && this.shopt.expand_aliases && hasOwn(alMap, argv[0]) && !/[|;&<>]/.test(alMap[argv[0]]) ? this.expandAliasParts(argv) : argv;
            if (hasOwn(this.funcs, expanded[0]) && !(expanded[0] === "command")) {
                let fnName = expanded[0];
                let svA = this.args, svL = this.locals, svLU = this.localUnset, svF = this.flow, svLB = this.funcLoopBase, svER = this._fnEntryRc, svTE = this.trapErr, svTD = this.trapDebug, svTR = this.trapReturn;
                let addedMain = false;
                if (this.funcStack.length === 0 && this.depth > 0 && this.sourceStack.length > 0) { this.funcStack.unshift("main"); addedMain = true; }
                let fsrc = this.funcMeta[fnName] ? this.funcMeta[fnName].src : (this.sourceStack[0] || this.name);
                this.argFrames.unshift(this.args); this.args = expanded.slice(1); this.locals = {}; this.localUnset = {}; this.flow = "";
                if (inp !== null) this.loopIn = inp;
                this.funcLoopBase = this.loopDepth || 0;
                this._fnEntryRc = this._prevRc;
                this.trapErr = this.opts2.errtrace ? svTE : null;
                if (!this.opts2.functrace) { this.trapDebug = null; this.trapReturn = null; }
                this.funcStack.unshift(fnName); this.sourceStack.unshift(fsrc); this.callLines.unshift(this.lineno);
                this.syncArgArrays();
                try {
                    this.exec(this.funcs[fnName]);
                    if (this.flow === "return") this.flow = "";
                    else if (this.flow) svF = this.flow;
                    if (this.trapReturn && !this.inTrap) {
                        let tr = this.trapReturn, rc0 = this.rc; this.inTrap = true;
                        try { this.run(tr, this.name, this.args, false); } finally { this.inTrap = false; }
                        this.rc = rc0;
                    }
                } finally {
                    this.funcStack.shift(); this.sourceStack.shift(); this.callLines.shift();
                    if (addedMain) this.funcStack.shift();
                    let loc = this.locals;
                    if (hasOwn(loc, "-")) {
                        let so = loc["-"];
                        ["optA","optE","optF","optC","optN","optU","optV","optX","optHash","optHistory","optComments","optT","optK","optP"].forEach(k => { this[k] = so[k]; });
                        this.opts2 = so.opts2;
                    }
                    Object.keys(loc).forEach(k => {
                        if (k === "-") return;
                        let rec = loc[k];
                        if (rec && rec.ref !== undefined) this.refs[k] = rec.ref; else delete this.refs[k];
                        if (!rec) { delete this.vars[k]; delete this.ro[k]; delete this.attrs[k]; }
                        else {
                            if (rec.v !== undefined) this.vars[k] = rec.v; else delete this.vars[k];
                            if (rec.a !== undefined) this.arrays[k] = rec.a; else delete this.arrays[k];
                            if (rec.o !== undefined) this.assoc[k] = rec.o; else delete this.assoc[k];
                            if (rec.ro) this.ro[k] = true; else delete this.ro[k];
                            if (rec.attr !== undefined) this.attrs[k] = rec.attr; else delete this.attrs[k];
                        }
                    });
                    this.argFrames.shift(); this.args = svA; this.locals = svL; this.localUnset = svLU; this.flow = svF; this.funcLoopBase = svLB; this._fnEntryRc = svER; this.trapErr = svTE; this.trapDebug = svTD; this.trapReturn = svTR;
                    this.syncArgArrays();
                }
            } else T.dispatch(argv);
        } catch (e) { ErrLog.note("Shell.runCmd:14193", e); T.err("[!] sh (" + this.name + ":" + this.lineno + "): " + e.message); }
        finally {
            this._extTokens = null;
            saved.reverse().forEach(s => { if (s[1]) this.vars[s[0]] = s[2]; else delete this.vars[s[0]]; });
            this.cap = pc; this.stdin = pi; this.direct = pd; this.errSink = pe; this.fds = pf; this.loopIn = pl;
            if (!this.shopt.varredir_close && io.named.length) io.named.forEach(n => { let sk = io.t[n]; if (sk) { this.fds[n] = sk; if (sk.path && this.execSinks.indexOf(sk) < 0) this.execSinks.push(sk); } });
            io.files.forEach(x => this.flushSink(x));
            this.execSinks.forEach(x => this.flushSink(x));
        }
        if (argv.length) this.lastArg = argv[argv.length - 1];
        if (execExit && this.depth > 0 && !(this.shopt.execfail && (this.rc === 126 || this.rc === 127))) this.flow = "exit";
        if (last) return [];
        let mapped = pipeOut.map(entryText);
        if (pipeOut.noNl) mapped.noNl = true;
        return mapped;
        } catch (e) { ErrLog.note("Shell.runCmd:14208", e);
            if (/(?:^|\s)2>\s*\/dev\/null\b/.test(text)) this.errSink = "null";
            T.err("[!] sh (" + this.name + ":" + this.lineno + "): " + e.message);
            if (this.optU && /unbound variable|parameter null or not set/.test(e.message)) this.flow = "exit";
            this.rc = /^syntax error/.test(e.message) ? 2 : 1;
            this._subRan = svSub;
            return [];
        } finally {
            this.errSink = pe0;
            if (this._procOut) {
                let poList = this._procOut; this._procOut = null;
                poList.forEach(item => { this.runPipe(item.cmd, this.fileLines(item.tmp) || []); });
            }
            if (this._procTmp) {
                let pt = this._procTmp; this._procTmp = null;
                pt.forEach(p => { try { art1Fso().DeleteFile(p, true); } catch (ex) { ErrLog.note("Shell.runCmd:14223", ex); } });
            }
            this._procOut = svPOut; this._procTmp = svPTmp;
        }
    },

    runPipe(s, stdinIn) {
        let tmm = /^\s*time(?:\s+(-p))?\s+(?=\S)([\s\S]+)$/.exec(s);
        if (tmm && stdinIn === undefined) {
            let t00 = Date.now();
            try { this.runPipe(tmm[2]); } finally { this.timeReport((Date.now() - t00) / 1000, !!tmm[1]); }
            return;
        }
        let neg = false, nm = /^\s*!\s+([\s\S]+)$/.exec(s);
        if (nm) { neg = true; s = nm[1]; }
        let cmds = this.split(s, ["|"]), inp = stdinIn !== undefined ? stdinIn : null;
        let sv = cmds.length > 1 ? this.subSnap() : null, bad = 0, ps = [];
        if (sv && this.shopt.lastpipe) sv.skip = true;
        for (let i = 0; i < cmds.length; i++) {
            let v0 = sv ? this.subSnap() : null;
            let isLast = i === cmds.length - 1;
            if (v0 && this.shopt.lastpipe && isLast) v0.skip = true;
            if (sv && !(this.shopt.lastpipe && isLast)) this.inSub++;
            inp = this.runCmd(cmds[i].t, inp, isLast);
            ps.push(this.rc);
            if (this.rc !== 0) bad = this.rc;
            if (v0) this.subRestore(v0);
        }
        this.pipestatus = ps;
        if (sv) this.subRestore(sv);
        if (this.optPf && bad && this.rc === 0) this.rc = bad;
        if (neg) this.rc = this.rc === 0 ? 1 : 0;
    },
    runList(s) {
        let parts = this.split(s, ["&&", "||"]);
        for (let i = 0; i < parts.length; i++) {
            let p = parts[i];
            if (this.flow) return;
            if (p.op === "&&" && this.rc !== 0) { if (i === parts.length - 1) this._listSuppressed = true; continue; }
            if (p.op === "||" && this.rc === 0) { if (i === parts.length - 1) this._listSuppressed = true; continue; }
            this._listSuppressed = false;
            if (i < parts.length - 1) {
                this.cond++;
                try { this.runPipe(p.t); } finally { this.cond--; }
            } else {
                this.runPipe(p.t);
            }
        }
    },
    pipeCompound(s) {
        if (s.indexOf("|") < 0 && s.indexOf("&&") < 0) return null;
        let segs = this.split(s, ["||", "&&", "|"]);
        const compound = /^\s*(?:!\s+)?(?:(?:while|for|select|if|until|case|function)(?=\s|$)|\{(?=\s|$)|\((?!\()|[A-Za-z_][\w-]*\s*\(\))/;
        const join = list => list.map((x, k) => (k ? x.op : "") + x.t).join("").trim();
        for (let i = 1; i < segs.length; i++) {
            if (!compound.test(segs[i].t)) continue;
            let cut = i;
            if (segs[i].op === "|") {
                for (let j = i - 1; j >= 1; j--) if (segs[j].op !== "|") { cut = j; break; }
            }
            return { head: join(segs.slice(0, cut)), op: segs[cut].op, rest: join(segs.slice(cut)) };
        }
        return null;
    },
    findCaseIn(s) {
        let i = 4, q = "";
        while (i < s.length) {
            let ch = s.charAt(i);
            if (q) { if (q === '"' && ch === "\\" && i + 1 < s.length) { i += 2; continue; } if (ch === q) q = ""; i++; continue; }
            if (ch === "\\" && i + 1 < s.length) { i += 2; continue; }
            if (ch === "'" || ch === '"') { q = ch; i++; continue; }
            if (ch === "$" && s.charAt(i + 1) === "(") { i = this.close(s, i + 1); continue; }
            if (ch === "$" && s.charAt(i + 1) === "{") { let be = this.findBraceEnd(s, i + 2); i = be > 0 ? be + 1 : i + 2; continue; }
            if (/\s/.test(ch) && /^in(?=\s|$)/.test(s.slice(i + 1))) {
                return { word: s.slice(4, i).trim(), rest: s.slice(i + 3).trim() };
            }
            i++;
        }
        return null;
    },
    findUnmatchedCloseParen(s) {
        let q = "", d = 0;
        for (let i = 0; i < s.length; i++) {
            let ch = s.charAt(i);
            if (q) { if (q === '"' && ch === "\\" && i + 1 < s.length) { i++; continue; } if (ch === q) q = ""; continue; }
            if (ch === "\\" && i + 1 < s.length) { i++; continue; }
            if (ch === "'" || ch === '"') { q = ch; continue; }
            if (ch === "$" && s.charAt(i + 1) === "(") { i = this.close(s, i + 1) - 1; continue; }
            if (ch === "$" && s.charAt(i + 1) === "{") { let be = this.findBraceEnd(s, i + 2); if (be > 0) i = be; continue; }
            if (ch === "(") { d++; continue; }
            if (ch === ")") {
                if (d === 0) return i;
                d--;
            }
        }
        return -1;
    },
    splitTailAfterClose(s, kwLen) {
        let tail = s.slice(kwLen).trim();
        if (!tail) return { redir: "", op: "", next: "" };
        let q = "", i = 0;
        while (i < tail.length) {
            let ch = tail.charAt(i);
            if (q) { if (q === '"' && ch === "\\" && i + 1 < tail.length) { i += 2; continue; } if (ch === q) q = ""; i++; continue; }
            if (ch === "\\" && i + 1 < tail.length) { i += 2; continue; }
            if (ch === "'" || ch === '"') { q = ch; i++; continue; }
            if (ch === "$" && tail.charAt(i + 1) === "(") { i = this.close(tail, i + 1); continue; }
            if (tail.substr(i, 2) === "|&") {
                return { redir: (tail.slice(0, i) + " 2>&1").trim(), op: "|", next: tail.slice(i + 2).trim() };
            }
            if (tail.substr(i, 2) === "&&" || tail.substr(i, 2) === "||") {
                return { redir: tail.slice(0, i).trim(), op: tail.substr(i, 2), next: tail.slice(i + 2).trim() };
            }
            if (ch === "|") {
                if (i > 0 && tail.charAt(i - 1) === ">") { i++; continue; }
                return { redir: tail.slice(0, i).trim(), op: "|", next: tail.slice(i + 1).trim() };
            }
            i++;
        }
        return { redir: tail, op: "", next: "" };
    },
    norm(list) { // le readable
        let merged = [];
        for (let i = 0; i < list.length; i++) {
            let item = list[i], isObj = item && typeof item === "object";
            let s = String(isObj ? item.t : item).trim(), ln = isObj ? item.ln : 1;
            if (!s) continue;
            if (/^(?:[A-Za-z_][\w-]*\s*\(\)|function\s+[A-Za-z_][\w-]*(?:\s*\(\))?)$/.test(s)) {
                let k = i + 1;
                while (k < list.length && !String(typeof list[k] === "object" ? list[k].t : list[k]).trim()) k++;
                let nxtS = k < list.length ? String(typeof list[k] === "object" ? list[k].t : list[k]).trim() : "";
                if (/^(?:\{(?:\s|$)|\((?!\())/.test(nxtS)) {
                    s = s + " " + nxtS;
                    i = k;
                }
            }
            merged.push({ t: s, ln: ln });
        }
        let out = [], stack = [], caseDepth = 0, armNext = false;
        const splitArm = (str) => {
            let i = 0, q = "", d = 0, st = 0;
            if (str.charAt(0) === "(") { i = 1; while (i < str.length && /\s/.test(str.charAt(i))) i++; st = i; }
            while (i < str.length) {
                let ch = str.charAt(i);
                if (q) { if (q === '"' && ch === "\\" && i + 1 < str.length) { i += 2; continue; } if (ch === q) q = ""; i++; continue; }
                if (ch === "\\" && i + 1 < str.length) { i += 2; continue; }
                if (ch === "'" || ch === '"') { q = ch; i++; continue; }
                if (ch === "(") { d++; i++; continue; }
                if (ch === ")") {
                    if (d > 0) { d--; i++; continue; }
                    let pat = str.slice(st, i).trim();
                    return pat ? [pat, str.slice(i + 1).trim()] : null;
                }
                i++;
            }
            return null;
        };
		// let ARM = /^\(?\s*((?:"[^"]*"|'[^']*'|[^\s()|"';])+(?:\s*\|\s*(?:"[^"]*"|'[^']*'|[^\s()|"';])+)*)\s*\)\s*(.*)$/; previously
        const pushTok = (txt, ln) => out.push({ t: txt, ln: ln });
        const closerNext = /^(?:[)}]|(?:fi|done|esac|then|do|else|elif)(?![\w-]))/;
        const chainTail = st => st.redir + (st.op ? " " + st.op + " " + st.next : "");
        const literalBrace = at => {
            let open = stack.filter(x => x === "grp" || x === "fn").length, depth = 0, extra = 0;
            for (let k = at + 1; k < merged.length; k++) {
                let t = merged[k].t;
                if (/^\}(?:[\s<>|&)]|$)/.test(t)) { if (depth > 0) depth--; else extra++; }
                if (/(?:^|[\s)])\{(?:\s|$)/.test(t)) depth++;
                if (depth > 0 && /\s\}$/.test(t)) depth--;
            }
            return extra >= open;
        };
        merged.forEach((item, at) => {
            let s = item.t, ln = item.ln;
            for (;;) {
                if (!s) break;
                let m;
                if (s === ";;" || s === ";&" || s === ";;&") {
                    if (!(caseDepth > 0)) throw new Error("syntax error near unexpected token `" + s + "'");
                    pushTok(s, ln); armNext = true; break;
                }
                if (s === "esac" || /^esac(?:\s|$)/.test(s)) {
                    if (s === "esac" || /^esac\s*(?:[<>|&)}]|\d+[<>]|&>|(?:fi|done|esac|then|do|else|elif)(?![\w-]))/.test(s)) {
                        let st = this.splitTailAfterClose(s, 4);
                        if (closerNext.test(st.redir)) {
                            pushTok("esac", ln);
                            if (caseDepth > 0) caseDepth--;
                            armNext = false;
                            s = chainTail(st);
                            continue;
                        }
                        pushTok("esac" + (st.redir ? " " + st.redir : ""), ln);
                        if (caseDepth > 0) caseDepth--;
                        armNext = false;
                        if (st.op) { pushTok("\u0002" + st.op, ln); s = st.next; continue; }
                        break;
                    }
                }
                if (s.charAt(0) === "}" && (s.length === 1 || /^[\s<>|&]/.test(s.charAt(1)))) {
                    let kind = stack.pop();
                    let kw = kind === "fn" ? "fn}" : "}";
                    let st = this.splitTailAfterClose(s, 1);
                    if (closerNext.test(st.redir)) { pushTok(kw, ln); s = chainTail(st); continue; }
                    pushTok(kw + (st.redir ? " " + st.redir : ""), ln);
                    if (st.op) { pushTok("\u0002" + st.op, ln); s = st.next; continue; }
                    break;
                }
                if (stack.length && stack[stack.length - 1] === "sub" && !(caseDepth > 0 && armNext) && !/^(?:case\s|\((?!\()|\{\s|(?:if|then|elif|else|do|while|until|!)[\s(])/.test(s)) {
                    let cp = this.findUnmatchedCloseParen(s);
                    if (cp > 0) {
                        let before = s.slice(0, cp).trim();
                        if (before) pushTok(before, ln);
                        s = s.slice(cp);
                    }
                    if (s.charAt(0) === ")") {
                        if (s.length > 1 && !/^[\s<>|&)}]/.test(s.charAt(1))) {
                            throw new Error("syntax error near unexpected token `" + s.slice(1) + "'");
                        }
                        stack.pop();
                        let st = this.splitTailAfterClose(s, 1);
                        let fnBody = stack[stack.length - 1] === "fnsub";
                        if (fnBody) stack.pop();
                        if (closerNext.test(st.redir)) {
                            pushTok(")", ln);
                            if (fnBody) pushTok("fn}", ln);
                            s = chainTail(st); continue;
                        }
                        pushTok(")" + (st.redir ? " " + st.redir : ""), ln);
                        if (fnBody) pushTok("fn}", ln);
                        if (st.op) { pushTok("\u0002" + st.op, ln); s = st.next; continue; }
                        break;
                    }
                }
                if (caseDepth > 0 && armNext && (m = splitArm(s))) { pushTok("\u0003" + m[0], ln); armNext = false; s = m[1]; continue; }
                if (/^case\s+/.test(s)) {
                    let ci = this.findCaseIn(s);
                    if (ci) { pushTok("case " + ci.word + " in", ln); caseDepth++; armNext = true; s = ci.rest; continue; }
                }
                if ((m = /^(?:function\s+([A-Za-z_][\w-]*)(?:\s*\(\))?|([A-Za-z_][\w-]*)\s*\(\))\s*\{(?:\s+([\s\S]*)|)$/.exec(s))) {
                    pushTok("fn " + (m[1] || m[2]) + " {", ln); stack.push("fn"); s = (m[3] || "").trim(); continue;
                }
                if ((m = /^(?:function\s+([A-Za-z_][\w-]*)(?:\s*\(\))?|([A-Za-z_][\w-]*)\s*\(\))\s*(\((?!\()[\s\S]*)$/.exec(s))) {
                    pushTok("fn " + (m[1] || m[2]) + " {", ln); stack.push("fnsub"); s = m[3].trim(); continue;
                }
                if ((m = /^\{(?:\s+([\s\S]*))?$/.exec(s))) { pushTok("{", ln); stack.push("grp"); s = (m[1] || "").trim(); continue; }
                if (s.charAt(0) === "(" && s.charAt(1) !== "(") {
                    pushTok("(", ln); stack.push("sub"); s = s.slice(1).trim(); continue;
                }
                if (s.length > 1 && /\s\}$/.test(s) && !/\$\{[^}]*$/.test(s) && !/(?:^|[^\\])(?:\\\\)*\\\s\}$/.test(s) && stack.length && (stack[stack.length - 1] === "grp" || stack[stack.length - 1] === "fn") && !literalBrace(at)) { let b = s.slice(0, -1).trim(); if (b) pushTok(b, ln); s = "}"; continue; }
                if (/^coproc(?:\s|$)/.test(s)) throw new Error("coproc: not supported on this host (no process handles or streams)");
                if (/^(?:fi|done)(?:\s|$)/.test(s)) {
                    let kw = s.indexOf("fi") === 0 ? "fi" : "done";
                    let rest0 = s.slice(kw.length).trim();
                    if (!rest0 || /^[<>|&]|^\d*[<>]/.test(rest0) || closerNext.test(rest0)) {
                        let st = this.splitTailAfterClose(s, kw.length);
                        if (closerNext.test(st.redir)) { pushTok(kw, ln); s = chainTail(st); continue; }
                        pushTok(kw + (st.redir ? " " + st.redir : ""), ln);
                        if (st.op) { pushTok("\u0002" + st.op, ln); s = st.next; continue; }
                        break;
                    }
                }
                if ((m = /^(for\s*\(\(.*?\)\))\s+(do\b[\s\S]*)$/.exec(s))) { pushTok(m[1], ln); s = m[2].trim(); continue; }
                if ((m = /^(if|then|elif|else|do|while|until)\s*(\((?!\()[\s\S]*)$/.exec(s))) { pushTok(m[1], ln); s = m[2].trim(); continue; }
                if ((m = /^(if|then|elif|else|do|while|until)\s+([\s\S]+)$/.exec(s))) { pushTok(m[1], ln); s = m[2].trim(); continue; }
                if ((m = /^!\s+([\s\S]+)$/.exec(s)) && /^(?:\{|if\b|while\b|until\b|for\b|select\b|case\b|\((?!\())/.test(m[1])) { pushTok("\u0004!", ln); s = m[1].trim(); continue; }
                let pc = this.pipeCompound(s);
                if (pc) { pushTok(pc.head, ln); pushTok("\u0002" + pc.op, ln); s = pc.rest; continue; }
                pushTok(s, ln); break;
            }
        });
        return out;
    },
    fw(st, i) { return st[i] ? st[i].t.split(/\s+/)[0] : ""; },
    doneIn(s) {
        let m = /^(?:done|esac|\}|\))\s*(<<<|<)\s*([\s\S]+)$/.exec(s || "");
        if (!m) return null;
        let op = m[1], tail = m[2].trim(), q = "", i = 0;
        while (i < tail.length) {
            let c = tail.charAt(i);
            if (q) { if (q === '"' && c === "\\" && i + 1 < tail.length) { i += 2; continue; } if (c === q) q = ""; i++; continue; }
            if (c === "\\" && i + 1 < tail.length) { i += 2; continue; }
            if (c === "'" || c === '"') { q = c; i++; continue; }
            if (c === ">" || c === "|") break;
            if (/\s/.test(c) && /^(?:>|>>|>\||2>|1>|&>|\|)/.test(tail.slice(i + 1).trim())) break;
            i++;
        }
        return { op: op, raw: tail.slice(0, i).trim() };
    },
    endOut(s, word) {
        let full = String(s || "").slice(word.length).trim();
        let m = /^(<<<|<)\s*([\s\S]+)$/.exec(full);
        if (m) {
            let tail = m[2].trim(), q = "", i = 0;
            while (i < tail.length) {
                let c = tail.charAt(i);
                if (q) { if (q === '"' && c === "\\" && i + 1 < tail.length) { i += 2; continue; } if (c === q) q = ""; i++; continue; }
                if (c === "\\" && i + 1 < tail.length) { i += 2; continue; }
                if (c === "'" || c === '"') { q = c; i++; continue; }
                if (c === ">" || c === "|") break;
                if (/\s/.test(c) && /^(?:>|>>|>\||2>|1>|&>|\|)/.test(tail.slice(i + 1).trim())) break;
                i++;
            }
            full = tail.slice(i).trim();
        }
        return /^(?:[|<>]|&>|\d+[<>])/.test(full) ? full : "";
    },
    expect(st, p, word) {
        let item = st[p.i++], s = item ? item.t : undefined;
        let ew = word === "}" || word === ")" ? "\\" + word : word;
        let ok = s !== undefined && (s === word || ((word === "done" || word === "fi" || word === "esac" || word === "}" || word === ")") && new RegExp("^" + ew + "(?:\\s*(?:[|<>]|\\d+[<>]|&>)[\\s\\S]*)?$").test(s)));
        if (!ok) throw new Error("syntax error: expected '" + word + "'" + (s !== undefined ? " but found '" + s.replace(/[\u0001\u0002]/g, "") + "'" : " before end of input"));
        return s;
    },
    parseOne(st, p) {
        let item = st[p.i], s = item.t, ln = item.ln, m;
        let w = s.split(/\s+/)[0];
        p.i++;
        if (w === "if") {
            let node = { k: "if", arms: [], els: null, _ln: ln };
            do {
                let cond = this.parseBlock(st, p, ["then"]); this.expect(st, p, "then");
                node.arms.push({ cond: cond, body: this.parseBlock(st, p, ["elif", "else", "fi"]) });
            } while (this.fw(st, p.i) === "elif" && ++p.i);
            if (this.fw(st, p.i) === "else") { p.i++; node.els = this.parseBlock(st, p, ["fi"]); }
            let fs = this.expect(st, p, "fi");
            node.outTail = this.endOut(fs, "fi");
            return node;
        }
        if (w === "{") {
            let body = this.parseBlock(st, p, ["}"]);
            let gs = this.expect(st, p, "}");
            return { k: "grp", body: body, inp: this.doneIn(gs), outTail: this.endOut(gs, "}"), _ln: ln };
        }
        if (w === "(") {
            let body = this.parseBlock(st, p, [")"]);
            let ss = this.expect(st, p, ")");
            return { k: "sub", body: body, inp: this.doneIn(ss), outTail: this.endOut(ss, ")"), _ln: ln };
        }
        if (w === "while" || w === "until") {
            let cond = this.parseBlock(st, p, ["do"]); this.expect(st, p, "do");
            let body = this.parseBlock(st, p, ["done"]);
            let ds = this.expect(st, p, "done");
            return { k: "while", neg: w === "until", cond: cond, body: body, inp: this.doneIn(ds), outTail: this.endOut(ds, "done"), _ln: ln };
        }
        if ((m = /^for\s*\(\((.*)\)\)\s*$/.exec(s))) {
            let ps = this.split(m[1], [";"]).map(x => x.t.trim());
            if (ps.length !== 3) throw new Error("syntax error: for ((init; cond; step))");
            this.expect(st, p, "do");
            let body = this.parseBlock(st, p, ["done"]);
            let ds = this.expect(st, p, "done");
            return { k: "cfor", init: ps[0], cond: ps[1], step: ps[2], body: body, inp: this.doneIn(ds), outTail: this.endOut(ds, "done"), _ln: ln };
        }
        if ((m = /^for\s+(\w+)(\s+in\b\s*(.*))?$/.exec(s))) {
            this.expect(st, p, "do");
            let body = this.parseBlock(st, p, ["done"]);
            let ds = this.expect(st, p, "done");
            return { k: "for", v: m[1], list: m[2] === undefined ? undefined : m[3], body: body, inp: this.doneIn(ds), outTail: this.endOut(ds, "done"), _ln: ln };
        }
        if ((m = /^select\s+([A-Za-z_]\w*)(\s+in\b\s*(.*))?$/.exec(s))) {
            this.expect(st, p, "do");
            let body = this.parseBlock(st, p, ["done"]);
            let ds = this.expect(st, p, "done");
            return { k: "select", v: m[1], list: m[2] === undefined ? undefined : m[3], body: body, inp: this.doneIn(ds), outTail: this.endOut(ds, "done"), _ln: ln };
        }
        if ((m = /^fn\s+([A-Za-z_][\w-]*)\s+\{$/.exec(s))) {
            let body = this.parseBlock(st, p, ["fn}"]);
            this.expect(st, p, "fn}");
            return { k: "fn", name: m[1], body: body, _ln: ln };
        }
        if ((m = /^case\s+([\s\S]+?)\s+in$/.exec(s))) {
            let node = { k: "case", word: m[1], arms: [], _ln: ln };
            while (p.i < st.length && this.fw(st, p.i) !== "esac") {
                let h = st[p.i].t;
                if (h.charAt(0) !== "\u0003") throw new Error("syntax error in case near '" + h + "'");
                p.i++;
                let body = this.parseBlock(st, p, [";;", ";&", ";;&", "esac", "\u0003"]);
                let term = ";;";
                if (p.i < st.length && (st[p.i].t === ";;" || st[p.i].t === ";&" || st[p.i].t === ";;&")) term = st[p.i++].t;
                node.arms.push({ pats: h.slice(1), body: body, term: term });
            }
            let cs = this.expect(st, p, "esac");
            node.outTail = this.endOut(cs, "esac");
            return node;
        }
        if (/^(?:fi|done|esac|then|do|else|elif|\}|\)|for|select|case|in)$/.test(w)) throw new Error("syntax error near unexpected token `" + w + "'");
        return { k: "cmd", s: s, _ln: ln };
    },
    parsePipeNode(st, p) {
        let neg = false;
        if (st[p.i] && st[p.i].t === "\u0004!") { neg = true; p.i++; }
        let first = this.parseOne(st, p), node = first;
        if (st[p.i] && st[p.i].t === "\u0002|") {
            let stages = [first];
            while (st[p.i] && st[p.i].t === "\u0002|") {
                p.i++;
                if (p.i >= st.length) throw new Error("syntax error: unexpected end after '|'");
                stages.push(this.parseOne(st, p));
            }
            node = { k: "pipe", stages: stages, _ln: first._ln };
        }
        return neg ? { k: "neg", node: node, _ln: node._ln } : node;
    },
    parseBlock(st, p, stops) {
        let out = [];
        while (p.i < st.length) {
            let s = st[p.i].t;
            if (s.charAt(0) === "\u0002") break;
            let w = s.split(/\s+/)[0];
            if (w.charAt(0) === "\u0003") w = "\u0003";
            if (stops.indexOf(w) >= 0) {
                if (!out.length && stops.indexOf(";;") < 0) throw new Error("syntax error near unexpected token `" + w.replace("fn}", "}") + "'");
                return out;
            }
            let node = this.parsePipeNode(st, p);
            while (st[p.i] && (st[p.i].t === "\u0002&&" || st[p.i].t === "\u0002||")) {
                let op = st[p.i++].t.slice(1);
                if (p.i >= st.length) throw new Error("syntax error: unexpected end after '" + op + "'");
                let rhs = this.parsePipeNode(st, p);
                node = { k: "list", op: op, left: node, right: rhs, _ln: node._ln };
            }
            out.push(node);
        }
        return out;
    },
    loopCtl() {
        let f = this.flow;
        if (f === "break" || f === "continue") {
            if (this.flowN > 1) { this.flowN--; return true; }
            this.flow = "";
            return f === "break";
        }
        return !!f;
    },
    nodeInput(n) {
        if (n.inp !== undefined && n.inp !== null) {
            if (typeof n.inp === "object" && n.inp.op === "<<<") {
                let toks = this.lex(n.inp.raw, { noSplit: true });
                let val = toks.length ? toks.map(t => t.w).join(" ") : "";
                return String(val).split(/\r?\n/);
            }
            let raw = typeof n.inp === "object" ? n.inp.raw : n.inp;
            let toks = this.lex(raw), tgt = toks.length && toks[0].w !== undefined ? toks[0].w : "";
            if (!tgt) { this.T.err("[!] sh: syntax error: missing file name after 'done <'"); this.rc = 1; return false; }
            if (tgt === "/dev/null") return [];
            let l = this.fileLines(tgt);
            if (!l) { this.T.err("[!] sh: " + tgt + ": No such file"); this.rc = 1; return false; }
            return l;
        }
        return null;
    },
    execCompound(n) {
        if (n.k === "grp") {
            this.exec(n.body);
            return;
        }
        if (n.k === "sub") {
            let sv = this.subSnap(), pc = this.cap, pe = this.errSink, mark = this.execSinks.length;
            this.inSub++;
            this.subTraps = Object.assign({}, this.subTraps || {});
            if (this.trapExit !== null) this.subTraps[0] = this.trapExit;
            if (this.trapErr !== null) this.subTraps.ERR = this.trapErr;
            if (this.trapDebug !== null) this.subTraps.DEBUG = this.trapDebug;
            if (this.trapReturn !== null) this.subTraps.RETURN = this.trapReturn;
            this.trapExit = null;
            if (!this.opts2.errtrace) this.trapErr = null;
            if (!this.opts2.functrace) { this.trapDebug = null; this.trapReturn = null; }
            try {
                this.exec(n.body);
                if (this.flow === "exit") this.flow = "";
                if (this.trapExit) { let te = this.trapExit, rc0 = this.rc; this.trapExit = null; this.run(te, this.name, this.args, false); this.rc = rc0; }
            } finally { this.closeExecSinks(mark); this.cap = pc; this.errSink = pe; this.subRestore(sv); }
            return;
        }
        if (n.k === "if") {
            let done = false;
            for (let a of n.arms) {
                this.condExec(a.cond);
                if (this.flow) return;
                if (this.rc === 0) { this.exec(a.body); done = true; break; }
            }
            if (!done && n.els) this.exec(n.els);
            if (!done && !n.els) this.rc = 0;
            return;
        }
        if (n.k === "case") {
            let tk = this.lex(n.word, { noSplit: true }), w = tk.length && tk[0].w !== undefined ? tk[0].w : "";
            let fall = false;
            this.rc = 0;
            for (let a = 0; a < n.arms.length; a++) {
                let arm = n.arms[a], hit = fall;
                if (!hit) {
                    let pats = this.split(arm.pats, ["|"]);
                    for (let q = 0; q < pats.length && !hit; q++) {
                        let pt = this.patExpand(pats[q].t, false);
                        if (pt.re(false, this.shopt.nocasematch).test(w)) hit = true;
                    }
                }
                if (hit) {
                    this.exec(arm.body);
                    if (arm.term === ";;" || this.flow) return;
                    fall = (arm.term === ";&");
                }
            }
            return;
        }
        this.loopDepth = (this.loopDepth || 0) + 1;
        let lastRc = 0;
        this.rc = 0;
        try {
            if (n.k === "while") {
                for (;;) {
                    if (this.tickLimit()) break;
                    this.condExec(n.cond);
                    if (this.flow) break;
                    if ((this.rc === 0) === !!n.neg) { this.rc = lastRc; break; }
                    this.rc = 0;
                    this.exec(n.body);
                    lastRc = this.rc;
                    if (this.loopCtl()) break;
                }
            } else if (n.k === "cfor") {
                if (n.init) this.arith(n.init);
                for (;;) {
                    if (this.tickLimit()) break;
                    if (n.cond && this.arith(n.cond) === "0") { this.rc = lastRc; break; }
                    this.rc = 0;
                    this.exec(n.body);
                    lastRc = this.rc;
                    if (this.loopCtl()) break;
                    if (n.step) this.arith(n.step);
                }
            } else if (n.k === "select") {
                this.selectLoop(n);
            } else {
                let list = n.list === undefined ? this.args.slice() : this.words(n.list);
                for (let v of list) {
                    if (this.tickLimit()) break;
                    this.vars[n.v] = v;
                    this.rc = 0;
                    this.exec(n.body);
                    lastRc = this.rc;
                    if (this.loopCtl()) break;
                }
                if (!list.length) this.rc = 0;
            }
        } finally { this.loopDepth--; }
    }, // huge rewriote below, bah, call these tomr // done
    selectLoop(n) {
        let list = n.list === undefined ? this.args.slice() : this.words(n.list);
        let menu = list.map((v, i) => (i + 1) + ") " + v), showMenu = true, lastRc = 0;
        while (list.length) {
            if (this.tickLimit()) return;
            let ps3 = hasOwn(this.vars, "PS3") ? this.vars.PS3 : "#? ";
            let svIn = this.stdin, svRc = this.rc, fromInput = this.loopIn !== null || svIn !== null;
            if (this.loopIn !== null) this.stdin = this.loopIn;
            if (fromInput && showMenu) { menu.forEach(line => this.T.err(line)); this.rc = svRc; }
            let prompt = fromInput || !showMenu ? ps3 : menu.join("\n") + "\n" + ps3;
            try { this.cmdRead(["read", "-r", "-p", prompt, "REPLY"]); } finally { this.stdin = svIn; }
            if (this.rc !== 0) { this.T.out(""); this.rc = 1; return; }
            let reply = this.vars.REPLY;
            showMenu = reply === "";
            if (showMenu) continue;
            let pick = /^\s*\d+\s*$/.test(reply) ? parseInt(reply, 10) : 0;
            this.vars[n.v] = pick >= 1 && pick <= list.length ? list[pick - 1] : "";
            this.rc = 0;
            this.exec(n.body);
            lastRc = this.rc;
            if (this.loopCtl()) break;
        }
        this.rc = lastRc;
    },
    tickLimit() {
        if (++this.steps > 20000 || (Date.now() - this.t0 > 5000)) { this.T.err("[!] sh: " + (this.steps > 20000 ? "step limit" : "5 s time limit") + " reached"); this.rc = 1; this.flow = "exit"; return true; }
        if (this.steps > 1 && (utils.IsKeyPressed(27) || (utils.IsKeyPressed(17) && utils.IsKeyPressed(67)))) { if (this.trapInt && !this.inTrap) { let ti = this.trapInt; this.inTrap = true; try { this.run(ti, this.name, this.args, false); } finally { this.inTrap = false; } } this.T.err("[!] sh: interrupted"); this.rc = 130; this.flow = "exit"; return true; }
        return false;
    },
    runCompoundOut(n) {
        if (!n.outTail) { this.execCompound(n); return; }
        let tail = n.outTail;
        if (tail.charAt(0) === "|") {
            let prev = this.cap, held = [], out;
            this.cap = held;
            try { this.execCompound(n); }
            finally {
                out = held.map(entryText);
                if (held.noNl) out.noNl = true;
                this.cap = prev;
            }
            this.runPipe(tail.slice(1), out);
            return;
        }
        let pr = this.parseRedirs(this.lex("cat " + tail).slice(1));
        let io = this.openRedirs(pr.list, { 1: this.cap, 2: this.errSink });
        if (!io.ok) { this.rc = 1; return; }
        let pc = this.cap, pe = this.errSink, pf = this.fds, pl = this.loopIn;
        this.useFds(io.t);
        if (io.inp !== undefined) this.loopIn = io.inp;
        try { this.execCompound(n); }
        finally {
            this.cap = pc; this.errSink = pe; this.fds = pf; this.loopIn = pl;
            io.files.forEach(x => this.flushSink(x));
        }
    },
    execPipeNode(n) {
        let stages = n.stages, inp = this.stdin, sv = this.subSnap(), bad = 0, ps = [];
        if (this.shopt.lastpipe) sv.skip = true;
        let prevCap = this.cap, prevDirect = this.direct;
        for (let i = 0; i < stages.length; i++) {
            let st = stages[i], isLast = (i === stages.length - 1);
            let v0 = this.subSnap();
            if (this.shopt.lastpipe && isLast) v0.skip = true;
            else this.inSub++;
            if (st.k === "cmd") {
                let cmds = this.split(st.s, ["|"]);
                for (let ci = 0; ci < cmds.length; ci++) {
                    inp = this.runCmd(cmds[ci].t, inp, isLast && ci === cmds.length - 1);
                }
            } else {
                let stCap = isLast ? prevCap : [];
                let prevLoop = this.loopIn;
                this.cap = stCap;
                if (inp !== null) this.loopIn = inp;
                try {
                    this.execNode(st);
                } finally {
                    this.loopIn = prevLoop;
                    if (!isLast) {
                        inp = stCap.map(entryText);
                        if (stCap.noNl) inp.noNl = true;
                    }
                    this.cap = prevCap;
                    this.direct = prevDirect;
                }
            }
            ps.push(this.rc);
            if (this.rc !== 0) bad = this.rc;
            this.subRestore(v0);
        }
        this.pipestatus = ps;
        this.subRestore(sv);
        if (this.optPf && bad && this.rc === 0) this.rc = bad;
    },
    execNode(n) {
        if (n._ln) this.lineno = n._ln;
        if (n.k === "cmd") this.bashCmd = n.s;
        if (this.trapDebug && !this.inTrap && n.k !== "fn" && n.k !== "list" && n.k !== "pipe" && n.k !== "neg") {
            let td = this.trapDebug, rc0 = this.rc; this.inTrap = true;
            try { this.run(td, this.name, this.args, false); } finally { this.inTrap = false; }
            if (!this.flow) this.rc = rc0;
        }
        if (n.k === "neg") { this.cond++; try { this.execNode(n.node); } finally { this.cond--; } this.rc = this.rc === 0 ? 1 : 0; return; }
        if (n.k === "fn") { this.funcs[n.name] = n.body; this.funcMeta[n.name] = { line: n._ln || 1, src: this.sourceStack[0] || this.name, body: n.body }; this.rc = 0; return; }
        if (n.k === "cmd") {
            this.runList(n.s);
            if (this.rc !== 0 && !this.flow && !this.cond && !this._listSuppressed) this.onFail(n.s);
            return;
        }
        if (n.k === "pipe") {
            this.execPipeNode(n);
            if (this.rc !== 0 && !this.flow && !this.cond) this.onFail("");
            return;
        }
        if (n.k === "list") {
            this.cond++;
            try { this.execNode(n.left); } finally { this.cond--; }
            if (this.flow) return;
            if ((n.op === "&&" && this.rc === 0) || (n.op === "||" && this.rc !== 0)) {
                this.execNode(n.right);
            }
            return;
        }
        let inLines = this.nodeInput(n);
        if (inLines === false) return;
        let prev = this.loopIn;
        if (inLines) this.loopIn = inLines;
        try { this.runCompoundOut(n); } finally { this.loopIn = prev; }
        if ((n.k === "sub" || n.k === "grp") && this.rc !== 0 && !this.flow && !this.cond) this.onFail("");
    },
    exec(nodes) {
        if (this.optN) return;
        for (let k = 0; k < nodes.length && !this.flow; k++) {
            if (this.tickLimit()) return;
            if (this.optV && this.srcLines && nodes[k]._ln > this.srcShown) {
                let rc0 = this.rc;
                while (this.srcShown < nodes[k]._ln && this.srcShown < this.srcLines.length) this.T.err(this.srcLines[this.srcShown++]);
                this.rc = rc0;
            }
            this.execNode(nodes[k]);
            if (this.optT && !this.flow) this.flow = "exit";
        }
    },
    run(text, name, args, script, keep) {
        let pe = this.level === 0 && !script ? this.T._curPe : null;
        if (!pe) return this.run2(text, name, args, script, keep);
        this.T._curPe = null;
        try { return this.run2(text, name, args, script, keep); } finally { pe.rc = this.rc; }
    },
    run2(text, name, args, script, keep) {
        let sv = { a: this.args, n: this.name, f: this.flow, l: this.loopIn, ln: this.lineno, c: this.cond };
        let so = (script && !keep) ? this.subSnap() : null;
        let io0 = { cap: this.cap, err: this.errSink, fds: this.fds, mark: this.execSinks.length };
        this.args = args || []; this.name = name; this.flow = ""; this.loopIn = null;
        this.level++;
        if (this.level === 1) { this.steps = 0; this.t0 = Date.now(); }
        if (script) this.depth++;
        if (so) {
            this.optE = this.optU = this.optX = this.optPf = this.optF = this.optC = this.optN = this.optA = this.optV = this.optT = this.optK = this.optP = false;
            this.optHash = true; this.optHistory = true; this.optComments = true;
            this.shlvl++;
            this.cond = 0; this._optSub = 0; this._optLast = ""; this.opts2 = {}; this.shopt.expand_aliases = false;
            this.trapExit = this.trapErr = this.trapDebug = this.trapReturn = null;
        }
        try {
            if (this.level > 32) throw new Error("nesting too deep (32)");
            let src = String(text).replace(/\r\n?/g, "\n");
            if (src.indexOf("<<") >= 0) src = this.heredoc(src);
            let svSrc = this.srcLines, svShown = this.srcShown;
            this.srcLines = src.split("\n"); this.srcShown = this.optV ? 0 : 1;
            let lines = this.joinLines(this.split(src, [";;&", ";&", ";;", ";", "\n"]));
            let nodes = this.parseBlock(this.norm(lines), { i: 0 }, []);
            try { if (!this.optN) this.exec(nodes); } finally { this.srcLines = svSrc; this.srcShown = svShown; }
            if (so && this.trapExit) { let t = this.trapExit, rc0 = this.rc; this.trapExit = null; this.run(t, this.name, this.args, false); this.rc = rc0; }
        } catch (e) { ErrLog.note("Shell.run2:14944", e);
            let bad = !!(e && /^syntax error/.test(e.message));
            let tr = !bad && e && e.stack ? " | " + String(e.stack).split(/\r?\n/).slice(0, 2).join(" <- ") : "";
            this.T.err("[!] sh (" + this.name + ":" + this.lineno + "): " + (e && e.message ? e.message : e) + tr);
            this.rc = bad ? 2 : 1;
        }
        finally { // AND FINALLYYYYYYYYYY
            let pf = this.flow;
            this.level--;
            if ((script && !keep) || this.level === 0) {
                this.closeExecSinks(io0.mark);
                this.cap = io0.cap; this.errSink = io0.err; this.fds = io0.fds;
            }
            if (script) this.depth--;
            if (so) this.subRestore(so);
            if (keep && pf === "exit") sv.f = pf;
            this.args = sv.a; this.name = sv.n; this.flow = sv.f; this.loopIn = sv.l; this.lineno = sv.ln; this.cond = sv.c;
        }
    },
    onFail(s) {
        if (s && /^\s*!/.test(s)) return;
        if (this.trapErr && !this.inTrap) {
            let rc0 = this.rc; this.inTrap = true;
            try { this.run(this.trapErr, this.name, this.args, false); } finally { this.inTrap = false; }
            this.rc = rc0;
        }
        if (this.optE && !this.flow) this.flow = "exit";
    },
    condExec(list) { this.cond++; try { this.exec(list); } finally { this.cond--; } },
    assign(p) {
        let name = this.deref(p[0]), v = p[1], idx = p[2], app = p[3];
        let rm = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(name);
        if (rm && (idx === undefined || idx === null)) { name = rm[1]; idx = rm[2]; }
        if (this.optA) this.exports[name] = true;
		if (this.localUnset) delete this.localUnset[name];
        if (this.ro[name]) { this.T.err("[!] sh: " + name + ": readonly variable"); return false; }
        if (name === "SHELLOPTS" || name === "BASHOPTS" || name === "BASH_VERSINFO") { this.T.err("[!] sh: " + name + ": readonly variable"); return false; }
        if (name === "OPTIND" && v === "1") { this._optGen++; }
        if (idx !== undefined && idx !== null) {
            if (hasOwn(this.assoc, name)) {
                let key = this.expand(idx, false).replace(/^["']|["']$/g, "");
                this.assoc[name][key] = app ? String(this.assoc[name][key] || "") + v : v;
                return;
            }
            let ar = this.arrays[name] || (this.arrays[name] = []), k = parseInt(this.arith(idx), 10);
            if (k < 0) k += this.arrMaxLen(ar);
            if (isNaN(k) || k < 0 || k > 2147483647) { this.T.err("[!] sh: " + name + "[" + idx + "]: bad array subscript"); return; }
            ar[k] = app ? String(ar[k] === undefined ? "" : ar[k]) + v : v;
            return;
        }
        let at = this.attrs[name] || {};
        if (at.i) v = this.arith(app ? (this.val(name, true) + "+(" + v + ")") : v);
        else v = app ? this.val(name, true) + v : v;
        if (at.l) v = String(v).toLowerCase();
        if (at.u) v = String(v).toUpperCase();
        if (!this.setSpecialScalar(name, v)) this.vars[name] = v;
    },
    extChunk(p, i, innerFn) {
        let op = p.charAt(i), n = p.length;
        if ("?*+@!".indexOf(op) < 0 || p.charAt(i + 1) !== "(") return null;
        let d = 1, j = i + 2, q = "", alts = [""];
        while (j < n && d > 0) {
            let ch = p.charAt(j);
            if (q) { if (ch === q) q = ""; alts[alts.length - 1] += ch; j++; continue; }
            if (ch === "\\" && j + 1 < n) { alts[alts.length - 1] += p.substr(j, 2); j += 2; continue; }
            if (ch === "(") d++;
            else if (ch === ")") { if (--d === 0) break; }
            else if (ch === "|" && d === 1) { alts.push(""); j++; continue; }
            alts[alts.length - 1] += ch;
            j++;
        }
        if (d !== 0) return null;
        let body = alts.map(a => innerFn(a)).join("|");
        let r = op === "?" ? "(?:" + body + ")?" : op === "*" ? "(?:" + body + ")*" : op === "+" ? "(?:" + body + ")+" : op === "@" ? "(?:" + body + ")" : "(?:(?!(?:" + body + ")$)[\\s\\S]*?)";
        if (op === "!" && i === 0 && j === n - 1) r = "(?!^(?:" + body + ")$)[\\s\\S]*";
        return { r: r, next: j + 1 };
    },
    posixClassChars(name) {
        const map = {
            alnum: "A-Za-z0-9", alpha: "A-Za-z", ascii: "\\x00-\\x7f", blank: " \\t",
            cntrl: "\\x00-\\x1f\\x7f", digit: "0-9", graph: "\\x21-\\x7e", lower: "a-z",
            print: "\\x20-\\x7e", punct: "!-/:-@\\[-`{-~", space: " \\t\\n\\r\\f\\v",
            upper: "A-Z", word: "A-Za-z0-9_", xdigit: "0-9A-Fa-f"
        };
        return hasOwn(map, name) ? map[name] : null;
    },
    expandBracket(p, start) {
        let i = start + 1, neg = false, out = "";
        if (i < p.length && (p.charAt(i) === "!" || p.charAt(i) === "^")) { neg = true; i++; }
        if (i < p.length && p.charAt(i) === "]") { out += "\\]"; i++; }
        while (i < p.length) {
            let ch = p.charAt(i);
            if (ch === "]") return { r: "[" + (neg ? "^" : "") + out + "]", next: i + 1 };
            if (ch === "[" && p.charAt(i + 1) === ":") {
                let ce = p.indexOf(":]", i + 2);
                if (ce > 0) {
                    let cls = this.posixClassChars(p.slice(i + 2, ce));
                    if (cls !== null) { out += cls; i = ce + 2; continue; }
                }
            }
            if (ch === "\\" && i + 1 < p.length) { out += "\\\\" + p.charAt(i + 1); i += 2; continue; }
            out += ch === "\\" ? "\\\\" : (ch === "[" ? "\\[" : ch);
            i++;
        }
        return null;
    },
    globRe(p, free, nocase) {
        let re = "", i = 0, n = p.length;
        while (i < n) {
            if (p.charAt(i) === "\\" && i + 1 < n) {
                let nx = p.charAt(i + 1);
                re += ("\\^$.+(){}|/[]*?".indexOf(nx) >= 0 ? "\\" : "") + nx;
                i += 2; continue;
            }
            let ex = this.shopt.extglob ? this.extChunk(p, i, sub => this.globRe(sub, true, nocase).source) : null;
            if (ex) { re += ex.r; i = ex.next; continue; }
            let c = p.charAt(i);
            if (c === "*") re += "[\\s\\S]*";
            else if (c === "?") re += "[\\s\\S]";
            else if (c === "[") {
                let br = this.expandBracket(p, i);
                if (br) { re += br.r; i = br.next; continue; }
                re += "\\[";
            }
            else if ("\\^$.+(){}|/".indexOf(c) >= 0) re += "\\" + c;
            else re += c;
            i++;
        }
        try { return new RegExp(free ? re : "^" + re + "$", nocase ? "i" : ""); } catch (e) { ErrLog.note("Shell.globRe:15072", e); return /(?!)/; }
    },
    patExpand(rawPat, quoted) {
        let parts = [], s = String(rawPat), i = 0, n = s.length;
        const pushLit = txt => {
            for (let q = 0; q < txt.length; q++) {
                let ch = txt.charAt(q);
                parts.push(("\\^$.+(){}|/[]*?".indexOf(ch) >= 0) ? "\\" + ch : ch);
            }
        };
        const pushExp = (txt, isQuoted) => {
            if (isQuoted) { pushLit(txt); return; }
            for (let q = 0; q < txt.length; q++) {
                let ch = txt.charAt(q);
                if (ch === "*") parts.push("[\\s\\S]*");
                else if (ch === "?") parts.push("[\\s\\S]");
                else if (ch === "[") {
                    let br = this.expandBracket(txt, q);
                    if (br) { parts.push(br.r); q = br.next - 1; continue; }
                    parts.push("\\[");
                } else if ("\\^$.+(){}|/".indexOf(ch) >= 0) parts.push("\\" + ch);
                else parts.push(ch);
            }
        };
        while (i < n) {
            let c = s.charAt(i);
            if (c === "\\" && i + 1 < n) { pushLit(s.charAt(i + 1)); i += 2; continue; }
            if (c === "'") {
                let j = s.indexOf("'", i + 1); if (j < 0) j = n;
                pushLit(s.slice(i + 1, j)); i = j + 1; continue;
            }
            if (c === '"') {
                let j = i + 1;
                while (j < n && s.charAt(j) !== '"') {
                    if (s.charAt(j) === "\\" && j + 1 < n) { j += 2; continue; }
                    j = (s.charAt(j) === "$" && s.charAt(j + 1) === "(") ? this.close(s, j + 1) : j + 1;
                }
                let inner = s.slice(i + 1, j).replace(/\\([\\"$`])/g, "$1");
                pushLit(this.expand(inner, true));
                i = j + 1; continue;
            }
            if (c === "$") {
                let end = i + 1;
                if (s.charAt(i + 1) === "(") end = this.close(s, i + 1);
                else if (s.charAt(i + 1) === "{") { let be = this.findBraceEnd(s, i + 2); end = be > 0 ? be + 1 : i + 2; }
                else end = i + 1 + (/^(?:\d|[?#@*$\-!]|[A-Za-z_]\w*)/.exec(s.slice(i + 1)) || [""])[0].length;
                pushExp(this.expand(s.slice(i, end), false), false);
                i = end; continue;
            }
            let ex = this.shopt.extglob ? this.extChunk(s, i, sub => this.patExpand(sub, quoted).src) : null;
            if (ex) { parts.push(ex.r); i = ex.next; continue; }
            if (c === "*") parts.push("[\\s\\S]*");
            else if (c === "?") parts.push("[\\s\\S]");
            else if (c === "[") {
                let br = this.expandBracket(s, i);
                if (br) { parts.push(br.r); i = br.next; continue; }
                parts.push("\\[");
            } else if ("\\^$.+(){}|/".indexOf(c) >= 0) parts.push("\\" + c);
            else parts.push(c);
            i++;
        }
        let src = parts.join("");
        return {
            src: src,
            re(free, nocase, anchor) {
                let r = src;
                if (anchor === "#") r = "^" + r;
                else if (anchor === "%") r = r + "$";
                else if (!free) r = "^" + r + "$";
                try { return new RegExp(r, nocase ? "i" : ""); } catch (e) { ErrLog.note("Shell.re:15141", e); return /(?!)/; }
            }
        };
    },
    splitPatRep(body) {
        let i = 0, n = body.length, q = "", patEnd = -1;
        while (i < n) {
            let ch = body.charAt(i);
            if (q) {
                if (q === '"' && ch === "\\" && i + 1 < n) { i += 2; continue; }
                if (ch === q) q = "";
                i++; continue;
            }
            if (ch === "\\" && i + 1 < n) { i += 2; continue; }
            if (ch === "'" || ch === '"') { q = ch; i++; continue; }
            if (ch === "$" && body.charAt(i + 1) === "(") { i = this.close(body, i + 1); continue; }
            if (ch === "$" && body.charAt(i + 1) === "{") { let be = this.findBraceEnd(body, i + 2); i = be > 0 ? be + 1 : i + 2; continue; }
            if (ch === "/") { patEnd = i; break; }
            i++;
        }
        if (patEnd < 0) return { pat: body, rep: "" };
        return { pat: body.slice(0, patEnd), rep: body.slice(patEnd + 1) };
    },
    expandRepStr(rawRep, quoted) {
		let patsubOn = this.shopt.patsub_replacement && !(this.shopt.compat44 || this.shopt.compat43 || this.shopt.compat42 || this.shopt.compat41 || this.shopt.compat40 || this.shopt.compat32 || this.shopt.compat31);
        let exp = this.expand(rawRep, quoted);
        let out = "", i = 0;
        while (i < exp.length) {
            let c = exp.charAt(i);
            if (c === "\\" && i + 1 < exp.length) {
                let nx = exp.charAt(i + 1);
                if (nx === "&" && patsubOn) out += "\u0005";
                else out += nx;
                i += 2; continue;
            }
            if (c === "&" && patsubOn) out += "\u0006";
            else out += c;
            i++;
        }
        return out;
    },
    replacePat(v, rawPat, rawRep, global, quoted) {
        let anchor = "";
        if (!global && (rawPat.charAt(0) === "#" || rawPat.charAt(0) === "%")) {
            anchor = rawPat.charAt(0);
            rawPat = rawPat.slice(1);
        }
        let rep = this.expandRepStr(rawRep, quoted);
        const subRep = m => rep.replace(/\u0006/g, m).replace(/\u0005/g, "&");
        if (rawPat === "") {
            if (anchor === "#") return subRep("") + v;
            if (anchor === "%") return v + subRep("");
            return v;
        }
        let pe = this.patExpand(rawPat, quoted);
        if (anchor === "#" || anchor === "%") {
            let rx = pe.re(true, this.shopt.nocasematch, anchor);
            return v.replace(rx, m => subRep(m));
        }
        if (!global) {
            let rx = pe.re(true, this.shopt.nocasematch, "");
            return v.replace(rx, m => subRep(m));
        }
        let rxSrc = pe.src;
        let rx;
        try { rx = new RegExp(rxSrc, "g" + (this.shopt.nocasematch ? "i" : "")); } catch (e) { ErrLog.note("Shell.replacePat:15206", e); return v; }
        let out = "", pos = 0, m;
        while (pos <= v.length && (m = rx.exec(v)) !== null) {
            out += v.slice(pos, m.index) + subRep(m[0]);
            if (m[0].length === 0) {
                if (m.index >= v.length) break;
                out += v.charAt(m.index);
                pos = rx.lastIndex = m.index + 1;
            } else {
                pos = rx.lastIndex;
                if (pos >= v.length) break;
            }
        }
        if (pos < v.length) out += v.slice(pos);
        return out;
    },
    applyTransform(v, op) {
        v = String(v);
        if (op === "Q") return shellQuoteQ(v);
        if (op === "U") return v.toUpperCase();
        if (op === "L") return v.toLowerCase();
        if (op === "u") return v.charAt(0).toUpperCase() + v.slice(1);
        if (op === "l") return v.charAt(0).toLowerCase() + v.slice(1);
        if (op === "E") return this.ansiC(v, true);
        return v;
    },
    trimPat(v, rawPat, front, longest) {
        let re = this.patExpand(rawPat, false).re(false, this.shopt.nocasematch, "");
        if (front) {
            if (longest) { for (let k = v.length; k >= 0; k--) if (re.test(v.slice(0, k))) return v.slice(k); }
            else { for (let k = 0; k <= v.length; k++) if (re.test(v.slice(0, k))) return v.slice(k); }
        } else {
            if (longest) { for (let k = 0; k <= v.length; k++) if (re.test(v.slice(k))) return v.slice(0, k); }
            else { for (let k = v.length; k >= 0; k--) if (re.test(v.slice(k))) return v.slice(0, k); }
        }
        return v;
    },
    braceExpand(w, d) {
        d = d || 0;
        if (d > 32) throw new Error("brace expansion: nesting too deep (32)");
        if (w.indexOf("{") < 0) return [w];
        for (let i = 0; i < w.length; i++) {
            if (w.charAt(i) !== "{") continue;
            if (i > 0 && w.charAt(i - 1) === "$") continue;
            let depth = 0, j = i, parts = [], last = i + 1;
            for (; j < w.length; j++) {
                let ch = w.charAt(j);
                if (ch === "{") depth++;
                else if (ch === "}") { if (--depth === 0) break; }
                else if (ch === "," && depth === 1) { parts.push(w.slice(last, j)); last = j + 1; }
            }
            if (j >= w.length) continue;
            let body = w.slice(i + 1, j), pre = w.slice(0, i), post = w.slice(j + 1), rm, items = null;
            parts.push(w.slice(last, j));
            if (parts.length > 1) items = parts;
            else if ((rm = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/.exec(body))) {
                let a = +rm[1], b = +rm[2], st = Math.max(1, Math.abs(+(rm[3] || 1))), pad = (/^-?0\d/.test(rm[1]) || /^-?0\d/.test(rm[2])) ? Math.max(rm[1].length, rm[2].length) : 0;
                items = [];
                for (let v = a; (a <= b ? v <= b : v >= b) && items.length < 50000; v += (a <= b ? st : -st)) {
                    let t = String(Math.abs(v));
                    if (pad) while (t.length < pad - (v < 0 ? 1 : 0)) t = "0" + t;
                    items.push((v < 0 ? "-" : "") + t);
                }
            } else if ((rm = /^([A-Za-z])\.\.([A-Za-z])(?:\.\.(-?\d+))?$/.exec(body))) {
                let a = rm[1].charCodeAt(0), b = rm[2].charCodeAt(0), st = Math.max(1, Math.abs(+(rm[3] || 1)));
                items = [];
                for (let v = a; a <= b ? v <= b : v >= b; v += a <= b ? st : -st) items.push(String.fromCharCode(v));
            }
            if (!items) continue;
            let res = [];
            items.forEach(it => { this.braceExpand(pre + it + post, d + 1).forEach(x => res.push(x)); });
            if (res.length > 20000) throw new Error("brace expansion: too many results (limit 20000)");
            return res;
        }
        return [w];
    },
    globWords(list) {
        if (this.optF) return list;
        let out = [];
        list.forEach(w => {
            if (!/[*?[]/.test(w) && !(this.shopt.extglob && /[@!+*?]\(/.test(w))) { out.push(w); return; }
            let hits = this.T.globList([w]);
            if (hits._miss) {
                if (this.shopt.failglob) throw new Error("no match: " + w);
                if (!this.shopt.nullglob) out.push(w);
                return;
            }
            let cwd = /^(?:[\\\/~]|[A-Za-z]:)/.test(w) ? "" : this.T.shellCwd();
            let dot = /^\.[\\\/]/.test(w) ? w.slice(0, 2) : "", up = /(?:^|[\\\/])\.\.(?:[\\\/]|$)/.test(w);
            hits.forEach(h => {
                if (up || !cwd || h.indexOf(cwd) !== 0 || !/^[\\\/]/.test(h.slice(cwd.length))) { out.push(h); return; }
                let rel = h.slice(cwd.length + 1);
                out.push(dot + (w.indexOf("/") >= 0 ? rel.replace(/\\/g, "/") : rel));
            });
        });
        return out;
    },
    getElem(name, idxExpr, quoted, soft) {
        name = this.deref(name);
        if (name === "BASH_LINENO") {
            let li = parseInt(this.arith(idxExpr), 10);
            if (li < 0) li += this.callLines.length;
            return this.callLines[li] === undefined ? "" : String(this.callLines[li]);
        }
        if (name === "PIPESTATUS") {
            let pi = parseInt(this.arith(idxExpr), 10);
            if (pi < 0) pi += this.pipestatus.length;
            return this.pipestatus[pi] === undefined ? "" : String(this.pipestatus[pi]);
        }
        if (name === "FUNCNAME") {
            let fi = parseInt(this.arith(idxExpr), 10);
            if (fi < 0) fi += this.funcStack.length;
            return this.funcStack[fi] === undefined ? "" : String(this.funcStack[fi]);
        }
        if (name === "BASH_SOURCE") {
            let bi = parseInt(this.arith(idxExpr), 10);
            if (bi < 0) bi += this.sourceStack.length;
            return this.sourceStack[bi] === undefined ? "" : String(this.sourceStack[bi]);
        }
        if (name === "DIRSTACK") {
            let ds = this.dirStack(), di = parseInt(this.arith(idxExpr), 10);
            if (di < 0) di += ds.length;
            return ds[di] === undefined ? "" : String(ds[di]);
        }
        if (name === "BASH_VERSINFO") {
            let bv = this.bashVersInfo(), vi = parseInt(this.arith(idxExpr), 10);
            if (vi < 0) vi += bv.length;
            return bv[vi] === undefined ? "" : String(bv[vi]);
        }
        if (hasOwn(this.assoc, name)) {
            let key = this.expand(idxExpr, quoted).replace(/^["']|["']$/g, "");
            if (hasOwn(this.assoc[name], key)) return String(this.assoc[name][key]);
            if (this.optU && !soft) throw new Error(name + "[" + idxExpr + "]: unbound variable");
            return "";
        }
        let ar = this.arrays[name] || [], k = parseInt(this.arith(idxExpr), 10);
        if (k < 0) k += this.arrMaxLen(ar);
        if (k >= 0 && hasOwn(ar, k)) return String(ar[k]);
        if (this.optU && !soft) throw new Error(name + "[" + idxExpr + "]: unbound variable");
        return "";
    },
    sliceStr(v, offExpr, lenExpr) {
        v = String(v);
        let off = offExpr.trim() === "" ? 0 : parseInt(this.arith(offExpr), 10);
        if (off < 0) off = Math.max(0, v.length + off);
        if (lenExpr === undefined) return v.slice(off);
        let len = parseInt(this.arith(lenExpr), 10);
        if (len >= 0) return v.substr(off, len);
        let end = v.length + len;
        return end > off ? v.slice(off, end) : "";
    },
    paramExp(b, quoted) { // guys trust me it's readable; the readable in question:
        let m, v;
        if ((m = /^([#!]?)([A-Za-z_]\w*)([\s\S]*)$/.exec(b)) && hasOwn(this.refs, m[2]) && !(m[1] === "!" && m[3] === "")) b = m[1] + this.deref(m[2]) + m[3];
        if (b === "#") return String(this.args.length);
        let wide = this.wideExp(b);
        if (wide) return wide.star ? this.ifsJoin(wide.list) : wide.list.join(" ");
        if ((m = /^([A-Za-z_]\w*|\d+)@([aAKkP])$/.exec(b))) {
            if (m[2] === "P") return this.promptExpand(this.val(m[1]));
            if (m[2] === "a") return this.attrFlags(m[1]);
            if (m[2] === "A") return this.declString(m[1]);
            return hasOwn(this.vars, m[1]) || hasOwn(this.arrays, m[1]) ? this.applyTransform(this.val(m[1]), "Q") : "";
        }
        if ((m = /^([A-Za-z_]\w*)\[([^\]]+)\](:?[-=+?]|##|#|%%|%|\^\^|\^|,,|,|@[QULulE])([\s\S]*)$/.exec(b))) {
            let name = m[1], idx = m[2], op = m[3], word = m[4];
            v = this.getElem(name, idx, quoted, /^:?[-=+?]$/.test(op));
            if (!/^:?[-=+?]$/.test(op)) return this.modValue(v, op + word);
            let isSet;
            if (hasOwn(this.assoc, name)) isSet = hasOwn(this.assoc[name], this.expand(idx, false).replace(/^["']|["']$/g, ""));
            else {
                let ar = this.arrays[name] || [], k = parseInt(this.arith(idx), 10);
                if (k < 0) k += this.arrMaxLen(ar);
                isSet = hasOwn(ar, k);
            }
            let bad = op.charAt(0) === ":" ? v === "" : !isSet, o = op.charAt(op.length - 1);
            if (o === "+") return bad ? "" : this.expand(word, quoted);
            if (!bad) return v;
            if (o === "-") return this.expand(word, quoted);
            if (o === "=") { v = this.expand(word, quoted); this.assign([name, v, idx, false]); return v; }
            throw new Error(name + ": " + (this.expand(word, quoted) || "parameter null or not set"));
        }
        if ((m = /^!([A-Za-z_]\w*)[*@]$/.exec(b))) {
            let pfx = m[1], ks = [];
            Object.keys(this.vars).forEach(k => { if (k.indexOf(pfx) === 0) ks.push(k); });
            Object.keys(this.arrays).forEach(k => { if (k.indexOf(pfx) === 0 && ks.indexOf(k) < 0) ks.push(k); });
            Object.keys(this.assoc).forEach(k => { if (k.indexOf(pfx) === 0 && ks.indexOf(k) < 0) ks.push(k); });
            Object.keys(this.refs).forEach(k => { if (k.indexOf(pfx) === 0 && ks.indexOf(k) < 0) ks.push(k); });
            return ks.sort().join(" ");
        }
        if ((m = /^(@|\*|[A-Za-z_]\w*\[[@*]\]|\w+|[?#@*$-])@([QqUuLlE])$/.exec(b))) {
            if (m[1] === "@" || m[1] === "*" || /\[[@*]\]$/.test(m[1])) {
                let sp = this.expandSpread(m[1] === "*" ? "@" : m[1].replace("[*]", "[@]"));
                let mapped = (sp || []).map(x => this.applyTransform(x, m[2]));
                return (m[1] === "*" || /\[\*\]$/.test(m[1])) ? this.ifsJoin(mapped) : mapped.join(" ");
            }
            return this.applyTransform(this.val(m[1]), m[2]);
        }
		if ((m = /^!([A-Za-z_]\w*)(:?[-=+?]|##|#|%%|%|\/\/?|\^\^|\^|,,|,|@[QULulE])([\s\S]*)$/.exec(b))) {
			let tgt = this.val(m[1]);
			if (!/^[A-Za-z_]\w*(\[[^\]]+\])?$/.test(tgt)) return "";
			return this.paramExp(tgt + m[2] + m[3], quoted);
		}
        if ((m = /^!([A-Za-z_]\w*)$/.exec(b))) {
            if (hasOwn(this.refs, m[1])) return this.refs[m[1]];
            let tgt = this.val(m[1]);
            if (/^[A-Za-z_]\w*\[[^\]]+\]$/.test(tgt)) return this.paramExp(tgt, quoted);
            return this.val(tgt);
        }
        if ((m = /^#(@|\*|[A-Za-z_]\w*\[[@*]\])$/.exec(b))) {
            if (m[1] === "@" || m[1] === "*") return String(this.args.length);
            let nm = m[1].replace(/\[[@*]\]$/, "");
            if (nm === "PIPESTATUS") return String(this.pipestatus.length);
            if (nm === "FUNCNAME") return String(this.funcStack.length);
            if (nm === "BASH_SOURCE") return String(this.sourceStack.length);
            if (nm === "BASH_LINENO") return String(this.callLines.length);
            if (nm === "DIRSTACK") return String(this.dirStack().length);
            if (nm === "BASH_VERSINFO") return String(this.bashVersInfo().length);
            if (hasOwn(this.assoc, nm)) return String(Object.keys(this.assoc[nm]).length);
            return String(this.sparseKeys(this.arrays[nm] || []).length);
        }
        if ((m = /^#([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(b))) {
            return String(this.getElem(m[1], m[2], quoted).length);
        }
        if ((m = /^!([A-Za-z_]\w*)\[[@*]\]$/.exec(b))) {
            let list = this.expandSpread("!" + m[1] + "[@]") || [];
            return list.join(" ");
        }
        if ((m = /^([A-Za-z_]\w*)\[([@*])\]$/.exec(b))) {
            let list = this.expandSpread(m[1] + "[@]") || [];
            return m[2] === "*" ? this.ifsJoin(list) : list.join(" ");
        }
        if ((m = /^(@|\*|[A-Za-z_]\w*\[[@*]\])(?::([^:]*)(?::([\s\S]*))?)$/.exec(b))) { // FUCK YOU
            let sp = this.expandSpread(m[1].replace("*", "@").replace("[*]", "[@]")) || [];
            let list = m[1] === "@" || m[1] === "*" ? [this.name].concat(sp) : sp;
            let off = m[2].trim() === "" ? (m[1] === "@" || m[1] === "*" ? 1 : 0) : parseInt(this.arith(m[2]), 10);
            if (off < 0) off = Math.max(0, list.length + off);
            list = list.slice(off);
            if (m[3] !== undefined) {
                let len = parseInt(this.arith(m[3]), 10);
                list = len < 0 ? [] : list.slice(0, len);
            }
            return (m[1] === "*" || /\[\*\]$/.test(m[1])) ? this.ifsJoin(list) : list.join(" ");
        }
        if ((m = /^([A-Za-z_]\w*)\[([^\]]+)\]:([^:]*)(?::([\s\S]*))?$/.exec(b))) {
            return this.sliceStr(this.getElem(m[1], m[2], quoted), m[3], m[4]);
        }
        if ((m = /^([A-Za-z_]\w*\[[@*]\]|[A-Za-z_]\w*\[[^\]]+\])(\/\/?)([\s\S]*)$/.exec(b))) {
            let pr = this.splitPatRep(m[3]), glob = m[2] === "//";
            if (/\[[@*]\]$/.test(m[1])) {
                let sp = this.expandSpread(m[1].replace("[*]", "[@]")) || [];
                let out = sp.map(x => this.replacePat(x, pr.pat, pr.rep, glob, quoted));
                return /\[\*\]$/.test(m[1]) ? this.ifsJoin(out) : out.join(" ");
            }
            let em = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(m[1]);
            return this.replacePat(this.getElem(em[1], em[2], quoted), pr.pat, pr.rep, glob, quoted);
        }
        if ((m = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(b))) {
            return this.getElem(m[1], m[2], quoted);
        }
        if ((m = /^#(\w+)$/.exec(b))) return String(this.val(m[1]).length);
        if ((m = /^(\w+)(:?)([-=+?])([\s\S]*)$/.exec(b))) {
            let name = m[1], colon = m[2] === ":", op = m[3], word = m[4];
            v = this.val(name, true);
            let isArg = /^\d+$/.test(name) && (name === "0" || +name <= this.args.length);
            let isDyn = (["-","?","#","@","*","$","!","_","PWD","UID","EUID","USER","HOSTNAME","HOSTTYPE","OSTYPE","MACHTYPE","SHLVL","EPOCHSECONDS","EPOCHREALTIME","RANDOM","SRANDOM","SECONDS","BASH_VERSION","BASH_VERSINFO","DIRSTACK","PPID","BASHPID","BASH_SUBSHELL","BASH_ARGV0","SHELLOPTS","BASHOPTS","LINENO","IFS","PIPESTATUS"].indexOf(name) >= 0) || (name === "OLDPWD" && !!AppState.shellPrev) || (name === "BASH_COMMAND" && !!this.bashCmd) || (name === "BASH_EXECUTION_STRING" && !!this.execStr) || (name === "FUNCNAME" && this.funcStack.length > 0) || (name === "BASH_LINENO" && this.callLines.length > 0) || (name === "BASH_SOURCE" && (this.sourceStack.length > 0 || this.funcStack.length > 0 || this.depth > 0));
            let isSet = isArg || hasOwn(this.vars, name) || hasOwn(this.arrays, name) || hasOwn(this.assoc, name) || F2kEnv.get(name) !== null || isDyn;
            let bad = colon ? v === "" : !isSet;
            if (op === "-") return bad ? this.expand(word, quoted) : v;
            if (op === "=") {
                if (bad) {
                    if (this.ro[name]) throw new Error(name + ": readonly variable");
                    v = this.expand(word, quoted); this.vars[name] = v;
                }
                return v;
            }
            if (op === "+") return bad ? "" : this.expand(word, quoted);
            if (bad) throw new Error(name + ": " + (this.expand(word, quoted) || "parameter null or not set"));
            return v;
        }
        if ((m = /^(\w+|-)(##|#|%%|%)([\s\S]*)$/.exec(b))) { // yes i can read it
            return this.trimPat(this.val(m[1]), m[3], m[2].charAt(0) === "#", m[2].length === 2);
        }
        if ((m = /^(\w+|-)(\/\/?)([\s\S]*)$/.exec(b))) {
            let pr = this.splitPatRep(m[3]);
            return this.replacePat(this.val(m[1]), pr.pat, pr.rep, m[2] === "//", quoted);
        }
        if ((m = /^(\w+|-)(\^\^|,,|\^|,)(?:\[([^\]]+)\]|([\s\S]*))?$/.exec(b))) {
            v = this.val(m[1]);
            let op = m[2], pat = m[3] ? "[" + m[3] + "]" : (m[4] || "");
            let rx = pat ? this.patExpand(pat, false).re(false, this.shopt.nocasematch, "") : null;
            let cvt = ch => (op === "^" || op === "^^") ? ch.toUpperCase() : ch.toLowerCase();
            if (op === "^" || op === ",") {
                if (!v) return "";
                return (!rx || rx.test(v.charAt(0))) ? cvt(v.charAt(0)) + v.slice(1) : v;
            }
            let out = "";
            for (let k = 0; k < v.length; k++) {
                let ch = v.charAt(k);
                out += (!rx || rx.test(ch)) ? cvt(ch) : ch;
            }
            return out;
        }
        if ((m = /^(\w+|-):([^:]*)(?::([\s\S]*))?$/.exec(b))) {
            return this.sliceStr(this.val(m[1]), m[2], m[3]);
        }
        if ((m = /^(\w+|[?#@*$-])$/.exec(b))) return this.val(m[1]);
        return null;
    },
    findHeredocOp(line) {
        let i = 0, n = line.length, ctx = [{ q: "", arith: 0, paren: 0 }];
        while (i < n) {
            let top = ctx[ctx.length - 1], ch = line.charAt(i);
            if (top.q) {
                if (top.q === '"' && ch === "\\" && i + 1 < n) { i += 2; continue; }
                if (top.q === '"' && line.substr(i, 3) === "$((") { top.arith++; i += 3; continue; }
                if (top.q === '"' && line.substr(i, 2) === "$(") { ctx.push({ q: "", arith: 0, paren: 1 }); i += 2; continue; }
                if (top.arith > 0 && line.substr(i, 2) === "))") { top.arith--; i += 2; continue; }
                if (ch === top.q && top.arith === 0) top.q = "";
                i++; continue;
            }
            if (ch === "\\" && i + 1 < n) { i += 2; continue; }
            if (ch === "'" || ch === '"') { top.q = ch; i++; continue; }
            if (ch === "#" && (i === 0 || /[\s;|&(]/.test(line.charAt(i - 1)))) break;
            if (line.substr(i, 3) === "$((") { top.arith++; i += 3; continue; }
            if (line.substr(i, 2) === "$(") { ctx.push({ q: "", arith: 0, paren: 1 }); i += 2; continue; }
            if (line.substr(i, 2) === "((" && (i === 0 || /[\s;|&(]/.test(line.charAt(i - 1)))) { top.arith++; i += 2; continue; }
            if (top.arith > 0 && line.substr(i, 2) === "))") { top.arith--; i += 2; continue; }
            if (top.arith === 0 && ch === "(") { top.paren++; i++; continue; }
            if (top.arith === 0 && ch === ")") {
                if (ctx.length > 1 && top.paren === 1) ctx.pop();
                else if (top.paren > 0) top.paren--;
                i++; continue;
            }
            if (top.arith === 0 && line.substr(i, 3) === "<<<") { i += 3; continue; }
            if (top.arith === 0 && line.substr(i, 2) === "<<") {
                let m = /^<<(-?)\s*((?:'[^']*'|"[^"]*"|\\.|[^\s;|&<>()'"\\])+)(.*)$/.exec(line.slice(i));
                if (m) return { pre: line.slice(0, i), m: m };
            }
            i++;
        }
        return null;
    },
    heredoc(src) {
        let L = src.split("\n"), out = [];
        for (let i = 0; i < L.length; i++) {
            let line = L[i], hit = this.findHeredocOp(line);
            if (!hit) { out.push(line); continue; }
            let built = "", rest = line, j = i + 1;
            while (hit) {
                let m = hit.m, strip = m[1] === "-", rawDel = m[2], tail = m[3] || "", qd = false, delim = "";
                for (let di = 0; di < rawDel.length; di++) {
                    let dc = rawDel.charAt(di);
                    if (dc === "'" || dc === '"') {
                        qd = true;
                        let de = rawDel.indexOf(dc, di + 1);
                        if (de < 0) { delim += rawDel.slice(di + 1); break; }
                        delim += rawDel.slice(di + 1, de); di = de;
                    } else if (dc === "\\" && di + 1 < rawDel.length) { qd = true; delim += rawDel.charAt(++di); }
                    else delim += dc;
                }
                let body = [], found = false;
                for (; j < L.length; j++) {
                    let t = strip ? L[j].replace(/^\t+/, "") : L[j];
                    if (t === delim) { found = true; j++; break; }
                    body.push(t);
                }
                if (!found) throw new Error("syntax error: unexpected end of file (wanted `" + delim + "')");
                if (!body.length) {
                    built += hit.pre + "< /dev/null";
                } else {
                    let text = body.join("\n"), enc;
                    if (qd) {
                        enc = "'" + text.replace(/'/g, "'\\''") + "'";
                    } else {
                        let s2 = "", k = 0;
                        while (k < text.length) {
                            let ch = text.charAt(k);
                            if (ch === "\\" && text.charAt(k + 1) === "\n") { k += 2; continue; }
                            if (ch === "\\" && k + 1 < text.length) {
                                let nx = text.charAt(k + 1);
                                if (nx === "$" || nx === "`" || nx === "\\") { s2 += "\\" + nx; k += 2; continue; }
                                s2 += "\\\\"; k++; continue;
                            }
                            if (ch === '"') s2 += '\\"';
                            else s2 += ch;
                            k++;
                        }
                        enc = '"' + s2 + '"';
                    }
                    built += hit.pre + "<<< " + enc;
                }
                rest = tail;
                hit = this.findHeredocOp(rest);
            }
            out.push(built + rest);
            i = j - 1;
        }
        return out.join("\n");
    },
    sed(a) {
        let T = this.T, o = unixArgs(a.slice(1), ["e"]), f = o.flags;
        let scripts = (o.multi && o.multi.e && o.multi.e.length) ? o.multi.e.slice() : (o.rest.length ? [o.rest.shift()] : []);
        if (!scripts.length) { T.err("Usage: sed [-nEi] [-e] 'SCRIPT' [FILE...]"); return; }
        let S = scripts.join("\n"), ere = !!(f.E || f.r);
        let mkRe = (p, fl) => { try { return new RegExp(ere ? p : grepBre(p), fl); } catch (e) { ErrLog.note("Shell.mkRe:15605", e); return null; } };
        let cmds = [], k = 0, bad = "", open = [];
        let textArg = () => {
            while (S.charAt(k) === " " || S.charAt(k) === "\t") k++;
            if (S.charAt(k) === "\\") { k++; if (S.charAt(k) === "\n") k++; }
            let r = "";
            while (k < S.length && S.charAt(k) !== "\n") {
                if (S.charAt(k) === "\\" && k + 1 < S.length) k++;
                r += S.charAt(k++);
            }
            return r;
        };
        let rd = dl => {
            let r = "";
            while (k < S.length && S.charAt(k) !== dl) {
                if (S.charAt(k) === "\\" && k + 1 < S.length) { r += (S.charAt(k + 1) === dl ? "" : "\\") + S.charAt(k + 1); k += 2; continue; }
                r += S.charAt(k++);
            }
            k++; return r;
        };
        let readAddr = () => {
            while (k < S.length && S.charAt(k) === " ") k++;
            let ch = S.charAt(k);
            if (ch === "/") { k++; let r = mkRe(rd("/"), ""); if (!r) { bad = "bad regex"; return null; } return { re: r }; }
            if (/\d/.test(ch)) { let mm = /^\d+/.exec(S.slice(k)); k += mm[0].length; return { n: parseInt(mm[0], 10) }; }
            if (ch === "$") { k++; return { last: true }; }
            return undefined;
        };
        while (k < S.length && !bad) {
            while (k < S.length && /[\s;]/.test(S.charAt(k))) k++;
            if (k >= S.length) break;
            let a1 = readAddr(); if (bad) break;
            let a2 = undefined;
            while (k < S.length && S.charAt(k) === " ") k++;
            if (a1 !== undefined && S.charAt(k) === ",") { k++; a2 = readAddr(); if (bad || a2 === undefined) { bad = bad || "bad range"; break; } }
            while (k < S.length && S.charAt(k) === " ") k++;
            let neg = false;
            if (S.charAt(k) === "!") { neg = true; k++; while (k < S.length && S.charAt(k) === " ") k++; }
            let ad = a1 === undefined ? null : { a1: a1, a2: a2, neg: neg, inRange: false };
            let op = S.charAt(k++);
            if ("dpqhHgGxn=".indexOf(op) >= 0 && op) cmds.push({ ad: ad, op: op });
            else if (op === "i" || op === "a" || op === "c") cmds.push({ ad: ad, op: op, text: textArg() });
            else if (op === "{") { open.push(cmds.length); cmds.push({ ad: ad, op: op, end: 0 }); }
            else if (op === "}") { if (!open.length) { bad = "unexpected }"; break; } cmds[open.pop()].end = cmds.length; }
            else if (op === "y") {
                let dl = S.charAt(k++), from = rd(dl), to = rd(dl);
                let un = t => Array.from(t.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\\\/g, "\\"));
                let x = un(from), y = un(to);
                if (x.length !== y.length) { bad = "y strings differ in length"; break; }
                cmds.push({ ad: ad, op: "y", map: new Map(x.map((c, n) => [c, y[n]])) });
            }
            else if (op === "s") {
                let dl = S.charAt(k++);
                if (!dl || /[\s\\]/.test(dl)) { bad = "bad s command"; break; }
                let pat = rd(dl), rep = rd(dl), fl = "", nth = 0, parts = [];
                while (k < S.length && /[gipI0-9]/.test(S.charAt(k))) {
                    let fc = S.charAt(k++);
                    if (/\d/.test(fc)) nth = nth * 10 + (+fc);
                    else fl += fc;
                }
                for (let q = 0; q < rep.length; q++) {
                    let c2 = rep.charAt(q);
                    if (c2 === "\\" && q + 1 < rep.length) { let d = rep.charAt(++q); if (/\d/.test(d)) parts.push({ g: +d }); else parts.push(d === "n" ? "\n" : (d === "t" ? "\t" : d)); }
                    else if (c2 === "&") parts.push({ g: 0 });
                    else parts.push(c2);
                }
                let useG = fl.indexOf("g") >= 0 || nth > 0;
                let re = mkRe(pat, (useG ? "g" : "") + (/[iI]/.test(fl) ? "i" : ""));
                if (!re) { bad = "bad regex"; break; }
                cmds.push({ ad: ad, op: "s", re: re, parts: parts, p: fl.indexOf("p") >= 0, nth: nth, all: fl.indexOf("g") >= 0 });
            } else bad = "unsupported command '" + op + "'";
        }
        if (!bad && open.length) bad = "unmatched {";
        if (bad || !cmds.length) { T.err("[!] sed: " + (bad || "empty script")); return; }
        let matchOne = (a, ps, ln, total) => a.re ? a.re.test(ps) : (a.last ? ln === total : ln === a.n);
        let matchAddr = (ad, ps, ln, total) => {
            if (!ad) return true;
            let hit;
            if (!ad.a2) hit = matchOne(ad.a1, ps, ln, total);
            else if (!ad.inRange) {
                hit = matchOne(ad.a1, ps, ln, total);
                if (hit && !(ad.a2.n && ad.a2.n <= ln)) ad.inRange = true;
            } else {
                hit = true;
                if (matchOne(ad.a2, ps, ln, total)) ad.inRange = false;
            }
            return ad.neg ? !hit : hit;
        };
        let proc = lines => {
            let out = [], total = lines.length, hold = "", quit = false;
            cmds.forEach(c => { if (c.ad) c.ad.inRange = false; });
            for (let li = 0; li < total && !quit; li++) {
                let ps = lines[li], ln = li + 1, del = false, after = [];
                for (let ci = 0; ci < cmds.length && !del && !quit; ci++) {
                    let c = cmds[ci];
                    if (!matchAddr(c.ad, ps, ln, total)) { if (c.op === "{") ci = c.end - 1; continue; }
                    if (c.op === "d") del = true;
                    else if (c.op === "p") out.push(ps);
                    else if (c.op === "=") out.push(String(ln));
                    else if (c.op === "q") quit = true;
                    else if (c.op === "i") out.push(c.text);
                    else if (c.op === "a") after.push(c.text);
                    else if (c.op === "c") { del = true; if (!c.ad || !c.ad.a2 || c.ad.neg || !c.ad.inRange) out.push(c.text); }
                    else if (c.op === "h") hold = ps;
                    else if (c.op === "H") hold += "\n" + ps;
                    else if (c.op === "g") ps = hold;
                    else if (c.op === "G") ps += "\n" + hold;
                    else if (c.op === "x") { let t = ps; ps = hold; hold = t; }
                    else if (c.op === "n") {
                        if (li + 1 >= total) break;
                        if (!f.n) out.push(ps);
                        after.splice(0).forEach(t => out.push(t));
                        ps = lines[++li]; ln = li + 1;
                    }
                    else if (c.op === "y") ps = Array.from(ps).map(ch => c.map.has(ch) ? c.map.get(ch) : ch).join("");
                    else if (c.op === "s") {
                        let parts = c.parts, didMatch = false, occ = 0;
                        let r = ps.replace(c.re, function () {
                            occ++;
                            if (c.nth > 0 && (c.all ? occ < c.nth : occ !== c.nth)) return arguments[0];
                            didMatch = true;
                            let g = arguments, s2 = "";
                            for (let z = 0; z < parts.length; z++) { let pp = parts[z]; s2 += typeof pp === "string" ? pp : (typeof g[pp.g] === "string" ? g[pp.g] : ""); }
                            return s2;
                        });
                        if (didMatch) { ps = r; if (c.p) out.push(ps); }
                    }
                }
                if (!del && !f.n) out.push(ps);
                after.forEach(t => out.push(t));
            }
            return out;
        };
        let files = o.rest.filter(x => x !== "");
        if (f.i) {
            if (!files.length) { T.err("[!] sed: -i needs at least one file"); return; }
            files.forEach(spec => {
                let p = T.fsResolve(spec), t = null;
                if (!T.fsAllow(p, "w", "sed")) return;
                try { if (art1Fso().FileExists(p)) t = readTextUtf8(p); } catch (e) { ErrLog.note("Shell.sed:15744", e); }
                if (t === null) { T.err("sed: " + spec + ": No such file"); return; }
                let ls = t.split(/\r?\n/);
                if (ls.length && ls[ls.length - 1] === "") ls.pop();
                try { let res = proc(ls); writeTextFile(p, res.length ? res.join("\r\n") + "\r\n" : "", true); } catch (e) { ErrLog.note("Shell.sed:15748", e); T.err("[!] sed: " + e.message); }
            });
            return;
        }
        let lines = null;
        if (files.length) {
            lines = [];
            for (let i = 0; i < files.length; i++) {
                let l = this.fileLines(files[i]);
                if (!l) { T.err("sed: " + files[i] + ": No such file"); return; }
                lines = lines.concat(l);
            }
        } else if (this.stdin !== null) lines = this.consumeStdin();
        if (!lines) { T.err("Usage: sed [-nEi] [-e] 'SCRIPT' [FILE...]  or pipe into it"); return; }
        proc(lines).forEach(l => String(l).split("\n").forEach(sub => T.out(sub)));
    },
optGet(n) {
        if (hasOwn(this.optProps, n)) return !!this[this.optProps[n]];
        if (n === "braceexpand") return !this.opts2.nobrace;
        if (n === "errtrace") return !!this.opts2.errtrace;
        if (n === "functrace") return !!this.opts2.functrace;
        if (n === "histexpand") return !this.opts2.nohist;
        return false;
    },
    optPut(n, on) {
        if (hasOwn(this.optProps, n)) {
            this[this.optProps[n]] = on;
            if (n === "interactive-comments") this.shopt.interactive_comments = on;
            return true;
        }
        if (n === "braceexpand") { this.opts2.nobrace = !on; return true; }
        if (n === "errtrace") { this.opts2.errtrace = on; return true; }
        if (n === "functrace") { this.opts2.functrace = on; return true; }
        if (n === "histexpand") { this.opts2.nohist = !on; return true; }
        return false;
    },
    cmdSetOpts(a) {
        let T = this.T, shortMap = { a: "allexport", B: "braceexpand", b: "notify", C: "noclobber", E: "errtrace", e: "errexit", f: "noglob", H: "histexpand", h: "hashall", k: "keyword", m: "monitor", n: "noexec", P: "physical", p: "privileged", T: "functrace", t: "onecmd", u: "nounset", v: "verbose", x: "xtrace" };
        if (a.length === 1) {
            Object.keys(this.vars).sort().forEach(k => T.out(k + "=" + this.vars[k]));
            Object.keys(this.arrays).sort().forEach(k => T.out(this.declString(k).replace(/^declare -\S+ /, "")));
            Object.keys(this.assoc).sort().forEach(k => T.out(this.declString(k).replace(/^declare -\S+ /, "")));
            return;
        }
        const put = (name, on) => {
            if (this.optNames.indexOf(name) < 0) { T.err("set: " + name + ": invalid option name"); this.rc = 1; return false; }
            if (!this.optPut(name, on)) { T.err("[!] set: " + name + ": not supported on this host"); this.rc = 1; return false; }
            return true;
        };
        for (let i = 1; i < a.length; i++) {
            let t = a[i];
            if (t === "--") { this.args = a.slice(i + 1); return; }
            if (t === "-") { this.optX = false; this.optV = false; if (i + 1 < a.length) this.args = a.slice(i + 1); return; }
            if (!/^[-+]/.test(t)) { this.args = a.slice(i); return; }
            let on = t.charAt(0) === "-";
            for (let j = 1; j < t.length; j++) {
                let ch = t.charAt(j);
                if (ch === "o") {
                    let n = a[++i];
                    if (n === undefined) {
                        this.optNames.forEach(x => T.out(on ? x.padEnd(15) + "\t" + (this.optGet(x) ? "on" : "off") : "set " + (this.optGet(x) ? "-o " : "+o ") + x));
                        return;
                    }
                    if (!put(n, on)) return;
                } else if (hasOwn(shortMap, ch)) {
                    if (!put(shortMap[ch], on)) return;
                } else { T.err("[!] set: " + t.charAt(0) + ch + ": invalid option"); this.rc = 2; return; }
            }
        }
    },
    cmdShopt(a) {
        let T = this.T, o = unixArgs(a.slice(1)), f = o.flags, mode = !!(f.s || f.u), pick = o.rest.length > 0;
        if (f.s && f.u) { T.err("shopt: cannot set and unset shell options simultaneously"); this.rc = 1; return; }
        let names = f.o ? this.optNames : Object.keys(this.shopt).sort();
        let get = k => f.o ? this.optGet(k) : !!this.shopt[k];
        let list = pick ? o.rest : names.filter(k => !mode || get(k) === !!f.s);
        let bad = false, all = true;
        list.forEach(k => {
            if (!f.o && mode && pick && this.shoptQuiet.indexOf(k) >= 0) return;
            if (!(f.o ? this.optNames.indexOf(k) >= 0 : hasOwn(this.shopt, k))) {
                T.err(!f.o && this.shoptUnsupported.indexOf(k) >= 0 ? "[!] shopt: " + k + ": not supported on this host" : "shopt: " + k + ": invalid shell option name");
                bad = true; return;
            }
            if (mode && pick) {
                if (f.o) { if (!this.optPut(k, !!f.s)) { T.err("[!] shopt: " + k + ": not supported on this host"); bad = true; } return; }
                if (k === "globasciiranges" && f.u) T.warn("[~] shopt: globasciiranges: ranges stay ASCII on this host");
                this.shopt[k] = !!f.s;
                if (k === "interactive_comments") this.optComments = !!f.s;
                return;
            }
            let on = get(k);
            if (!on) all = false;
            if (f.q) return;
            if (f.p) T.out(f.o ? "set " + (on ? "-o " : "+o ") + k : "shopt " + (on ? "-s " : "-u ") + k);
            else T.out(k.padEnd(15) + "\t" + (on ? "on" : "off"));
        });
        this.syncArgArrays();
        this.rc = bad ? 1 : (((!mode && pick) || f.q) && !all ? 1 : 0);
    },
    syncArgArrays() {
        if (!this.shopt.extdebug) { delete this.arrays.BASH_ARGC; delete this.arrays.BASH_ARGV; return; }
        let fr = (this.depth || this.funcStack.length) ? [this.args].concat(this.argFrames) : [], c = [], v = [];
        fr.forEach(x => { c.push(String(x.length)); for (let k = x.length - 1; k >= 0; k--) v.push(String(x[k])); });
        this.arrays.BASH_ARGC = c; this.arrays.BASH_ARGV = v;
    },
    sigList() {
        let row = [];
        for (let k = 1; k < this.sigNames.length; k++) {
            row.push(String(k).padStart(2) + ") SIG" + this.sigNames[k]);
            if (row.length === 5) { this.T.out(row.join("\t")); row = []; }
        }
        if (row.length) this.T.out(row.join("\t"));
    },
    deliverSignal(n) {
        let name = this.sigNames[n], act = n === 2 ? this.trapInt : (hasOwn(this.sigTraps, name) ? this.sigTraps[name] : null);
        if (act === "") return;
        if (act) {
            if (this.inTrap) return;
            let rc0 = this.rc; this.inTrap = true;
            try { this.run(act, this.name, this.args, false, true); } finally { this.inTrap = false; }
            if (!this.flow) this.rc = rc0;
            return;
        }
        if (n === 17 || n === 18 || n === 23 || n === 28) return;
        if (this.depth > 0 || this.inSub > 0) { this.flow = "exit"; this.rc = 128 + n; }
    },
    killIntercept(parts) {
        let T = this.T, a = parts.slice(1), sig = 15, list = false, i = 0;
        if (!a.length) return false;
        const sigOf = s => { s = String(s).toUpperCase().replace(/^SIG/, ""); if (/^\d+$/.test(s)) return +s <= 31 ? +s : -1; let k = this.sigNames.indexOf(s); return k > 0 ? k : -1; };
        const bad = (m, rc) => { T.err(m); this.rc = rc; return true; };
        for (; i < a.length; i++) {
            let t = a[i];
            if (t === "--") { i++; break; }
            if (t === "-l" || t === "-L") { list = true; continue; }
            if (t === "-s" || t === "-n") {
                let v = a[++i];
                if (v === undefined) return bad("kill: " + t + ": option requires an argument", 2);
                sig = sigOf(v);
                if (sig < 0) return bad("kill: " + v + ": invalid signal specification", 1);
                continue;
            }
            if (/^-[A-Za-z0-9]+$/.test(t)) {
                sig = sigOf(t.slice(1));
                if (sig < 0) return bad("kill: " + t.slice(1) + ": invalid signal specification", 1);
                continue;
            }
            break;
        }
        let rest = a.slice(i);
        if (list) {
            if (!rest.length) { this.sigList(); this.rc = 0; return true; }
            let rc = 0;
            rest.forEach(x => {
                if (/^\d+$/.test(x) && +x >= 1 && +x <= 31) T.out(this.sigNames[+x]);
                else if (sigOf(x) > 0) T.out(String(sigOf(x)));
                else { T.err("kill: " + x + ": invalid signal specification"); rc = 1; }
            });
            this.rc = rc;
            return true;
        }
        if (!rest.length) return bad("kill: usage: kill [-s sigspec | -n signum | -sigspec] pid ... or kill -l [sigspec]", 2);
        let me = String(this.val("$")), meSub = String(this.val("BASHPID")), failed = false, warned = false;
        rest.forEach(t => {
            if (/^%/.test(t)) { T.err("kill: " + t + ": no such job"); failed = true; return; }
            if (!/^\d+$/.test(t)) { T.err("kill: " + t + ": arguments must be process or job IDs"); failed = true; return; }
            if (t === me || t === meSub) { if (sig) this.deliverSignal(sig); return; }
            if (!sig) { T.err("kill: " + t + ": signal 0 is only supported for this shell"); failed = true; return; }
            if (!warned && sig !== 9 && sig !== 15) { warned = true; T.log("[~] kill: Windows has no signal " + this.sigNames[sig] + "; the process is ended instead"); }
            runCmdCaptureAsync("taskkill /F /PID " + t, x => { T.log(x.trim() || "[OK] Killed " + t); Paint.all(); }, 10000);
        });
        if (!this.flow) this.rc = failed ? 1 : 0;
        return true;
    },
    cmdTrap2(a) {
        let T = this.T, args = a.slice(1), plist = false, pAct = false, bad = false;
        const num = s => {
            s = String(s).toUpperCase();
            if (/^\d+$/.test(s)) return +s <= 31 ? +s : -1;
            s = s.replace(/^SIG/, "");
            if (s === "ERR" || s === "DEBUG" || s === "RETURN") return s;
            return this.sigNames.indexOf(s);
        };
        const get = k => k === 0 ? this.trapExit : k === 2 ? this.trapInt : k === "ERR" ? this.trapErr : k === "DEBUG" ? this.trapDebug : k === "RETURN" ? this.trapReturn : (hasOwn(this.sigTraps, this.sigNames[k]) ? this.sigTraps[this.sigNames[k]] : null);
        const put = (k, v) => {
            if (this.subTraps && (k === 0 || k === "ERR" || k === "DEBUG" || k === "RETURN")) delete this.subTraps[k];
            if (k === 0) this.trapExit = v; else if (k === 2) this.trapInt = v; else if (k === "ERR") this.trapErr = v;
            else if (k === "DEBUG") this.trapDebug = v; else if (k === "RETURN") this.trapReturn = v;
            else if (v === null) delete this.sigTraps[this.sigNames[k]]; else this.sigTraps[this.sigNames[k]] = v;
        };
        const label = k => typeof k === "string" ? k : (k === 0 ? "EXIT" : "SIG" + this.sigNames[k]);
        const show = k => { let v = get(k); if ((v === null || v === undefined) && this.subTraps && hasOwn(this.subTraps, k)) v = this.subTraps[k]; if (v !== null && v !== undefined) T.out(pAct ? String(v) : ("trap -- '" + String(v).replace(/'/g, "'\\''") + "' " + label(k))); };
        if (args[0] === "--") args.shift();
        if (args[0] === "-l") { this.sigList(); this.rc = 0; return; }
        if (args[0] === "-p") { plist = true; args.shift(); }
        else if (args[0] === "-P") { pAct = true; args.shift(); }
        if (plist || pAct || !args.length) {
            let all = [0, "ERR", "DEBUG", "RETURN"];
            for (let k = 1; k < this.sigNames.length; k++) all.push(k);
            if (!args.length) { all.forEach(show); this.rc = 0; return; }
            args.forEach(s => { let k = num(s); if (k === -1) { T.err("trap: " + s + ": invalid signal specification"); bad = true; } else show(k); });
            this.rc = bad ? 1 : 0;
            return;
        }
        let v, names;
        if (args.length === 1) { names = [args[0]]; v = null; }
        else { v = args[0] === "-" ? null : args[0]; names = args.slice(1); }
        names.forEach(s => {
            let k = num(s);
            if (k === -1) { T.err("trap: " + s + ": invalid signal specification"); bad = true; return; }
            if (k === 9 || k === 19) { T.err("trap: " + label(k) + ": cannot be trapped"); bad = true; return; }
            put(k, v);
        });
        this.rc = bad ? 1 : 0;
    },
    timeReport(s, pf) {
        let fmt = pf ? "real %2R\nuser %2U\nsys %2S" : (hasOwn(this.vars, "TIMEFORMAT") ? this.vars.TIMEFORMAT : "\nreal\t%3lR\nuser\t%3lU\nsys\t%3lS");
        if (fmt === "") return;
        let text = fmt.replace(/%(\d?)(l?)([RUSP%])/g, (m, d, lg, c) => {
            if (c === "%") return "%";
            if (c === "P") return "0.00";
            let p = d === "" ? 3 : Math.min(3, +d), v = c === "R" ? s : 0;
            return lg ? Math.floor(v / 60) + "m" + (v % 60).toFixed(p) + "s" : v.toFixed(p);
        });
        text.split("\n").forEach(l => this.T.log(l));
    },
    promptExpand(s) {
        let T = this.T, out = "", i = 0, now = new Date(), host = winEnv("COMPUTERNAME") || "localhost";
        const p2 = n => String(n).padStart(2, "0");
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const dfmt = f => { let prev = this.cap, held = []; this.cap = held; try { T.cmdDate(["date", "+" + f]); } finally { this.cap = prev; } return held.map(entryText).join("\n"); };
        while (i < s.length) {
            let c = s.charAt(i), n = s.charAt(i + 1);
            if (c !== "\\" || i + 1 >= s.length) { out += c; i++; continue; }
            i += 2;
            if (n === "a") out += "\x07";
            else if (n === "e") out += "\x1b";
            else if (n === "n") out += "\n";
            else if (n === "r") out += "\r";
            else if (n === "\\") out += "\\";
            else if (n === "[" || n === "]") out += "";
            else if (n === "d") out += days[now.getDay()] + " " + mons[now.getMonth()] + " " + p2(now.getDate());
            else if (n === "D" && s.charAt(i) === "{") { let e = s.indexOf("}", i); if (e < 0) { out += "\\D"; continue; } out += dfmt(s.slice(i + 1, e) || "%X"); i = e + 1; }
            else if (n === "h") out += host.split(".")[0];
            else if (n === "H") out += host;
            else if (n === "j") out += "0";
            else if (n === "l") out += "console";
            else if (n === "s") out += this.name;
            else if (n === "t") out += p2(now.getHours()) + ":" + p2(now.getMinutes()) + ":" + p2(now.getSeconds());
            else if (n === "T") out += p2(now.getHours() % 12 || 12) + ":" + p2(now.getMinutes()) + ":" + p2(now.getSeconds());
            else if (n === "@") out += p2(now.getHours() % 12 || 12) + ":" + p2(now.getMinutes()) + " " + (now.getHours() < 12 ? "AM" : "PM");
            else if (n === "A") out += p2(now.getHours()) + ":" + p2(now.getMinutes());
            else if (n === "u") out += this.val("USER", true);
            else if (n === "v") out += "0.2";
            else if (n === "V") out += "0.2.0";
            else if (n === "w" || n === "W") {
                let cwd = T.shellCwd(), home = stripSlash(F2kEnv.get("HOME") || "");
                let shown = home && cwd.toLowerCase().indexOf(home.toLowerCase()) === 0 && (cwd.length === home.length || /[\\\/]/.test(cwd.charAt(home.length))) ? "~" + cwd.slice(home.length) : cwd;
                shown = shown.replace(/\\/g, "/");
                out += n === "w" ? shown : (shown === "~" || shown === "/" ? shown : shown.replace(/\/+$/, "").replace(/^.*\//, ""));
            }
            else if (n === "!") out += String(AppState.terminalCmdHistory.length + 1);
            else if (n === "#") out += String(this.cmdNum);
            else if (n === "$") out += Root.on ? "#" : "$";
            else if (/[0-7]/.test(n)) { let mo = /^[0-7]{1,3}/.exec(s.slice(i - 1)); out += String.fromCharCode(parseInt(mo[0], 8) & 255); i += mo[0].length - 1; }
            else out += "\\" + n;
        }
        if (this.shopt.promptvars) out = this.expand(out, true);
        return out;
    },
    histOn() { return this.depth === 0 && !this.opts2.nohist; },
    histExpand(line) {
        let h = AppState.terminalCmdHistory, out = "", i = 0, q = false, dq = false, m;
        if ((m = /^\^([^^]+)\^([^^]*)(?:\^([\s\S]*))?$/.exec(line))) {
            if (!h.length) return { err: line + ": event not found" };
            let prev = h[h.length - 1], at = prev.indexOf(m[1]);
            if (at < 0) return { err: "^" + m[1] + ": substitution failed" };
            return { text: prev.slice(0, at) + m[2] + prev.slice(at + m[1].length) + (m[3] || "") };
        }
        const words = k => h[k].match(/\S+/g) || [];
        const pick = (ws, d) => {
            let m2 = /^(?:(\d+|\^|\$)(?:-(\d+|\$)?|(\*))?|(\*))/.exec(d);
            if (!m2) return null;
            const ix = x => x === "^" ? 1 : x === "$" ? ws.length - 1 : parseInt(x, 10);
            if (m2[4]) return { t: ws.slice(1).join(" "), n: m2[0].length };
            let a2 = ix(m2[1]);
            if (m2[3]) return { t: ws.slice(a2).join(" "), n: m2[0].length };
            if (/-/.test(m2[0])) { let b2 = m2[2] ? ix(m2[2]) : ws.length - 2; return { t: ws.slice(a2, b2 + 1).join(" "), n: m2[0].length }; }
            return { t: ws[a2] === undefined ? null : ws[a2], n: m2[0].length };
        };
        while (i < line.length) {
            let c = line.charAt(i);
            if (q) { out += c; if (c === "'") q = false; i++; continue; }
            if (c === "'" && !dq) { q = true; out += c; i++; continue; }
            if (c === '"') { dq = !dq; out += c; i++; continue; }
            if (c === "\\" && i + 1 < line.length) { out += c + line.charAt(i + 1); i += 2; continue; }
            if (c !== "!" || (i >= 2 && line.substr(i - 2, 2) === "${")) { out += c; i++; continue; }
            let rest = line.slice(i + 1);
            if (rest === "" || /^[\s=(]/.test(rest)) { out += c; i++; continue; }
            let ev = -1, used = 0, direct = false;
            if (/^[$^*]/.test(rest)) { ev = h.length - 1; direct = true; }
            else if (rest.charAt(0) === "!") { ev = h.length - 1; used = 1; }
            else if ((m = /^-?\d+/.exec(rest))) { let n = parseInt(m[0], 10); ev = n < 0 ? h.length + n : n - 1; used = m[0].length; }
            else if ((m = /^\?([^?\s]*)\??/.exec(rest))) { for (let k = h.length - 1; k >= 0; k--) if (h[k].indexOf(m[1]) >= 0) { ev = k; break; } used = m[0].length; }
            else if ((m = /^[^\s:;&|<>()'"\\!$^*]+/.exec(rest))) { for (let k = h.length - 1; k >= 0; k--) if (h[k].indexOf(m[0]) === 0) { ev = k; break; } used = m[0].length; }
            else { out += c; i++; continue; }
            let tok = "!" + rest.slice(0, direct ? 1 : used);
            if (ev < 0 || ev >= h.length) return { err: tok + ": event not found" };
            let text = h[ev], ws = words(ev), j = i + 1 + used, dsg = null;
            if (direct) { dsg = pick(ws, rest.charAt(0)); j = i + 2; }
            else if (line.charAt(j) === ":") {
                dsg = pick(ws, line.slice(j + 1));
                if (!dsg) return { err: tok + ":" + line.charAt(j + 1) + (/^[phtresgq&x]/.test(line.charAt(j + 1)) ? ": history modifier not supported" : ": bad word specifier") };
                j += 1 + dsg.n;
            } else if (/^[$^*]/.test(line.charAt(j))) { dsg = pick(ws, line.charAt(j)); j += 1; }
            if (dsg) { if (dsg.t === null) return { err: tok + ": bad word specifier" }; text = dsg.t; }
            out += text; i = j;
        }
        return { text: out };
    },
    helpMatch(pat) {
        let keys = Object.keys(this.helpTable).sort();
        if (!/[*?[]/.test(pat)) return keys.filter(k => k === pat);
        let re = this.globRe(pat, false, false);
        return keys.filter(k => re.test(k));
    },
    helpBash(parts) {
        let T = this.T, a = parts.slice(1), mode = "", i = 0;
        for (; i < a.length; i++) {
            let t = a[i];
            if (t === "--") { i++; break; }
            if (t === "-d" || t === "-s" || t === "-m") mode = t.charAt(1);
            else if (t.length > 1 && t.charAt(0) === "-") { T.err("help: " + t + ": invalid option"); this.rc = 2; return true; }
            else break;
        }
        let names = a.slice(i);
        if (!mode) {
            if (!names.length) return false;
            const guuji = n => { n = n.toLowerCase(); return hasOwn(HELP_DETAILS, n) || hasOwn(HELP_ALIASES, n) || HELP_EXTRA_TOPICS.indexOf(n) >= 0 || ["f2k-art1", "f2k-art2", "profile", "db"].indexOf(n) >= 0; };
            if (names.some(guuji) || !names.some(n => this.helpMatch(n).length)) return false;
        }
        if (!names.length) { T.err("[!] help: -" + mode + " needs a pattern"); this.rc = 1; return true; }
        let found = false;
        names.forEach(n => this.helpMatch(n).forEach(k => {
            found = true;
            let e = this.helpTable[k];
            if (mode === "d") T.out(k + " - " + e[1]);
            else if (mode === "s") T.out(k + ": " + e[0]);
            else if (mode === "m") { T.out("NAME"); T.out("    " + k + " - " + e[1]); T.out(""); T.out("SYNOPSIS"); T.out("    " + e[0]); T.out(""); }
            else { T.out(k + ": " + e[0]); T.out("    " + e[1]); }
        }));
        if (!found) { names.forEach(n => T.err("help: no help topics match `" + n + "'.")); this.rc = 1; } else this.rc = 0;
        return true;
    },
    shellOpts() {
        let on = [];
        if (!this.opts2.nobrace) on.push("braceexpand");
        if (this.opts2.errtrace) on.push("errtrace");
        if (this.opts2.functrace) on.push("functrace");
        if (!this.opts2.nohist) on.push("histexpand");
        Object.keys(this.optProps).forEach(k => { if (this[this.optProps[k]]) on.push(k); });
        return on.sort().join(":");
    },
    bashOpts() {
        return Object.keys(this.shopt).filter(k => this.shopt[k]).sort().join(":");
    },
    expandAliasParts(parts) {
        let seen = {}, out = parts.slice(), al = this.getAliases();
        for (let k = 0; k < 8; k++) {
            let nm = String(out[0] || "");
            if (!hasOwn(al, nm) || seen[nm] || /[|;&<>]/.test(al[nm])) break;
            seen[nm] = true;
            let ex = tokenizeCommand(al[nm]);
            if (!ex.length) break;
            out = ex.concat(out.slice(1));
        }
        return out;
    },
    declString(n) {
        let raw = n;
        if (hasOwn(this.refs, raw)) return "declare -n " + raw + "=" + this.applyTransform(this.refs[raw], "Q");
        n = this.deref(n);
        let fl = this.attrFlags(n), esc = x => String(x).replace(/["\\$`]/g, "\\$&");
        if (n === "DIRSTACK") return "declare -a DIRSTACK=(" + this.dirStack().map((v, k) => "[" + k + ']="' + esc(v) + '"').join(" ") + ")";
        if (n === "BASH_VERSINFO") return "declare -ar BASH_VERSINFO=(" + this.bashVersInfo().map((v, k) => "[" + k + ']="' + esc(v) + '"').join(" ") + ")";
        if (hasOwn(this.assoc, n)) return "declare -" + (fl || "A") + " " + n + "=(" + Object.keys(this.assoc[n]).map(k => "[" + k + ']="' + esc(this.assoc[n][k]) + '" ').join("") + ")";
        if (hasOwn(this.arrays, n)) {
            let ar = this.arrays[n], p = [];
            this.sparseKeys(ar).forEach(k => p.push("[" + k + ']="' + esc(ar[k]) + '"'));
            return "declare -" + (fl || "a") + " " + n + "=(" + p.join(" ") + ")";
        }
        if (!hasOwn(this.vars, n) && F2kEnv.get(n) === null) return "";
        return (fl ? "declare -" + fl + " " : "") + n + "=" + this.applyTransform(this.val(n, true), "Q");
    },
    compGen(acts, prefix) {
        let out = [], T = this.T, fso = art1Fso();
        const add = list => list.forEach(x => { x = String(x); if (x.indexOf(prefix) === 0 && out.indexOf(x) < 0) out.push(x); });
        for (let k = 0; k < acts.length; k++) {
            let act = acts[k];
            if (act === "function") add(Object.keys(this.funcs));
            else if (act === "alias") add(Object.keys(this.getAliases()));
            else if (act === "builtin") add(this.bashBuiltins);
            else if (act === "enabled") add(this.bashBuiltins.filter(b => !this.disabledBuiltins[b]));
            else if (act === "disabled") add(Object.keys(this.disabledBuiltins).filter(b => this.disabledBuiltins[b]));
            else if (act === "job" || act === "running" || act === "stopped") continue;
            else if (act === "command") add(TAB_CMDS.concat(Object.keys(this.getAliases()), Object.keys(this.funcs), this.bashBuiltins.filter(b => !this.disabledBuiltins[b])));
            else if (act === "keyword") add(["if", "then", "elif", "else", "fi", "case", "esac", "for", "select", "while", "until", "do", "done", "in", "function", "time", "{", "}", "!", "[[", "]]", "coproc"]);
            else if (act === "variable") add(Object.keys(this.vars).concat(Object.keys(this.arrays), Object.keys(this.assoc), F2kEnv.names()));
            else if (act === "arrayvar") add(Object.keys(this.arrays).concat(Object.keys(this.assoc)));
            else if (act === "export") add(Object.keys(this.exports));
            else if (act === "shopt") add(Object.keys(this.shopt));
            else if (act === "setopt") add(["allexport", "errexit", "noclobber", "noexec", "noglob", "nounset", "pipefail", "verbose", "xtrace"]);
            else if (act === "file" || act === "directory") {
                let slash = Math.max(prefix.lastIndexOf("/"), prefix.lastIndexOf("\\")), dirPart = prefix.slice(0, slash + 1), base = prefix.slice(slash + 1);
                try {
                    let dirAbs = dirPart ? T.fsResolve(dirPart) : T.shellCwd();
                    if (Perm.check(dirAbs, "r").ok && fso.FolderExists(dirAbs)) {
                        let folder = fso.GetFolder(dirAbs), cnt = 0, names = [];
                        for (let e = new Enumerator(folder.SubFolders); !e.atEnd() && cnt < 1000; e.moveNext(), cnt++) names.push(e.item().Name);
                        if (act === "file") for (let e2 = new Enumerator(folder.Files); !e2.atEnd() && cnt < 2000; e2.moveNext(), cnt++) names.push(e2.item().Name);
                        names.forEach(n => {
                            if (n.indexOf(base) !== 0) return;
                            if (n.charAt(0) === "." && base.charAt(0) !== ".") return;
                            let r = dirPart + n;
                            if (out.indexOf(r) < 0) out.push(r);
                        });
                    }
                } catch (e) { ErrLog.note("Shell.compGen:16174", e); }
            }
            else { this._compBad = act; return null; }
        }
        return out.sort();
    },
    compFor(spec, toks, word, line, cur) {
        let list = [];
        if (spec.W !== undefined) { try { this.words(spec.W).forEach(w => { if (w.indexOf(word) === 0 && list.indexOf(w) < 0) list.push(w); }); } catch (e) { ErrLog.note("Shell.compFor:16182", e); } }
        (this.compGen(spec.acts.filter(x => x !== "file" && x !== "directory"), word) || []).forEach(w => { if (list.indexOf(w) < 0) list.push(w); });
        if (spec.F !== undefined && hasOwn(this.funcs, spec.F)) {
            let words = toks.concat([word]), q = s => "'" + String(s).replace(/'/g, "'\\''") + "'", pc = this.cap, pe = this.errSink;
            this.arrays.COMP_WORDS = words; this.vars.COMP_CWORD = String(words.length - 1); this.vars.COMP_LINE = line; this.vars.COMP_POINT = String(cur); this.arrays.COMPREPLY = [];
            this.cap = []; this.errSink = "null";
            this._curCompOpts = spec.opts || (spec.opts = {});
            try { this.run(spec.F + " " + q(words[0]) + " " + q(word) + " " + q(words.length > 1 ? words[words.length - 2] : ""), this.name, this.args, false, true); }
            catch (e) { ErrLog.note("Shell.compFor:16190", e); }
            finally { this.cap = pc; this.errSink = pe; this._curCompOpts = null; }
            (this.arrays.COMPREPLY || []).forEach(w => { w = String(w); if (list.indexOf(w) < 0) list.push(w); });
            delete this.arrays.COMP_WORDS; delete this.vars.COMP_CWORD; delete this.vars.COMP_LINE; delete this.vars.COMP_POINT; delete this.arrays.COMPREPLY;
        }
        if (!list.length && spec.acts.some(x => x === "file" || x === "directory")) return null;
        return list;
    },
    cmdCompgen(a) {
        let T = this.T, acts = [], wl, pre = "", suf = "", outVar = null, i = 1;
        const map = { a: "alias", b: "builtin", c: "command", d: "directory", e: "export", f: "file", j: "job", k: "keyword", v: "variable" };
        for (; i < a.length; i++) {
            let t = a[i];
            if (t === "--") { i++; break; }
            if (t.charAt(0) !== "-" || t.length < 2) break;
            for (let j = 1; j < t.length; j++) {
                let ch = t.charAt(j);
                if (ch === "W" || ch === "A" || ch === "P" || ch === "S" || ch === "V" || ch === "X" || ch === "F" || ch === "C" || ch === "G") {
                    let val = j + 1 < t.length ? t.slice(j + 1) : a[++i];
                    if (val === undefined) { T.err("[!] compgen: -" + ch + ": option requires an argument"); this.rc = 2; return; }
                    if (ch === "W") wl = val;
                    else if (ch === "A") acts.push(val);
                    else if (ch === "P") pre = val;
                    else if (ch === "S") suf = val;
                    else if (ch === "V") outVar = val;
                    else { T.err("[!] compgen: -" + ch + ": not supported"); this.rc = 2; return; }
                    break;
                }
                if (hasOwn(map, ch)) acts.push(map[ch]);
                else { T.err("[!] compgen: -" + ch + ": invalid option"); this.rc = 2; return; }
            }
        }
        let prefix = a[i] === undefined ? "" : a[i], list = [];
        if (wl !== undefined) this.words(wl).forEach(w => { if (w.indexOf(prefix) === 0 && list.indexOf(w) < 0) list.push(w); });
        let got = this.compGen(acts, prefix);
        if (got === null) { T.err("[!] compgen: " + this._compBad + ": invalid or unsupported action name"); this.rc = 2; return; }
        got.forEach(x => { if (list.indexOf(x) < 0) list.push(x); });
        let finalList = list.map(x => pre + x + suf);
        if (outVar !== null) {
            let nm = this.deref(outVar);
            if (!/^[A-Za-z_]\w*$/.test(nm)) { T.err("[!] compgen: `" + outVar + "': not a valid identifier"); this.rc = 2; return; }
            if (this.ro[nm]) { T.err("[!] compgen: " + nm + ": readonly variable"); this.rc = 1; return; }
            this.arrays[nm] = finalList;
            delete this.vars[nm];
            this.rc = finalList.length ? 0 : 1;
            return;
        }
        if (!finalList.length) { this.rc = 1; return; }
        finalList.forEach(x => T.out(x));
        this.rc = 0;
    },
cmdComplete(a) {
        let T = this.T, i = 1, spec = { acts: [], W: undefined, F: undefined, opts: {} }, print = false, rm = false, any = false;
        let targets = [];
        const short = { a: "alias", b: "builtin", c: "command", d: "directory", e: "export", f: "file", k: "keyword", v: "variable" };
        for (; i < a.length; i++) {
            let t = a[i];
            if (t === "--") { i++; break; }
            if (t.charAt(0) !== "-" || t.length < 2) break;
            for (let j = 1; j < t.length; j++) {
                let ch = t.charAt(j);
                if (ch === "p") print = true;
                else if (ch === "r") rm = true;
                else if (ch === "D") targets.push("\0D");
                else if (ch === "E") targets.push("\0E");
                else if (ch === "I") targets.push("\0I");
                else if (ch === "W" || ch === "A" || ch === "F" || ch === "o") {
                    let val = j + 1 < t.length ? t.slice(j + 1) : a[++i];
                    if (val === undefined) { T.err("[!] complete: -" + ch + ": option requires an argument"); this.rc = 2; return; }
                    if (ch === "W") spec.W = val;
                    else if (ch === "F") spec.F = val;
                    else if (ch === "o") spec.opts[val] = true;
                    else spec.acts.push(val);
                    any = true;
                    break;
                }
                else if (hasOwn(short, ch)) { spec.acts.push(short[ch]); any = true; }
                else { T.err("[!] complete: -" + ch + ": not supported"); this.rc = 2; return; }
            }
        }
        let names = targets.concat(a.slice(i));
        if (print || (!any && !rm && !names.length)) {
            let list = names.length ? names : Object.keys(this.compSpecs).sort(), bad = false;
            list.forEach(n => {
                if (!hasOwn(this.compSpecs, n)) { T.err("complete: " + n.replace("\0", "-") + ": no completion specification"); bad = true; return; }
                let s = this.compSpecs[n], parts = ["complete"];
                Object.keys(s.opts || {}).forEach(op => parts.push("-o " + op));
                s.acts.forEach(x => { let k = Object.keys(short).filter(c => short[c] === x)[0]; parts.push(k ? "-" + k : "-A " + x); });
                if (s.F !== undefined) parts.push("-F " + s.F);
                if (s.W !== undefined) parts.push("-W '" + s.W.replace(/'/g, "'\\''") + "'");
                parts.push(n.charAt(0) === "\0" ? "-" + n.charAt(1) : n);
                T.out(parts.join(" "));
            });
            this.rc = bad ? 1 : 0;
            return;
        }
        if (rm) {
            if (!names.length) { this.compSpecs = {}; this.rc = 0; return; }
            let bad = false;
            names.forEach(n => { if (hasOwn(this.compSpecs, n)) delete this.compSpecs[n]; else { T.err("complete: " + n + ": no completion specification"); bad = true; } });
            this.rc = bad ? 1 : 0;
            return;
        }
        if (!names.length) { T.err("[!] complete: no command name given"); this.rc = 2; return; }
        for (let k = 0; k < spec.acts.length; k++) {
            if (this.compGen([spec.acts[k]], "") === null) { T.err("[!] complete: " + spec.acts[k] + ": invalid or unsupported action name"); this.rc = 2; return; }
        }
        names.forEach(n => { this.compSpecs[n] = { acts: spec.acts.slice(), W: spec.W, F: spec.F, opts: Object.assign({}, spec.opts) }; });
        this.rc = 0;
    },
    cmdCompopt(a) {
        let T = this.T, i = 1, set = {}, clr = {}, names = [], bad = false;
        for (; i < a.length; i++) {
            let t = a[i];
            if (t === "--") { names = names.concat(a.slice(i + 1)); break; }
            if (t === "-D" || t === "-E" || t === "-I") { names.push("\0" + t.charAt(1)); }
            else if ((t === "-o" || t === "+o") && i + 1 < a.length) {
                let op = a[++i];
                if (t.charAt(0) === "-") set[op] = true; else clr[op] = true;
            } else if (/^[-+]/.test(t)) { T.err("[!] compopt: " + t + ": invalid option"); this.rc = 2; return; }
            else { names = names.concat(a.slice(i)); break; }
        }
        let hasChanges = Object.keys(set).length || Object.keys(clr).length;
        if (!names.length) {
            if (this._curCompOpts) {
                if (!hasChanges) { Object.keys(this._curCompOpts).forEach(k => T.out("compopt -o " + k)); }
                else { Object.keys(set).forEach(k => { this._curCompOpts[k] = true; }); Object.keys(clr).forEach(k => delete this._curCompOpts[k]); }
                this.rc = 0; return;
            }
            T.err("compopt: not currently executing completion function"); this.rc = 1; return;
        }
        names.forEach(n => {
            if (!hasOwn(this.compSpecs, n)) { T.err("compopt: " + n + ": no completion specification"); bad = true; return; }
            let opts = this.compSpecs[n].opts || (this.compSpecs[n].opts = {});
            if (!hasChanges) { Object.keys(opts).forEach(k => T.out("compopt -o " + k + " " + n)); return; }
            Object.keys(set).forEach(k => { opts[k] = true; });
            Object.keys(clr).forEach(k => delete opts[k]);
        });
        this.rc = bad ? 1 : 0;
    },
    cmdEnable(a) {
        let T = this.T, o = unixArgs(a.slice(1)), f = o.flags;
        let names = this.bashBuiltins.slice().sort();
        if (f.f || f.d) { T.err("[!] enable: dynamic loading (-f/-d) is not supported on this host"); this.rc = 1; return; }
        if (!o.rest.length) {
            names.forEach(n => {
                let dis = !!this.disabledBuiltins[n], spec = this.specialBuiltins.indexOf(n) >= 0;
                if (f.s && !spec) return;
                if (f.n && !dis) return;
                if (!f.n && !f.a && dis) return;
                T.out("enable " + (dis ? "-n " : "") + n);
            });
            this.rc = 0; return;
        }
        let bad = false;
        o.rest.forEach(n => {
            if (names.indexOf(n) < 0) { T.err("enable: " + n + ": not a shell builtin"); bad = true; return; }
            if (f.p) { T.out("enable " + (this.disabledBuiltins[n] ? "-n " : "") + n); return; }
            if (f.n) this.disabledBuiltins[n] = true; else delete this.disabledBuiltins[n];
        });
        this.rc = bad ? 1 : 0;
    },
    cmdDisown(a) {
        let o = unixArgs(a.slice(1)), f = o.flags;
        if (f.a || f.r) { this.rc = 0; return; }
        this.T.err("disown: " + (o.rest[0] === undefined ? "current" : o.rest[0]) + ": no such job");
        this.rc = 1;
    },
    cmdFc(a) {
        let T = this.T, h = AppState.terminalCmdHistory.slice(), list = false, nonum = false, rev = false, sub = false, ed = null, i = 1;
        for (; i < a.length; i++) {
            let t = a[i];
            if (t === "--") { i++; break; }
            if (!/^-[A-Za-z]+$/.test(t)) break;
            for (let j = 1; j < t.length; j++) {
                let ch = t.charAt(j);
                if (ch === "l") list = true;
                else if (ch === "n") nonum = true;
                else if (ch === "r") rev = true;
                else if (ch === "s") sub = true;
                else if (ch === "e") { ed = j + 1 < t.length ? t.slice(j + 1) : a[++i]; break; }
                else { T.err("[!] fc: -" + ch + ": invalid option"); this.rc = 2; return; }
            }
        }
        if (this.depth === 0 && h.length) h.pop();
        let args = a.slice(i);
        if (ed === "-") sub = true;
        const find = spec => {
            if (/^-?\d+$/.test(spec)) { let n = parseInt(spec, 10), k = n < 0 ? h.length + n : n - 1; return k >= 0 && k < h.length ? k : -1; }
            for (let k = h.length - 1; k >= 0; k--) if (h[k].indexOf(spec) === 0) return k;
            return -1;
        };
        const none = () => { T.err("[!] fc: no command found"); this.rc = 1; };
        if (sub) {
            let pr = args.length && /^[^=]+=/.test(args[0]) ? args.shift() : null;
            let k = args.length ? find(args[0]) : h.length - 1;
            if (k < 0) { none(); return; }
            let cmd = h[k];
            if (pr) { let e = pr.indexOf("="), pat = pr.slice(0, e), at = cmd.indexOf(pat); if (at >= 0) cmd = cmd.slice(0, at) + pr.slice(e + 1) + cmd.slice(at + pat.length); }
            T.pushLog(cmd);
            this.run(cmd, this.name, this.args, false, true);
            return;
        }
        if (!list) { T.err("[!] fc: editing a command needs an editor, use fc -s or fc -l"); this.rc = 1; return; }
        if (!h.length) { none(); return; }
        let first, last;
        if (!args.length) { last = h.length - 1; first = Math.max(0, last - 15); }
        else { first = find(args[0]); last = args[1] !== undefined ? find(args[1]) : h.length - 1; }
        if (first < 0 || last < 0) { none(); return; }
        let idx = [];
        if (first <= last) for (let k = first; k <= last; k++) idx.push(k); else for (let k = first; k >= last; k--) idx.push(k);
        if (rev) idx.reverse();
        idx.forEach(k => T.out((nonum ? "" : String(k + 1)) + "\t" + h[k]));
        this.rc = 0;
    },
    cmdReadonly(a) {
        let T = this.T, o = unixArgs(a.slice(1)), f = o.flags, names = o.rest;
        if (f.f) {
            if (!names.length) { Object.keys(this.funcs).sort().forEach(k => T.out("declare -f " + k)); return; }
            let bad = false;
            names.forEach(k => { if (hasOwn(this.funcs, k)) this.ro["fn:" + k] = true; else { T.err("readonly: " + k + ": not a function"); bad = true; } });
            this.rc = bad ? 1 : 0; return;
        }
        if (!names.length) {
            Object.keys(this.ro).sort().forEach(k => {
                if (/^fn:/.test(k)) return;
                if (hasOwn(this.arrays, k) || hasOwn(this.assoc, k)) T.out(this.declString(k));
                else T.out("declare -r " + k + (hasOwn(this.vars, k) ? "=" + this.applyTransform(this.vars[k], "Q") : ""));
            });
            return;
        }
        names.forEach(x => {
            let m = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(x);
            if (!m) { T.err("[!] readonly: `" + x + "': not a valid identifier"); this.rc = 1; return; }
            if (f.A) {
                if (this.ro[m[1]]) { T.err("[!] readonly: " + m[1] + ": readonly variable"); this.rc = 1; return; }
                if (!hasOwn(this.assoc, m[1])) this.assoc[m[1]] = {};
                delete this.vars[m[1]]; delete this.arrays[m[1]];
                if (m[2] !== undefined && m[2].charAt(0) === "(") {
                    this.words(m[2].slice(1, -1)).forEach(w => {
                        let kv = /^\[([^\]]+)\]=([\s\S]*)$/.exec(w);
                        if (kv) this.assoc[m[1]][kv[1].replace(/^["']|["']$/g, "")] = kv[2];
                    });
                }
            } else if (f.a) {
                if (this.ro[m[1]]) { T.err("[!] readonly: " + m[1] + ": readonly variable"); this.rc = 1; return; }
                if (!hasOwn(this.arrays, m[1])) this.arrays[m[1]] = [];
                delete this.vars[m[1]]; delete this.assoc[m[1]];
                if (m[2] !== undefined) this.arrays[m[1]] = (m[2].charAt(0) === "(" && m[2].charAt(m[2].length - 1) === ")") ? this.words(m[2].slice(1, -1)) : [m[2]];
            } else if (m[2] !== undefined) {
                if (this.ro[m[1]]) { T.err("[!] readonly: " + m[1] + ": readonly variable"); this.rc = 1; return; }
                this.vars[m[1]] = m[2];
            } else if (!hasOwn(this.vars, m[1]) && !hasOwn(this.arrays, m[1]) && !hasOwn(this.assoc, m[1])) this.vars[m[1]] = "";
            this.ro[m[1]] = true;
        });
    },
    saveLocal(n) {
        if (!this.locals || hasOwn(this.locals, n)) return;
        this.locals[n] = {
            ref: hasOwn(this.refs, n) ? this.refs[n] : undefined,
            v: hasOwn(this.vars, n) ? this.vars[n] : undefined,
            a: hasOwn(this.arrays, n) ? this.arrays[n].slice() : undefined,
            o: hasOwn(this.assoc, n) ? Object.assign({}, this.assoc[n]) : undefined,
            ro: !!this.ro[n],
            attr: this.attrs[n] ? Object.assign({}, this.attrs[n]) : undefined
        };
    },
    cmdDeclare(a, isLocal) {
        let T = this.T, o = unixArgs(a.slice(1)), f = o.flags;
        if (f.F) {
            let fnames = o.rest.length ? o.rest : Object.keys(this.funcs).sort(), bad = false;
            fnames.forEach(k => {
                if (!hasOwn(this.funcs, k)) { bad = true; return; }
                if (this.shopt.extdebug && o.rest.length) {
                    let fm = this.funcMeta[k] || { line: 1, src: this.name };
                    T.out(k + " " + fm.line + " " + fm.src);
                } else T.out("declare -f " + k);
            });
            this.rc = bad ? 1 : 0; return;
        }
        if (!isLocal && (!o.rest.length || f.p)) {
            let pick = o.rest.length ? o.rest : null, bad = false;
            let show = (s, k) => {
                if (s.indexOf("declare ") === 0 && hasOwn(this.vars, this.deref(k))) {
                    let dn = this.deref(k), fl = this.attrFlags(dn);
                    return T.out("declare -" + (fl || "-") + " " + dn + '="' + String(this.val(dn, true)).replace(/["\\$`]/g, "\\$&") + '"');
                }
                if (s.indexOf("declare ") !== 0) {
                    let dn = this.deref(k);
                    return T.out("declare -- " + dn + '="' + String(this.val(dn, true)).replace(/["\\$`]/g, "\\$&") + '"');
                }
                T.out(s);
            };
            if (pick) {
                pick.forEach(k => {
                    let s = this.declString(k);
                    if (s) show(s, k);
                    else { T.err("declare: " + k + ": not found"); bad = true; }
                });
            } else {
                let seen = {};
                Object.keys(this.refs).sort().forEach(k => { seen[k] = true; show(this.declString(k), k); });
                Object.keys(this.vars).sort().forEach(k => { if (!seen[k]) { seen[k] = true; show(this.declString(k), k); } });
                Object.keys(this.arrays).sort().forEach(k => { if (!seen[k]) { seen[k] = true; show(this.declString(k), k); } });
                Object.keys(this.assoc).sort().forEach(k => { if (!seen[k]) { seen[k] = true; show(this.declString(k), k); } });
            }
            this.rc = bad ? 1 : 0; return;
        }
        o.rest.forEach(x => {
            if (x === "-" && isLocal && this.locals) {
                if (!hasOwn(this.locals, "-")) {
                    this.locals["-"] = {
                        optA: this.optA, optE: this.optE, optF: this.optF, optC: this.optC, optN: this.optN,
                        optU: this.optU, optV: this.optV, optX: this.optX, optHash: this.optHash, optHistory: this.optHistory,
                        optComments: this.optComments, optT: this.optT, optK: this.optK, optP: this.optP,
                        opts2: Object.assign({}, this.opts2)
                    };
                }
                return;
            }
            let m = /^([A-Za-z_]\w*)(?:(\+?)=([\s\S]*))?$/.exec(x);
            if (!m) { T.err("[!] " + (isLocal ? "local" : "declare") + ": `" + x + "': not a valid identifier"); this.rc = 1; return; }
            let n = m[1], isApp = m[2] === "+", v = m[3];
            if (f.n) {
                if (v === n) { T.err("[!] declare: " + n + ": nameref cannot point to itself"); this.rc = 1; return; }
                if (v !== undefined && v !== "" && !/^[A-Za-z_]\w*(?:\[[^\]]+\])?$/.test(v)) { T.err("[!] declare: `" + v + "': invalid name for a nameref"); this.rc = 1; return; }
                if (isLocal || (this.locals && !f.g)) this.saveLocal(n);
                let target = v !== undefined ? v : (hasOwn(this.vars, n) ? this.vars[n] : "");
                if (target) { this.refs[n] = target; delete this.vars[n]; delete this.arrays[n]; delete this.assoc[n]; }
                return;
            }
            if (!isLocal) n = this.deref(n);
            else if (!hasOwn(this.locals || {}, n)) delete this.refs[n];
            if (this.ro[n]) { T.err("[!] " + (isLocal ? "local" : "declare") + ": " + n + ": readonly variable"); return; }
            if (isLocal || (this.locals && !f.g)) this.saveLocal(n);
            if (f.i || f.l || f.u) {
                let at = this.attrs[n] || (this.attrs[n] = {});
                if (f.i) at.i = true; if (f.l) { at.l = true; delete at.u; } if (f.u) { at.u = true; delete at.l; }
            }
            let isArrLit = v !== undefined && v.charAt(0) === "(" && v.charAt(v.length - 1) === ")";
            if (f.A) {
                if (!hasOwn(this.assoc, n) || isLocal) this.assoc[n] = {};
                delete this.vars[n]; delete this.arrays[n];
                if (isArrLit) {
                    if (!isApp) this.assoc[n] = {};
                    this.words(v.slice(1, -1)).forEach(w => {
                        let kv = /^\[([^\]]+)\]=([\s\S]*)$/.exec(w);
                        if (kv) this.assoc[n][kv[1].replace(/^["']|["']$/g, "")] = kv[2];
                    });
                }
            } else if (f.a || isArrLit) {
                if (!hasOwn(this.arrays, n) || isLocal) this.arrays[n] = (hasOwn(this.vars, n) && this.vars[n] !== "" && !isLocal) ? [this.vars[n]] : [];
                delete this.vars[n]; delete this.assoc[n];
                if (v !== undefined) {
                    if (isArrLit) {
                        let inner = v.slice(1, -1);
                        if (/^\s*\[/.test(inner)) {
                            let ws = this.words(inner), kvs = ws.map(w => /^\[([^\]]+)\]=([\s\S]*)$/.exec(w)).filter(Boolean);
                            let looksNum = kvs.length > 0 && kvs.every(kv => !/^["']/.test(kv[1]) && !this._arithErr && /^-?\d+$/.test(this.arith(kv[1])));
                            if (looksNum) {
                                if (!isApp) this.arrays[n] = [];
                                let ar = this.arrays[n] || (this.arrays[n] = []);
                                kvs.forEach(kv => {
                                    let k = parseInt(this.arith(kv[1]), 10);
                                    if (k < 0) k += this.arrMaxLen(ar);
                                    if (k >= 0 && k <= 2147483647) ar[k] = kv[2];
                                });
                            } else {
                                if (!isApp) this.assoc[n] = {};
                                delete this.arrays[n];
                                kvs.forEach(kv => { this.assoc[n][kv[1].replace(/^["']|["']$/g, "")] = kv[2]; });
                            }
                        } else {
                            this.arrays[n] = (isApp ? this.arrays[n] : []).concat(this.words(inner));
                        }
                    } else this.arrays[n] = [v];
                }
            } else if (v !== undefined) {
                let at = this.attrs[n] || {};
                let base = isApp ? this.val(n, true) : "";
                let nv = (f.i || at.i) ? this.arith(isApp ? (base + "+(" + v + ")") : v) : (base + v);
                if (f.l || at.l) nv = String(nv).toLowerCase();
                if (f.u || at.u) nv = String(nv).toUpperCase();
                this.vars[n] = nv;
                if (n === "OPTIND" && this.vars[n] === "1") this._optGen++;
            } else if (isLocal && !this.shopt.localvar_inherit) {
                delete this.vars[n]; delete this.arrays[n]; delete this.assoc[n];
            } else if (!hasOwn(this.vars, n) && !hasOwn(this.arrays, n)) {
                this.vars[n] = "";
            }
            if (f.r) this.ro[n] = true;
            if (f.x || this.optA) this.exports[n] = true;
        });
    },
    cmdLet(a) {
        if (a.length < 2) { this.T.err("Usage: let EXPR..."); this.rc = 2; return; }
        let r = "0";
        a.slice(1).forEach(e => { r = this.arith(e); });
        this.rc = (this._arithErr || r === "0") ? 1 : 0;
    },
    cmdMapfile(a) {
        let T = this.T, o = unixArgs(a.slice(1), ["n", "s", "d", "O", "C", "c", "u"]), name = this.deref(o.rest[0] || "MAPFILE");
        if (!/^[A-Za-z_]\w*$/.test(name)) { T.err("[!] mapfile: `" + name + "': not a valid identifier"); return; }
        if (this.ro[name]) { T.err("[!] mapfile: " + name + ": readonly variable"); return; }
        if (o.opts.u !== undefined && o.opts.u !== "0") {
            let src = this.fds[o.opts.u];
            if (!src || !src.lines) { T.err("[!] mapfile: " + o.opts.u + ": invalid file descriptor"); this.rc = 1; return; }
            let svIn = this.stdin, i = a.indexOf("-u"), args = a.slice();
            if (i > 0) args.splice(i, 2); else args = args.filter(x => !/^-u\d+$/.test(x));
            this.stdin = src.lines;
            try { this.cmdMapfile(args); } finally { this.stdin = svIn; }
            return;
        }
        if (this.stdin === null) { T.err("Usage: mapfile [-t] [-n N] [-s N] [-d DELIM] [-O ORG] [-C CB [-c Q]] [-u FD] ARRAY < file"); return; }
        let rawLines = this.consumeStdin(), lines;
        if (o.opts.d !== undefined) {
            let dl = o.opts.d === "" ? "\0" : o.opts.d.charAt(0);
            let joined = rawLines.join("\n") + (rawLines.length && !rawLines.noNl ? "\n" : "");
            let sp = joined.split(dl);
            if (sp.length && sp[sp.length - 1] === "") sp.pop();
            lines = o.flags.t ? sp : sp.map(x => x + dl);
        } else {
            lines = o.flags.t ? rawLines : rawLines.map(l => l + "\n");
            if (lines.length && rawLines.noNl && !o.flags.t) lines[lines.length - 1] = rawLines[rawLines.length - 1];
        }
        let skip = o.opts.s !== undefined ? parseInt(o.opts.s, 10) : 0, cnt = parseInt(o.opts.n, 10) || 0;
        let org = o.opts.O !== undefined ? (parseInt(o.opts.O, 10) || 0) : 0;
        let cb = o.opts.C, quant = o.opts.c !== undefined ? (parseInt(o.opts.c, 10) || 5000) : 5000;
        if (isNaN(skip) || skip < 0 || quant < 1) { T.err("[!] mapfile: invalid numeric argument"); return; }
        lines = lines.slice(skip);
        if (cnt > 0) lines = lines.slice(0, cnt);
        let ar = [];
        let q = s => "'" + String(s).replace(/'/g, "'\\''") + "'";
        lines.forEach((v, i) => {
            ar[org + i] = v;
            if (cb && ((i + 1) % quant === 0)) this.run(cb + " " + (org + i) + " " + q(v), this.name, this.args, false, true);
        });
        this.arrays[name] = ar; delete this.vars[name];
    },
    cmdGetopts(a) {
        let T = this.T, spec = a[1], name = a[2];
        if (!spec || !name || !/^[A-Za-z_]\w*$/.test(name)) { T.err("Usage: getopts OPTSTRING NAME [ARGS...]"); this.rc = 2; return; }
        let args = a.length > 3 ? a.slice(3) : this.args, silent = spec.charAt(0) === ":";
        if (silent) spec = spec.slice(1);
        let ind = parseInt(this.vars.OPTIND, 10);
        if (!(ind >= 1)) ind = 1;
        if (this._optLast !== String(ind) || this._optLastGen !== this._optGen) { this._optSub = 0; this._optLastGen = this._optGen; }
        let arg = args[ind - 1];
        if (arg === undefined || arg === "--" || arg === "-" || arg.charAt(0) !== "-") {
            if (arg === "--") ind++;
            this.vars.OPTIND = String(ind); this._optSub = 0; this._optLast = "";
            this.vars[name] = "?"; this.rc = 1; return;
        }
        if (!this._optSub) this._optSub = 1;
        let ch = arg.charAt(this._optSub), pos = spec.indexOf(ch);
        this.vars.OPTARG = "";
        if (pos < 0 || ch === ":") {
            this.vars[name] = "?";
            if (silent) this.vars.OPTARG = ch; else if (this.vars.OPTERR !== "0") T.err("getopts: illegal option -- " + ch);
            this._optSub++;
            if (this._optSub >= arg.length) { this._optSub = 0; ind++; }
        } else if (spec.charAt(pos + 1) === ":") {
            let rest = arg.slice(this._optSub + 1);
            this._optSub = 0;
            if (rest !== "") { this.vars[name] = ch; this.vars.OPTARG = rest; ind++; }
            else if (args[ind] !== undefined) { this.vars[name] = ch; this.vars.OPTARG = args[ind]; ind += 2; }
            else {
                if (silent) { this.vars[name] = ":"; this.vars.OPTARG = ch; }
                else { this.vars[name] = "?"; if (this.vars.OPTERR !== "0") T.err("getopts: option requires an argument -- " + ch); }
                ind++;
            }
        } else {
            this.vars[name] = ch;
            this._optSub++;
            if (this._optSub >= arg.length) { this._optSub = 0; ind++; }
        }
        this.vars.OPTIND = String(ind); this._optLast = String(ind);
        this.rc = 0;
    },
    cmdCommand(a) {
        let T = this.T, i = 1, v = false, useStd = false;
        while (a[i] !== undefined && /^-[pvV]+$/.test(a[i])) {
            if (/[vV]/.test(a[i])) v = true;
            if (/p/.test(a[i])) useStd = true;
            i++;
        }
        if (a[i] === "--") i++;
        let rest = a.slice(i);
        if (!rest.length) { this.rc = v ? 1 : 0; return; }
        if (v) {
            let vb = a.slice(0, i).some(x => /V/.test(x)), bad = false, al = this.getAliases();
            rest.forEach(n => {
                let l = n.toLowerCase(), hit = "";
                if (!useStd && hasOwn(al, n)) hit = vb ? n + " is aliased to `" + al[n] + "'" : "alias " + n + "='" + al[n] + "'";
                else if (!useStd && this.keywords.indexOf(n) >= 0) hit = vb ? n + " is a shell keyword" : n;
                else if (!useStd && hasOwn(this.funcs, n)) hit = vb ? n + " is a function" : n;
                else if (this.isBuiltin(l)) hit = vb ? n + " is a shell builtin" : n;
                else if (this.internalUtils.indexOf(l) >= 0) hit = vb ? n + " is " + n : n;
                else if (this.bashBuiltins.indexOf(l) < 0 && (TAB_CMDS.indexOf(l) >= 0 || FS_DIRECT.indexOf(l) >= 0)) hit = vb ? n + " is a Guuji command" : n;
                else { let fp = this.find(n, true); if (fp) hit = vb ? n + " is " + fp : fp; }
                if (hit) T.out(hit);
                else { bad = true; if (vb) T.err("command: " + n + ": not found"); }
            });
            this.rc = bad ? 1 : 0;
            return;
        }
        let sv = T._inAlias, svFn = this.funcs[rest[0]];
        T._inAlias = true;
        if (hasOwn(this.funcs, rest[0])) delete this.funcs[rest[0]];
        try { T.dispatch(rest); } finally { if (svFn !== undefined) this.funcs[rest[0]] = svFn; T._inAlias = sv; }
    },
    cmdExpr(a) {
        let args = a.slice(1);
        if (!args.length) { this.T.err("Usage: expr 1 + 2   |   expr STR : REGEX"); this.rc = 2; return; }
        if (args.length === 3 && args[1] === ":") {
            let str = String(args[0]), pat = grepBre(args[2]);
            let rx;
            try { rx = new RegExp("^" + pat); } catch (e) { ErrLog.note("Shell.cmdExpr:16707", e); this.T.err("expr: invalid regex"); this.rc = 2; return; }
            let m = rx.exec(str);
            if (!m) {
                let hasGrp = /\\\(/.test(args[2]);
                this.T.out(hasGrp ? "" : "0");
                this.rc = 1;
            } else if (m.length > 1) {
                let g = m[1] === undefined ? "" : m[1];
                this.T.out(g);
                this.rc = g === "" ? 1 : 0;
            } else {
                this.T.out(String(m[0].length));
                this.rc = m[0].length === 0 ? 1 : 0;
            }
            return;
        }
        if (args[0] === "length" && args.length === 2) { let l = String(args[1]).length; this.T.out(String(l)); this.rc = l ? 0 : 1; return; }
        if (args[0] === "substr" && args.length === 4) {
            let pos = parseInt(args[2], 10) - 1, len = parseInt(args[3], 10);
            let sub = (pos >= 0 && len > 0) ? String(args[1]).substr(pos, len) : "";
            this.T.out(sub); this.rc = sub ? 0 : 1; return;
        }
        let e = args.join(" ").replace(/\\/g, "");
        let r = this.arith(e);
        if (this._arithErr) { this.T.err("expr: syntax error"); this.rc = 2; return; }
        this.T.out(r);
        this.rc = r === "0" ? 1 : 0;
    },
    cmdTime(a) {
        let q = s => "'" + String(s).replace(/'/g, "'\\''") + "'", t0 = Date.now();
        let pf = a[1] === "-p";
        this.run(a.slice(pf ? 2 : 1).map(q).join(" "), this.name, this.args, false, true);
        let s = (Date.now() - t0) / 1000;
        let fmt = pf ? "real %2R\nuser %2U\nsys %2S" : (hasOwn(this.vars, "TIMEFORMAT") ? this.vars.TIMEFORMAT : "\nreal\t%3lR\nuser\t%3lU\nsys\t%3lS");
        if (fmt === "") return;
        let text = fmt.replace(/%(\d?)(l?)([RUSP%])/g, (m, d, lg, c) => {
            if (c === "%") return "%";
            if (c === "P") return "0.00";
            let p = d === "" ? 3 : Math.min(3, +d), v = c === "R" ? s : 0;
            return lg ? Math.floor(v / 60) + "m" + (v % 60).toFixed(p) + "s" : v.toFixed(p);
        });
        text.split("\n").forEach(l => this.T.log(l));
    },
    find(spec, auto) {
        let fso = art1Fso(), bare = !/[\\\/]/.test(spec);
        if (bare && this.optHash && hasOwn(this.hashMap, spec)) {
            let rec = this.hashMap[spec], hp = typeof rec === "string" ? rec : rec.path;
            try { if ((!auto || /\.sh$/i.test(hp)) && fso.FileExists(hp)) { if (typeof rec === "object") rec.hits++; return hp; } } catch (e) { ErrLog.note("Shell.find:16754", e); }
            delete this.hashMap[spec];
        }
        let p = this.T.fsResolve(spec), c = [p, p + ".sh"];
        if (bare) F2kEnv.pathDirs().forEach(d => c.push(d + "\\" + spec, d + "\\" + spec + ".sh"));
        c = c.filter(x => !auto || /\.sh$/i.test(x));
        for (let i = 0; i < c.length; i++) { try { if (fso.FileExists(c[i])) { if (bare && this.optHash) this.hashMap[spec] = { path: c[i], hits: 1 }; return c[i]; } } catch (e) { ErrLog.note("Shell.find:16760", e); } }
        return "";
    },
    cmdSource(a, keep) {
        let T = this.T, idx = 1, customPath = null;
        if (keep) {
            while (idx < a.length) {
                if (a[idx] === "--") { idx++; break; }
                if (a[idx] === "-p" && idx + 1 < a.length) { customPath = a[idx + 1]; idx += 2; continue; }
                break;
            }
        }
        let spec = a[idx];
        if (!spec) { T.log("Usage: sh <script> [args...]   |   sh -c \"commands\""); return; }
        if (spec === "-c" && !keep) { let svX = this.execStr; this.execStr = a[idx + 1] || ""; try { this.run(a[idx + 1] || "", a[idx + 2] || "sh", a.slice(idx + 3), true); } finally { this.execStr = svX; } return; }
        let f = "";
        if (keep && customPath !== null && !/[\\\/]/.test(spec)) {
            let fso = art1Fso();
            let dirs = fso.FolderExists(T.fsResolve(customPath)) ? [T.fsResolve(customPath)]
                : String(customPath).split(";").map(d => T.fsResolve(d)).filter(Boolean);
            for (let di = 0; di < dirs.length && !f; di++) {
                let p1 = stripSlash(dirs[di]) + "\\" + spec;
                try { if (fso.FileExists(p1)) f = p1; } catch (e) { ErrLog.note("Shell.cmdSource:16782", e); }
            }
        } else {
            f = (keep && !this.shopt.sourcepath && !/[\\\/]/.test(spec)) ? (art1Fso().FileExists(T.fsResolve(spec)) ? T.fsResolve(spec) : "") : this.find(spec, false);
        }
        if (!f) { T.log("[!] sh: " + spec + ": No such file"); this.rc = 127; return; }
        if (!T.fsAllow(f, "r", "sh")) { this.rc = 126; return; }
        let t = readTextUtf8(f);
        if (t === null) { T.log("[!] sh: cannot read " + f); return; }
        this.sourceStack.unshift(this.shopt.bash_source_fullpath ? f : spec);
        let svER = this._fnEntryRc;
        if (keep) this._fnEntryRc = this._prevRc;
        try {
            this.run(t, keep ? this.name : spec, keep && a.length <= idx + 1 ? this.args : a.slice(idx + 1), true, keep);
            if (keep && this.trapReturn && !this.inTrap) {
                let tr = this.trapReturn, rc0 = this.rc; this.inTrap = true;
                try { this.run(tr, this.name, this.args, false); } finally { this.inTrap = false; }
                this.rc = rc0;
            }
        }
        finally { this.sourceStack.shift(); if (keep) this._fnEntryRc = svER; }
    },
    tryScript(parts) {
        let f = this.find(parts[0], true);
        if (!f) return false;
        this.cmdSource(["sh"].concat(parts));
        return true;
    },
    cmdRead(a) {
        let o = unixArgs(a.slice(1), ["p", "n", "N", "t", "d", "u", "i"]), names = (o.rest.length ? o.rest : ["REPLY"]).map(x => this.deref(x)), line = null;
        if (o.opts.u !== undefined && o.opts.u !== "0") {
            let src = this.fds[o.opts.u];
            if (!src || !src.lines) { this.T.err("[!] read: " + o.opts.u + ": invalid file descriptor"); this.rc = 1; return; }
            let svIn = this.stdin, i = a.indexOf("-u"), args = a.slice();
            if (i > 0) args.splice(i, 2); else args = args.filter(x => !/^-u\d+$/.test(x));
            if (src.rw) {
                let dl = o.opts.d !== undefined ? (o.opts.d === "" ? "\0" : o.opts.d.charAt(0)) : "\n";
                let ln = this.rwReadLine(src, dl);
                if (ln === null) { this.rc = 1; return; }
                this.stdin = [ln];
            } else this.stdin = src.lines;
            try { this.cmdRead(args); } finally { this.stdin = svIn; }
            return;
        }
        let tSec = o.opts.t !== undefined ? parseFloat(o.opts.t) : null;
        if (this.stdin !== null) {
            if (tSec !== null && tSec <= 0) { this.rc = this.stdin.length ? 0 : 1; return; }
            if (!this.stdin.length) line = null;
            else if (o.opts.N !== undefined) {
                let nc = parseInt(o.opts.N, 10) || 0, full = this.stdin.join("\n") + (this.stdin.noNl ? "" : "\n");
                this.stdin.length = 0;
                line = full.slice(0, nc);
                let rem = full.slice(nc);
                if (rem.length) { let rp = rem.split("\n"); if (rp[rp.length - 1] === "") rp.pop(); else this.stdin.noNl = true; rp.forEach(x => this.stdin.push(x)); }
            } else {
                line = this.stdin.shift();
                while (!o.flags.r && /\\$/.test(line) && !/\\\\$/.test(line) && this.stdin.length) {
                    line = line.slice(0, -1) + this.stdin.shift();
                }
            }
        } else {
            if (tSec !== null && tSec <= 0) { this.rc = 1; return; }
            if (o.flags.s) { this.T.err("[!] read: -s: this host cannot hide typed text"); return; }
            let rt0 = Date.now();
            try { line = String(utils.InputBox(window.ID, o.opts.p || names[0], "read", o.opts.i || "", true)); } catch (e) { ErrLog.note("Shell.cmdRead:16846", e); line = null; }
            let el = Date.now() - rt0;
            this.t0 += el;
            if (tSec !== null && el > tSec * 1000) { this.rc = 142; return; }
        }
        if (line === null) { this.rc = 1; return; }
        if (!o.flags.r && o.opts.N === undefined) line = line.replace(/\\(.)/g, "$1");
        if (o.opts.d !== undefined && o.opts.d !== "") { let di = line.indexOf(o.opts.d.charAt(0)); if (di >= 0) line = line.slice(0, di); }
        if (o.opts.n !== undefined) { let nc = parseInt(o.opts.n, 10); if (nc >= 0) line = line.slice(0, nc); }
        if (o.opts.N !== undefined && this.stdin === null) { let nc = parseInt(o.opts.N, 10); if (nc >= 0) line = line.slice(0, nc); }
        let ifs = this.val("IFS", true), escRx = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        let ws = ifs.replace(/\S/g, ""), nw = ifs.replace(/\s/g, "");
        if (names.length === 1 && !o.flags.a) {
            if (ws) line = line.replace(new RegExp("^[" + escRx(ws) + "]+|[" + escRx(ws) + "]+$", "g"), "");
            this.vars[names[0]] = line; this.rc = 0; return;
        }
        if (o.flags.a) {
            let sp = this.splitIfsRaw(line);
            this.arrays[names[0]] = sp.list; delete this.vars[names[0]]; this.rc = 0; return;
        }
        if (ifs === "") {
            names.forEach((n, i) => { this.vars[n] = i === 0 ? line : ""; });
            this.rc = 0; return;
        }
        let s0 = ws ? line.replace(new RegExp("^[" + escRx(ws) + "]+|[" + escRx(ws) + "]+$", "g"), "") : line;
        let wPat = ws ? "[" + escRx(ws) + "]*" : "";
        let sepRe = new RegExp(wPat + "[" + escRx(nw) + "]" + wPat + (ws ? "|[" + escRx(ws) + "]+" : ""), "g");
        let pos = 0;
        for (let i = 0; i < names.length; i++) {
            if (i === names.length - 1) {
                this.vars[names[i]] = s0.slice(pos);
            } else {
                sepRe.lastIndex = pos;
                let m = sepRe.exec(s0);
                if (!m) {
                    this.vars[names[i]] = s0.slice(pos);
                    pos = s0.length;
                } else {
                    this.vars[names[i]] = s0.slice(pos, m.index);
                    pos = m.index + m[0].length;
                }
            }
        }
        this.rc = 0;
    },
    cmdSeq(a) {
        let args = a.slice(1), eqW = false, sep = "\n", nums = [], fmt = null;
        for (let i = 0; i < args.length; i++) {
            let t = args[i];
            if (t === "-w" || t === "--equal-width") eqW = true;
            else if (t === "-s" && i + 1 < args.length) sep = args[++i];
            else if (/^-s./.test(t)) sep = t.slice(2);
            else if (/^--separator=/.test(t)) sep = t.slice(12);
            else if (t === "-f" && i + 1 < args.length) fmt = args[++i];
            else if (/^--format=/.test(t)) fmt = t.slice(9);
            else nums.push(t);
        }
        let n = nums.map(Number);
        if (!n.length || n.length > 3 || n.some(isNaN)) { this.T.log("Usage: seq [-w] [-s SEP] [first [step]] last"); return; }
        let f = n.length > 1 ? n[0] : 1, s = n.length > 2 ? n[1] : 1, l = n[n.length - 1];
        if (!s) { this.T.log("[!] seq: step is zero"); return; }
        let vals = [];
        let places = Math.max.apply(null, nums.slice(0, nums.length > 2 ? 2 : 1).map(x => (x.split(".")[1] || "").length).concat(0));
        let fm = fmt === null ? null : /^((?:[^%]|%%)*)%([-0]*)(\d*)(?:\.(\d+))?([feg])((?:[^%]|%%)*)$/.exec(fmt);
        if (fmt !== null && !fm) { this.T.err("seq: unsupported format: " + fmt); return; }
        const show = v => {
            if (!fm) return places ? v.toFixed(places) : String(v);
            let prec = fm[4] === undefined ? 6 : +fm[4];
            let t = fm[5] === "f" ? v.toFixed(prec) : (fm[5] === "e" ? v.toExponential(prec) : String(Number(v.toPrecision(prec || 1))));
            let w = +fm[3] || 0;
            if (fm[2].indexOf("-") >= 0) t = t.padEnd(w);
            else if (fm[2].indexOf("0") >= 0) t = (v < 0 ? "-" : "") + t.replace(/^-/, "").padStart(w - (v < 0 ? 1 : 0), "0");
            else t = t.padStart(w);
            return fm[1].replace(/%%/g, "%") + t + fm[6].replace(/%%/g, "%");
        };
        for (let i = f, k = 0; (s > 0 ? i <= l + 1e-9 : i >= l - 1e-9) && k < 10000; i += s, k++) {
            let v = Math.abs(i - Math.round(i)) < 1e-9 ? Math.round(i) : Number(i.toFixed(6));
            vals.push(show(v));
        }
        if (eqW && vals.length) {
            let mw = vals.reduce((m, v) => Math.max(m, v.length), 0);
            vals = vals.map(v => v.charAt(0) === "-" ? "-" + v.slice(1).padStart(mw - 1, "0") : v.padStart(mw, "0"));
        }
        if (sep === "\n") vals.forEach(v => this.T.out(v));
        else this.T.out(vals.join(sep));
    },
    posixRx(p) {
        return String(p)
            .replace(/\[\[:space:\]\]/g, "\\s")
            .replace(/\[\[:blank:\]\]/g, "[ \\t]")
            .replace(/\[\[:digit:\]\]/g, "\\d")
            .replace(/\[\[:alpha:\]\]/g, "[A-Za-z]")
            .replace(/\[\[:alnum:\]\]/g, "[A-Za-z0-9]")
            .replace(/\[\[:upper:\]\]/g, "[A-Z]")
            .replace(/\[\[:lower:\]\]/g, "[a-z]")
            .replace(/\[\[:word:\]\]/g, "\\w");
    },
    testExt(a) {
        let toks = this._extTokens ? this._extTokens.slice(1) : a.map(w => ({ w: w, qd: false }));
        if (!toks.length || toks[toks.length - 1].w !== "]]") { this.T.log("[!] [[: missing ]]"); return false; }
        toks = toks.slice(0, -1);
        const evalToks = ts => {
            let depth = 0;
            for (let i = 0; i < ts.length; i++) {
                let tw = ts[i].w;
                if (tw === "(" && !ts[i].qd) depth++;
                else if (tw === ")" && !ts[i].qd) depth--;
                else if (depth === 0 && tw === "||" && !ts[i].qd && i > 0 && i < ts.length - 1) {
                    return evalToks(ts.slice(0, i)) || evalToks(ts.slice(i + 1));
                }
            }
            depth = 0;
            for (let i = 0; i < ts.length; i++) {
                let tw = ts[i].w;
                if (tw === "(" && !ts[i].qd) depth++;
                else if (tw === ")" && !ts[i].qd) depth--;
                else if (depth === 0 && tw === "&&" && !ts[i].qd && i > 0 && i < ts.length - 1) {
                    return evalToks(ts.slice(0, i)) && evalToks(ts.slice(i + 1));
                }
            }
            let neg = false;
            while (ts.length && ts[0].w === "!" && !ts[0].qd) { neg = !neg; ts = ts.slice(1); }
            if (ts.length >= 2 && ts[0].w === "(" && !ts[0].qd && ts[ts.length - 1].w === ")" && !ts[ts.length - 1].qd) {
                return evalToks(ts.slice(1, -1)) !== neg;
            }
            if (ts.length === 1) return (ts[0].w !== "") !== neg;
            if (ts.length === 2 && ts[0].w === "-v") {
                let nm = ts[1].w, vm = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(nm);
                if (vm) {
                    if (hasOwn(this.assoc, vm[1])) return hasOwn(this.assoc[vm[1]], vm[2].replace(/^["']|["']$/g, "")) !== neg;
                    let ar = this.arrays[vm[1]] || [], k = parseInt(this.arith(vm[2]), 10);
                    if (k < 0) k += ar.length;
                    return (k >= 0 && hasOwn(ar, k)) !== neg;
                }
                return (hasOwn(this.vars, nm) || hasOwn(this.arrays, nm) || hasOwn(this.assoc, nm) || F2kEnv.get(nm) !== null) !== neg;
            }
            if (ts.length === 3 && ts[1].w === "=~" && !ts[1].qd) {
                try {
                    let pat = ts[2].qd ? ts[2].w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : this.posixRx(ts[2].w);
                    let rx = new RegExp(pat, this.shopt.nocasematch ? "i" : "");
                    let m = rx.exec(ts[0].w);
                    this.arrays.BASH_REMATCH = m ? Array.from(m) : [];
                    return !!m !== neg;
                } catch (e) { ErrLog.note("Shell.evalToks:16989", e); this.T.err("[!] [[: bad regex: " + e.message); return false; }
            }
            if (ts.length === 3 && (ts[1].w === "==" || ts[1].w === "=" || ts[1].w === "!=") && !ts[1].qd) {
                let pat = ts[2].extPat !== undefined ? ts[2].extPat : (ts[2].qd ? ts[2].w.replace(/[\\*?[\]@!+()]/g, "\\$&") : ts[2].w);
                let ok = this.globRe(pat, false, this.shopt.nocasematch).test(ts[0].w);
                return (ts[1].w === "!=" ? !ok : ok) !== neg;
            }
            if (ts.length === 3 && /^-(?:eq|ne|lt|le|gt|ge)$/.test(ts[1].w) && !ts[1].qd) {
                let x = this.arith(ts[0].w), bx = this._arithErr, y = this.arith(ts[2].w);
                if (bx || this._arithErr) { this.T.err("[!] [[: arithmetic syntax error"); return false; }
                return this.test([x, ts[1].w, y], false) !== neg;
            }
            if (ts.length === 2 && ts[0].w === "-R") return hasOwn(this.refs, ts[1].w) !== neg;
            if (ts.length === 2 && ts[0].w === "-o") return this.optGet(ts[1].w) !== neg;
            if (ts.length === 3 && (ts[1].w === "<" || ts[1].w === ">") && !ts[1].qd) {
                return (ts[1].w === "<" ? ts[0].w < ts[2].w : ts[0].w > ts[2].w) !== neg;
            }
            return this.test(ts.map(x => x.w), false) !== neg;
        };
        return evalToks(toks);
    },
    test(a, br) {
        if (br) {
            if (a[a.length - 1] !== "]") { this.T.log("[!] [: missing ]"); return false; }
            a = a.slice(0, -1);
        }
        const binOp = /^(?:=|==|!=|<|>|-eq|-ne|-lt|-le|-gt|-ge|-nt|-ot|-ef)$/;
        if (!(a.length === 3 && binOp.test(a[1]))) {
            const top = op => {
                let d = 0;
                for (let i = 0; i < a.length; i++) {
                    if (a[i] === "(") d++;
                    else if (a[i] === ")") d--;
                    else if (d === 0 && a[i] === op && i > 0 && i < a.length - 1) return i;
                }
                return -1;
            };
            let oi = top("-o");
            if (oi > 0) return this.test(a.slice(0, oi), false) || this.test(a.slice(oi + 1), false);
            let ai = top("-a");
            if (ai > 0) return this.test(a.slice(0, ai), false) && this.test(a.slice(ai + 1), false);
            if (a.length > 1 && a[0] === "!") return !this.test(a.slice(1), false);
            if (a.length >= 3 && a[0] === "(" && a[a.length - 1] === ")") return this.test(a.slice(1, -1), false);
        }
        let neg = false;
        while (a[0] === "!") { neg = !neg; a = a.slice(1); }
        let r = false, fso = art1Fso();
        if (a.length === 1) r = a[0] !== "";
        else if (a.length === 2) {
            let o = a[0], arg = a[1];
            let fileTest = ["-e", "-f", "-d", "-s", "-r", "-w", "-x", "-h", "-L", "-O", "-G", "-p", "-S", "-b", "-c", "-t", "-u", "-g", "-k"].indexOf(o) >= 0;
            if (o === "-z") r = arg === "";
            else if (o === "-n") r = arg !== "";
            else if (o === "-v") {
                let vm = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(arg);
                if (vm) {
                    if (hasOwn(this.assoc, vm[1])) r = hasOwn(this.assoc[vm[1]], vm[2].replace(/^["']|["']$/g, ""));
                    else { let ar = this.arrays[vm[1]] || [], k = parseInt(this.arith(vm[2]), 10); if (k < 0) k += ar.length; r = k >= 0 && hasOwn(ar, k); }
                } else r = hasOwn(this.vars, arg) || hasOwn(this.arrays, arg) || hasOwn(this.assoc, arg) || F2kEnv.get(arg) !== null;
            } else if (o === "-R") r = hasOwn(this.refs, arg);
            else if (o === "-t") r = (arg === "0" && this.stdin === null && this.loopIn === null) || (arg === "1" && this.cap === null) || (arg === "2" && this.errSink === null);
            else if (["-p", "-S", "-b", "-c", "-u", "-g", "-k", "-O", "-G", "-N"].indexOf(o) >= 0) { this.T.err("[!] test: " + o + ": not supported on this host"); this.rc = 2; this._testBad = true; r = false; }
            else if (fileTest && arg === "") r = false;
            else if (fileTest) {
                let p = this.T.fsResolve(arg);
                if (!Perm.check(p, o === "-w" ? "w" : "r").ok) r = false;
                else if (o === "-e") r = fso.FileExists(p) || fso.FolderExists(p);
                else if (o === "-f") r = fso.FileExists(p);
                else if (o === "-d") r = fso.FolderExists(p);
                else if (o === "-s") { try { r = fso.FileExists(p) && fso.GetFile(p).Size > 0; } catch (e) { ErrLog.note("Shell.test:17058", e); r = false; } }
                else if (o === "-r") r = fso.FileExists(p) || fso.FolderExists(p);
                else if (o === "-w") { try { r = fso.FolderExists(p) || (fso.FileExists(p) && !(fso.GetFile(p).Attributes & 1)); } catch (e) { ErrLog.note("Shell.test:17060", e); r = false; } }
                else if (o === "-x") { try { r = fso.FolderExists(p) || (fso.FileExists(p) && EXEC_EXTS.indexOf(art1Ext(p)) >= 0); } catch (e) { ErrLog.note("Shell.test:17061", e); r = false; } }
                else if (o === "-h" || o === "-L") { try { let it = fso.FolderExists(p) ? fso.GetFolder(p) : (fso.FileExists(p) ? fso.GetFile(p) : null); r = !!(it && (it.Attributes & 1024)); } catch (e) { ErrLog.note("Shell.test:17062", e); r = false; } }
            }
        } else if (a.length === 3) {
            if (a[1] === "-nt" || a[1] === "-ot" || a[1] === "-ef") {
                if (!a[0] || !a[2]) return false !== neg;
                let p1 = this.T.fsResolve(a[0]), p2 = this.T.fsResolve(a[2]);
                if (!Perm.check(p1, "r").ok || !Perm.check(p2, "r").ok) return false !== neg;
                if (a[1] === "-ef") r = p1.toLowerCase() === p2.toLowerCase() && (fso.FileExists(p1) || fso.FolderExists(p1));
                else {
                    try {
                        let t1 = new Date(fso.GetFile(p1).DateLastModified).getTime();
                        let t2 = new Date(fso.GetFile(p2).DateLastModified).getTime();
                        r = a[1] === "-nt" ? t1 > t2 : t1 < t2;
                    } catch (e) { ErrLog.note("Shell.test:17075", e); r = false; }
                }
                return r !== neg;
            }
            let x = a[0], o = a[1], y = a[2], isN = s => /^-?\d+$/.test(String(s).trim()), numOk = isN(x) && isN(y), nx = Number(x), ny = Number(y);
            r = o === "=" || o === "==" ? x === y : o === "!=" ? x !== y : !numOk ? false : o === "-eq" ? nx === ny : o === "-ne" ? nx !== ny :
                o === "-lt" ? nx < ny : o === "-le" ? nx <= ny : o === "-gt" ? nx > ny : o === "-ge" ? nx >= ny : false;
        }
        return r !== neg;
    },
    builtin(c, a) {
        if (this.disabledBuiltins[c]) return false;
        if (c === "sh" || c === "bash" || c === "source" || c === ".") this.cmdSource(a, c === "source" || c === ".");
        else if (c === "read") this.cmdRead(a);
        else if (c === "test" || c === "[") {
            this._testBad = false;
            let ok = this.test(a.slice(1), c === "[");
            this.rc = this._testBad ? 2 : (ok ? 0 : 1);
        }
        else if (c === "[[") this.rc = this.testExt(a.slice(1)) ? 0 : 1;
        else if (c === "true" || c === ":") this.rc = 0;
        else if (c === "false") this.rc = 1;
        else if (c === "break" || c === "continue") {
            let avail = (this.loopDepth || 0) - (this.funcLoopBase || 0);
            if (avail <= 0) { this.T.err("[!] " + c + ": only meaningful in a loop"); return true; }
            let n = parseInt(a[1], 10);
            this.flow = c; this.flowN = Math.min(avail, n >= 1 ? n : 1);
        }
        else if (c === "shift") {
            let sn = a[1] !== undefined ? parseInt(a[1], 10) : 1;
            if (isNaN(sn) || sn < 0 || sn > this.args.length) { if (this.shopt.shift_verbose) this.T.err("shift: " + (a[1] === undefined ? "1" : a[1]) + ": shift count out of range"); this.rc = 1; return true; }
            this.args.splice(0, sn);
        }
        else if (c === "return") { this.flow = "return"; this.rc = a[1] !== undefined ? (parseInt(a[1], 10) || 0) : (this._fnEntryRc !== undefined ? this._fnEntryRc : (this._prevRc || 0)); }
        else if (c === "local") this.cmdDeclare(a, true);
        else if (c === "builtin") {
            let sub = a.slice(1);
            if (!sub.length) { this.rc = 0; return true; }
            let bc = String(sub[0] || "").toLowerCase();
            if (this.bashBuiltins.indexOf(bc) < 0 || this.disabledBuiltins[bc]) { this.T.err("[!] builtin: " + sub[0] + ": not a shell builtin"); this.rc = 1; return true; }
            if (bc === "cd") this.T.cmdCd(sub);
            else if (bc === "pwd") this.T.log(this.T.shellCwd());
            else if (bc === "pushd") this.T.cmdPushd(sub);
            else if (bc === "popd") this.T.cmdPopd(sub);
            else if (bc === "dirs") this.T.cmdDirs(sub);
            else if (bc === "echo") this.T.cmdEcho(sub);
            else if (bc === "printf") this.T.cmdPrintf(sub);
            else if (bc === "export" || bc === "unset") this.T.handleEnvCommand(bc, sub);
            else if (bc === "alias" || bc === "unalias") this.T.cmdAlias(sub);
            else if (bc === "history") {
                if (sub.length > 1) this.T.cmdHistory(sub);
                else { let hist = AppState.terminalCmdHistory; if (!hist.length) this.T.log("(no history yet)"); else hist.forEach((h, i) => this.T.out(String(i + 1).padStart(5) + "  " + h)); }
            }
            else if (bc === "help") { if (!this.helpBash(sub)) this.T.printHelp((sub[1] || "").toLowerCase()); }
            else if (bc === "type") this.T.cmdType(sub);
            else if (bc === "jobs" || bc === "bg" || bc === "fg") this.T.cmdJobs(bc, sub);
            else if (bc === "kill") this.T.cmdKill(sub);
            else if (bc === "ulimit") this.T.cmdUlimit(sub);
            else if (bc === "umask") this.T.cmdUmask(sub);
            else if (bc === "exit") {
                if (this.depth > 0 || this.inSub > 0) { this.flow = "exit"; this.rc = sub[1] !== undefined ? (parseInt(sub[1], 10) || 0) : (this._prevRc || 0); }
                else { this.flow = "exit"; AppState.terminalLogs = buildTerminalWelcome(); this.T.clearSelection(); setTerminalOpen(false); }
            }
            else if (!this.builtin(bc, sub)) { this.T.err("[!] builtin: " + sub[0] + ": not a shell builtin"); this.rc = 1; }
        }
        else if (c === "sleep") {
            let s = parseSeconds(a[1]);
            if (s === null) { this.T.err("Usage: sleep N"); this.rc = 1; return true; }
            s = Math.min(s, 3);
            let t = Date.now() + s * 1000;
            while (Date.now() < t) { if (utils.IsKeyPressed(27)) break; }
            this.t0 += s * 1000;
            this.rc = 0;
        }
        else if (c === "seq") this.cmdSeq(a);
        else if (c === "eval") this.run(a.slice(1).join(" "), this.name, this.args, false, true);
        else if (c === "set") this.cmdSetOpts(a);
        else if (c === "trap") this.cmdTrap2(a);
        else if (c === "readonly") this.cmdReadonly(a);
        else if (c === "declare" || c === "typeset") this.cmdDeclare(a, false);
        else if (c === "let") this.cmdLet(a);
        else if (c === "mapfile" || c === "readarray") this.cmdMapfile(a);
        else if (c === "getopts") this.cmdGetopts(a);
        else if (c === "command") this.cmdCommand(a);
        else if (c === "wait") {
            if (a.length > 1) { this.T.err("[!] wait: " + a[1] + ": no background jobs on this host"); this.rc = 127; }
            else this.rc = 0;
        }
        else if (c === "caller") {
            let depth = parseInt(a[1] || "0", 10) || 0;
            if (depth >= 0 && depth < this.callLines.length && this.funcStack[depth + 1] !== undefined) {
                this.T.out(this.callLines[depth] + " " + this.funcStack[depth + 1] + " " + (this.sourceStack[depth + 1] || this.name));
                this.rc = 0;
            } else this.rc = 1;
        }
        else if (c === "times") {
            let s = (Date.now() - AppState.startTime) / 1000, m = Math.floor(s / 60), sec = (s % 60).toFixed(3) + "s";
            this.T.out(m + "m" + sec + " 0m0.000s"); this.T.out("0m0.000s 0m0.000s");
        }
        else if (c === "expr") this.cmdExpr(a);
        else if (c === "time" && a.length > 1) this.cmdTime(a);
        else if (c === "sed") this.sed(a);
        else if (c === "fc") this.cmdFc(a);
        else if (c === "compgen") this.cmdCompgen(a);
        else if (c === "complete") this.cmdComplete(a);
		else if (c === "compopt") this.cmdCompopt(a);
        else if (c === "enable") this.cmdEnable(a);
        else if (c === "disown") this.cmdDisown(a);
        else if (c === "logout") { this.T.err("logout: not login shell: use `exit'"); this.rc = 1; }
        else if (c === "suspend") { this.T.err("suspend: cannot suspend: no job control"); this.rc = 1; }
        else if (c === "coproc") { this.T.err("[!] coproc: not supported on this host (no process handles or streams)"); this.rc = 1; }
        else if (c === "bind") { this.T.err("[!] bind: not supported on this host (no Readline)"); this.rc = 1; }
        else if (c === "shopt") { this.cmdShopt(a); }
        else if (c === "\u0000") {
            let o = unixArgs(a.slice(1)), f = o.flags;
            if (!o.rest.length) { Object.keys(this.shopt).forEach(k => this.T.out(k.padEnd(16) + (this.shopt[k] ? "on" : "off"))); return true; }
            o.rest.forEach(k => {
                if (!hasOwn(this.shopt, k)) { this.T.err("shopt: " + k + ": invalid shell option name"); return; }
                if (f.s) this.shopt[k] = true; else if (f.u) this.shopt[k] = false;
                else this.T.out(k.padEnd(16) + (this.shopt[k] ? "on" : "off"));
            });
        }
        else if (c === "hash") {
            let o = unixArgs(a.slice(1), ["p"]), f = o.flags;
            if (o.opts.p !== undefined) {
                let path = o.opts.p, nm = o.rest[0];
                if (!nm) { this.T.err("hash: -p: missing command name"); this.rc = 2; return true; }
                this.hashMap[nm] = { path: this.T.fsResolve(path), hits: 0 };
                return true;
            }
            if (f.r) { this.hashMap = {}; if (!o.rest.length) return true; }
            if (f.d) {
                o.rest.forEach(k => { if (!hasOwn(this.hashMap, k)) { this.T.err("hash: " + k + ": not found"); this.rc = 1; } else delete this.hashMap[k]; });
                return true;
            }
            if (f.t) {
                if (!o.rest.length) { this.T.err("hash: -t requires an argument"); this.rc = 2; return true; }
                let bad = false;
                o.rest.forEach(k => {
                    let rec = hasOwn(this.hashMap, k) ? this.hashMap[k] : null;
                    let hit = rec ? (rec.path || rec) : this.find(k, false);
                    if (!hit) { this.T.err("hash: " + k + ": not found"); bad = true; }
                    else this.T.out((o.rest.length > 1 ? k + "\t" : "") + hit);
                });
                if (bad) this.rc = 1;
                return true;
            }
            if (!o.rest.length) {
                let ks = Object.keys(this.hashMap).sort();
                if (!ks.length) this.T.out("hash: hash table empty");
                else {
                    if (!f.l) this.T.out("hits\tcommand");
                    ks.forEach(k => {
                        let rec = this.hashMap[k], hp = typeof rec === "string" ? rec : rec.path, hits = typeof rec === "string" ? 0 : (rec.hits || 0);
                        this.T.out(f.l ? ("builtin hash -p " + hp + " " + k) : (String(hits).padStart(4) + "\t" + hp));
                    });
                }
            } else {
                let bad = false;
                o.rest.forEach(k => {
                    if (TAB_CMDS.indexOf(k.toLowerCase()) >= 0 || this.isBuiltin(k.toLowerCase())) return;
                    let hit = this.find(k, false);
                    if (!hit) { this.T.err("hash: " + k + ": not found"); bad = true; }
                });
                if (bad) this.rc = 1;
            }
        }
        else return false;
        return true;
    }
};
