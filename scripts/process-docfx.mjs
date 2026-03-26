// /**
//  * Copies markdown files listed in toc.yml from igniteui-docfx,
//  * strips all DocFX-specific syntax, and writes Astro-compatible markdown.
//  * Also converts toc.yml → toc.json.
//  */

// import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
// import { join, dirname, basename } from "node:path";
// import { fileURLToPath } from "node:url";
// import yaml from "js-yaml";

// const SOURCE_COMPONENTS = "C:/Repos/docs/igniteui-docfx/en/components";
// const DEST_DOCS         = "C:/Repos/docs/shaggy-dwarf/src/content/docs";
// const TOC_YML           = "C:/Repos/docs/shaggy-dwarf/src/docs/toc.yml";
// const TOC_JSON          = "C:/Repos/docs/shaggy-dwarf/src/toc/toc.json";

// // ── Environment-variable substitutions (production URLs) ─────────────────────
// const ENV_SUBS = {
//   "{environment:demosBaseUrl}":        "https://www.infragistics.com/angular-demos",
//   "{environment:dvDemosBaseUrl}":      "https://www.infragistics.com/angular-demos-dv",
//   "{environment:lobDemosBaseUrl}":     "https://www.infragistics.com/angular-demos-lob",
//   "{environment:crmDemoBaseUrl}":      "https://www.infragistics.com/angular-demos-grid-crm",
//   "{environment:infragisticsBaseUrl}": "https://www.infragistics.com",
//   "{environment:angularApiUrl}":       "https://www.infragistics.com/products/ignite-ui-angular/docs/typescript/latest",
//   "{environment:sassApiUrl}":          "https://www.infragistics.com/products/ignite-ui-angular/docs/sass/latest",
//   "{environment:dvApiBaseUrl}":        "https://www.infragistics.com",
// };

// // ── Component-name token → replacement ───────────────────────────────────────
// const COMPONENT_SUBS = [
//   ["@@igComponent",      "Grid"],
//   ["@@igSelector",       "igx-grid"],
//   ["@@igObjectRef",      "grid"],
//   ["@@igTypeDoc",        "IgxGridComponent"],
//   ["@@igxNameComponent", "Grid"],
//   ["@@igxName",          "IgxGrid"],
//   ["@@igName",           "IgxGrid"],
//   ["@@igMainTopic",      "grid/grid"],
// ];

// // ── Evaluate @@if condition for igxName === 'IgxGrid' ────────────────────────
// function igConditionIsTrue(cond) {  cond = cond.trim();
//   // Handle || and && by splitting and evaluating recursively
//   if (cond.includes("&&")) {
//     return cond.split("&&").every((part) => igConditionIsTrue(part));
//   }
//   if (cond.includes("||")) {
//     return cond.split("||").some((part) => igConditionIsTrue(part));
//   }  if (/igxName\s*===?\s*['"]IgxGrid['"]/.test(cond)) return true;
//   if (/igxName\s*!==?\s*['"]IgxGrid['"]/.test(cond)) return false;
//   if (/igxName\s*===?\s*['"]IgxTreeGrid['"]/.test(cond)) return false;
//   if (/igxName\s*===?\s*['"]IgxHierarchicalGrid['"]/.test(cond)) return false;
//   return true; // unknown condition → keep
// }

// // ── Full-text @@if processor (brace-counting, handles multi-block lines) ──────
// function processAllConditionals(text) {
//   let result = "";
//   let i = 0;

//   while (i < text.length) {
//     const ifIdx = text.indexOf("@@if", i);
//     if (ifIdx === -1) { result += text.slice(i); break; }

//     result += text.slice(i, ifIdx);

//     // Parse @@if \s* ( condition ) \s* {
//     const parenOpen = text.indexOf("(", ifIdx + 4);
//     if (parenOpen === -1 || /[^\s]/.test(text.slice(ifIdx + 4, parenOpen))) {
//       // Not a valid @@if — output literally
//       result += "@@if";
//       i = ifIdx + 4;
//       continue;
//     }

