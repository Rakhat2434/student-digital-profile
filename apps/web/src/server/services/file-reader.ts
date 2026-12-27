import "server-only";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { SchemaError } from "@/server/domain/cleaning";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function readTable(filename: string, bytes: ArrayBuffer): Promise<Record<string, string>[]> {
  if (bytes.byteLength === 0) throw new SchemaError("The file is empty");
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new SchemaError("The file is larger than 5 MB");
  const name = filename.toLowerCase();

  if (name.endsWith(".xlsx")) {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(bytes);
    } catch {
      throw new SchemaError("Cannot read the Excel file");
    }
    const sheet = workbook.worksheets[0];
    if (!sheet) throw new SchemaError("The workbook has no sheets");
    const headers: string[] = [];
    sheet.getRow(1).eachCell({ includeEmpty: true }, (cell, col) => (headers[col - 1] = String(cell.text ?? "")));
    const rows: Record<string, string>[] = [];
    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return;
      const record: Record<string, string> = {};
      headers.forEach((h, i) => (record[h] = String(row.getCell(i + 1).text ?? "")));
      rows.push(record);
    });
    return rows;
  }

  if (name.endsWith(".csv")) {
    const text = new TextDecoder("utf-8").decode(bytes);
    const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: "greedy", delimitersToGuess: [",", ";", "\t"] });
    if (parsed.errors.some((e) => e.type === "Delimiter" || e.type === "Quotes")) {
      throw new SchemaError(`Cannot parse the CSV file: ${parsed.errors[0].message}`);
    }
    return parsed.data;
  }

  throw new SchemaError("Only .csv and .xlsx files are supported");
}
