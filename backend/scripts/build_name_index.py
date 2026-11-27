from __future__ import annotations

import gzip
import sys
from pathlib import Path

from names_dataset import NameDataset


def main() -> None:
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("app/data/name_index.txt.gz")
    output.parent.mkdir(parents=True, exist_ok=True)
    dataset = NameDataset()
    names = set(dataset.first_names or {}) | set(dataset.last_names or {})
    with gzip.open(output, "wt", encoding="utf-8") as names_file:
        for name in sorted(name.casefold() for name in names):
            names_file.write(name + "\n")


if __name__ == "__main__":
    main()
