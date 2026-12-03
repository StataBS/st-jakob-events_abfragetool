#!/usr/bin/env python3
"""Build the Excel with the Indikatoren texts for the later dataset upload.

Source: content/indikatoren-texte.json. The `id` column is the lookup key in the code.

Run:  uv run --with openpyxl scripts/create-indikatoren-texte-xlsx.py
"""

from __future__ import annotations

import json
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "content" / "indikatoren-texte.json"
OUT = ROOT / "content" / "indikatoren-texte.xlsx"


def main() -> None:
    rows = json.loads(SOURCE.read_text(encoding="utf-8"))

    wb = Workbook()
    ws = wb.active
    ws.title = "Texte"
    header = ["id", "hinweis", "text"]
    ws.append(header)
    for cell in ws[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="2A713F")
        cell.alignment = Alignment(vertical="center")

    for row in rows:
        ws.append([row["id"], row["hinweis"], row["text"]])

    for col, width in zip("ABC", (38, 60, 100)):
        ws.column_dimensions[col].width = width
    for row in ws.iter_rows(min_row=2):
        for cell in row:
            cell.alignment = Alignment(wrap_text=True, vertical="top")

    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    wb.save(OUT)
    print(f"Saved {OUT.relative_to(ROOT)} ({len(rows)} rows)")


if __name__ == "__main__":
    main()
