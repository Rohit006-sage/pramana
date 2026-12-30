import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWebsiteDomain, parseOutreachCsv, renderOutreachTemplate, safeCsvCell } from "../lib/outreach.ts";

test("outreach CSV parses quoted commas, trims values, and defaults source safely", () => {
  const rows = parseOutreachCsv('name,website,industry,stage,business_contact_email\n"Orbit, Labs",https://www.orbit.example,AI,Seed,founder@orbit.example');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, "Orbit, Labs");
  assert.equal(rows[0].source, "manual");
});

test("outreach CSV rejects malformed and oversized inputs", () => {
  assert.throws(() => parseOutreachCsv('name,website\n"unfinished,https://example.com'), /unmatched quote/);
  assert.throws(() => parseOutreachCsv(`name,website\n${"x".repeat(1_000_001)}`), /under 1 MB/);
  assert.throws(() => parseOutreachCsv('name,website\nA,https://example.com\n'.repeat(253)), /250 prospects/);
});

test("website normalization strips www and rejects non-web and local URLs", () => {
  assert.equal(normalizeWebsiteDomain("https://www.example.com/jobs"), "example.com");
  assert.throws(() => normalizeWebsiteDomain("file:///etc/passwd"));
  assert.throws(() => normalizeWebsiteDomain("http://localhost"));
  assert.throws(() => normalizeWebsiteDomain("https://user:pass@example.com"));
});

test("CSV export neutralizes formula-leading content", () => {
  assert.equal(safeCsvCell("=HYPERLINK(\"https://bad\")"), '"\'=HYPERLINK(""https://bad"")"');
  assert.equal(safeCsvCell("Riya, Founder"), '"Riya, Founder"');
});

test("outreach template replacement only interpolates approved placeholders", () => {
  assert.equal(renderOutreachTemplate("Hello {{founder}} at {{startup}} {{arbitrary}}", { founder: "Asha", startup: "Orbit" }), "Hello Asha at Orbit {{arbitrary}}");
});
