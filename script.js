"use strict";
const $ = (id) => document.getElementById(id);

/* ===== 1. Code lists and patterns ===== */
const STATES = {
  AN: "Andaman and Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CH: "Chandigarh",
  CT: "Chhattisgarh",
  DD: "Daman and Diu",
  DN: "Dadra and Nagar Haveli",
  DL: "Delhi",
  DC: "Delhi",
  GA: "Goa",
  GJ: "Gujarat",
  HP: "Himachal Pradesh",
  HR: "Haryana",
  JH: "Jharkhand",
  JK: "Jammu and Kashmir",
  KA: "Karnataka",
  KL: "Kerala",
  LH: "Ladakh",
  LD: "Lakshadweep",
  MH: "Maharashtra",
  PN: "Maharashtra",
  MR: "Maharashtra",
  ME: "Maharashtra",
  ML: "Meghalaya",
  MN: "Manipur",
  MP: "Madhya Pradesh",
  MZ: "Mizoram",
  NL: "Nagaland",
  OR: "Odisha",
  OD: "Odisha",
  PB: "Punjab",
  PY: "Puducherry",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TN: "Tamil Nadu",
  TZ: "Tamil Nadu",
  TG: "Telangana",
  TS: "Telangana",
  TR: "Tripura",
  UP: "Uttar Pradesh",
  UW: "Uttar Pradesh",
  UR: "Uttarakhand",
  UT: "Uttarakhand",
  WB: "West Bengal",
  WR: "West Bengal",
};
const TYPES = {
  PTC: "Private limited company",
  PLC: "Public limited company",
  OPC: "One person company",
  GOI: "Government company (central)",
  SGC: "Government company (state)",
  NPL: "Not-for-profit company (Section 8)",
  FTC: "Private subsidiary of a foreign company",
  FLC: "Public company: financial lease or foreign subsidiary (sources differ)",
  GAP: "Public company, guarantee or association",
  GAT: "Private company, guarantee or association",
  ULL: "Public company, unlimited liability",
  ULT: "Private company, unlimited liability",
};
const CIN = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/,
  LLP = /^[A-Z]{3}-\d{4}$/;
const SHAPE_C = "SDDDDDAADDDDAAADDDDDD",
  SHAPE_L = "AAA-DDDD";
const YEAR = new Date().getFullYear();
let rows = [],
  view = [],
  page = 0;

/* ===== 2. Small helpers ===== */
function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function parts(list) {
  const d = el("div", undefined, "parts");
  for (const [v, n] of list) {
    const s = el("span");
    s.append(el("code", v), el("small", n));
    d.append(s);
  }
  return d;
}
function cinParts(s) {
  return [
    [s[0], "Listing"],
    [s.slice(1, 6), "Industry"],
    [s.slice(6, 8), "State"],
    [s.slice(8, 12), "Year"],
    [s.slice(12, 15), "Type"],
    [s.slice(15), "Reg. no."],
  ];
}

/* ===== 3. Checking one number ===== */
function positionErrors(s, shape) {
  const out = [];
  [...s].forEach((c, i) => {
    const want = shape[i];
    const ok =
      want === "S"
        ? /[LU]/.test(c)
        : want === "D"
          ? /\d/.test(c)
          : want === "A"
            ? /[A-Z]/.test(c)
            : c === "-";
    if (!ok)
      out.push(
        `Position ${i + 1} is “${c}” but must be ${want === "S" ? "L or U" : want === "D" ? "a digit" : want === "A" ? "a capital letter" : "a hyphen"}.`,
      );
  });
  return out;
}
function suggest(s) {
  let t = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const llp = t.length === 7;
  if (llp) t = t.slice(0, 3) + "-" + t.slice(3);
  const shape = llp ? SHAPE_L : t.length === 21 ? SHAPE_C : "";
  if (!shape) return "";
  const toD = { O: "0", D: "0", Q: "0", I: "1", L: "1", T: "1", G: "6", S: "5", B: "8", Z: "2" },
    toA = { 0: "O", 1: "I", 5: "S", 8: "B", 2: "Z" };
  t = [...t]
    .map((c, i) =>
      shape[i] === "D" ? toD[c] || c : shape[i] === "A" ? toA[c] || c : c,
    )
    .join("");
  return t !== s && ((CIN.test(t) && yearOk(t)) || LLP.test(t)) ? t : "";
}
function yearOk(s) {
  const y = +s.slice(8, 12);
  return y > 0 && y <= YEAR;
}

