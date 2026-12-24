const FONTS = {};
Object.keys(FONT_SPEC).forEach(k => Object.defineProperty(FONTS, k, { enumerable: true, get() { return fontFor(k); } }));

function RGB(r, g, b) { return (0xff000000 | (r << 16) | (g << 8) | (b)); }
function RGBA(r, g, b, a) { return ((a << 24) | (r << 16) | (g << 8) | (b)); }

const THEMES = {
    Light: {
        bg: RGB(253, 248, 250),
        panelBg: RGB(255, 255, 255),
        text: RGB(48, 18, 28),
        textSub: RGB(138, 90, 110),
        accent: RGB(232, 82, 138),
        accentHover: RGB(255, 115, 168),
        border: RGB(240, 218, 228),
        scrollbar: RGB(220, 170, 190),
        gold: RGB(212, 160, 23),
        toriiRed: RGB(194, 38, 56)
    },
    Dark: {
        bg: RGB(22, 10, 18),
        panelBg: RGB(32, 15, 25),
        text: RGB(250, 240, 245),
        textSub: RGB(190, 150, 170),
        accent: RGB(255, 120, 170),
        accentHover: RGB(255, 160, 200),
        border: RGB(65, 28, 42),
        scrollbar: RGB(95, 45, 65),
        gold: RGB(235, 185, 75),
        toriiRed: RGB(225, 55, 75)
    }
};

const DT_SINGLELINE_ELLIPSIS = 34848;   
const DT_ELLIPSIS_VCENTER = 34848 | 4;
const DT_CC = 0x11000000;
const DT_VC = 0x01000000;
const DT_ELL = 0x300000;                    
const COL_STRIPE = RGBA(255, 255, 255, 5);
let COL_HEADER = RGBA(232, 82, 138, 20);
let COL_ACTIVE = RGBA(232, 82, 138, 40);
let COL_TERM_BG = RGBA(15, 8, 14, 240);
let COL_TERM_PINK = RGB(255, 120, 170);
let COL_TERM_TEXT = RGB(235, 225, 235);
let COL_TERM_LOG = RGB(220, 210, 220);
let COL_TERM_GOLD = RGB(235, 185, 75);
let COL_TERM_WHITE = RGB(255, 255, 255);
let COL_TERM_SEL = RGBA(255, 120, 170, 95);
let COL_TERM_RED = RGB(235, 85, 85);
let COL_TERM_BG_RGB = RGB(15, 8, 14);
