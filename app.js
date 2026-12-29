// Loads data/deals.json, then draws the stats, chart and table from it.
const $ = (id) => document.getElementById(id);
const money = (n) => (n == null ? "Not disclosed" : `$${n}M`);
const dateOf = (d) => d.announced ?? d.closed;
const showDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Small helper for building elements. Text is always inserted as text, never HTML.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const isPriced = (d) => d.kind === "acquisition" && d.upfrontUsdM != null;
let deals = [];
let visible = [];

function drawStats() {
  const priced = deals.filter(isPriced);
  const upfront = priced.map((d) => d.upfrontUsdM);
  const counts = {};
  deals.filter((d) => d.kind === "acquisition").forEach((d) => (counts[d.buyer] = (counts[d.buyer] ?? 0) + 1));
  const [topBuyer, topCount] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const stats = [
    ["Median upfront price", `$${median(upfront)}M`],
    ["Upfront price range", `$${Math.min(...upfront)}M to $${Math.max(...upfront)}M`],
    [`Acquisitions by ${topBuyer}, the most active buyer here`, topCount],
  ];
  $("stats").replaceChildren(...stats.map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, String(v)))));
}

function drawChart() {
  const priced = visible.filter(isPriced).sort((a, b) => b.upfrontUsdM - a.upfrontUsdM);
  if (!priced.length) return $("chart").replaceChildren(el("p", { className: "muted" }, "No acquisitions with a disclosed price match these filters."));
  const max = Math.max(...deals.filter(isPriced).map((d) => d.upfrontUsdM + (d.contingentUsdM ?? 0)));
  const width = (n) => `calc((100% - 130px) * ${n / max})`;
  $("chart").replaceChildren(...priced.map((d) => {
    const up = el("span", { className: "seg up" });
    const con = el("span", { className: "seg con" });
    up.style.width = width(d.upfrontUsdM);
    con.style.width = width(d.contingentUsdM ?? 0);
    const row = el("div", { className: "bar" },
      el("span", {}, d.target),
      el("div", { className: "track" }, up, con, el("span", { className: "val" }, `$${d.upfrontUsdM}M + $${d.contingentUsdM ?? 0}M`)));
    row.addEventListener("pointermove", (e) => {
      const tip = $("tip");
      tip.textContent = `${d.buyer}, ${dateOf(d).slice(0, 4)}. Up to $${d.upfrontUsdM + (d.contingentUsdM ?? 0)}M in total.`;
      tip.hidden = false;
      tip.style.left = `${Math.min(e.clientX + 14, innerWidth - 270)}px`;
      tip.style.top = `${e.clientY + 16}px`;
    });
    row.addEventListener("pointerleave", () => ($("tip").hidden = true));
    return row;
  }));
}

function drawTable() {
  $("count").textContent = `${visible.length} of ${deals.length}`;
  if (!visible.length) return $("rows").replaceChildren(el("tr", {}, el("td", { colSpan: 7 }, "No deals match. Clear the filters to see all of them.")));
  $("rows").replaceChildren(...visible.flatMap((d) => {
    const button = el("button", { type: "button", className: "expand", "aria-expanded": "false", "aria-controls": `d-${d.id}` }, d.target);
    const name = el("td", {}, button);
    if (d.kind === "divestiture") name.append(el("span", { className: "tag" }, "Divestiture"));
    const row = el("tr", {}, name,
      el("td", {}, d.buyer),
      el("td", { className: "opt" }, d.area),
      el("td", { className: "opt date" }, showDate(dateOf(d))),
      el("td", { className: "num" }, d.kind === "divestiture" && d.upfrontUsdM == null ? "See terms" : money(d.upfrontUsdM)),
      el("td", { className: "num opt" }, d.contingentUsdM == null ? "\u2013" : `Up to $${d.contingentUsdM}M`),
      el("td", { className: "opt" }, cap(d.miachRelevance)));
    const line = (label, text) => el("p", {}, el("strong", {}, `${label}: `), text);
    const links = d.sources.flatMap((s, i) => [i ? ", " : "", el("a", { href: s.url, target: "_blank", rel: "noopener" }, s.label)]);
    const dates = [d.announced && `announced ${showDate(d.announced)}`, d.closed && `closed ${showDate(d.closed)}`].filter(Boolean).join(", ");
    const detail = el("tr", { id: `d-${d.id}`, className: "detail", hidden: true }, el("td", { colSpan: 7 },
      line("Product", d.product), line("Dates", cap(dates)), line("Terms", d.terms), line("Why the deal happened", d.rationale),
      line(`Relevance to Miach (${d.miachRelevance})`, d.relevanceNote), el("p", {}, el("strong", {}, "Sources: "), ...links)));
    button.addEventListener("click", () => {
      detail.hidden = !detail.hidden;
      button.setAttribute("aria-expanded", String(!detail.hidden));
    });
    return [row, detail];
  }));
}

function update() {
  const q = $("q").value.trim().toLowerCase();
  visible = deals.filter((d) =>
    (!q || `${d.target} ${d.buyer} ${d.product}`.toLowerCase().includes(q)) &&
    (!$("buyer").value || d.buyer === $("buyer").value) &&
    (!$("area").value || d.area === $("area").value) &&
    (!$("relevance").value || d.miachRelevance === $("relevance").value));
  drawChart();
  drawTable();
}

function downloadCsv() {
  const cols = ["target", "buyer", "kind", "area", "product", "announced", "closed", "upfrontUsdM", "contingentUsdM", "terms", "miachRelevance"];
  const cell = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = [cols.join(","), ...visible.map((d) => cols.map((c) => cell(d[c])).join(","))].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  el("a", { href: url, download: "ortho-deals.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

try {
  const response = await fetch("data/deals.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  deals = data.deals.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
  $("reviewed").textContent = showDate(data.lastReviewed);
  for (const key of ["buyer", "area"]) $(key).append(...[...new Set(deals.map((d) => d[key]))].sort().map((v) => el("option", { value: v }, v)));
  $("filters").addEventListener("input", update);
  $("filters").addEventListener("submit", (e) => e.preventDefault());
  $("filters").addEventListener("reset", () => setTimeout(update));
  $("csv").addEventListener("click", downloadCsv);
  drawStats();
  update();
} catch (error) {
  console.error(error);
  $("rows").replaceChildren(el("tr", {}, el("td", { colSpan: 7 }, "The deal data could not be loaded. If you opened this file directly, run it with a local server instead (see the README).")));
}