function analyse(s) {
  const r = {
    status: "invalid",
    kind: "Unknown",
    listing: "Unknown",
    state: "Unknown",
    year: "Unknown",
    type: "Unknown",
    notes: [],
    fix: "",
  };
  if (s.length > 200) {
    r.notes.push(
      `Line is ${s.length} characters long. A CIN has 21 and an LLPIN has 8. Put one number on each line.`,
    );
    return r;
  }
  if (LLP.test(s)) {
    Object.assign(r, {
      status: "valid",
      kind: "LLP",
      listing: "Not in LLPIN",
      state: "Not in LLPIN",
      year: "Not in LLPIN",
      type: "Not in LLPIN",
    });
    return r;
  }
  if (CIN.test(s)) {
    const st = s.slice(6, 8),
      ty = s.slice(12, 15),
      y = s.slice(8, 12);
    r.kind = "Company";
    r.listing = s[0] === "L" ? "Listed" : "Unlisted";
    r.state = STATES[st] || "Unknown";
    r.type = TYPES[ty] || "Unknown";
    if (!yearOk(s)) {
      r.notes.push(
        +y === 0
          ? "Positions 9–12: 0000 is not a year. Check the source document."
          : `Positions 9–12: ${y} is in the future. Check the source document.`,
      );
      return r;
    }
    r.year = y;
    r.status = "valid";
    if (!STATES[st])
      r.notes.push(`Unrecognised state code “${st}” (positions 7–8).`);
    if (!TYPES[ty])
      r.notes.push(`Unrecognised type code “${ty}” (positions 13–15).`);
    if (s[0] === "L" && ty === "OPC")
      r.notes.push(
        "A listed one person company is unusual. Check positions 1 and 13–15.",
      );
    if (r.notes.length) r.status = "warning";
    return r;
  }
  r.fix = suggest(s);
  const found = s.match(/[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}|[A-Z]{3}-\d{4}/i);
  if (found && /[\s,;|]/.test(s) && s.length > found[0].length + 2) {
    r.fix = "";
    r.notes.push(
      `This looks like a table row or has extra text. Paste only the number. Found inside: ${found[0]}`,
    );
    return r;
  }
  const bad = [];
  [...s].forEach((c, i) => {
    if (!/[A-Za-z0-9-]/.test(c))
      bad.push(
        `position ${i + 1} (${c === " " ? "space" : /[!-~]/.test(c) ? c : "hidden or special character U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")})`,
      );
  });
  if (bad.length)
    r.notes.push(
      `Not allowed: ${bad.slice(0, 8).join(", ")}${bad.length > 8 ? " and more" : ""}. Delete these.`,
    );
  if (/[a-z]/.test(s))
    r.notes.push("Small letters are not accepted. Type them as capitals.");
  const t = s.toUpperCase().replace(/[^A-Z0-9-]/g, ""),
    plain = t.replace(/-/g, "");
  if (plain.length === 7) {
    r.kind = "LLP";
    if (!t.includes("-"))
      r.notes.push(
        "The hyphen is missing. An LLPIN is 3 letters, a hyphen, then 4 digits.",
      );
    else if (t.length === 8) r.notes.push(...positionErrors(t, SHAPE_L));
    else
      r.notes.push(
        "There are too many hyphens. An LLPIN has one, after the third letter.",
      );
  } else if (plain.length === 21) {
    r.kind = "Company";
    if (t.includes("-")) r.notes.push("A CIN has no hyphens. Remove them.");
    r.notes.push(...positionErrors(plain, SHAPE_C));
  } else if (/^[LU]\d/.test(plain)) {
    r.kind = "Company";
    r.notes.push(
      `Wrong length: a CIN has 21 letters and digits, this has ${plain.length}. It's not possible to tell which are missing or extra, so compare with the source.`,
    );
  } else
    r.notes.push(
      "Can't tell what this is. A CIN looks like L17110MH1973PLC019786 (21 characters) and an LLPIN like AAA-1234.",
    );
  return r;
}

