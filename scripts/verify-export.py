#!/usr/bin/env python3
"""Verifikasi file Excel hasil export (4 sheet)."""
import openpyxl

wb = openpyxl.load_workbook("/home/z/my-project/Petrindo-PR-Report-2026-11-30.xlsx", read_only=True)
print("SHEETS:", wb.sheetnames)
assert wb.sheetnames == ["Dashboard", "Distribusi PR", "Bottleneck", "PR Outstanding Detail"], "Sheet mismatch!"

for name in wb.sheetnames:
    ws = wb[name]
    rows = list(ws.iter_rows(values_only=True))
    print(f"\n=== {name}: {len(rows)} rows x {ws.max_column} cols ===")
    for r in rows[:8]:
        print([str(v)[:26] if v is not None else "" for v in r])

# Cek PR Outstanding Detail: jumlah baris data = PR outstanding
ws = wb["PR Outstanding Detail"]
rows = list(ws.iter_rows(values_only=True))
data_rows = [r for r in rows[4:] if r[0]]
print("\nPR Outstanding Detail data rows:", len(data_rows))
print("SAMPLE:", [str(v)[:24] if v is not None else "" for v in data_rows[0]])
print("SAMPLE:", [str(v)[:24] if v is not None else "" for v in data_rows[1]])
