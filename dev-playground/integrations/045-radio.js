const Radio = {
    PROP: "Radio.Stations",
    load() {
        try { let a = JSON.parse(window.GetProperty(this.PROP, "[]")); if (Array.isArray(a)) return a; } catch (e) { ErrLog.note("Radio.load:3527", e); }
        return [];
    },
    save(list) { try { window.SetProperty(this.PROP, JSON.stringify(list)); } catch (e) { ErrLog.note("Radio.save:3530", e); } },
    add(name, url) {
        let list = this.load();
        let idx = -1;
        for (let i = 0; i < list.length; i++) if (String(list[i].name).toLowerCase() === String(name).toLowerCase()) { idx = i; break; }
        if (idx >= 0) list[idx] = { name: name, url: url };
        else list.push({ name: name, url: url });
        this.save(list);
    },
    remove(name) {
        let before = this.load();
        let after = before.filter(s => String(s.name).toLowerCase() !== String(name).toLowerCase());
        this.save(after);
        return before.length !== after.length;
    },
    get(name) {
        let l = String(name).toLowerCase(), list = this.load();
        for (let i = 0; i < list.length; i++) if (String(list[i].name).toLowerCase() === l) return list[i];
        return null;
    },
    all() { return this.load(); }
};
