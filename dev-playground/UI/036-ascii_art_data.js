
const ASCII_STYLES = ["sakura", "modern", "modern_small", "both", "custom"];
const CUSTOM_REC_COLS = 100, CUSTOM_REC_ROWS = 45
const ART_GRAD_A = [255, 214, 232], ART_GRAD_B = [225, 90, 150];
const INFO_COLOUR = lerpColor(ART_GRAD_A, ART_GRAD_B, 0.6);

function gradientFor(n) {
    let out = [];
    for (let i = 0; i < n; i++) out.push(lerpColor(ART_GRAD_A, ART_GRAD_B, n <= 1 ? 0 : i / (n - 1)));
    return out;
}

function asciiClean(lines) {
    lines = lines.map(l => String(l).replace(/\s+$/, ""));
    while (lines.length && lines[0] === "") lines.shift();
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    let ind = Infinity;
    lines.forEach(l => { if (l) { let m = /^ */.exec(l)[0].length; if (m < ind) ind = m; } });
    if (!isFinite(ind)) ind = 0;
    return lines.map(l => l.slice(ind));
}

function widenLine(l, f) {
    if (f <= 1) return l;
    let o = "";
    for (let i = 0; i < l.length; i++) {
        let n = Math.floor((i + 1) * f + 0.5) - Math.floor(i * f + 0.5);
        o += l.charAt(i).repeat(n);
    }
    return o;
}

const MODERN_STRETCH = 1.5;
const MODERN_SMALL_STRETCH = 1.5;
const MODERN_RAW = [
    "                                   _____________",
    "                           ,..===@@'           '@@========_",
    "                       @```                          @=@@==##@#           ##",
    "                    @``                                 ````@  *@,,.      ##,",
    "                 ; '                                         `@    `@    '##",
    "               ;                                               ``@#  `@    ##",
    "             :`                                                   `@   `@  ##",
    "           .`                         :                             `%.  `@##@",
    "         *`                                                             `% `#@",
    "        %                       *        @                               `@  #",
    "      ,=`                         *,      =                                 `+=@@",
    "      @                             @,      @                                 `==@",
    "      #                               @;      @.                                ``@",
    "      #                  :       @      `=@      @                                    `` %",
    "      #                   `@     `#        `````@@=== @*                                  ` +:",
    "      +       .            `@     `@            ;                                         +.",
    "       @       @             ``@_   ``@,          ;+                             .+@#+```",
    "        @      ``    =      `:::#######=@@@         ``---=;###@@@@@@@==;:;;```````",
    "         #      @   = @                   @            %  ,@@@@,  %          @.",
    "          *      @  @    @;:+==_           `@@__      @ .@      @. @         @,",
    "           `#     # % -    _+======@%;=_________-*   %  ||      ||- %        @",
    "             +.    #-   = * _+=#==_    ;;    .;;    @    @      @.   `@      ;:",
    "               #.   @%  *  +````````*  ;;     #%   %      '@@@@;      `%,    ;:",
    "                 `@  @.                :      #  ,@      ,;  ;  ;.,     _=    @",
    "                  :+ @ @               @     @   ==_   =`   ;`.  ``;_==       @",
    "                @`      -              :    @        ``==__/___\\_==`          @",
    "              @`                      =    @. +        .@ '       @.           @",
    "                @                     @   @  %   @    ;@__       __@           @",
    "                  ``@                 ;  @@ #  ='   ;;   ``====`    @          %,",
    "                     `     ``         @ @ +@ @ @     @     :   @      +         #",
    "                      `=@          @@@`+` ' @ *    %``    @     @      |          #",
    "                          @     %  @      @@    #`      @      .@     |           #",
    "                           % @-          @@   @`     ,  @       @    *@           #",
    "                                      ,=@' .@@     .:  @        @",
    "                                        +@ @    ,,@   .         @",
    "                                       +%     ,#     *",
    "                                    +@     ,=**     @",
    "                                  @      @`#`     +%",
    "                               @`` .,,@-  #`    _@",
    "                           @```.@@`    ,.@`   @+",
    "                  ::-#=+@@````        @     @@",
    "                                   :@`   ,@@",
    "                                __#  _@``",
    "                            _-#* -@``",
    "                        ,.===+*`",
];
const MODERN_SMALL_RAW = [
    "                      __________",
    "                ,.===@@'        '@@=======_",
    "             @``                     @=@@=##@#       ##",
    "           @``                         ````@ *@,,.   ##,",
    "         ; '                               `@  `@   '##",
    "      :`                                     `@#  `@ ###",
    "   *`                    :                      `%. `@##@",
    "  %                 *      @                        `@ #",
    ",=`                    @,     @                       `+=@@",
    "#              :     @    `=@   @                        ``  %",
    "#               `@   `#      ````@@===@*                      ` +:",
    "+     .         `@    `@         ;                              +.",
    " @     @          `@_  `@,        ;+                     .+@#+``",
    "  @    ``   =    `::######=@@       ``--;###@@@@@==;:;;`````",
    "  #     @  =@               @         %  ,@@@,  %      @.",
    "   *     @ @   @;:+===@%;=_____-*    @ .@    @. @      @,",
    "    `+.   #- = * _+=#=_   ;;  .;;    % ||    ||- %     @",
    "       #.  @% * +``````*  ;;   #%   %   '@@@;   `%,    ;:",
    "         `@ @.            :    # ,@    ,; ; ;.,   _=    @",
    "        @`    -           :   @      ``=_/___\\_=`       @",
    "      @`                 =   @. +     .@ '    @.         @",
    "        @                @  @ %  @   ;@__    __@         @",
    "         ``@             ; @@ # ='  ;;  ``====`  @       %,",
    "            `=@        @@@`+' @ *  %``  @    @     |      #",
    "                @   %  @    @@   #`    @    .@    |        #",
    "                % @-       @@  @`    , @     @   *@        #",
    "                         ,=@' .@@  ,,@ .     @",
    "                          +%   ,#    *",
    "                       +@    ,=**   @",
    "                   @`` .,,@- #`  _@",
    "                @``.@@`   ,.@` @+",
    "         ::-#=+@@```     @   @@",
    "                      :@`  ,@@",
    "                  _-#* _@``",
    "              ,.==+*`",
];
const MODERN_LINES = asciiClean(MODERN_RAW).map(l => widenLine(l, MODERN_STRETCH));
const MODERN_COLORS = gradientFor(MODERN_LINES.length);
const MODERN_SMALL_LINES = asciiClean(MODERN_SMALL_RAW).map(l => widenLine(l, MODERN_SMALL_STRETCH));
const MODERN_SMALL_COLORS = gradientFor(MODERN_SMALL_LINES.length);