/* ===== 4. Checking the whole list ===== */
function check() {
  const lines = $("input").value.split(/\r\n|\r|\n/);
  rows = [];
  const seen = new Map();
  if (lines.length > 20000) {
    $("msg").textContent =
      "That's more than 20,000 lines. Split the list and check it in parts.";
    $("results").hidden = true;
    return;
  }
  let trimmed = 0;
  lines.forEach((raw, i) => {
    const s = raw.trim();
    if (!s) return;
    const r = analyse(s);
    r.line = i + 1;
    r.input = s;
    if (s !== raw) {
      trimmed++;
    }
    const key = s.toUpperCase().replace(/[\s-]/g, "");
    if (seen.has(key)) r.notes.push(`Duplicate of line ${seen.get(key)}.`);
    else seen.set(key, i + 1);
    rows.push(r);
  });
  $("results").hidden = !rows.length;
  $("msg").textContent = !rows.length
    ? "Nothing to check. Paste at least one number or try an example."
    : `Checked ${rows.length} number(s).` +
      (trimmed
        ? ` Ignored spaces at the start or end of ${trimmed} lines.`
        : "");
  $("counts").replaceChildren(
    ...["", "valid", "warning", "invalid"].map((k) => {
      const d = el("button", k ? k[0].toUpperCase() + k.slice(1) : "Total", k);
      d.title = "Show these results";
      d.onclick = () => {
        $("fs").value = k;
        filter();
      };
      d.prepend(
        el("b", k ? rows.filter((r) => r.status === k).length : rows.length),
      );
      return d;
    }),
  );
  const states = [...new Set(rows.map((r) => r.state))].sort();
  $("fst").replaceChildren(
    new Option("All states", ""),
    ...states.map((x) => new Option(x, x)),
  );
  $("search").value = $("fs").value = $("fk").value = $("fl").value = "";
  filter();
}
function filter() {
  const q = $("search").value.toLowerCase(),
    f = {
      status: $("fs").value,
      kind: $("fk").value,
      listing: $("fl").value,
      state: $("fst").value,
    };
  view = rows.filter(
    (r) =>
      Object.entries(f).every(([k, v]) => !v || r[k] === v) &&
      Object.values(cells(r)).join(" ").toLowerCase().includes(q),
  );
  page = 0;
  render();
}
function cells(r) {
  return {
    Line: r.line,
    Number: r.input,
    Result: r.status,
    Kind: r.kind,
    Listing: r.listing,
    State: r.state,
    Year: r.year,
    "Company type": r.type,
    Notes: r.notes.join(" "),
    Suggestion: r.fix,
  };
}

