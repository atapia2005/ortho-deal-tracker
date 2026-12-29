// Run with: npm run check. Catches common mistakes after editing data/deals.json.
import { readFileSync } from "node:fs";
const { deals } = JSON.parse(readFileSync(new URL("../data/deals.json", import.meta.url)));
const errors = [];
const ids = new Set();
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
for (const d of deals) {
  const fail = (m) => errors.push(`${d.id ?? d.target}: ${m}`);
  if (!d.id || ids.has(d.id)) fail("id is missing or repeated");
  ids.add(d.id);
  for (const k of ["target", "buyer", "area", "product", "terms", "rationale", "relevanceNote"]) if (!d[k]) fail(`${k} is missing`);
  if (!["acquisition", "divestiture"].includes(d.kind)) fail("kind must be acquisition or divestiture");
  if (!["high", "medium", "low"].includes(d.miachRelevance)) fail("miachRelevance must be high, medium or low");
  if (!d.announced && !d.closed) fail("needs an announced or closed date");
  for (const k of ["announced", "closed"]) if (d[k] != null && !isDate(d[k])) fail(`${k} must look like 2026-01-31`);
  if (d.announced && d.closed && d.closed < d.announced) fail("closed before it was announced");
  for (const k of ["upfrontUsdM", "contingentUsdM"]) if (d[k] !== null && !(typeof d[k] === "number" && d[k] >= 0)) fail(`${k} must be a number or null`);
  if (!d.sources?.length || d.sources.some((s) => !s.label || !s.url?.startsWith("https://"))) fail("needs at least one source with a label and https link");
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`${deals.length} deals checked, no problems found.`);
