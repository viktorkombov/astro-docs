# #!/usr/bin/env python3
# """
# Copies markdown files listed in toc.yml from igniteui-docfx, strips all
# DocFX-specific syntax, and writes Astro-compatible markdown files.
# Also converts toc.yml → toc.json.
# """

# import re
# import os
# import json
# import yaml
# from pathlib import Path

# # ── Paths ─────────────────────────────────────────────────────────────────────
# SOURCE_COMPONENTS = Path("C:/Repos/docs/igniteui-docfx/en/components")
# DEST_DOCS         = Path("C:/Repos/docs/shaggy-dwarf/src/content/docs")
# TOC_YML           = Path("C:/Repos/docs/shaggy-dwarf/src/docs/toc.yml")
# TOC_JSON          = Path("C:/Repos/docs/shaggy-dwarf/src/toc/toc.json")

# # ── Environment-variable substitutions (use production URLs) ──────────────────
# ENV_SUBS = {
#     "{environment:demosBaseUrl}":       "https://www.infragistics.com/angular-demos",
#     "{environment:dvDemosBaseUrl}":     "https://www.infragistics.com/angular-demos-dv",
#     "{environment:lobDemosBaseUrl}":    "https://www.infragistics.com/angular-demos-lob",
#     "{environment:crmDemoBaseUrl}":     "https://www.infragistics.com/angular-demos-grid-crm",
#     "{environment:infragisticsBaseUrl}":"https://www.infragistics.com",
#     "{environment:angularApiUrl}":      "https://www.infragistics.com/products/ignite-ui-angular/docs/typescript/latest",
#     "{environment:sassApiUrl}":         "https://www.infragistics.com/products/ignite-ui-angular/docs/sass/latest",
#     "{environment:dvApiBaseUrl}":       "https://www.infragistics.com",
# }

# # ── IgxGrid component-name substitutions ─────────────────────────────────────
# COMPONENT_SUBS = [
#     (r"@@igComponent",   "Grid"),
#     (r"@@igSelector",    "igx-grid"),
#     (r"@@igObjectRef",   "grid"),
#     (r"@@igTypeDoc",     "IgxGridComponent"),
#     (r"@@igxNameComponent", "Grid"),
#     (r"@@igxName",       "IgxGrid"),
#     (r"@@igName",        "IgxGrid"),
# ]

# # ── Helper: decide whether an @@if condition evaluates to True for IgxGrid ─────
# def _ig_condition_is_true(cond: str) -> bool:
#     """Return True if the condition holds when igxName === 'IgxGrid'."""
#     cond = cond.strip()
#     # Positive match
#     if re.search(r"igxName\s*===?\s*['\"]IgxGrid['\"]", cond):
#         return True
#     # Negative / other-grid conditions → False for IgxGrid
#     if re.search(r"igxName\s*!==?\s*['\"]IgxGrid['\"]", cond):
#         return False
#     if re.search(r"igxName\s*===?\s*['\"]IgxTreeGrid['\"]", cond):
#         return False
#     if re.search(r"igxName\s*===?\s*['\"]IgxHierarchicalGrid['\"]", cond):
#         return False
#     # Unknown → keep
#     return True


# def _process_conditional_blocks(text: str) -> str:
#     """
#     Evaluate all @@if(condition){ ... } blocks as if igxName === 'IgxGrid'.
#     Handles both multi-line blocks (closing } on own line) and
#     inline single-line blocks (@@if(cond){...}).
#     """
#     lines = text.split("\n")
#     result: list[str] = []
#     in_code_fence = False
#     # Stack entries: True = emit lines, False = suppress
#     stack: list[bool] = []

#     i = 0
#     while i < len(lines):
#         line = lines[i]

#         # ── track code fences so we ignore @@ inside them ────────────────────
#         stripped = line.strip()
#         if re.match(r"^```", stripped):
#             in_code_fence = not in_code_fence

#         if not in_code_fence:
#             # ── detect @@if line ─────────────────────────────────────────────
#             if_m = re.match(r"^(@@if\s*\()([^)]+)(\)\s*\{)(.*)", line)
#             if if_m:
#                 cond   = if_m.group(2)
#                 rest   = if_m.group(4).strip()
#                 parent_keep = stack[-1] if stack else True
#                 keep = parent_keep and _ig_condition_is_true(cond)
#                 stack.append(keep)

#                 # Handle inline: @@if(cond){inline content here}
#                 inline_m = re.match(r"(.+)\}\s*$", rest)
#                 if inline_m:
#                     inline_content = inline_m.group(1)
#                     stack.pop()          # immediately closed
#                     if parent_keep and _ig_condition_is_true(cond):
#                         result.append(inline_content)
#                 elif rest:
#                     # content after { on the same line (rare)
#                     if keep:
#                         result.append(rest)
#                 i += 1
#                 continue

#             # ── detect closing } for an open @@if block ───────────────────────
#             if stripped == "}" and stack:
#                 stack.pop()
#                 i += 1
#                 continue

#         # ── emit line if not suppressed ──────────────────────────────────────
#         emit = stack[-1] if stack else True
#         if emit:
#             result.append(line)
#         i += 1

#     return "\n".join(result)


# def _clean_frontmatter(text: str) -> str:
#     """
#     Parse the YAML frontmatter, remove DocFX-only keys, rename _description,
#     and rewrite it.
#     """
#     fm_match = re.match(r"^---\n(.*?)\n---\n?", text, re.DOTALL)
#     if not fm_match:
#         return text

#     raw_fm = fm_match.group(1)
#     body   = text[fm_match.end():]

#     try:
#         fm = yaml.safe_load(raw_fm) or {}
#     except yaml.YAMLError:
#         return text  # leave untouched if unparseable

