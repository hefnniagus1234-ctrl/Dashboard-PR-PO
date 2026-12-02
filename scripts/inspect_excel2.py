#!/usr/bin/env python3
"""Cek formula template pada sheet PR Outstanding Detail."""
import openpyxl

wb = openpyxl.load_workbook("/home/z/my-project/upload/Draft Laporan Distribusi PIC Procurement.xlsx", data_only=False, read_only=True)
ws = wb["PR Outstanding Detail"]

for i, row in enumerate(ws.iter_rows(min_row=2, max_row=8)):
    for cell in row:
        if cell.value is not None and str(cell.value).startswith("="):
            print(f"{cell.coordinate}: {str(cell.value)[:220]}")
    print("---")

# juga sheet Dashboard PIC & Aging Distribution ringkas
for name in ["Dashboard PIC", "Aging Distribution", "Workload Balance"]:
    ws2 = wb[name]
    print(f"\n=== {name} ===")
    for i, row in enumerate(ws2.iter_rows(min_row=1, max_row=8)):
        vals = [str(v)[:30] if v is not None else "" for v in row]
        print(f"R{i+1}: {vals}")
        if i > 6:
            break