/* ===== 5. Showing results ===== */
function summary(r) {
  if (r.status === "invalid") return "This number is not correctly formed.";
  if (r.kind === "LLP")
    return "An LLP. The number does not show listing status, state, year or company type.";
  return `${r.listing} company. Type: ${r.type}. State: ${r.state}. Year: ${r.year}.`;
}
function howToFix(r) {
  if (r.status === "warning")
    return "What to do: confirm these details on mca.gov.in.";
  return "How to fix: copy the number again from the certificate or MCA record, correct the points above, then select Check.";
}
function marked(r) {
  const box = el("code"),
    s = r.input;
  const shape = s.length === 21 ? SHAPE_C : s.length === 8 ? SHAPE_L : "";
  [...s.slice(0, 60)].forEach((c, i) => {
    const want = shape[i];
    let wrong = !/[A-Z0-9-]/.test(c);
    if (want)
      wrong =
        wrong ||
        !(
          want === "S"
            ? /[LU]/
            : want === "D"
              ? /\d/
              : want === "A"
                ? /[A-Z]/
                : /-/
        ).test(c);
    if (CIN.test(s) && !yearOk(s) && i >= 8 && i < 12) wrong = true;
    box.append(
      wrong && r.status === "invalid" ? el("mark", c === " " ? "␣" : c) : c,
    );
  });
  if (s.length > 60) box.append(`… (${s.length} characters)`);
  return box;
}
function countLines() {
  const n = $("input").value.split("\n").filter((x) => x.trim()).length;
  $("lines").textContent = `${n} ${n === 1 ? "line" : "lines"}`;
}

// Runs only when the person selects the button
function useSuggestion(r) {
  const lines = $("input").value.split(/\r\n|\r|\n/);
  lines[r.line - 1] = r.fix;
  $("input").value = lines.join("\n");
  check();
}

function makeRow(r) {
  // One result card
  const card = el("li", undefined, "result " + r.status);
  const label = { valid: "✓ Valid format", warning: "! Valid with a warning", invalid: "✕ Invalid" };
  card.append(el("strong", label[r.status], r.status), el("small", ` Line ${r.line}`));
  const number = el("div", undefined, "number");
  number.append(marked(r));
  card.append(number, el("div", summary(r), "summary"));
  r.notes.forEach((note) => card.append(el("div", note)));
  if (r.fix) {
    const use = el("button", "Use this suggestion");
    use.onclick = () => useSuggestion(r);
    card.append(el("div", `One possible fix: ${r.fix}. Compare it with your document first. Nothing has been changed.`), use);
  }
  if (r.status !== "valid") card.append(el("div", howToFix(r), "mute"));
  if (r.status !== "invalid") {
    const more = el("details"), list = el("dl");
    for (const [name, value] of [["Kind", r.kind], ["Listing", r.listing], ["State", r.state], ["Year", r.year], ["Company type", r.type]])
      list.append(el("dt", name), el("dd", value));
    more.append(el("summary", "Show details"), list);
    if (r.kind === "Company") more.append(parts(cinParts(r.input)));
    card.append(more);
  }
  return card;
}
function render() {
  const pages = Math.max(1, Math.ceil(view.length / 100));
  $("body").replaceChildren(
    ...view.slice(page * 100, page * 100 + 100).map(makeRow),
  );
  $("shown").textContent = view.length
    ? `Showing ${view.length} of ${rows.length}`
    : "No results match. Change the search or filters.";
  $("page").textContent = `Page ${page + 1} of ${pages}`;
  $("prev").disabled = page === 0;
  $("next").disabled = page >= pages - 1;
}

/* ===== 6. Copy and CSV download ===== */
const NOTE =
  "Valid means the format is correct, not that the entity exists or is active. Listing status and type may be out of date. Verify on mca.gov.in.";
