#!/usr/bin/env python3
"""Build content/projects.json from the project records in content/projects/*.md.

Each record starts with a small front matter block:

    ---
    title: 项目名
    date: 2026-12-06
    summary: 一句话介绍
    tags: Python, AI          # optional, comma separated
    link: https://...         # optional, where to see/try it
    repo: https://github.com/...  # optional, source code
    draft: true               # optional, hides the record
    ---
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
RECORDS_DIR = PROJECT_ROOT / "content" / "projects"
OUTPUT = PROJECT_ROOT / "content" / "projects.json"
FRONT_MATTER = re.compile(r"\A---\s*\n(.*?)\n---\s*\n", re.S)


def parse_front_matter(text: str) -> dict[str, str]:
    meta: dict[str, str] = {}
    match = FRONT_MATTER.match(text)
    if match:
        for line in match.group(1).splitlines():
            if ":" in line and not line.lstrip().startswith("#"):
                key, value = line.split(":", 1)
                meta[key.strip()] = value.split(" #", 1)[0].strip().strip("\"'")
    return meta


def parse_record(path: Path) -> dict | None:
    meta = parse_front_matter(path.read_text(encoding="utf-8"))
    if meta.get("draft", "").lower() in {"true", "yes", "1"}:
        return None
    return {
        "slug": path.stem,
        "title": meta.get("title") or path.stem,
        "date": meta.get("date", ""),
        "summary": meta.get("summary", ""),
        "tags": [t.strip() for t in meta.get("tags", "").split(",") if t.strip()],
        "link": meta.get("link", ""),
        "repo": meta.get("repo", ""),
    }


def main() -> int:
    records = [r for r in (parse_record(f) for f in sorted(RECORDS_DIR.glob("*.md"))) if r]
    records.sort(key=lambda r: (r["date"], r["slug"]), reverse=True)
    OUTPUT.write_text(json.dumps({"projects": records}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(records)} project(s) to {OUTPUT.relative_to(PROJECT_ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
