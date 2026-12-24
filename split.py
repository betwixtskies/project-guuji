#!/usr/bin/env python3
"""cut one-paste.js into module files for dev-playground (i use this whenever i want to add features, so yeah! use whenever (or never))

run from the Project Guuji folder:
  python split.py          cut one-paste.js using split-plan.txt
  python split.py --regen  make a new split-plan.txt automatically (replaces the old one)
  python split.py --force  cut even if dev-playground already has modules (they are replaced)

only top-level declarations start a module
"""
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, "one-paste.js")
PLAN = os.path.join(HERE, "split-plan.txt")
DEV = os.path.join(HERE, "dev-playground")
FOLDERS = ["integrations", "misc", "terminals", "UI"]
AUTO_LINES = 400
DECL = re.compile(r"^(?:const|let|var|function|class|async function)\s+([A-Za-z_$][\w$]*)")
MODULE_FILE = re.compile(r"^\d{3}-.+\.js$")
NAME_OK = re.compile(r"^[A-Za-z0-9_]+$")

PLAN_HEADER = (
    "# split-plan.txt: how one-paste.js is cut into module files.\n"
    "# one module per line:  START_LINE  FOLDER  NAME\n"
    "#   START_LINE  line in one-paste.js where the module begins (the first one must be 1)\n"
    "#   FOLDER      integrations, misc, terminals or UI\n"
    "#   NAME        letters, numbers and underscores only\n"
    "# to move or rename a module, change its FOLDER or NAME\n"
    "# to join a module onto the one above it, delete its line\n"
    "# run:  python split.py\n"
)


def load_source():
    if not os.path.exists(SOURCE):
        sys.exit("one-paste.js is missing from the Project Guuji folder")
    raw = open(SOURCE, "rb").read()
    parts = raw.decode("utf-8").split("\n")
    lines = [p + "\n" for p in parts[:-1]]
    if parts[-1]:
        lines.append(parts[-1])
    return raw, lines


def decl_name(line):
    return re.sub(r"\W", "_", DECL.match(line).group(1))


def auto_plan(lines):
    decls = [i for i, l in enumerate(lines) if DECL.match(l)]
    if not decls:
        sys.exit("no top-level declarations found in one-paste.js")
    entries = [(1, "misc", decl_name(lines[decls[0]]))]
    start = 0
    for i in decls[1:]:
        if i - start >= AUTO_LINES:
            entries.append((i + 1, "misc", decl_name(lines[i])))
            start = i
    return entries


def write_plan(entries):
    with open(PLAN, "w", encoding="utf-8", newline="\n") as f:
        f.write(PLAN_HEADER + "\n")
        for start, folder, name in entries:
            f.write(f"{start:<8}{folder:<14}{name}\n")


def read_plan():
    entries = []
    with open(PLAN, encoding="utf-8") as f:
        for n, raw in enumerate(f, 1):
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            bits = line.split()
            if len(bits) != 3 or not bits[0].isdigit():
                sys.exit(f"split-plan.txt line {n}: expected START_LINE FOLDER NAME")
            start, folder, name = int(bits[0]), bits[1], bits[2]
            if folder not in FOLDERS:
                sys.exit(f"split-plan.txt line {n}: folder must be one of {', '.join(FOLDERS)}")
            if not NAME_OK.match(name):
                sys.exit(f"split-plan.txt line {n}: name may only use letters, numbers and underscores")
            entries.append((start, folder, name))
    return entries


def check_plan(entries, n_lines):
    if not entries:
        sys.exit("split-plan.txt has no modules in it")
    if entries[0][0] != 1:
        sys.exit("the first module in split-plan.txt must start at line 1")
    starts = [e[0] for e in entries]
    if any(b <= a for a, b in zip(starts, starts[1:])):
        sys.exit("start lines in split-plan.txt must go up, with no repeats")
    if starts[-1] > n_lines:
        sys.exit(f"split-plan.txt starts at line {starts[-1]}, but one-paste.js has only {n_lines} lines")
    if len(entries) > 999:
        sys.exit("too many modules: the limit is 999")


def cut_points(lines, starts):
    cuts, prev = [], -1
    for s in starts:
        c = s - 1
        while c - 1 > prev and (lines[c - 1].startswith("//") or lines[c - 1].strip() == ""):
            c -= 1
        cuts.append(c)
        prev = c
    return cuts


def existing_modules():
    found = []
    for folder in FOLDERS:
        d = os.path.join(DEV, folder)
        if os.path.isdir(d):
            found += [os.path.join(d, n) for n in os.listdir(d) if MODULE_FILE.match(n)]
    return found


def first_decl(piece):
    for line in piece:
        if DECL.match(line):
            return line.strip()[:70]
    return piece[0].strip()[:70] if piece else ""


def main(argv):
    raw, lines = load_source()

    if "--regen" in argv or not os.path.exists(PLAN):
        entries = auto_plan(lines)
        write_plan(entries)
        print(f"wrote split-plan.txt with {len(entries)} modules.")
        print("check the folders and names, then run: python split.py")
        return

    entries = read_plan()
    check_plan(entries, len(lines))
    bounds = cut_points(lines, [e[0] for e in entries]) + [len(lines)]

    pieces = []
    for i, (start, folder, name) in enumerate(entries):
        pieces.append((folder, f"{i + 1:03d}-{name}.js", lines[bounds[i]:bounds[i + 1]]))

    joined = "".join("".join(piece) for _, _, piece in pieces).encode("utf-8")
    if joined != raw:
        sys.exit("internal check failed: the pieces do not join back to one-paste.js. Nothing was written.")

    node = shutil.which("node")
    if node:
        tmp = os.path.join(HERE, "_split_check.js")
        with open(tmp, "wb") as f:
            f.write(joined)
        res = subprocess.run([node, "--check", tmp], capture_output=True, text=True)
        os.remove(tmp)
        if res.returncode != 0:
            print("warning: node found a syntax problem in the joined code:")
            print(res.stderr.strip()[:500])

    old = existing_modules()
    if old and "--force" not in argv:
        sys.exit(f"dev-playground already has {len(old)} modules. run python split.py --force to replace them (your edits in them will be lost!!!!!!!)")
    for path in old:
        os.remove(path)
    for folder in FOLDERS:
        os.makedirs(os.path.join(DEV, folder), exist_ok=True)

    report = []
    for folder, fname, piece in pieces:
        with open(os.path.join(DEV, folder, fname), "wb") as f:
            f.write("".join(piece).encode("utf-8"))
        report.append(f"{fname[:3]}  {folder}/{fname}  {len(piece)} lines  {first_decl(piece)}")
    with open(os.path.join(DEV, "modules.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("# made by split.py. please do not edit; it is rewritten each time.\n")
        f.write("\n".join(report) + "\n")
    print(f"wrote {len(pieces)} modules to dev-playground (list: dev-playground/modules.txt)")


if __name__ == "__main__":
    main(sys.argv[1:])
