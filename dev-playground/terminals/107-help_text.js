
const HELP_SECTIONS = [
    { title: "Playback", rows: [
        ["play [query]", "resume, or play the first library match"],
        ["pause", "pause playback"],
        ["stop", "stop playback"],
        ["next | prev", "skip tracks"],
        ["volume [0-100]", "show or set the volume"],
        ["seek <+s|-s|s>", "jump in the track (past the end = next)"],
        ["np [-l]", "now playing (-l adds artist, album, time)"],
        ["sleepy <10m|1h|cancel>", "stop playback after a delay"],
        ["spectrum", "open foobar2000's spectrum"],
        ["spectrum start|stop|status|pin|auto|cfg", "the live spectrum feeder (help spectrum)"],
        ["radio <sub> ...", "radio stations (radio help)"],
        ["rg [--track|--album|--clean]", "ReplayGain scanner"],
        ["audio [depth N|buffer MS|prefs]", "track audio format; guided output settings (16 / 16-dither / 24 / 32)"],
        ["volume up|down|mute|unmute", "louder / quieter (default 5) / silence and bring back"] ] },
    { title: "Playlists", rows: [
        ["playlist <sub> ...", "manage playlists (help playlist)"],
        ["ls [-lahd] [path]", "folder contents after cd <folder>, else playlists (ls -p = playlists)"],
        ["cd <name|number>", "switch the active playlist"],
        ["sort <col> [asc|desc]", "title | artist | album | duration"] ] },
    { title: "Library", rows: [
        ["db [opts] [query]", "query the library (db -h)"],
        ["grep --scope=<s> PAT", "search the library or a playlist (help grep)"],
        ["wc [opts] [FILE...]", "count lines, words and bytes"],
        ["search syntax", "tag search in the search box, db and play (help search)"],
        ["lrc <sub>", "synced lyrics panel (help lrc)"] ] },
    { title: "Album art", rows: [
        ["albumres [size]", "grid cover size: small|medium|large|original"],
        ["cache [N M|G|clear]", "art cache budget (help cache)"],
        ["art reload", "re-fetch art for the current track"],
        ["artscrape [--now|--scope=f2k] [--limit=N] [-y]", "download missing covers from the internet (asks [y/N])"],
        ["f2k-art3 [file|clear]", "default \"no album art\" image"],
        ["mem [level|set|idle|now|reset]", "dispose / memory purge behaviour"] ] },
    { title: "Appearance", rows: [
        ["theme <light|dark>", "switch theme"],
        ["f2k-art1 [OPT] <FILE>", "image / GIF in the bottom-left panel"],
        ["f2k-art2 [OPT] <FILE>", "image / GIF behind the terminal"],
        ["textsize <group|all> <120%>", "resize text groups (help textsize)"],
		["textsize auto <on|off>", "scale all text to the window size / screen DPI"],
        ["colours [set|reset ...]", "edit panel colours (help colours)"],
        ["dsp [name \"path\"]", "menu items run by the DSP modes (help dsp)"],
        ["shortcut [list|add|rm|run|reset]", "buttons of the Shortcuts panel (help shortcut)"],
        ["hotkey [list|f2k|add|rm|run|reset]", "foobar2000 keyboard shortcuts (f2k) / skin-only hotkeys (help hotkey)"],
        ["scroll [mode|name value|reset]", "scroll feel: precision / free / classic, speed, brake..."],
        ["fps <24|30|45|60|90|120|144>", "UI scroll / marquee refresh rate"],
        ["txtanim <speed|on|off>", "long-text scroll speed; off = static text with ..."],
        ["textq <sharp|crisp|smooth|system>", "text rendering quality (sharp = ClearType)"],
        ["neolive [on|off]", "newest neofetch updates in real time"],
        ["gamemode [on|off|auto on|auto off]", "light mode while a game runs: 30 fps, spectrum / blur / animations / preloading paused (help gamemode)"],
        ["profile --help", "ASCII style and saved profiles"] ] },
    { title: "Filesystem", rows: [
        ["dd if=FILE of=FILE [bs=N] [count=N] [skip=N] [seek=N] [conv=notrunc]", "copy raw bytes between files"],
        ["install [-d] [-D] SRC... DEST", "copy files (-d makes folders, -D makes parents)"],
        ["ln [-sfv] TARGET LINK", "EXPERIMENTAL: links via mklink (symbolic links need admin or Developer Mode)"],
        ["link FILE1 FILE2", "hard link on the same NTFS volume"],
        ["unlink FILE", "delete one file"],
        ["truncate -s SIZE [-c] FILE...", "set a file to SIZE bytes (+N / -N for relative)"],
        ["shred [-n N] [-z] [-u] FILE...", "overwrite a file before deleting it"],
        ["vdir [PATH]", "long listing (same as ls -l)"],
        ["pathchk [-p] [-P] NAME...", "check that file names are valid"],
        ["sync", "flush pending log output"],
        ["fs <sub> [args]", "cd pwd ls cat mkdir rmdir rm cp mv touch stat head tail find du (also bare)"],
        ["pwd", "print the shell's working directory"],
        ["cd <path|playlist>", "change folder (a playlist name or number still works)"],
        ["ls [-lahd] [path]", "no argument = playlists, otherwise lists a folder"],
        ["serve [start|stop|status]", "read-only HTTP server for the current folder (help serve)"],
        ["ftpd  [start|stop|status]", "read-only FTP server for the current folder (help ftpd)"],
        ["smb <sub> ...", "list / share / unshare folders over SMB (help smb)"],
        ["killservers", "stop serve, ftpd and the honeypot"],
        ["honeypot [on|off|start|stop|bans|clear]", "optional auto-ban of scanners (decoy ports, paths, FTP users)"],
        ["yemk-setup-storage [setup|status|grant|revoke]", "allow folders the shell may touch (yemk-setup-storage help)"],
        ["chmod [-Rvc] MODE FILE...", "octal or symbolic permissions (help chmod)"],
        ["chown [-Rvy] OWNER FILE...", "change owner via icacls (asks first; -y skips)"],
        ["sharedir [set|clear]", "default folder for serve/ftpd (saved on disk)"],
        ["tunnel <sub> ...", "share serve on the internet with Cloudflare (help tunnel)"] ] },
    { title: "System", rows: [
        ["f2k-comp [--list]", "list installed foobar2000 components"],
        ["env | export | unset", "$HOME $PREFIX $TMPDIR $PATH (help env)"],
        ["neofetch | stats", "system and library info"],
        ["ifconfig [-a|-s|-v] [iface]", "network interfaces, (net works too)"],
        ["uname [-asnrvmo]", "system names"],
        ["whoami | id | logname | groups", "your name, id and groups (ident on masks them)"],
        ["users | who", "logged-in users"],
        ["nproc [--ignore=N]", "number of processors"],
        ["hostid", "machine id (8 hex digits)"],
        ["ident [on|off]", "mask identity: whoami, id, users show guest (default on)"],
        ["pgrep [-flixvcno] PATTERN", "process IDs matching PATTERN (-f full command, -l names, -x exact, -i ignore case, -v invert, -c count, -n newest, -o oldest)"],
        ["df [-h] [PATH]", "disk usage"],
        ["console [clear|save|path]", "live tail of the terminal log, save the buffer"],
		["conlog [on|off]", "show this script's console.log messages in the terminal"],
        ["logbuf [N|unlimited|file ...]", "terminal buffer + log file limits (help logbuf)"],
        ["history [clear]", "recent commands (Up / Down browse them)"],
		["reset [--skin|--profiles|...]", "put settings back to defaults (help reset)"],
        ["reload", "reload this script"],
        ["selftest", "check tabs, editor, fonts, saved settings and the pinned exes (SHA-256)"],
        ["bashrc [edit|pin|unpin|status]", "~/.bashrc like Termux: runs in every new tab once you pin it"],
        ["yemk-api <sub> ...", "local JSON API, HTTP/TCP/UDP/serial output (help yemk-api)"],
        ["upnp <sub> ...", "find and control UPnP / DLNA renderers (help upnp)"], ["tls [reset]", "self-signed certificate for serve/yemk-api --tls"],
        ["xsh <sub> ...", "Git Bash / ssh / Termux: attach, run, put, get (help xsh)"],
        ["yemk-pkg <sub> ...", "package manager (source/list/info/install/remove theme & ascii)"],
        ["guuji [sub]", "update Guuji from the project repo (help guuji)"] ] },
    { title: "Scripting", rows: [
        ["sh <file|-c \"cmds\"> [args]", "run a script (also bash, source, ./x.sh, or name.sh found in $PATH)"],
        ["NAME=value", "shell variable: $NAME ${NAME} $? $# $1 $@ $((1+2)) $(cmd) $RANDOM $PWD"],
        ["a | b   a && b   a || b   a ; b", "pipes and chaining (grep wc cat head tail read use stdin)"],
        ["cmd > f   cmd >> f   cmd < f", "write, append, read input (/dev/null works). Errors: 2> f  2>> f  2>&1  2>/dev/null"],
        ["if/elif/else/fi  for/while/do/done", "also one-liners; \"done < file\" feeds read"],
        ["test | [ ... ]", "-e -f -d -z -n = != -eq -ne -lt -le -gt -ge !"],
        ["read [-p msg] VAR...", "read from stdin, or an input box"],
        ["eval set trap readonly declare let mapfile getopts command expr time", "more bash builtins: set -e -u -x, set -o pipefail, trap 'cmd' EXIT|ERR, declare -a/-i/-r, getopts \"ab:\" opt"],
        ["sed [-nEi] [-e] 'SCRIPT' [FILE]", "stream edit: s/a/b/gip, d, p; addresses N, $, /re/; join with ;"],
        ["seq true false shift break continue exit N return local unset [-f] read -a", "script helpers"] ] },
    { title: "Text & numbers", rows: [
        ["base32 [-d] [-w N] [FILE]", "base32 encode or decode"],
        ["basenc --base64|--base64url|--base32|--base32hex|--base16 [-d] [FILE]", "base encodings"],
        ["csplit [-f PREFIX] [-n DIGITS] [-s] FILE PATTERN...", "split a file at lines matching /regex/ or at line numbers"],
        ["pr [-t] [-h HEADER] [-l PAGELEN] [-w WIDTH] [FILE]", "paginate text for printing"],
        ["ptx [-w N] [-i IGNORE_FILE] [FILE]", "permuted index of words"],
        ["tsort [FILE]", "topological sort of pairs"],
        ["unexpand [-a] [-t N] [FILE]", "turn runs of spaces into tabs"],
        ["factor [NUMBER...]", "prime factors"],
        ["numfmt [--from=UNIT] [--to=UNIT] [--padding=N] [NUMBER...]", "convert numbers to and from si / iec units"],
        ["sum [-s] [FILE]", "BSD or System V checksum"],
        ["cksum [FILE]", "POSIX CRC-32 checksum"]
    ] },
    { title: "Misc", rows: [
        ["echo <text>", "print text back"],
        ["aliases", "vol=volume  nowplaying=np  previous=prev  lyrics=lrc  scrape=artscrape  api=yemk-api  net|network=ifconfig  font=textsize  dispose=mem  setup-storage=yemk-setup-storage  printenv=env  ?=help"],
        ["npad [file] | npad set \"exe\" | npad reset", "open Notepad++ / Notepad / your own editor (npad help)"],
        ["roll [sides]", "roll a die (default d6)"],
        ["fortune", "shrine wisdom"],
        ["whoami", "who are you, really"],
        ["time | date | uptime", "clock and session time"],
        ["clear", "wipe the log (neofetch too, unless: clear neofetch off)"],
        ["exit", "wipe the log and close"],
        ["alias | unalias", "your own short names for commands (help alias)"],
        ["Tab", "complete commands, sub-words and file paths (Tab twice = show the list)"] ] }
];
const HELP_DETAILS = {
    "artscrape": { usage: "artscrape [--now | --scope=playlist|f2k] [--limit=N] [--retry] [-y]", blocks: [{ title: "Forms", rows: [
        ["artscrape", "find albums in the active playlist with no cover, ask [y/N], download them"],
        ["--now", "only the track that is playing"],
        ["--scope=f2k", "scan the whole library instead"],
        ["--limit=N", "max albums per run (default 40, max 500)"],
        ["--retry", "try albums that failed before"],
        ["-y", "skip the question"] ] }] },
    "npad": { usage: "npad [file] | npad set \"C:\\path\\editor.exe\" [args] {file} | npad status | npad reset", blocks: [{ title: "Forms", rows: [
        ["npad", "open an empty editor (Notepad++ if installed, else Notepad)"],
        ["npad <file>", "open a file (asks [y/N] to create it if missing)"],
        ["npad set \"exe\" [args]", "use another editor, e.g. portable Notepad++; {file} = the file"],
        ["npad status | npad reset", "show the editor in use / back to auto-detect"], ["notepad [file]", "same as npad (notepad and npad are the same command)"] ] }] },
    "playlist": { usage: "playlist <subcommand> [arguments]", blocks: [{ title: "Subcommands", rows: [
        ["list", "show all playlists (* = active)"],
        ["create <name>", "new playlist"],
        ["rename [old] <new>", "rename (no old name = active playlist)"],
        ["delete <name>", "delete a playlist"],
        ["add <query> <pl> [pos] [--all]", "add the first match, --all adds every match"],
        ["pos <query> <pl>", "track number of a match in a playlist"],
        ["lock <name> | unlock <name>", "protect a playlist (LSV/LVS is always locked)"],
        ["export <name> [file|dir]", "write .fpl / .m3u8 / .m3u (--format=fpl|m3u8|m3u, --force)"],
        ["import <file> [name]", "load a playlist file (--append | --replace), bare names use $PATH"],
        ["reload [name]", "re-read a playlist from its linked file"],
        ["backups [name]", "list saved playlist backups, newest first (only those holding name, if given)"],
        ["restore <name> [--from=#] [--as=New] [--replace]", "bring a playlist back from a backup (newest that has it). Deleted playlists come back this way"],
        ["backup [status|on|off]", "save all playlists before a delete, replace or reload, and once a day (default on; on|off only by hand)"] ] }] },
    "search": { usage: "type in the search box, or use with db / play", blocks: [{ title: "Syntax", rows: [
        ["word", "match artist / album / title"],
        ["\"two words\"", "exact phrase"],
        ["-word", "exclude"],
        ["artist:miko", "tag contains. Aliases: artist albumartist album title genre year date track disc composer comment label codec path file bitrate rating"],
        ["genre:rock|jazz", "either value (for the terminal, use quotes: db \"genre:rock|jazz\")"],
        ["album=Exact Name", "exact match (use quotes if it has spaces)"],
        ["year>=2015  year<2000  year:2010-2019", "numbers and ranges (for the terminal, use quotes: db \"year>=2015\")"], // for commands like these, i don't want to bother myself fixing syntaxes yet
        ["has:lyrics   no:genre", "tag present / missing"],
        ["mood:happy  bpm>120", "ANY tag name works"],
        ["q:<native query>", "raw foobar2000 query (HAS IS AND OR NOT %field% are also detected automatically)"] ] }] },
    "columns": { usage: "columns [list] | columns <artist|album|year|genre|duration> [on|off] | columns reset", blocks: [{ title: "Forms", rows: [
        ["columns", "show which track-list columns are on"],
        ["columns year on", "turn a column on or off (omit on/off to toggle). Title is always shown."],
        ["columns reset", "back to artist, album and duration"],
        ["right-click the header", "same toggles as a menu"],
        ["scaling", "widths follow the panel width and the 'songs' text size; the least important columns hide first when space runs out (genre, year, album, artist, duration)"],
        ["sort", "sort <title|artist|album|year|genre|duration> works on any visible column"] ] }] },
    "queue": { usage: "queue [list | add | next | remove <N> | clear | open]", blocks: [{ title: "Forms", rows: [
        ["queue add", "add the selected tracks to the end of Up Next"],
        ["queue next", "play the selected tracks next (front of Up Next)"],
        ["queue [list]", "show the playback queue"],
        ["queue remove <N>", "take entry N out of the queue"],
        ["queue clear", "empty the queue"],
        ["queue open", "show / hide Up Next (the button beside the heart does the same)"],
        ["how it works", "Up Next is a hidden playlist like <3 that mirrors foobar's playback queue. Reorder (Ctrl+Up/Down), delete (Del) or double-click rows there and the queue follows. Right-click any track for Play next / Add to queue."] ] }] },
    "lrc": { usage: "lrc [status | show | reload | offset <+N|-N|0> | import <file>]", blocks: [{ title: "Forms", rows: [
		["lrc fetch [--force]", "download lyrics for the playing track from lrclib.net"],
		["lrc batch [song|album|library]", "mass-fetch: song (default) / song's album / whole library (slow!)"],
		["", "    options: --scope=song|album|library  --limit=N  --force (overwrite existing files)"],
		["lrc auto <on|off>", "auto-download when a track has no lyrics"],
		["lrc note <panel|f2k|skin|term|all> <on|off>", "where to send the 'looked for' message (all off by default)"],
		["lrc import <file>", "save a .lrc/.txt as this track's lyrics in $PREFIX/share/lyrics"],
		["lrc show | status | reload", "open the lyrics panel / what was found / re-read the files"],
		["lrc offset <+N|-N|0>", "shift timing in ms (+N = lyrics appear earlier)"],
		["lrc offset save", "write the total offset into the .lrc file as [offset:N] (asks the file permission system)"],
		["lrc delete [-y]", "delete the .lrc file(s) saved for the playing track"],
		["lookup order", "$PREFIX/share/lyrics/Artist - Title.lrc, $HOME/lyrics/..., same-name .lrc beside the song, then the lyrics / unsyncedlyrics tag"],
		["click a line", "seeks to that line; textsize lyrics 120% resizes it"],
		["plain-text scroll", "plain (untimed) lyrics never auto-scroll: use the mouse wheel over the lyrics area"]
	] }] },
	"chmod": { usage: "chmod [-Rvc] MODE FILE...", blocks: [{ title: "MODE", rows: [
        ["644  0755  400", "octal"],
        ["u+w  a-w  go=r  u=rwx,g=rx  +x  u+x,go-w", "symbolic (ugoa, + - =, rwxX, copy from u/g/o)"],
        ["-R", "recurse into folders; -v / -c print what changed"],
        ["Windows note", "only owner write is stored (as the read-only attribute). ls -l shows the result."] ] }] },
    "yemk-api": { usage: "yemk-api <serve|stop|status|get|post|tcp|udp|serial> ...", blocks: [
        { title: "Local API for other software and hardware", rows: [
            ["serve [--port=N] [--token=T] [--lan] [-y]", "JSON API on 127.0.0.1:8765, random token each start. --lan opens it to your network (typed confirm)"],
            ["stop | status", "stop / check the server"],
            ["GET", "/v1/status /v1/np /v1/lyrics /v1/playlists /v1/search?q=..&n=10"],
            ["POST", "/v1/play pause toggle stop next prev volume?v=50 seek?to=60 or ?by=-10"],
            ["auth", "header  Authorization: Bearer <token>"],
            ["--no-tls", "plain HTTP even with --lan"] ] },
        { title: "Talk to other things (asks [y/N], -y skips)", rows: [
            ["get <url> [--header=\"K: V\"]", "HTTP GET"],
            ["post <url> [--data=TEXT | --file=PATH] [--type=MIME]", "HTTP POST (webhooks)"],
            ["tcp|udp <host> <port> <message> [--read] [--nl]", "raw socket message"],
            ["serial list | serial <COMn> <baud> <message> [--read]", "send a line to a serial device (Arduino, ESP32)"] ] }] },
    "cache": { usage: "cache [<N>M | <N>G | clear]", blocks: [{ title: "Forms", rows: [
        ["cache", "show art cache usage"],
        ["cache <N>M | <N>G", "set the limit (16 MB - 1024 MB)"],
        ["cache clear", "wipe cached art"] ] }] },
    "cmd": { usage: 'cmd -c "<command>"', blocks: [{ title: "One command", rows: [
        ["cmd -c \"dir %TEMP%\"", "run one cmd command in this tab's folder, print its output and exit code (asks [y/N]; typed by hand only)"],
        ["note", "put the command in one pair of quotes with no quotes inside. Plain cmd still starts the hidden helper: see helper"] ] },
        { title: "Prompt mode (type lines by hand)", rows: [
            ["cmd | powershell | gb", "a bare name opens a prompt in this tab (cmd>, PS>, gb$). The first start asks y/N; after that no more questions until the helper closes"],
            ["exit", "back to ~ $. The helper keeps running"],
            ["Ctrl+C", "with nothing typed: stops the running line. The helper stays open"],
            ["Enter on a blank line", "sends a blank line to the helper (a new prompt)"] ] }] },
    "helper": { usage: "helper [cmd | powershell | gb | status | setup | on | off | hidden <on|off> | ask <on|off> | default <cmd|powershell|gb>]", blocks: [
        { title: "Start a helper (for this tab)", rows: [
            ["cmd | powershell | gb", "start a shell helper for this tab (asks y/N first; reused until the tab closes)"],
            ["helper", "start the default helper (helper default)"],
            ["helper <shell>", "same as typing the shell name"] ] },
        { title: "Settings", rows: [
            ["helper status", "show what is on, and the bridge and shell check"],
            ["helper setup", "ask the setup questions again"],
            ["helper on | off", "allow helpers at all"],
            ["helper hidden <on|off>", "start helpers without taking focus (never chosen: hidden only while root)"],
            ["helper ask <on|off>", "on (default): ask [y/N] before starting a helper or opening a prompt. off: no question. Still typed by hand only"],
            ["helper default <cmd|powershell|gb>", "the shell a bare helper opens"],
            ["session max <4-32>", "tabs and helpers together (default 12)"] ] }
    ] },
    "env": { usage: "env | export NAME=value | unset NAME", blocks: [
        { title: "Commands", rows: [
            ["env", "show all variables"],
            ["export NAME=value", "set a variable"],
            ["unset NAME", "reset a variable to its default"],
            ["env --init", "create the $PATH / $TMPDIR / $PREFIX folders"],
            ["env --reset", "restore every default"] ] },
        { title: "Variables", rows: [
            ["$HOME", "your private music home (default: Music\\YEMK in your Windows profile)"],
            ["$MUSIC", "your music folder (default: Music in your Windows profile). $HOME lives inside it"],
			["$PREFIX", "private root of this panel"],
            ["$TMPDIR", "scratch folder"],
            ["$PATH", "folders searched by playlist import; the first is the export target"] ] }] },
    "spectrum": { usage: "spectrum [start | stop | status | pin | auto <on|off> | devices | device [name|N|default] | cfg [key value] | \"Menu/Path\" | reset]", blocks: [{ title: "Live spectrum", rows: [
        ["build", "cl /O2 /EHsc f2kspectrum.cpp ole32.lib   ->   copy f2kspectrum.exe to $PREFIX\\bin"],
        ["spectrum pin", "trust the exe: stores its SHA-256 (redo after every rebuild)"],
        ["spectrum start | stop | status", "run / stop / check the feeder (blocked & killed while Game Mode holds spectrum)"],
        ["spectrum auto <on|off>", "start it automatically when a spectrum is shown"],
        ["spectrum devices", "list active Windows playback devices (non-exclusive outputs only)"],
        ["spectrum device [spec]", "show or pick capture device (number, part of name, or default)"],
        ["spectrum cfg [k v]", "list or set live config: bands fps fft fmin fmax floor ceil gain tilt attack decay"],
        ["note", "exclusive WASAPI / ASIO bypass Windows mixer (reads 0); use Primary Sound Driver / shared WASAPI"],
        ["spectrum \"Menu/Path\"", "(old) menu item the plain command opens, e.g. a foobar2000 visualisation"] ] }] },
    "hotkey": { usage: "hotkey [list | f2k | add <combo> <fn|menu|cmd> <arg> | rm <n> | run <n> | reset]", blocks: [{ title: "Forms", rows: [
        ["hotkey f2k", "open foobar2000 Preferences (pick Keyboard Shortcuts)"],
        ["hotkey add ctrl+alt+p fn playpause", "built-in function (see: shortcut fns)"],
        ["hotkey add f9 menu \"View/Console\"", "any foobar2000 main-menu item"],
        ["hotkey add ctrl+alt+m cmd \"volume mute\"", "a terminal command (hand-only commands refuse)"],
        ["combo", "Ctrl or Alt is required unless it is an F-key. Ctrl+L / Ctrl+A/C/V/X/Z / Ctrl+Up/Down are reserved"] ] }] },
    "shortcut": { usage: "shortcut [list | fns | add | rm | run | reset]", blocks: [{ title: "Forms", rows: [
        ["shortcut", "list the buttons of the Shortcuts panel"],
        ["shortcut fns", "built-in functions a button can run"],
        ["shortcut add \"Label\" fn <name>", "button that runs a built-in function"],
        ["shortcut add \"Label\" menu \"Menu/Path\"", "button that runs a foobar2000 main-menu item"],
        ["shortcut rm <n> | run <n>", "remove / test button number n"],
        ["shortcut reset", "back to the default buttons"],
        ["panels", "layout show shortcuts | dsp | details  (or the Layout window, Ctrl+L)"] ] }] },
    "dsp": { usage: "dsp [eq|reverb|dspm \"Menu/Path\"]", blocks: [{ title: "Forms", rows: [
        ["dsp list", "buttons of the DSP section (chorus, echo, ... from View > DSP)"],
        ["dsp show|hide <n|name>", "show / hide a button (or use Edit in the panel)"],
        ["dsp path <n|name> \"Menu/Path\"", "change the menu item a button runs"],
        ["dsp add \"Label\" \"Menu/Path\" | dsp rm <n|name>", "add / remove a button"],
        ["dsp", "show the linked menu paths"],
        ["dsp <name> \"Menu/Path\"", "set the menu item (name = eq, reverb, or dspm)"],
        ["dsp test <name>", "run it now and report if it was found"],
        ["dsp settings", "open the DSP settings"],
        ["dsp reset", "back to the defaults"] ] }] },
	"scroll": { usage: "scroll [mode <phone|precision|free|classic> | <name> <value> | reset [name]]", blocks: [
        { title: "Modes", rows: [
            ["phone", "default: smooth glide like a phone list. Uses speed, accel, max, glide, rel, relspeed, blur"],
            ["precision", "slow notches land on whole rows, fast spins glide and stop on a row"],
            ["free", "smooth physics, may stop between rows"],
            ["classic", "regular step scroll with no acceleration or glide"] ] },
        { title: "Settings", rows: [
            ["speed", "base distance per notch (0.1 - 10)"],
            ["accel", "extra distance per notch at full spin (0 - 20)"],
            ["ramp", "ms of steady spinning to wind up to full speed (0 - 2000)"],
            ["momentum", "glide time after a hard spin, higher = heavier (50 - 3000)"],
            ["settle", "glide time of a single slow notch, lower = snappier (30 - 1000)"],
            ["max", "top speed in pages per second (1 - 100)"],
            ["brake", "travel + speed kept on reverse, 0 = stop dead (0 - 1)"],
            ["window", "ms between notches above which scrolling stays precise (40 - 500)"],
            ["rel", "on / off: long lists scroll further per notch (0 - 1)"],
            ["glide", "phone mode: glide time after a flick in ms, higher = longer slide (100 - 2000)"],
            ["relspeed", "multiplier for rel, auto = 0 (0 - 10)"],
            ["reset [name]", "back to the defaults (one setting or all)"] ] }] },
    "grep": { usage: "grep --scope=<f2k|playlist> [-ivcnwFE] [-m N] PATTERN", blocks: [{ title: "Options", rows: [
        ["--scope=f2k", "search the whole foobar2000 library"],
        ["--scope=playlist", "search the active playlist"],
        ["-i", "ignore case"], ["-v", "invert the match"], ["-c", "count only"],
        ["-n", "show line numbers"], ["-w", "whole word"], ["-F", "fixed string (no regex)"],
        ["-m N", "stop after N matches"] ] }] },
    "f2k-comp": { usage: "f2k-comp [--list | --help]", blocks: [{ title: "Options", rows: [
        ["-l, --list", "list installed foobar2000 components (default)"],
        ["-h, --help", "show help"] ] }] },
    "radio": { usage: "radio <subcommand> [arguments]", blocks: [{ title: "Subcommands", rows: [
        ["list", "current country, its stations, and your saved stations"],
        ["country <name|code>", "pick a country (e.g. radio country); the radio panel updates"],
        ["fetch", "refresh the country and station lists from radio-browser.info now"],
        ["play <n|name>", "play a station by number (from radio list) or by name"],
        ["pin", "trust the rbfetch.exe in share\\pkg\\rbfetch (once, and after every rebuild)"],
        ["add <name> <url>", "save your own station"],
        ["remove <name>", "forget one of your own stations"] ] }] },
    "rg": { usage: "rg [--track|--album|--clean] [--scope=<f2k|playlist>]", blocks: [{ title: "Forms", rows: [
        ["rg", "scan per-file track gain on the active playlist"],
        ["rg --album", "scan as album(s)"],
        ["rg --clean", "remove ReplayGain tags from the selection"],
        ["rg --scope=f2k", "select every library track first"] ] }] },
    "fs": { usage: "fs <cd|pwd|ls|cat|mkdir|rmdir|rm|cp|mv|touch|stat|head|tail|find|du|base64|md5|sha1|sha256> [args]", blocks: [
        { title: "Basics", rows: [
            ["cd <path>", "change the shell folder (also: cd -, cd .., cd ~, cd D:)"],
            ["pwd", "print the shell folder"],
            ["ls [-l] [-a] [-d] [-h] [path]", "list (-l details, -a hidden too, -d folders only, -h sizes)"],
            ["cat <file>", "print a text file (max 1 MB)"],
            ["mkdir <path>... / rmdir <path>", "create folders / remove an EMPTY folder"],
            ["touch <file>", "create an empty file"],
            ["stat <path>", "size, dates, attributes"] ] },
        { title: "Changing things (asks [y/N]; -y skips)", rows: [
            ["rm [-r] [-f] <path>...", "delete files; -r folders too; -f no prompt, ignore missing"],
            ["cp [-r] <src> <dst>", "copy (into a folder, or to a new name); asks before overwriting"],
            ["mv <src> <dst>", "move / rename; asks before overwriting"] ] },
        { title: "Text", rows: [
            ["head [-n N] <file> | tail [-n N] <file>", "first / last N lines (default 10)"] ] },
        { title: "Search & info", rows: [
            ["find [path] --name=<pat> [--type=f|d] [--maxdepth=N]", "recursive name match (* and ?)"],
            ["du [-h] [-s] [path]", "size of the folder and of each subfolder"] ] },
        { title: "Hashes", rows: [
            ["base64 encode|decode <text>", "Base64 helpers"],
            ["md5 / sha1 / sha256 / sha384 / sha512 <file>", "file hashes via certutil"] ] }] },
    "ifconfig": { usage: "ifconfig [-a] [-s] [-v] [interface] [up|down|mtu N] [-y]", blocks: [{ title: "Forms", rows: [
        ["ifconfig", "active interfaces (lo + connected adapters)"],
        ["ifconfig -a", "all interfaces, including disconnected ones"],
        ["ifconfig -s", "short table (like netstat -i)"],
        ["ifconfig -v", "adds Windows name, link speed, DHCP, gateway, DNS"],
        ["ifconfig <iface>", "one interface (wlan0, eth0 ... or its Windows name)"],
        ["ifconfig <iface> up|down", "enable / disable the adapter (needs admin)"],
        ["ifconfig <iface> mtu <N>", "set the MTU (needs admin)"] ] }] },
    "serve": { usage: "serve [start] [--port=N] [--root=DIR] [--user=NAME] [--pass=PW | --no-pass] [--lan | --bind=IP] [-y] | serve stop | serve status", blocks: [{ title: "Forms", rows: [
        ["serve", "read-only HTTP on 127.0.0.1:8080 for your Music folder (or sharedir), user 'user', random 4-digit password"],
        ["--user=NAME", "login name (default: user)"],
        ["--pass=PW", "choose the password (hidden from history and log)"],
        ["--no-pass", "no login at all (loopback only; refused with --lan)"],
        ["--port=N / --root=DIR", "other port (1024-65535) / other folder"],
        ["--lan", "listen on every LAN IPv4 + localhost (needs a password + --net grant)"],
        ["--bind=IP", "bind to a specific IPv4 address instead (still needs a password)"],
        ["serve status | serve stop", "show / stop the running server"],
        ["--hidden", "run without a PowerShell window; its output is mirrored in this terminal"],
        ["--tls", "HTTPS (TLS 1.2, self-signed certificate; see help tls)"],
        ["--allow=IP,IP,192.168.1.", "only these client addresses (end with a dot for a prefix)"],
        ["serve logs", "last lines of a --hidden server's output"],
        ["--no-tls", "plain HTTP even on the LAN (needed for upnp cast)"] ] }] },
    "ftpd": { usage: "ftpd [start] [--port=N] [--root=DIR] [--user=NAME] [--pass=PW | --no-pass] [--lan | --bind=IP] [-y] | ftpd stop | ftpd status", blocks: [{ title: "Forms", rows: [
        ["ftpd", "read-only FTP on 127.0.0.1:2121 for your Music folder (or sharedir) (passive mode), user 'user', random 4-digit password"],
        ["--user / --pass / --no-pass", "same as serve; the random password is new every start and never saved"],
        ["--port=N / --root=DIR", "other port / other folder"],
        ["--lan", "listen on 0.0.0.0 so other devices/apps can connect (needs a password + --net grant)"],
        ["--bind=IP", "bind to a specific IPv4 address instead"],
        ["ftpd status | ftpd stop", "show / stop the running server"],
        ["--pasv-ports=MIN-MAX", "fixed passive data ports (1024-65535, at most 100 wide), needed for port-forwarding"],
        ["--pasv-ip=IP", "public IPv4 told to clients in passive mode"],
        ["--allow=... / --hidden", "same as serve"],
        ["ftpd logs", "last lines of a --hidden server's output"], ] }] },
    "smb": { usage: "smb <list|share <name> <folder> [--user=NAME]|unshare <name>> [-y]", blocks: [{ title: "Forms", rows: [
        ["smb list", "show every share (net share)"],
        ["smb share <name> <folder> --everyone", "share a folder read-only to every account (needs admin; you must give --everyone or --user)"],
        ["smb share <name> <folder> --user=NAME", "grant READ to one account instead of Everyone"],
        ["smb unshare <name>", "remove a share (admin shares such as C$ are never touched)"] ] }] },
    "console": { usage: "console [open | clear | save [file] | path | status] [-y]", blocks: [{ title: "Forms", rows: [
        ["console", "live tail of the saved log in a PowerShell window"],
        ["console save [file]", "write the whole in-terminal buffer to a file (default: $PREFIX/var/log)"],
        ["console clear", "delete the saved log file (asks first)"],
        ["console path | status", "where the log lives / current limits"] ] }] },
    "logbuf": { usage: "logbuf [<N> | unlimited | file <on|off|SIZE|unlimited> | reset]", blocks: [{ title: "Forms", rows: [
        ["logbuf", "show the buffer and file limits"],
        ["logbuf <N>", "keep the last N lines in the terminal (minimum 50, default 500)"],
        ["logbuf unlimited", "never trim the terminal buffer"],
        ["logbuf file on|off", "write every line to $PREFIX/var/log/console.log"],
        ["logbuf file <SIZE>", "rotate the log file at SIZE (512K, 10M, 2G...)"],
        ["logbuf file unlimited", "never rotate the log file"],
        ["logbuf reset", "back to 500 lines, file on, 512K"] ] }] },
    "textsize": { usage: "textsize <group|all> <120% | 1.2x | +2 | -1> | textsize reset [group] | textsize auto <on|off>", blocks: [{ title: "Groups", rows:
        Object.keys(TEXT_GROUPS).map(g => [g, TEXT_GROUPS[g]]) }] },
    "colors": { usage: "colors [list | set <name> <#rrggbb|r,g,b> | reset [name|all]] [--theme=light|dark|both]", blocks: [{ title: "Elements", rows:
        Object.keys(COLOUR_KEYS).map(k => [k, COLOUR_KEYS[k]]) }] },
    "audio": { usage: "audio [prefs | depth <16|16-dither|24|32> | buffer <0-10000>]", blocks: [{ title: "Forms", rows: [
        ["audio", "format of the current track"],
        ["audio depth <N>", "copy N and open Preferences > Playback > Output (16 / 24 / 32)"],
        ["audio depth 16-dither", "16-bit with dithering (some output components list this separately)"],
        ["audio buffer <ms>", "same, for the buffer length"] ] }] },
    "f2k-art3": { usage: "f2k-art3 [-m fill|fit|stretch|center] [-o 0-1] <FILE> | f2k-art3 -c", blocks: [{ title: "Notes", rows: [
        ["<FILE>", "image used wherever there is no album art"],
        ["-m, --mode", "how it fills the cover slot"],
        ["-o, --opacity", "0.0 - 1.0"],
        ["-c, --clear", "back to the centred music note"] ] }] },
    "upnp": { usage: "upnp <scan|list|use|output|cast|sync|mute|play|pause|stop|next|prev|vol|send|status>", blocks: [
        { title: "Main Setup (Recommended)", rows: [
            ["upnp scan", "find UPnP / DLNA renderers on your LAN"],
            ["upnp use <n|name>", "select a saved device"],
            ["upnp output", "opens Preferences -> Output. Pick your phone as the device for perfect sync."]
        ] },
        { title: "Fallback Casting (if output fails)", rows: [
            ["upnp cast", "serve the file via HTTP and send the URL to the phone (mutes PC)"],
            ["upnp sync", "nudge the PC's playback time to match the phone's drift"],
            ["upnp mute / unmute", "silence / restore the PC speaker while casting"],
            ["upnp stop", "stop the phone and automatically unmute the PC"]
        ] },
        { title: "Transport & Control", rows: [
            ["upnp play | pause | stop | next | prev", "transport controls for the phone"],
            ["upnp vol <0-100>", "set phone volume (if supported)"],
            ["upnp send <url>", "tell the phone to play a specific http(s) stream"],
            ["upnp status", "check phone playback state and position"]
        ] }
    ] },
    "mem": { usage: "mem [level <name> | set <flag> <on|off> | idle <minutes|off> | now [full] | reset]", blocks: [{ title: "Forms", rows: [
        ["mem", "show the dispose / purge settings and cache usage"],
        ["mem level <name>", "preset: off, gentle, normal (default), aggressive"],
        ["mem set <flag> <on|off>", "one flag: " + MEM_FLAGS.join(", ")],
        ["mem idle <1-120|off>", "full purge after N minutes without mouse / keyboard"],
        ["mem now [full]", "light purge now (marquee + text caches); full also drops cached covers"],
        ["mem reset", "back to level normal"] ] }] },
    "gamemode": { usage: "gamemode [on | off | toggle | auto on|off | games]", blocks: [{ title: "Forms", rows: [
        ["gamemode", "show what is held back and how long your paints really take"],
        ["gamemode on | off | toggle", "turn the light mode on or off (your saved settings are never changed)"],
        ["gamemode auto on|off", "check every 30 s whether a game from GAME_EXES is running and switch by itself"],
        ["gamemode games", "the games auto-detect looks for (edit GAME_EXES near the top of the script to add yours)"] ] },
      { title: "While it is on", rows: [
        ["frame rate", "capped at 30 fps for scrolling, marquee, lyrics"],
        ["spectrum", "paused and the f2kspectrum.exe feeder is stopped"],
        ["art blur / text scrolling", "background art is not drawn; long text ends with ..."],
        ["preload / online lyrics", "album art preload stops, lyrics are not fetched automatically"],
        ["cover cache", "capped at 48 MB, light purge when it starts"] ] }] },
    "tls": { usage: "tls | tls reset", blocks: [{ title: "Forms", rows: [
        ["tls", "show the certificate fingerprint and where the public .cer is"],
        ["tls reset", "delete the certificate so a new one is issued (needed if your LAN IP changed; stop serve / yemk-api first)"],
        ["serve --tls | yemk-api serve --tls", "turn on TLS 1.2 (ftpd has no TLS)"] ] }] },
    "yemk-setup-storage": { usage: "yemk-setup-storage [setup | status | grant <folder> [--rw] [--net] [--session] | revoke <folder|all> | lock]", blocks: [{ title: "Forms", rows: [
        ["setup", "offer READ access to Music / Documents / Downloads / Desktop / Pictures / Videos"],
        ["status", "show the private zone and every grant"],
        ["grant <folder> [--rw] [--net] [--session]", "read-only by default; --rw adds change/delete, --net lets serve/ftpd/smb share it, --session forgets it on reload"],
        ["revoke <folder|all> | lock", "take a grant back / drop all of them"],
        ["note", "grants can only be typed by hand (never from scripts or pipes); drive roots, system, profile and foobar folders can't be granted"] ] }] },
    "textq": { usage: "textq <sharp|crisp|smooth|system>", blocks: [{ title: "Modes", rows: [
        ["sharp", "ClearType grid-fit, crispest on LCD screens (default)"],
        ["crisp", "greyscale grid-fit, no colour fringes"],
        ["smooth", "greyscale anti-alias, softer"],
        ["system", "whatever Windows picks"] ] }] },
    "reset": { usage: "reset <what> [-y]    (flags OR plain words, you can combine them: reset -sp  =  reset skin profiles)", blocks: [
        { title: "What to reset", rows: [
            ["-s, --skin", "theme, colours, text sizes, ascii, f2k-art1/2/3, opacity, fps, scroll, view, bottom panel"],
            ["-p, --profiles", "all saved profiles"],
            ["-d, --directories", "$HOME $PREFIX $TMPDIR $PATH, shell folder, playlist file links"],
            ["-P, --permissions", "folder grants (yemk-setup-storage); capital P"],
            ["-r, --radio", "saved radio stations"],
            ["-l, --locks", "playlist padlocks"],
            ["-c, --cache", "album art cache, cache limit, albumres"],
            ["-D, --dsp", "dsp menu paths, spectrum path; capital D"],
            ["-g, --logs", "terminal buffer + log file limits"],
            ["-H, --history", "command history; capital H"],
            ["-f, --favourites", "EMPTIES the <3 list (NOT included in --all)"],
            ["-A, --all", "everything above except favourites (you must type 'reset' to confirm)"] ] },
        { title: "Other", rows: [
            ["-y", "skip the Y/n question (scripts cannot skip)"],
            ["examples", "reset --skin | reset -dp | reset profiles directories -y | reset --all"] ] }] },
    "xsh": { usage: "xsh <list|add|rm|attach|attachmode|run|put|get|bridge|keyhelp> ...", blocks: [
        { title: "Hosts", rows: [
            ["xsh add <name> local [--exe=PATH]", "link Git Bash (auto-detected) or any .exe shell"],
            ["xsh add <name> ssh user@host [--port=N | --termux]", "link another PC or Termux phone (--termux = port 8022)"],
            ["xsh list | xsh rm <name>", "show / forget hosts"] ] },
        { title: "Use", rows: [
            ["xsh attach <name> [-i | --inline | -t | --tab]","live shell in a new tab, or inline in this tab (Ctrl+] ends it)"],
            ["xsh attachmode [inline|tab]", "default for xsh attach (new tab unless set to inline)"],
            ["xsh run <name> \"<command>\" [--timeout=S] [-y]", "one command in quotes, output comes back here (ssh key needed)"],
            ["xsh put <name> <local> <remote> [-r]", "scp a file / folder to the host"],
            ["xsh get <name> <remote> <local> [-r]", "scp a file / folder from the host"] ] },
        { title: "Setup", rows: [
            ["xsh bridge", "show f2kbridge.exe path and pin"],
            ["xsh bridge pin | unpin", "trust the exe you built (attach checks its SHA-256 each time)"],
            ["xsh keyhelp", "how to set up the ssh key once"],
            ["note", "add / attach / put / get / pin only by hand; run always asks [y/N]; none work inside scripts"] ] }] },
    "guuji": { usage: "guuji <status|check|update|apply|source|target|help>", blocks: [{ title: "Updater: tracks the project-guuji main repo", rows: [
        ["guuji", "show version, manifest address and install file"],
        ["guuji check", "compare with the main repo (no download)"],
        ["guuji update", "download and verify the new files into a staging folder"],
        ["guuji apply", "copy the staged files over the install file (keeps a .bak)"],
        ["guuji target <file>", "set the one-paste.js to replace (typed by hand only)"],
        ["guuji source [url|reset]", "change the manifest address (typed by hand only)"] ] }] },
    "yemk-pkg": { usage: "yemk-pkg <source|list|list-all|list-installed|search|show|files|expert|install|reinstall|upgrade|uninstall|remove|autoclean|update>", blocks: [{ title: "Packages: install, upgrade and uninstall with version tracking (scripts not enabled yet)", rows: [
        ["source [url|reset]", "show or set the https address of index.json (typed by hand only)"],
        ["list | search <word>", "show packages from the index  ([!] = program or script)"],
        ["info <name>", "details, files, hashes, and the VirusTotal reminder"],
        ["expert [on|off]", "'I know what I'm doing' mode (typed by hand, must type iknow)"],
        ["list-all", "every package in the index, installed ones marked"],
        ["list-installed", "what is installed here, with versions (works offline)"],
        ["search <word>", "find packages by name or description"],
        ["show <name>", "details, status, dependencies and file hashes"],
        ["files <name>", "the files an installed package put on disk"],
        ["install <name> [name ...] [-y]", "download, check mirrors and verify; dependencies come along"],
        ["reinstall <name> [name ...]", "install again even when the same version is there"],
        ["upgrade [name ...]", "update installed packages to the index version (all, if no name)"],
        ["uninstall <name> [name ...]", "delete installed packages (remove does the same)"],
        ["autoclean", "delete partial downloads and packages no longer in the index"],
        ["update", "re-read the index and show how many packages it has"] ] }] },
    "alias": { usage: "alias [name=\"command\"] | unalias <name|-a>", blocks: [{ title: "Forms", rows: [
        ["alias", "show all your aliases"],
        ["alias ll=\"ls -l\"", "make a short name for a command"],
        ["alias ll", "show one alias"],
        ["unalias ll", "remove one alias"],
        ["unalias -a", "remove all aliases"],
        ["note", "an alias is used once, so alias ls=\"ls -l\" is safe. Saved after reload."] ] }] },
    "sharedir": { usage: "sharedir [show | set <folder> | clear]", blocks: [{ title: "Forms", rows: [
        ["sharedir", "show the default share folder"],
        ["sharedir set <folder>", "serve and ftpd use it when you give no folder"],
        ["sharedir set .", "use the folder you are in now"],
        ["sharedir clear", "back to: share your Music folder"],
        ["note", "saved in a file at $PREFIX/etc/sharedir.txt, so updates and reset --all keep it"] ] }] },
    "tunnel": { usage: "tunnel <install|quick|setup|start|stop|status|logs>", blocks: [{ title: "Cloudflare tunnel (internet sharing)", rows: [
        ["tunnel install", "install cloudflared (Windows, via winget)"],
        ["tunnel quick", "no domain: random trycloudflare.com link; password only"],
        ["tunnel setup <host> [name]", "one time: use your own domain + stable link"],
        ["tunnel start", "start the tunnel made by `tunnel setup`"],
        ["tunnel stop | status | logs", "stop it / is it running / last log lines"],
        ["note", "turn on Cloudflare Access (email code) for the domain option"] ] }] }
};
const HELP_EXTRA_TOPICS = ["f2k-art1", "f2k-art2", "profile", "db"];
const HELP_ALIASES = { colours: "colors", colour: "colors", color: "colors", font: "textsize", api: "yemk-api", lyrics: "lrc",
    scrape: "artscrape", dispose: "mem", net: "ifconfig", network: "ifconfig", "setup-storage": "yemk-setup-storage",
    printenv: "env", "export": "env", unset: "env", textquality: "textq", game: "gamemode", gaming: "gamemode", notepad: "npad" };

