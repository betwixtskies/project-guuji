
const SAKURA_ART = [
    "        #",
    "        #:+#",
    "        #-:::=++",
    "   ###  #+::.....:==",
    "   #=:::--::........:-=",
    "   #+::.................:=",
    "    *....................=",
    "    +=.............:......=",
    "     +:.............:....:+",
    "      +=.............:::::+",
    "        ==:..........::::-=",
    "            +==+++++====--+"
];
// looks like a heart with raw code awhh

function lerpColor(c1, c2, t) {
    return RGB(
        Math.round(c1[0] + (c2[0] - c1[0]) * t),
        Math.round(c1[1] + (c2[1] - c1[1]) * t),
        Math.round(c1[2] + (c2[2] - c1[2]) * t)
    );
}

const SAKURA_COLORS = SAKURA_ART.map((line, i) => {
    let t = SAKURA_ART.length <= 1 ? 0 : i / (SAKURA_ART.length - 1);
    return lerpColor([255, 214, 232], [225, 90, 150], t);
});
