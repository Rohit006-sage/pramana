export type OutreachCsvRow = { name: string; website: string; industry: string; stage: string; source: "aic_ace" | "alumni" | "student_referral" | "faculty" | "manual"; business_contact_name: string; business_contact_email: string };
const sources = new Set<OutreachCsvRow["source"]>(["aic_ace", "alumni", "student_referral", "faculty", "manual"]);

export function normalizeWebsiteDomain(value: string) {
  const raw = value.trim();
  if (!raw) return "";
  const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error("Website must be a public HTTP(S) URL.");
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!host || host === "localhost" || !host.includes(".")) throw new Error("Enter a valid public website domain.");
  return host;
}

function parseCsvRows(input: string): string[][] {
  if (input.length > 1_000_000) throw new Error("CSV must be under 1 MB.");
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field.length === 0) quoted = true;
    else if (ch === ',') { row.push(field.trim()); field = ""; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(field.trim()); field = "";
      if (row.some(cell => cell.length)) rows.push(row);
      row = [];
      if (rows.length > 251) throw new Error("CSV is limited to 250 prospects per import.");
    } else field += ch;
  }
  if (quoted) throw new Error("CSV has an unmatched quote.");
  row.push(field.trim());
  if (row.some(cell => cell.length)) rows.push(row);
  if (rows.length > 251) throw new Error("CSV is limited to 250 prospects per import.");
  return rows;
}

export function parseOutreachCsv(input: string): OutreachCsvRow[] {
  const [headerRow, ...data] = parseCsvRows(input);
  if (!headerRow) throw new Error("CSV is empty.");
  const headers = headerRow.map(value => value.toLowerCase().replace(/[\s-]+/g, "_").replace(/[^a-z_]/g, ""));
  const index = (name: string) => headers.indexOf(name);
  if (index("name") < 0 || index("website") < 0) throw new Error("CSV must include name and website columns.");
  return data.map((cells, rowNumber) => {
    const get = (key: string) => { const i = index(key); return i < 0 ? "" : (cells[i] || "").trim().slice(0, key === "business_contact_email" ? 254 : 500); };
    const sourceText = get("source");
    const source = sources.has(sourceText as OutreachCsvRow["source"]) ? sourceText as OutreachCsvRow["source"] : "manual";
    const item: OutreachCsvRow = { name: get("name"), website: get("website"), industry: get("industry") || "Other", stage: get("stage"), source, business_contact_name: get("business_contact_name"), business_contact_email: get("business_contact_email").toLowerCase() };
    if (item.name.length < 2) throw new Error(`Row ${rowNumber + 2}: company name is required.`);
    if (item.website) normalizeWebsiteDomain(item.website);
    if (item.business_contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.business_contact_email)) throw new Error(`Row ${rowNumber + 2}: invalid business contact email.`);
    return item;
  });
}

export function safeCsvCell(value: unknown) {
  let cell = String(value ?? "").replace(/[\r\n]+/g, " ");
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(cell)) cell = `'${cell}`;
  return `"${cell.replace(/"/g, '""')}"`;
}

export function renderOutreachTemplate(template: string, values: Record<string, string>) {
  return template.replace(/\{\{(startup|founder|college|sender)\}\}/g, (_match, key: string) => values[key] || "");
}