#     # Rename _description → description (only if description absent)
#     if "_description" in fm:
#         if "description" not in fm:
#             fm["description"] = fm.pop("_description")
#         else:
#             del fm["_description"]

#     # Remove DocFX-only keys
#     for key in ("_keywords", "_license", "_canonicalLink"):
#         fm.pop(key, None)

#     rebuilt_fm = yaml.dump(fm, default_flow_style=False, allow_unicode=True).rstrip()
#     return f"---\n{rebuilt_fm}\n---\n{body}"


# def _convert_code_view(text: str) -> str:
#     """Replace <code-view ...></code-view> with a plain <iframe>."""
#     def _replace(m: re.Match) -> str:
#         attrs = m.group(1)
#         # Extract iframe-src
#         src_m = re.search(r'iframe-src=["\']([^"\']+)["\']', attrs)
#         src   = src_m.group(1) if src_m else ""
#         # Extract alt/title
#         alt_m = re.search(r'alt=["\']([^"\']+)["\']', attrs)
#         title = alt_m.group(1) if alt_m else "Demo"
#         # Extract height from style="height:NNNpx"
#         h_m   = re.search(r'style=["\']height:\s*(\d+px)["\']', attrs)
#         height = h_m.group(1) if h_m else "500px"
#         return f'<iframe height="{height}" src="{src}" title="{title}" loading="lazy"></iframe>'

#     pattern = re.compile(
#         r"<code-view\s+(.*?)</code-view>",
#         re.DOTALL | re.IGNORECASE,
#     )
#     return pattern.sub(_replace, text)


# def _apply_substitutions(text: str) -> str:
#     """Apply environment-variable and component-name substitutions."""
#     for token, value in ENV_SUBS.items():
#         text = text.replace(token, value)
#     for pattern, value in COMPONENT_SUBS:
#         text = re.sub(re.escape(pattern), value, text)
#     return text


# def _remove_markdownlint_comments(text: str) -> str:
#     return re.sub(r"<!--\s*markdownlint-disable[^\n]*-->\n?", "", text)


# def _remove_blank_line_runs(text: str) -> str:
#     """Collapse 3+ consecutive blank lines to 2."""
#     return re.sub(r"\n{4,}", "\n\n\n", text)


# def process_file(source: Path) -> str:
#     raw = source.read_text(encoding="utf-8")

#     raw = _remove_markdownlint_comments(raw)
#     raw = _process_conditional_blocks(raw)
#     raw = _apply_substitutions(raw)
#     raw = _convert_code_view(raw)
#     raw = _clean_frontmatter(raw)
#     raw = _remove_blank_line_runs(raw)

#     return raw.strip() + "\n"


# # ── Resolve href → source Path ────────────────────────────────────────────────
# def resolve_source(href: str) -> Path | None:
#     """
#     Resolve a toc.yml href like 'grid/paging.md' to the actual source file.
#     Strategy:
#       1. Direct match under SOURCE_COMPONENTS
#       2. Filename-only search in grids_templates/
#     """
#     direct = SOURCE_COMPONENTS / href
#     if direct.exists():
#         return direct

#     # Strip the directory prefix and look in grids_templates
#     filename = Path(href).name
#     template = SOURCE_COMPONENTS / "grids_templates" / filename
#     if template.exists():
#         return template

#     return None


# # ── Collect all hrefs from a toc node list ────────────────────────────────────
# def collect_hrefs(nodes) -> list[str]:
#     hrefs = []
#     if not isinstance(nodes, list):
#         return hrefs
#     for node in nodes:
#         if isinstance(node, dict):
#             if "href" in node:
#                 hrefs.append(node["href"])
#             hrefs.extend(collect_hrefs(node.get("items", [])))
#     return hrefs


# # ── toc.yml → JSON conversion ─────────────────────────────────────────────────
# def toc_to_json(nodes) -> list:
#     if not isinstance(nodes, list):
#         return []
#     result = []
#     for node in nodes:
#         if not isinstance(node, dict):
#             continue
#         entry: dict = {}
#         for key in ("name", "href", "new", "updated", "premium", "sortable"):
#             if key in node:
#                 entry[key] = node[key]
#         if "items" in node:
#             entry["items"] = toc_to_json(node["items"])
#         result.append(entry)
#     return result


# # ── Main ──────────────────────────────────────────────────────────────────────
# def main():
#     toc_yml_data = yaml.safe_load(TOC_YML.read_text(encoding="utf-8"))

#     hrefs = collect_hrefs(toc_yml_data)
#     print(f"Found {len(hrefs)} hrefs in toc.yml\n")

#     copied = 0
#     missing = []

#     for href in hrefs:
#         src = resolve_source(href)
#         if src is None:
#             missing.append(href)
#             print(f"  [MISSING] {href}")
#             continue

#         dest = DEST_DOCS / href       # e.g. src/content/docs/grid/paging.md
#         dest.parent.mkdir(parents=True, exist_ok=True)

#         processed = process_file(src)
#         dest.write_text(processed, encoding="utf-8")
#         print(f"  [OK]      {href}  ← {src.relative_to(SOURCE_COMPONENTS)}")
#         copied += 1

#     print(f"\nDone. {copied} files copied, {len(missing)} missing.")
#     if missing:
#         print("Missing files:")
#         for m in missing:
#             print(f"  {m}")

#     # ── Write toc.json ────────────────────────────────────────────────────────
#     toc_json_data = toc_to_json(toc_yml_data)
#     TOC_JSON.parent.mkdir(parents=True, exist_ok=True)
#     TOC_JSON.write_text(
#         json.dumps(toc_json_data, indent=2, ensure_ascii=False),
#         encoding="utf-8",
#     )
#     print(f"\ntoc.json written to {TOC_JSON}")


# if __name__ == "__main__":
#     main()
