const RenderMode = { // ouu shii
    pref: "auto",
    active: "gdi", note: "", gpu: "",
    load() { try { let v = String(window.GetProperty("Render.Mode", "auto")); if (["auto", "gdi", "d2d"].indexOf(v) >= 0) this.pref = v; } catch (e) { ErrLog.note("RenderMode.load:4328", e); } },
    save() { try { window.SetProperty("Render.Mode", this.pref); } catch (e) { ErrLog.note("RenderMode.save:4329", e); } },
    want() {
        Host.detect();
        if (this.pref === "gdi") return "gdi";
        if (this.pref === "d2d") return "d2d";
        return Host.id === "jsplitter" ? "d2d" : "gdi";
    },
    resolveGpu() {
        if (typeof probeGpus !== "function") return "";
        let hw = probeGpus();
        if (!hw.gpus.length) return "WARP";
        if (!hw.renderGpu) return "";
        let tag = "";
        if (hw.isDual) {
            if (hw.userPref === "dgpu") tag = " - High Perf";
            else if (hw.userPref === "igpu") tag = " - Power Saving";
            else if (hw.renderGpu.role === "igpu" || hw.renderGpu.role === "dgpu") {
                tag = " - " + (hw.renderGpu.role === "dgpu" ? "dGPU" : "iGPU");
            }
        }
        return hw.renderGpu.name + tag;
    },
    applyD2D() {
        if (typeof d2d === "undefined") return "d2d namespace missing";
        window.DrawMode = 1;
        return "";
    },
    apply() {
        let w = this.want();
        this.note = "";
        this.gpu = "";
        if (w === "d2d") {
            if (Host.id !== "jsplitter") { this.active = "gdi"; this.note = "d2d needs JSplitter"; return; }
            let err = ""; try { err = this.applyD2D(); } catch (e) { ErrLog.note("RenderMode.apply:4362", e); err = e.message; }
            this.active = err ? "gdi" : "d2d";
            this.note = err;
            if (!err) this.gpu = this.resolveGpu();
        } else {
            this.active = "gdi";
            if (Host.id === "jsplitter") { try { window.DrawMode = 0; } catch (e) { ErrLog.note("RenderMode.apply:4368", e); } }
        }
    },
    label() {
        if (this.active === "d2d") {
            let g = this.gpu || this.resolveGpu();
            return "Direct2D" + (g ? " (" + g + ")" : "") + (this.note ? " [" + this.note + "]" : "");
        }
        return "GDI+" + (this.note ? " (" + this.note + ")" : "");
    }
};

function buildSideBySide(art, colors, rows) {
    let ind = " ".repeat(AsciiCfg.indent || 0), artCols = asciiWidth(art) + ind.length + (AsciiCfg.gap === undefined ? 4 : AsciiCfg.gap);
    let offset = Math.max(0, Math.floor((art.length - rows.length) / 2));
    let total = Math.max(art.length, rows.length + offset);
    let out = [];
    for (let i = 0; i < total; i++) {
        let a = i < art.length ? ind + art[i] : "";
        let colour = colors[Math.min(i, colors.length - 1)];
        let r = (AsciiCfg.info !== false && i - offset >= 0) ? rows[i - offset] : null;
        let label = r && r.label ? r.label : "";
        let value = r ? r.value : "";
        let text = a + " ".repeat(Math.max(0, artCols - a.length)) + (label ? label + ": " : "") + value;
        out.push({ neo: true, art: a, color: colour, label: label, value: value, artCols: artCols, text: text, row: i, rows: Math.max(1, art.length) });
    }
    return out;
}

function buildThreeColumn(artA, colA, artB, colB, rows) {
    let colsA = asciiWidth(artA) + 4;
    let colsB = asciiWidth(artB) + 4;
    let total = Math.max(artA.length, artB.length, rows.length);
    let offB = Math.floor((total - artB.length) / 2);
    let offR = Math.floor((total - rows.length) / 2);
    let out = [];
    for (let i = 0; i < total; i++) {
        let a = i < artA.length ? artA[i] : "";
        let bi = i - offB;
        let b = (bi >= 0 && bi < artB.length) ? artB[bi] : "";
        let ri = i - offR;
        let r = (ri >= 0 && ri < rows.length) ? rows[ri] : null;
        let label = r && r.label ? r.label : "";
        let value = r ? r.value : "";
        out.push({
            neo: true,
            art: a, color: colA[Math.min(i, colA.length - 1)],
            art2: b, color2: colB[Math.max(0, Math.min(bi, colB.length - 1))], art2Col: colsA,
            label: label, value: value, artCols: colsA + colsB,
            text: a + " ".repeat(Math.max(0, colsA - a.length)) +
                  b + " ".repeat(Math.max(0, colsB - b.length)) +
                  (label ? label + ": " : "") + value
        });
    }
    return out;
}

function buildStacked(art, colors, rows) {
    let out = art.map((l, i) => ({ neo: true, art: l, color: colors[i], label: "", value: "", artCols: 0, text: l }));
    if (rows) {
        out.push({ text: "", colKey: "log", welcome: true });
        rows.forEach(r => out.push({ neo: true, art: "", color: INFO_COLOUR, label: r.label || "", value: r.value || "", artCols: 0,
                                     text: (r.label ? r.label + ": " : "") + (r.value || "") }));
    }
    return out;
}
