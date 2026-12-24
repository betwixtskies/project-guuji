import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))   
SRC = os.path.join(HERE, "dev-playground")      
OUT = os.path.join(HERE, "one-paste.js")  
FOLDERS = ["integrations", "misc", "terminals", "UI"]
NAME = re.compile(r"^(\d{3})-.+\.js$")


def modules():
    if not os.path.isdir(SRC):
        sys.exit("no dev-playground folder next to build.py")
    found = []
    for folder in FOLDERS:
        path = os.path.join(SRC, folder)
        if not os.path.isdir(path):
            continue
        for name in os.listdir(path):
            if not name.endswith(".js"):
                continue
            m = NAME.match(name)
            if not m:
                sys.exit("bad module name (need NNN-name.js): " + os.path.join(folder, name))
            found.append((int(m.group(1)), os.path.join(path, name)))
    if not found:
        sys.exit("no modules found, so one-paste.js was not written")
    found.sort()
    nums = [n for n, _ in found]
    if len(nums) != len(set(nums)):
        sys.exit("two modules share the same number prefix")
    return [p for _, p in found]


def build():
    parts = []
    for p in modules():
        with open(p, "rb") as f:
            parts.append(f.read())
    return b"".join(parts)


if __name__ == "__main__":
    data = build()
    if "--check" in sys.argv:
        if not os.path.exists(OUT):
            print("one-paste.js is missing")
            sys.exit(1)
        with open(OUT, "rb") as f:
            same = f.read() == data
        print("in sync" if same else "one-paste.js is out of date")
        sys.exit(0 if same else 1)
    tmp = OUT + ".tmp"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, OUT)
    print("built", OUT, len(data), "bytes from", len(modules()), "modules")