const safe = (v) => {
  v = String(v);
  return /^[=+\-@\t]/.test(v) ? "'" + v : v;
};
function table(sep, wrap) {
  const head = Object.keys(cells({ notes: [] }));
  return [head, ...view.map((r) => Object.values(cells(r)).map(safe)), [NOTE]]
    .map((a) => a.map(wrap).join(sep))
    .join("\r\n");
}
$("copy").onclick = async () => {
  const text = table("\t", (v) => String(v).replace(/[\t\r\n]/g, " "));
  let ok = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const a = el("textarea", text);
    document.body.append(a);
    a.select();
    ok = document.execCommand("copy");
    a.remove();
  }
  $("shown").textContent = ok
    ? `Copied ${view.length} rows.`
    : "Couldn't copy. Use Download CSV instead.";
};
$("csv").onclick = () => {
  const a = el("a");
  a.href = URL.createObjectURL(
    new Blob(
      ["\ufeff" + table(",", (v) => `"${String(v).replace(/"/g, '""')}"`)],
      { type: "text/csv" },
    ),
  );
  a.download = "cin-llpin-results.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* ===== 7. File upload ===== */
function parseCSV(t) {
  const out = [[""]];
  let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i],
      row = out[out.length - 1];
    if (q) {
      if (c === '"' && t[i + 1] === '"') {
        row[row.length - 1] += '"';
        i++;
      } else if (c === '"') q = false;
      else row[row.length - 1] += c;
    } else if (c === '"' && row[row.length - 1] === "") q = true;
    else if (c === ",") row.push("");
    else if (c === "\n") out.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  return out;
}
let grid = [];
function reset() {
  scanFile = null;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = "";
  $("scan").hidden = $("preview").hidden = $("rawBox").hidden = true;
  rows = [];
  view = [];
  $("results").hidden = true;
  $("pick").hidden = true;
  $("msg").textContent = "";
}
function load(list) {
  $("input").value = list.join("\n");
  countLines();
  reset();
  $("msg").textContent = "File loaded. Review the list, then select Check.";
}
// .docx, .xlsx and .ods files are ZIP folders of XML. This opens one.
async function unzip(buffer) {
  const view = new DataView(buffer), files = {};
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  let p = view.getUint32(end + 16, true), total = 0;
  for (let n = view.getUint16(end + 10, true); n > 0; n--) {
    const method = view.getUint16(p + 10, true), size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true), local = view.getUint32(p + 42, true);
    const name = new TextDecoder().decode(new Uint8Array(buffer, p + 46, nameLen));
    p += 46 + nameLen + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    // Read one inner file only when asked for
    files[name] = async () => {
      let stream = new Blob([new Uint8Array(buffer, start, size)]).stream();
      if (method === 8) stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
      const reader = stream.getReader(), chunks = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        // Safety limit against files that expand enormously
        if (total > 30 * 1048576) throw new Error("too large");
        chunks.push(value);
      }
      const xml = await new Blob(chunks).text();
      return new DOMParser().parseFromString(xml, "application/xml");
    };
  }
  return files;
}
const tags = (node, name) => [...node.getElementsByTagNameNS("*", name)];

// Word: each paragraph is a line, each table row is a row of cells
async function readDocx(files) {
  const doc = await files["word/document.xml"](), grid = [];
  const text = (node) =>
    [...node.children].map((c) =>
      c.localName === "t" ? c.textContent
      : c.localName === "tab" && node.localName === "r" ? "\t"
      : c.localName === "br" ? "\n"
      : c.localName === "Fallback" ? ""
      : text(c)).join("");
  const walk = (node) => {
    for (const c of node.children) {
      if (c.localName === "p")
        for (const line of text(c).split("\n")) grid.push(Object.assign([line], { para: true }));
      else if (c.localName === "tr")
        grid.push(tags(c, "tc").map((cell) => tags(cell, "p").map(text).join(" ").trim()));
      else walk(c);
    }
  };
  walk(tags(doc, "body")[0]);
  return grid;
}

// Excel: reads every sheet
async function readXlsx(files) {
  const shared = files["xl/sharedStrings.xml"]
    ? tags(await files["xl/sharedStrings.xml"](), "si").map((si) =>
        tags(si, "t").filter((t) => t.parentNode.localName !== "rPh").map((t) => t.textContent).join(""))
    : [];
  const sheets = Object.keys(files).filter((n) => /^xl\/worksheets\/[^/]+\.xml$/.test(n))
    .sort((x, y) => x.localeCompare(y, "en", { numeric: true }));
  const grid = [];
  for (const name of sheets) {
    for (const row of tags(await files[name](), "row")) {
      const cells = [];
      tags(row, "c").forEach((c, i) => {
        const letters = (c.getAttribute("r") || "").match(/^[A-Z]+/);
        const col = letters ? [...letters[0]].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1 : i;
        const value = tags(c, "v")[0]?.textContent ?? "";
        cells[col] = c.getAttribute("t") === "s" ? shared[+value] || ""
          : c.getAttribute("t") === "inlineStr" ? tags(c, "t").map((t) => t.textContent).join("")
          : value;
      });
      grid.push(cells);
    }
  }
  return grid;
}

