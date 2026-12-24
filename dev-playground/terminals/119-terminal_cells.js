
function cellCount(s) {
    let total = 0, cluster = 0, join = false, regional = 0;
    let combining = cp => (cp >= 0x0300 && cp <= 0x036F) || (cp >= 0x0483 && cp <= 0x0489) || (cp >= 0x0591 && cp <= 0x05BD) || cp === 0x05BF || (cp >= 0x05C1 && cp <= 0x05C2) || (cp >= 0x0610 && cp <= 0x061A) || (cp >= 0x064B && cp <= 0x065F) || (cp >= 0x06D6 && cp <= 0x06ED) || (cp >= 0x0900 && cp <= 0x0903) || (cp >= 0x093A && cp <= 0x094F) || (cp >= 0x1AB0 && cp <= 0x1AFF) || (cp >= 0x1DC0 && cp <= 0x1DFF) || (cp >= 0x20D0 && cp <= 0x20FF) || (cp >= 0xFE20 && cp <= 0xFE2F) || (cp >= 0xFE00 && cp <= 0xFE0F) || (cp >= 0xE0100 && cp <= 0xE01EF) || (cp >= 0x1F3FB && cp <= 0x1F3FF);
    let wide = cp => (cp >= 0x1100 && cp <= 0x115F) || (cp >= 0x2E80 && cp <= 0xA4CF) || (cp >= 0xAC00 && cp <= 0xD7A3) || (cp >= 0xF900 && cp <= 0xFAFF) || (cp >= 0xFE30 && cp <= 0xFE6F) || (cp >= 0xFF00 && cp <= 0xFF60) || (cp >= 0xFFE0 && cp <= 0xFFE6) || (cp >= 0x1F000 && cp <= 0x1FAFF) || (cp >= 0x20000 && cp <= 0x3FFFD);
    let flush = () => { total += cluster; cluster = 0; };
    for (let i = 0; i < s.length; i++) {
        let cp = s.charCodeAt(i);
        if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < s.length) {
            let lo = s.charCodeAt(i + 1);
            if (lo >= 0xDC00 && lo <= 0xDFFF) { cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00); i++; }
        }
        if (cp === 0x200D) { join = true; continue; }
        if (combining(cp)) { if (cp === 0xFE0F || cp === 0x20E3) cluster = Math.max(cluster, 2); continue; }
        if (cp >= 0x1F1E6 && cp <= 0x1F1FF) {
            if (regional === 0) { flush(); cluster = 2; regional = 1; }
            else if (regional === 1) regional = 2;
            else { flush(); cluster = 2; regional = 1; }
            continue;
        }
        if (join && cluster) { cluster = Math.max(cluster, wide(cp) ? 2 : 1); join = false; regional = 0; continue; }
        join = false; regional = 0; flush(); cluster = wide(cp) ? 2 : 1;
    }
    flush();
    return total;
}