//     const parenClose = text.indexOf(")", parenOpen + 1);
//     if (parenClose === -1) { result += text.slice(ifIdx); break; }

//     const cond = text.slice(parenOpen + 1, parenClose);

//     // Find opening { (possibly preceded by whitespace)
//     let braceOpen = parenClose + 1;
//     while (braceOpen < text.length && /[ \t]/.test(text[braceOpen])) braceOpen++;
//     if (braceOpen >= text.length || text[braceOpen] !== "{") {
//       result += text.slice(ifIdx, braceOpen);
//       i = braceOpen;
//       continue;
//     }

//     // Brace-count to find the matching closing }
//     // Skip braces inside code fences (``` ... ```)
//     let depth = 1;
//     let j = braceOpen + 1;
//     let inFence = false;
//     while (j < text.length && depth > 0) {
//       if (text[j] === "`" && text[j + 1] === "`" && text[j + 2] === "`") {
//         inFence = !inFence;
//         j += 3;
//         continue;
//       }
//       if (!inFence) {
//         if (text[j] === "{") depth++;
//         else if (text[j] === "}") { depth--; if (depth === 0) break; }
//       }
//       j++;
//     }
//     if (depth !== 0) { result += text.slice(ifIdx); break; } // unmatched

//     const blockContent = text.slice(braceOpen + 1, j);

//     if (igConditionIsTrue(cond)) {
//       // Recursively resolve nested @@if inside the kept block
//       result += processAllConditionals(blockContent);
//     }
//     // else: drop the entire block

//     // If the @@if opened/closed on its own line, remove the surrounding blank line
//     i = j + 1;
//     // Consume trailing newline left by a block-level @@if (prevents double blank lines)
//     if (text[i] === "\n" && ifIdx > 0 && text[ifIdx - 1] === "\n") i++;
//   }

//   return result;
// }

// // ── Clean frontmatter ─────────────────────────────────────────────────────────
// function cleanFrontmatter(text) {
//   const fmMatch = text.match(/^---\n([\s\S]*?)\n---\n?/);
//   if (!fmMatch) return text;

//   const rawFm = fmMatch[1];
//   const body  = text.slice(fmMatch[0].length);

//   let fm;
//   try {
//     fm = yaml.load(rawFm) || {};
//   } catch {
//     return text;
//   }

//   // Rename _description → description
//   if ("_description" in fm) {
//     if (!("description" in fm)) fm.description = fm._description;
//     delete fm._description;
//   }
//   // Remove DocFX-only keys
//   for (const k of ["_keywords", "_license", "_canonicalLink"]) delete fm[k];

//   const rebuilt = yaml.dump(fm, { lineWidth: 120 }).trimEnd();
//   return `---\n${rebuilt}\n---\n${body}`;
// }

// // ── Convert <code-view> → <iframe> ────────────────────────────────────────────
// function convertCodeView(text) {
//   return text.replace(/<code-view\s([\s\S]*?)<\/code-view>/gi, (_, attrs) => {
//     const src   = (attrs.match(/iframe-src=["']([^"']+)["']/) || [])[1] || "";
//     const title = (attrs.match(/alt=["']([^"']+)["']/)        || [])[1] || "Demo";
//     const h     = (attrs.match(/style=["']height:\s*(\d+px)["']/) || [])[1] || "500px";
//     return `<iframe height="${h}" src="${src}" title="${title}" loading="lazy"></iframe>`;
//   });
// }

// // ── Apply ENV substitutions (run before @@if processing) ─────────────────────
// function applyEnvSubstitutions(text) {
//   for (const [token, value] of Object.entries(ENV_SUBS)) {
//     text = text.split(token).join(value);
//   }
//   return text;
// }