// OpenDocument spreadsheet (LibreOffice)
async function readOds(files) {
  const grid = [];
  const repeat = (node, what, max) =>
    Math.min(+node.getAttribute(`table:number-${what}-repeated`) || 1, max);
  for (const row of tags(await files["content.xml"](), "table-row")) {
    const cells = [];
    for (const c of row.children) {
      const value = tags(c, "p").map((p) => p.textContent).join(" ");
      for (let i = repeat(c, "columns", 50); i > 0; i--) cells.push(value);
    }
    while (cells.length && !cells[cells.length - 1]) cells.pop();
    if (cells.length) for (let i = repeat(row, "rows", 1000); i > 0; i--) grid.push(cells);
  }
  return grid;
}

async function readFile(file) {
  const type = file.name.split(".").pop().toLowerCase();
  const zipped = { docx: readDocx, xlsx: readXlsx, xlsm: readXlsx, ods: readOds }[type];
  if (zipped) return zipped(await unzip(await file.arrayBuffer()));
  const text = (await file.text()).replace(/^\ufeff/, "");
  if (type === "csv") return parseCSV(text);
  return text.split(/\r\n|\r|\n/).map((line) => (type === "tsv" ? line.split("\t") : [line]));
}

// ----- Scanned documents and images -----
// The reading tools are downloaded only when you ask. Your file is never uploaded.
const CDN = "https://cdn.jsdelivr.net/npm/";
const IMAGES = ["png", "jpg", "jpeg", "webp", "bmp", "gif"];
let scanFile = null, previewUrl = "";

function offerScan(file) {
  if (file.size > 10 * 1048576) return ($("msg").textContent = "Choose a scan or image no larger than 10 MB.");
  scanFile = file;
  $("scan").hidden = false;
  if (!/\.pdf$/i.test(file.name)) {
    previewUrl = URL.createObjectURL(file);
    $("preview").src = previewUrl;
    $("preview").hidden = false;
  }
  $("msg").textContent = "Ready to read. Select Read this file.";
}

function loadTesseract() {
  return new Promise((resolve, reject) => {
    if (window.Tesseract) return resolve();
    const tag = document.createElement("script");
    tag.src = CDN + "tesseract.js@5.1.1/dist/tesseract.min.js";
    tag.integrity = "sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F";
    tag.crossOrigin = "anonymous";
    tag.onload = resolve;
    tag.onerror = () => { tag.remove(); reject(new Error("download failed")); };
    document.head.append(tag);
  });
}

// Pick out things shaped like a CIN or LLPIN, exactly as they were read
function findNumbers(text) {
  return text.split(/[\s,;:|()\[\]]+/)
    .map((word) => word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ""))
    .filter((word) =>
      /^[LU][A-Z0-9-]{17,23}$/i.test(word) && word.replace(/\D/g, "").length >= 8 ||
      /^[A-Z]{3}-[A-Z0-9]{4}$/i.test(word) && /\d/.test(word));
}

// Read the picture at a few sizes. Stretching it sideways helps with thin digits like 1.
const SIZES = [[4, 3], [5, 3], [5, 4]];

