from __future__ import annotations

import csv
import sys
import unicodedata
from pathlib import Path


def normalize_name(value: str) -> str:
    return unicodedata.normalize("NFC", value.strip()).casefold()


def build_index(source: Path, destination: Path) -> int:
    with source.open("r", encoding="utf-8-sig", newline="") as source_file:
        names = {
            normalize_name(row["imie"])
            for row in csv.DictReader(source_file)
            if row.get("imie") and normalize_name(row["imie"])
        }
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text("\n".join(sorted(names)) + "\n", encoding="utf-8")
    return len(names)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: build_name_index.py SOURCE_CSV DESTINATION")
    print(build_index(Path(sys.argv[1]), Path(sys.argv[2])))
