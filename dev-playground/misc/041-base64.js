
const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function b64Bin(bin) {
    let out = "";
    for (let i = 0; i < bin.length; i += 3) {
        let a = bin.charCodeAt(i), b = bin.charCodeAt(i + 1), c = bin.charCodeAt(i + 2);
        let n = (a << 16) | ((b || 0) << 8) | (c || 0);
        out += B64_CHARS.charAt((n >> 18) & 63) + B64_CHARS.charAt((n >> 12) & 63) +
               (i + 1 < bin.length ? B64_CHARS.charAt((n >> 6) & 63) : "=") +
               (i + 2 < bin.length ? B64_CHARS.charAt(n & 63) : "=");
    }
    return out;
}
function b64Encode(str) { return b64Bin(unescape(encodeURIComponent(str))); }
function b64Decode(s) {
    s = String(s).replace(/[^A-Za-z0-9+\/]/g, "");
    let bin = "", buf = 0, bits = 0;
    for (let i = 0; i < s.length; i++) {
        buf = (buf << 6) | B64_CHARS.indexOf(s.charAt(i)); bits += 6;
        if (bits >= 8) { bits -= 8; bin += String.fromCharCode((buf >> bits) & 255); buf &= (1 << bits) - 1; }
    }
    return decodeURIComponent(escape(bin));
}
function psEncode(script) {
    let bin = "";
    for (let i = 0; i < script.length; i++) { let c = script.charCodeAt(i); bin += String.fromCharCode(c & 255, c >> 8); }
    return b64Bin(bin);
}
