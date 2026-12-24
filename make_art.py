#!/usr/bin/env python3
"""Put the two ASCII art files into the script.

le tutorial: run from the Project Guuji folder:
  python make_art.py                     uses art/modern.txt and art/modern_small.txt
  python make_art.py BIG.txt SMALL.txt   uses two other files

it rewrites only the ASCOI art block in dev-playground/UI/*-ascii_art_data.js. then run build.py to make one-paste.js."""
import glob
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TARGETS = glob.glob(os.path.join(HERE, "dev-playground", "UI", "*-ascii_art_data.js"))
START = "const MODERN_STRETCH = "
END = "const MODERN_SMALL_COLORS = gradientFor(MODERN_SMALL_LINES.length);"
TAB_WIDTH = 4 
STRETCH = 1.5 


def read_art(path):
    if not os.path.exists(path):
        sys.exit("missing art file: " + path)
    text = open(path, "rb").read().decode("utf-8-sig")
    lines = [line.expandtabs(TAB_WIDTH).rstrip() for line in text.splitlines()]
    for n, line in enumerate(lines, 1):
        if any(ord(c) < 32 or ord(c) > 126 for c in line):
            sys.exit("%s line %d has a character that is not plain ASCII" % (path, n))
    return lines


def array(name, lines):
    return ["const %s_RAW = [" % name] + ["    %s," % json.dumps(line) for line in lines] + ["];"]


def main(argv):
    if not argv:
        big = os.path.join(HERE, "art", "modern.txt")
        small = os.path.join(HERE, "art", "modern_small.txt")
    elif len(argv) == 2:
        big, small = argv
    else:
        sys.exit("usage: python make_art.py [BIG.txt SMALL.txt]")
    if len(TARGETS) != 1:
        sys.exit("could not find dev-playground/UI/*-ascii_art_data.js")
    target = TARGETS[0]

    block = [
        "const MODERN_STRETCH = %s;" % STRETCH,
        "const MODERN_SMALL_STRETCH = %s;" % STRETCH,
    ]
    big_lines, small_lines = read_art(big), read_art(small)
    block += array("MODERN", big_lines)
    block += array("MODERN_SMALL", small_lines)
    block += [
        "const MODERN_LINES = asciiClean(MODERN_RAW).map(l => widenLine(l, MODERN_STRETCH));",
        "const MODERN_COLORS = gradientFor(MODERN_LINES.length);",
        "const MODERN_SMALL_LINES = asciiClean(MODERN_SMALL_RAW).map(l => widenLine(l, MODERN_SMALL_STRETCH));",
        END,
    ]

    text = open(target, encoding="utf-8").read()
    if text.count(START) != 1 or text.count(END) != 1:
        sys.exit("the ASCII art block must be in the ASCII module exactly once (check the lines it starts and ends on)")
    a, b = text.index(START), text.index(END) + len(END)
    open(target, "w", encoding="utf-8", newline="\n").write(text[:a] + "\n".join(block) + text[b:])
    print("wrote %d lines (modern) and %d lines (modern_small)" % (len(big_lines), len(small_lines)))


if __name__ == "__main__":
    main(sys.argv[1:])
