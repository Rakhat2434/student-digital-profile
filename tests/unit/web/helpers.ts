import fs from "node:fs";
import path from "node:path";
import Papa from "papaparse";

export const FIXTURES = path.resolve(__dirname, "../../fixtures/synthetic");

export function readCsv(name: string): Record<string, string>[] {
  const text = fs.readFileSync(path.join(FIXTURES, name), "utf8");
  return Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true }).data;
}