// // ── Apply component-name substitutions (run after @@if processing) ────────────
// function applyComponentSubstitutions(text) {
//   for (const [token, value] of COMPONENT_SUBS) {
//     text = text.split(token).join(value);
//   }
//   return text;
// }

// // ── Collapse excess blank lines ───────────────────────────────────────────────
// function collapseBlankLines(text) {
//   return text.replace(/\n{4,}/g, "\n\n\n");
// }

// // ── Full pipeline for one file ────────────────────────────────────────────────
// function processFile(srcPath) {
//   let text = readFileSync(srcPath, "utf-8");
//   // Normalise Windows CRLF → LF
//   text = text.replace(/\r\n/g, "\n");
//   // Remove markdownlint-disable comments
//   text = text.replace(/<!--\s*markdownlint-disable[^\n]*-->\n?/g, "");
//   // ENV substitution first so brace-counting in @@if processor is reliable
//   text = applyEnvSubstitutions(text);
//   text = processAllConditionals(text);
//   text = applyComponentSubstitutions(text);
//   text = convertCodeView(text);
//   text = text.trimStart();       // remove leading blank lines before frontmatter
//   text = cleanFrontmatter(text);
//   text = collapseBlankLines(text);
//   return text.trim() + "\n";
// }

// // ── Resolve a toc href to the actual source file ──────────────────────────────
// function resolveSource(href) {
//   const direct = join(SOURCE_COMPONENTS, href);
//   if (existsSync(direct)) return direct;

//   const name     = basename(href);
//   const template = join(SOURCE_COMPONENTS, "grids_templates", name);
//   if (existsSync(template)) return template;

//   return null;
// }

// // ── Collect all hrefs from toc nodes ─────────────────────────────────────────
// function collectHrefs(nodes) {
//   const hrefs = [];
//   if (!Array.isArray(nodes)) return hrefs;
//   for (const node of nodes) {
//     if (node?.href) hrefs.push(node.href);
//     if (node?.items) hrefs.push(...collectHrefs(node.items));
//   }
//   return hrefs;
// }

// // ── toc YAML nodes → clean JSON ───────────────────────────────────────────────
// function tocToJson(nodes) {
//   if (!Array.isArray(nodes)) return [];
//   return nodes.map((node) => {
//     if (typeof node !== "object" || !node) return null;
//     const entry = {};
//     for (const k of ["name", "href", "new", "updated", "premium", "sortable"]) {
//       if (k in node) entry[k] = node[k];
//     }
//     if (node.items) entry.items = tocToJson(node.items);
//     return entry;
//   }).filter(Boolean);
// }

// // ── Main ──────────────────────────────────────────────────────────────────────
// const tocData = yaml.load(readFileSync(TOC_YML, "utf-8"));
// const hrefs   = collectHrefs(tocData);

// console.log(`Found ${hrefs.length} hrefs in toc.yml\n`);

// let copied  = 0;
// const missing = [];

// for (const href of hrefs) {
//   const src = resolveSource(href);
//   if (!src) {
//     missing.push(href);
//     console.log(`  [MISSING]  ${href}`);
//     continue;
//   }

//   const dest = join(DEST_DOCS, href);
//   mkdirSync(dirname(dest), { recursive: true });

//   const processed = processFile(src);
//   writeFileSync(dest, processed, "utf-8");
//   console.log(`  [OK]       ${href}  ← ${src.replace(SOURCE_COMPONENTS + "/", "")}`);
//   copied++;
// }

// console.log(`\nDone. ${copied} files copied, ${missing.length} missing.`);
// if (missing.length) {
//   console.log("Missing source files:");
//   missing.forEach((m) => console.log(`  ${m}`));
// }

// // Write toc.json
// const jsonData = tocToJson(tocData);
// mkdirSync(dirname(TOC_JSON), { recursive: true });
// writeFileSync(TOC_JSON, JSON.stringify(jsonData, null, 2) + "\n", "utf-8");
// console.log(`\ntoc.json written → ${TOC_JSON}`);
