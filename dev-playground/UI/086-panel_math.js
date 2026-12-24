
// le maths
// items: [{ id, mode: auto|px|square|flex, min, pref, weight }]
// 1. everyone starts at their minimum (hopefully auto bars start at their fixed height)
// 2. if that is already too much, resizable panels shrink towards 24px (proportionally??? but other monitor sizes, hmm hmm hmm), then auto bars as the last resort
// 3. spare room goes to px panels (up to pxH), then square panels (up to the col width)
// 4. whatever the fuck is left is shared by the flex panels by weight (weighted fit with minimums), rounded with largest remainders
function solveColumn(items, avail) {
    const FLOOR = 24;
    let n = items.length, out = {};
    if (!n) return out;
    avail = Math.max(0, Math.floor(avail));
    let sz = items.map(it => it.mode === "auto" ? Math.max(0, Math.round(it.pref)) : Math.max(FLOOR, Math.round(it.min)));
    let sum = sz.reduce((a, b) => a + b, 0), i, guard;
    if (sum > avail) {
        let deficit = sum - avail;
        let shrink = (idx, floor, amount) => {
            let room = idx.reduce((a, k) => a + Math.max(0, sz[k] - floor), 0), take = Math.min(amount, room), got = 0;
            if (room <= 0) return 0;
            idx.forEach(k => { let d = Math.floor(take * Math.max(0, sz[k] - floor) / room); sz[k] -= d; got += d; });
            for (let g = 0; got < take && g < 64; g++) idx.forEach(k => { if (got < take && sz[k] > floor) { sz[k]--; got++; } });
            return got;
        };
        let rs = [], au = [];
        items.forEach((it, k) => { (it.mode === "auto" ? au : rs).push(k); });
        deficit -= shrink(rs, FLOOR, deficit);
        if (deficit > 0) shrink(au, 8, deficit);
    } else {
        let left = avail - sum;
        ["px", "square"].forEach(m => {
            items.forEach((it, k) => {
                if (it.mode !== m || left <= 0) return;
                let give = Math.min(left, Math.max(0, Math.min(Math.round(it.pref), avail) - sz[k]));
                sz[k] += give; left -= give;
            });
        });
        let fx = [];
        items.forEach((it, k) => { if (it.mode === "flex") fx.push(k); });
        if (fx.length && left > 0) {
            let space = left + fx.reduce((a, k) => a + sz[k], 0), res = {}, free = fx.slice();
            for (guard = 0; free.length && guard < 12; guard++) {
                let wt = free.reduce((a, k) => a + Math.max(0.05, items[k].weight), 0), bad = [];
                free.forEach(k => { if (space * Math.max(0.05, items[k].weight) / wt < sz[k]) bad.push(k); });
                if (!bad.length) { free.forEach(k => { res[k] = space * Math.max(0.05, items[k].weight) / wt; }); free = []; break; }
                bad.forEach(k => { res[k] = sz[k]; space -= sz[k]; });
                free = free.filter(k => bad.indexOf(k) < 0);
            }
            let total = fx.reduce((a, k) => a + sz[k], 0) + left, fl = fx.map(k => Math.floor(res[k] === undefined ? sz[k] : res[k]));
            let rest = total - fl.reduce((a, b) => a + b, 0);
            let order = fx.map((k, j) => ({ j: j, f: (res[k] === undefined ? sz[k] : res[k]) - fl[j] })).sort((a, b) => b.f - a.f);
            for (i = 0; rest > 0 && order.length; i = (i + 1) % order.length) { fl[order[i].j]++; rest--; }
            fx.forEach((k, j) => { sz[k] = fl[j]; });
        }
    }
    items.forEach((it, k) => { out[it.id] = sz[k]; });
    return out;
}
function splitLine(total, n, gap) {
    let usable = Math.max(n, total - gap * (n - 1)), out = [], x = 0;
    for (let i = 0; i < n; i++) {
        let w = Math.floor((i + 1) * usable / n) - Math.floor(i * usable / n);
        out.push({ x: x, w: w });
        x += w + gap;
    }
    return out;
}
function resampleBands(src, n) {
    let L = src.length, out = new Array(n);
    for (let i = 0; i < n; i++) {
        if (n <= L) {
            let a = Math.floor(i * L / n), b = Math.max(a + 1, Math.floor((i + 1) * L / n)), m = 0;
            for (let k = a; k < b && k < L; k++) m = Math.max(m, src[k]);
            out[i] = m;
        } else {
            let p = n > 1 ? i * (L - 1) / (n - 1) : 0, a = Math.floor(p), f = p - a;
            out[i] = src[a] * (1 - f) + src[Math.min(L - 1, a + 1)] * f;
        }
    }
    return out;
}
