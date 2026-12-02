// ==============================================================
// Name:    export/csv
// Goal:    Write CSV as RFC 4180 says (CRLF, quoted fields), with page
//          text guarded so a spreadsheet never runs it as a formula.
// Exports: csvCell, csvTable
// ==============================================================

/** Cells starting with these may run as formulas in spreadsheets (OWASP, CSV injection). */
const FORMULA_START = /^[=+\-@\t\r]/;

/** One field: guarded against formulas, quoted when it holds a comma, a quote or a line break. */
export function csvCell(value: string | number | boolean | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (typeof value === 'string' && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** A header row then data rows, CRLF line endings and a final CRLF. */
export function csvTable(header: readonly string[], rows: readonly (readonly (string | number | boolean | null | undefined)[])[]): string {
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
