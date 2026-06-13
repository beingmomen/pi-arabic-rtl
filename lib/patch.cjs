'use strict';

const fs = require('node:fs');
const { createRequire } = require('node:module');
const { dirname, join } = require('node:path');

const nodeRequire = createRequire(__filename);

function safeResolve(id) {
  try { return nodeRequire.resolve(id); } catch { return undefined; }
}

const HELPERS = String.raw`
const RTL_CHAR_REGEX = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u;
const ARABIC_CHAR_REGEX = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/u;
const STRONG_LTR_CHAR_REGEX = /[A-Za-z]/u;
function stripTerminalEscapesForBidi(str) {
    let out = "";
    let i = 0;
    while (i < str.length) {
        const ansi = extractAnsiCode(str, i);
        if (ansi) {
            i += ansi.length;
            continue;
        }
        out += str[i];
        i++;
    }
    return out;
}
function startsWithRtlText(str) {
    for (const { segment } of graphemeSegmenter.segment(str)) {
        if (RTL_CHAR_REGEX.test(segment))
            return true;
        if (STRONG_LTR_CHAR_REGEX.test(segment))
            return false;
    }
    return false;
}
function reverseGraphemes(str) {
    return Array.from(graphemeSegmenter.segment(str), (s) => s.segment).reverse().join("");
}
function reverseArabicRuns(str) {
    let out = "";
    let run = "";
    const flush = () => {
        if (run) {
            out += reverseGraphemes(run);
            run = "";
        }
    };
    for (const { segment } of graphemeSegmenter.segment(str)) {
        if (ARABIC_CHAR_REGEX.test(segment) || (run && /[\u064b-\u065f\u0670\u06d6-\u06ed]/u.test(segment))) {
            run += segment;
        }
        else {
            flush();
            out += segment;
        }
    }
    flush();
    return out;
}
function isStrongRtlSegment(segment) {
    return RTL_CHAR_REGEX.test(segment);
}
function isStrongLtrSegment(segment) {
    return STRONG_LTR_CHAR_REGEX.test(segment) || /[0-9]/u.test(segment);
}
function segmentDirection(segment) {
    if (isStrongRtlSegment(segment))
        return "rtl";
    if (isStrongLtrSegment(segment))
        return "ltr";
    return "neutral";
}
function reorderMixedRtlLine(str) {
    const runs = [];
    let current = "";
    let currentDir = "neutral";
    const push = () => {
        if (current) {
            runs.push({ dir: currentDir, text: current });
            current = "";
            currentDir = "neutral";
        }
    };
    for (const { segment } of graphemeSegmenter.segment(str)) {
        const dir = segmentDirection(segment);
        if (!current || currentDir === dir) {
            current += segment;
            currentDir = dir;
        }
        else {
            push();
            current = segment;
            currentDir = dir;
        }
    }
    push();
    const merged = [];
    for (let i = 0; i < runs.length; i++) {
        const run = runs[i];
        const prev = merged[merged.length - 1];
        const next = runs[i + 1];
        if (run.dir === "neutral" && /^\s+$/u.test(run.text) && prev && next && prev.dir === next.dir && prev.dir !== "neutral") {
            prev.text += run.text + next.text;
            i++;
        }
        else {
            merged.push({ ...run });
        }
    }
    return merged.reverse().map((run) => run.dir === "rtl" ? reverseGraphemes(run.text) : run.text).join("");
}
export function applyBidiTerminalOutput(str, width) {
    const normalized = normalizeTerminalOutput(str);
    const plain = stripTerminalEscapesForBidi(normalized);
    if (!RTL_CHAR_REGEX.test(plain))
        return normalized;
    if (!startsWithRtlText(plain)) {
        return reverseArabicRuns(plain);
    }
    const visual = reorderMixedRtlLine(plain);
    const pad = Math.max(0, width - visibleWidth(visual));
    return " ".repeat(pad) + visual;
}
`;

function unique(items) {
  return [...new Set(items.filter(Boolean))];
}

