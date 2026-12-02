#!/usr/bin/env python3
"""Inspeksi struktur sheet PR Outstanding Detail pada Excel laporan."""
import openpyxl

wb = openpyxl.load_workbook("/home/z/my-project/upload/Draft Laporan Distribusi PIC Procurement.xlsx", data_only=True, read_only=True)

ws = wb["PR Outstanding Detail"]
print("dims:", ws.max_row, "rows x", ws.max_column, "cols")

rows = []
for i, row in enumerate(ws.iter_rows(values_only=True)):
    rows.append(row)
    if i > 8:
        break

for i, r in enumerate(rows):
    vals = [str(v)[:28] if v is not None else "" for v in r]
    print(f"ROW{i+1}: {vals}")

# Cek beberapa baris terakhir juga
print("...")
ws2 = wb["PR Outstanding Detail"]
count = 0
last = None
for row in ws2.iter_rows(values_only=True):
    count += 1
    last = row
print("total rows:", count)
print("LAST:", [str(v)[:24] if v is not None else "" for v in last])