// Compare the readings of each word. A reading that fits the format wins;
// otherwise the most common one is kept exactly as it was read.
function mergeReadings(words) {
  const groups = [];
  for (const word of words) {
    const clean = findNumbers(word.text)[0];
    if (!clean) continue;
    const group = groups.find((g) => Math.abs(g.y - word.y) < 12 && Math.abs(g.x - word.x) < 40);
    if (group) group.readings.push(clean);
    else groups.push({ x: word.x, y: word.y, readings: [clean] });
  }
  return groups.sort((a, b) => a.y - b.y || a.x - b.x).map(({ readings }) => {
    const fits = readings.filter((r) => analyse(r).status !== "invalid");
    const pool = fits.length ? fits : readings;
    const count = (value) => pool.filter((r) => r === value).length;
    const best = [...pool].sort((a, b) => count(b) - count(a))[0];
    return { number: best, unsure: new Set(readings).size > 1 };
  });
}

async function readPicture(worker, image) {
  const bitmap = await createImageBitmap(image);
  // Keep very large photos within what the browser can handle
  const limit = Math.min(1, 5000 / (bitmap.width * 5), 6000 / (bitmap.height * 4));
  const words = [];
  let text = "";
  for (const [across, down] of SIZES) {
    const canvas = document.createElement("canvas");
    const fx = across * limit, fy = down * limit;
    canvas.width = Math.round(bitmap.width * fx);
    canvas.height = Math.round(bitmap.height * fy);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const { data } = await worker.recognize(canvas);
    text = text || data.text;
    for (const w of data.words)
      words.push({ text: w.text, x: (w.bbox.x0 + w.bbox.x1) / 2 / fx, y: (w.bbox.y0 + w.bbox.y1) / 2 / fy });
  }
  return { text, found: mergeReadings(words) };
}

