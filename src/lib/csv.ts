/** RFC 4180 CSV with spreadsheet formula-injection hardening. */

const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * Neutralise spreadsheet formulas. A leading ' is the documented mitigation:
 * spreadsheets treat the cell as text and do not evaluate it.
 */
export function csvCell(value: string): string {
  let cell = value;
  if (FORMULA_START.test(cell)) cell = `'${cell}`;
  if (/["\r\n,]/.test(cell)) {
    cell = `"${cell.replaceAll('"', '""')}"`;
  }
  return cell;
}

export function toCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/** Parse a simple CSV string (used for tests and round-tripping exports). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const input = text.replace(/\r\n/g, "\n");
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') inQuotes = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}
