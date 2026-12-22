// Exporting the list of found media: plain links or a CSV file.

const COLUMNS = ['url', 'type', 'width', 'height', 'description', 'source'];

/** Quotes a CSV cell when needed, and defuses spreadsheet formulas. */
export function csvCell(value) {
  let s = value == null ? '' : String(value);
  // A cell starting with = + - @ (or a tab/CR) can run as a formula in Excel or Sheets.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV text with a header row. Uses CRLF line endings, which every spreadsheet app reads. */
export function toCsv(items) {
  const rows = items.map((i) => [
    i.url.startsWith('data:') ? '(embedded data)' : i.url,
    i.kind === 'document' ? 'file' : i.kind,
    i.width || '',
    i.height || '',
    i.alt || '',
    i.source || ''
  ]);
  return [COLUMNS, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** One link per line. Embedded data: URLs are left out, since they aren't links. */
export function toLinks(items) {
  return items
    .map((i) => i.url)
    .filter((u) => !u.startsWith('data:'))
    .join('\n');
}