async function readScan(file, progress) {
  let worker;
  const recognise = async (image) => {
    if (!worker) {
      progress("Downloading the text reader…");
      await loadTesseract();
      worker = await window.Tesseract.createWorker("eng");
    }
    progress("Reading the picture carefully. This can take a while…");
    return readPicture(worker, image);
  };
  try {
    if (!/\.pdf$/i.test(file.name)) {
      return { ...(await recognise(file)), skipped: 0 };
    }
    progress("Opening the PDF…");
    const pdfjs = await import(CDN + "pdfjs-dist@4.10.38/build/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = CDN + "pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    const count = Math.min(pdf.numPages, 20);
    let text = "";
    const all = [];
    for (let n = 1; n <= count; n++) {
      progress(`Reading page ${n} of ${count}…`);
      const page = await pdf.getPage(n);
      let found = (await page.getTextContent()).items.map((i) => i.str + (i.hasEOL ? "\n" : " ")).join("");
      // Almost no text means the page is a picture, so recognise it
      let numbers = null;
      if (found.trim().length < 20) {
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        const picture = await recognise(canvas);
        found = picture.text;
        numbers = picture.found;
      }
      all.push(...(numbers || findNumbers(found).map((number) => ({ number, unsure: false }))));
      text += found + "\n";
    }
    return { text, found: all, skipped: pdf.numPages - count };
  } finally {
    if (worker) await worker.terminate();
  }
}

$("scanGo").onclick = async () => {
  const file = scanFile, say = (message) => ($("msg").textContent = message);
  if (!file) return;
  $("scanGo").disabled = true;
  try {
    const { text, found, skipped } = await readScan(file, say);
    // Ignore the answer if the user cleared or chose another file meanwhile
    if (file !== scanFile) return;
    const numbers = found.map((f) => f.number);
    const unsure = found.flatMap((f, i) => (f.unsure ? [i + 1] : []));
    $("raw").textContent = text;
    $("rawBox").hidden = false;
    $("input").value = numbers.join("\n");
    countLines();
    say(`Found ${numbers.length} possible number(s). Compare each with your document, because letters and digits can be misread, then select Check.` +
      (unsure.length ? ` The readings disagreed on line(s) ${unsure.join(", ")}, so check those first.` : "") +
      (skipped ? ` Only the first 20 pages were read; ${skipped} were not.` : "") +
      (numbers.length ? "" : " See all the text that was read below, or type the number yourself."));
  } catch (error) {
    if (file === scanFile) say("Couldn't read this file. Check your internet connection and that the file opens normally, or type the numbers.");
  } finally {
    $("scanGo").disabled = false;
  }
};

$("upload").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  reset();
  const say = (message) => ($("msg").textContent = message);
  const type = file.name.split(".").pop().toLowerCase();
  if (type === "pdf" || IMAGES.includes(type)) return offerScan(file);
  const older = { doc: ".docx", xls: ".xlsx", xlsb: ".xlsx" }[type];
  if (older) return say(`This page can't read old .${type} files reliably. Open it, choose Save As ${older}, then upload that.`);
  if (!["txt", "csv", "tsv", "docx", "xlsx", "xlsm", "ods"].includes(type))
    return say(`This page can't read .${type} files. Use Word (.docx), Excel (.xlsx), .ods, .csv, .tsv or .txt, or copy the numbers and paste them.`);
  if (file.size > 5 * 1048576) return say("Choose a file no larger than 5 MB.");
  try {
    grid = await readFile(file);
  } catch (error) {
    return say("Couldn't read this file. It may be damaged, password-protected or too large. You can paste the numbers instead.");
  }
  const width = grid.reduce((max, row) => Math.max(max, row.length), 0);
  if (!grid.some((row) => row.some((cell) => cell && cell.trim())))
    return say("No text found in this file. Numbers inside pictures or scans can't be read.");
  if (width < 2) return load(grid.map((row) => row[0] || ""));
  const sample = grid.find((row) => row.length === width);
  $("col").replaceChildren(
    ...Array.from({ length: width }, (_, i) => new Option(`${i + 1}: ${(sample[i] || "(empty)").slice(0, 30)}`, i)),
  );
  $("skip").checked = false;
  $("pick").hidden = false;
  say("This file has several columns. Choose the one with the numbers.");
};
$("useCol").onclick = () => {
  const col = +$("col").value;
  const data = grid.slice($("skip").checked ? 1 : 0);
  // Plain paragraphs in a Word file are kept whatever column is chosen
  load(data.map((row) => ((row.para ? row[0] : row[col]) || "").replace(/[\r\n]+/g, " ")));
};
$("check").onclick = () => {
  check();
  // On phones the results are below the box, so move to them
  if (rows.length && window.matchMedia("(max-width: 899px)").matches) $("results").scrollIntoView?.();
};
$("print").onclick = () => window.print();
window.addEventListener("beforeprint", () => {
  if (rows.length) $("body").replaceChildren(...view.map(makeRow));
});
window.addEventListener("afterprint", () => {
  if (rows.length) render();
});
$("input").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) check();
});
$("input").addEventListener("input", () => {
  countLines();
  if (rows.length)
    $("msg").textContent =
      "The list changed. Select Check to update the results.";
});
$("clear").onclick = () => {
  $("input").value = "";
  countLines();
  grid = [];
  reset();
  $("input").focus();
};
$("example").onclick = () => {
  $("input").value = [
    "L12345MH1999PLC000001",
    "U12345KA2020PTC000002",
    "AAA-1234",
    "U12345XX2020PTC000003",
    "U12345DL2020ABC000004",
    "u12345ka2020ptc000002",
    "U1234OKA2020PTC000005",
    "U12345KA2099PTC000006",
    "U12345KA2020PTC00007",
    "AAA1234",
  ].join("\n");
  countLines();
  $("check").onclick();
  $("msg").textContent +=
    " These examples are made up to show each kind of result.";
};
["search", "fs", "fk", "fl", "fst"].forEach((id) =>
  $(id).addEventListener("input", filter),
);
$("prev").onclick = () => {
  page--;
  render();
};
$("next").onclick = () => {
  page++;
  render();
};
$("theme").onclick = () => {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  try {
    localStorage.setItem("theme", root.dataset.theme);
  } catch (e) {}
};
try {
  const t = localStorage.getItem("theme");
  if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
} catch (e) {}
$("demo").append(...parts(cinParts("L17110MH1973PLC019786")).children);
