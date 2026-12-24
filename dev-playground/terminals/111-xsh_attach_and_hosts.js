
const XshAttachCfg = {
    inline: false,
    load() { try { this.inline = !!window.GetProperty("Xsh.AttachInline", false); } catch (e) { ErrLog.note("XshAttachCfg.load", e); } },
    setInline(v) { this.inline = !!v; try { window.SetProperty("Xsh.AttachInline", this.inline); } catch (e) { ErrLog.note("XshAttachCfg.setInline", e); } }
};
XshAttachCfg.load();
const XshHosts = {
    get() {
        try {
            let o = JSON.parse(window.GetProperty("Xsh.Hosts", "{}"));
            return o && typeof o === "object" && !Array.isArray(o) ? o : {};
        } catch (e) { ErrLog.note("XshHosts.get:17385", e); return {}; }
    },
    save(o) { try { window.SetProperty("Xsh.Hosts", JSON.stringify(o)); } catch (e) { ErrLog.note("XshHosts.save:17387", e); } }
};
