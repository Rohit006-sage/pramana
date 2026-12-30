export function redactUntrustedText(value: string) {
  return value
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, "[email removed]")
    .replace(/(?:\+?\d[\d .()/-]{7,}\d)/g, "[phone removed]")
    .replace(/\b(?:cgpa|gpa|grade point average)\s*[:=]?\s*\d+(?:\.\d+)?\b/gi, "[academic score removed]")
    .replace(/\b(?:aadhaar|passport|ssn|government id)\s*[:#-]?\s*[A-Z0-9-]{6,}\b/gi, "[identifier removed]")
    .slice(0, 4000);
}

export function redactPrivateFields(value: unknown): unknown {
  if (typeof value === "string") return redactUntrustedText(value);
  if (Array.isArray(value)) return value.slice(0, 50).map(redactPrivateFields);
  if (!value || typeof value !== "object") return value;
  const safe: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(value)) {
    if (/(?:cgpa|gpa|email|phone|mobile|whatsapp|contact|address|government|resume|private|password|token|secret)/i.test(key)) continue;
    safe[key] = redactPrivateFields(field);
  }
  return safe;
}