function candidateDistDirs() {
  const dirs = [];
  const nodeRoot = dirname(process.execPath);
  dirs.push(join(nodeRoot, 'node_modules', '@earendil-works', 'pi-coding-agent', 'node_modules', '@earendil-works', 'pi-tui', 'dist'));
  const tuiUtils = safeResolve('@earendil-works/pi-tui/dist/utils.js');
  if (tuiUtils) dirs.push(dirname(tuiUtils));
  const piPkg = safeResolve('@earendil-works/pi-coding-agent/package.json');
  if (piPkg) {
    const root = dirname(piPkg);
    dirs.push(join(root, 'node_modules', '@earendil-works', 'pi-tui', 'dist'));
  }
  return unique(dirs).filter((dir) => fs.existsSync(join(dir, 'utils.js')) && fs.existsSync(join(dir, 'tui.js')));
}

function replaceFunction(source, name, replacement) {
  const start = source.indexOf(`export function ${name}(`);
  if (start === -1) return source;
  const nextExport = source.indexOf('\n/**\n * Extract ANSI escape sequences', start);
  if (nextExport === -1) return source;
  return source.slice(0, start) + replacement.trimStart() + '\n' + source.slice(nextExport);
}

function patchUtils(file) {
  let source = fs.readFileSync(file, 'utf8');
  let changed = false;

  if (source.includes('export function applyBidiTerminalOutput')) {
    const blockMatch = HELPERS.match(/export function applyBidiTerminalOutput[\s\S]*$/);
    const block = blockMatch ? blockMatch[0] : '';
    const next = replaceFunction(source, 'applyBidiTerminalOutput', block);
    if (next !== source) { source = next; changed = true; }
    if (!source.includes('function reorderMixedRtlLine')) {
      const idx = source.indexOf('export function applyBidiTerminalOutput');
      const stripped = HELPERS.replace(/export function applyBidiTerminalOutput[\s\S]*$/, '');
      source = source.slice(0, idx) + stripped + source.slice(idx);
      changed = true;
    }
  } else {
    const marker = '/**\n * Extract ANSI escape sequences from a string at the given position.\n */';
    if (!source.includes(marker)) return { changed: false, error: `Could not find utils.js insertion marker: ${file}` };
    source = source.replace(marker, HELPERS + '\n' + marker);
    changed = true;
  }

  if (changed) fs.writeFileSync(file, source, 'utf8');
  return { changed };
}

function patchTui(file) {
  let source = fs.readFileSync(file, 'utf8');
  let changed = false;

  const oldImport = 'import { extractSegments, normalizeTerminalOutput, sliceByColumn, sliceWithWidth, visibleWidth } from "./utils.js";';
  const newImport = 'import { applyBidiTerminalOutput, extractSegments, normalizeTerminalOutput, sliceByColumn, sliceWithWidth, visibleWidth } from "./utils.js";';
  if (source.includes(oldImport)) { source = source.replace(oldImport, newImport); changed = true; }
  else if (!source.includes(newImport)) return { changed: false, error: `Could not patch tui.js import: ${file}` };

  const oldLine = '                lines[i] = normalizeTerminalOutput(line) + reset;';
  const newLine = '                lines[i] = applyBidiTerminalOutput(line, this.terminal.columns) + reset;';
  if (source.includes(oldLine)) { source = source.replace(oldLine, newLine); changed = true; }
  else if (!source.includes(newLine)) return { changed: false, error: `Could not patch tui.js output line: ${file}` };

  if (changed) fs.writeFileSync(file, source, 'utf8');
  return { changed };
}

function patchPiArabicRtl() {
  const dirs = candidateDistDirs();
  const results = [];
  for (const dir of dirs) {
    const utils = patchUtils(join(dir, 'utils.js'));
    const tui = patchTui(join(dir, 'tui.js'));
    results.push({ dir, utils, tui });
  }
  return {
    patched: results.some((r) => r.utils.changed || r.tui.changed),
    errors: results.flatMap((r) => [r.utils.error, r.tui.error].filter(Boolean)),
    dirs,
    results,
  };
}

module.exports = { patchPiArabicRtl };
