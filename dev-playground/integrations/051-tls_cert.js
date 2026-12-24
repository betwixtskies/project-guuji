
const TLS_RESET_PS = "Get-ChildItem 'Cert:\\CurrentUser\\My' | Where-Object { $_.Subject -eq 'CN=f2k-shrine' } | Remove-Item -DeleteKey -Force";
const TlsCert = {
    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\etc\\tls"; },
    file(n) { return this.dir() + "\\" + n; },
    begin() {
        try {
            let fso = art1Fso(), f = this.file("fingerprint.txt");
            fsoMkdirP(fso, this.dir());
            if (fso.FileExists(f)) fso.DeleteFile(f, true);
        } catch (e) { ErrLog.note("TlsCert.begin:3809", e); }
    },
    fp() {
        try { let f = this.file("fingerprint.txt"); return art1Fso().FileExists(f) ? String(art1ReadText(f)).replace(/\s+/g, "") : ""; }
        catch (e) { ErrLog.note("TlsCert.fp:3813", e); return ""; }
    },
    announce(t) {
        let fp = this.fp();
        if (!fp) { t.log("[!] TLS certificate is not ready yet. Type: tls   in a few seconds."); return; }
        t.log("     TLS 1.2 is on. The certificate is self-signed, so a browser warns once: compare this fingerprint before accepting.",
              "     SHA-256: " + fp,
              "     Public cert (install it on your devices to remove the warning): " + this.file("f2k-shrine.cer"));
    },
    announceWhenReady(t) {
        if (typeof setInterval !== "function") { this.announce(t); return; }
        let n = 0, me = this, tm = setInterval(() => {
            if (me.fp() || ++n > 80) { clearInterval(tm); me.announce(t); Paint.all(); }
        }, 500);
    }
};