function helpWrap(text, width) {
    let words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(w => {
        if (cur && (cur + " " + w).length > width) { lines.push(cur); cur = w; }
        else cur = cur ? cur + " " + w : w;
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [""];
}

function helpFormatRows(rows, cols) {
    let maxCmd = Math.min(30, rows.reduce((m, r) => Math.max(m, r[0].length), 0));
    let cmdW = maxCmd + 4;
    let descW = Math.max(30, cols - cmdW - 2);
    let out = [];
    rows.forEach(r => {
        let d = helpWrap(r[1], descW), pad = " ".repeat(cmdW + 2);
        if (r[0].length > 30) {
            out.push("  " + r[0]);
            out.push(" ".repeat(cmdW) + "- " + d[0]);
        } else {
            out.push(("  " + r[0]).padEnd(cmdW) + "- " + d[0]);
        }
        for (let i = 1; i < d.length; i++) out.push(pad + d[i]);
    });
    return out;
}
function grepBre(p) {
    const CLS = { digit: "0-9", xdigit: "0-9A-Fa-f", alpha: "A-Za-z", alnum: "0-9A-Za-z", lower: "a-z", upper: "A-Z", space: "\\s", blank: " \\t", word: "0-9A-Za-z_", punct: "!\"#$%&'()*+,\\-./:;<=>?@\\[\\]^_`{|}~" };
    let out = "", i = 0, n = p.length;
    while (i < n) {
        let c = p.charAt(i);
        if (c === "[") {
            let j = i + 1, neg = "", lead = "", body = "";
            if (p.charAt(j) === "^") { neg = "^"; j++; }
            if (p.charAt(j) === "]") { lead = "\\]"; j++; }
            let k = j, closed = false;
            while (k < n) {
                if (p.substr(k, 2) === "[:") {
                    let ce = p.indexOf(":]", k + 2);
                    if (ce > k) {
                        let cn = p.slice(k + 2, ce);
                        body += hasOwn(CLS, cn) ? CLS[cn] : "\\[:" + cn + ":\\]";
                        k = ce + 2; continue;
                    }
                }
                if (p.charAt(k) === "]") { closed = true; break; }
                body += p.charAt(k++);
            }
            if (closed) { out += "[" + neg + lead + body + "]"; i = k + 1; continue; }
            out += "\\["; i++; continue;
        }
        if (c === "\\" && i + 1 < n) {
            let d = p.charAt(i + 1);
            out += (d === "<" || d === ">") ? "\\b" : (("+?|(){}".indexOf(d) >= 0) ? d : "\\" + d);
            i += 2; continue;
        }
        out += ("+?|(){}".indexOf(c) >= 0) ? "\\" + c : c;
        i++;
    }
    return out;
}
function scopeLines(scope) {
    let it = scopeItems(scope);
    if (!it) return null;
    let l = [];
    for (let i = 0; i < it.Count; i++) l.push(TF.line.EvalWithMetadb(it[i]));
    return l;
}

function shellQuoteQ(v) {
    if (!/[\x00-\x1f\x7f]/.test(v)) return "'" + v.replace(/'/g, "'\\''") + "'";
    const esc = { "\n": "\\n", "\t": "\\t", "\r": "\\r", "\x07": "\\a", "\b": "\\b", "\x1b": "\\E", "\f": "\\f", "\v": "\\v", "\\": "\\\\", "'": "\\'" };
    let s = "";
    for (const ch of v) {
        if (esc[ch] !== undefined) s += esc[ch];
        else {
            const c = ch.charCodeAt(0);
            s += (c < 32 || c === 127) ? "\\" + c.toString(8).padStart(3, "0") : ch;
        }
    }
    return "$'" + s + "'";
}
