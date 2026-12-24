
const MB = 1024 * 1024;
const ART_CACHE_MIN_BYTES = 16 * MB;
const ART_CACHE_LIMIT_BYTES = 1024 * MB;
const ART_CACHE_DEFAULT_BYTES = 80 * MB;

function clampCacheBytes(n) {
    n = Number(n);
    if (isNaN(n)) n = ART_CACHE_DEFAULT_BYTES;
    return Math.max(ART_CACHE_MIN_BYTES, Math.min(ART_CACHE_LIMIT_BYTES, n));
}
function formatBytes(b) {
    let mb = b / MB;
    return mb >= 1024 ? (mb / 1024).toFixed(2) + " GB" : mb.toFixed(1) + " MB";
}

const ART_RES = { auto: 128, small: 64, medium: 128, large: 256, original: 0 };
const ART_RES_ORDER = ["auto", "small", "medium", "large", "original"];
function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function normaliseArtRes(v) {
    v = String(v || "").toLowerCase();
    return hasOwn(ART_RES, v) ? v : "medium";
}
