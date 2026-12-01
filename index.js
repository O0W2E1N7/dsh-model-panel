/**
 * Host half of the model panel.
 *
 * The browser cannot read local files, so this half serves two exact JSON
 * routes:
 *
 *   GET /model-panel/lora    -> D:\CreativeModels\lora_meta.json
 *   GET /model-panel/models  -> scan of D:\CreativeModels\ComfyUI\models
 *                               (checkpoints / diffusion_models /
 *                                text_encoders / vae), with
 *                               D:\CreativeModels\model_meta.json layered on
 *                               top as optional metadata
 *
 * Every request re-reads the files and re-walks the directories: nothing is
 * cached, nothing is written, and no path outside these constants is reachable
 * through these routes. Both routes require an owner Peer, as every browser
 * carrier route does.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

export const name = 'model-panel';

/** The route carrier. */
export const inject = ['webServer'];

const LORA = { route: '/model-panel/lora', path: 'D:\\CreativeModels\\lora_meta.json' };
const MODELS = {
  route: '/model-panel/models',
  metaPath: 'D:\\CreativeModels\\model_meta.json',
  root: 'D:\\CreativeModels\\ComfyUI\\models',
};

/** Directories under `MODELS.root` the panel lists, in display order. */
const MODEL_DIRS = ['checkpoints', 'diffusion_models', 'text_encoders', 'vae'];

/** Weight-file extensions a ComfyUI model folder can hold. */
const MODEL_EXTENSIONS = new Set(['.safetensors', '.ckpt', '.pt', '.pth', '.bin', '.gguf']);

/** Depth cap so a symlink loop cannot walk forever. */
const MAX_DEPTH = 4;

/**
 * Architecture labels derived from a file name. The ledger's own `arch` wins;
 * these only fill in for files it does not describe, which is why they stay
 * coarse: a wrong guess is worse than `未分类`. Grouping follows architecture,
 * never the family a fine-tune belongs to — `One obsession_animaV5turbo` is an
 * Anima file, the `oneobsession_*` int8 pair is MOSS, and a name that shows
 * neither stays unclassified instead of inventing a group.
 */
const ARCH_RULES = [
  { test: /anima/i, arch: 'Anima' },
  { test: /moss/i, arch: 'MOSS' },
  { test: /krea2|krea[-_ ]?2/i, arch: 'Krea 2' },
  { test: /^wai|illustrious|noob[-_]?ai|illustrij/i, arch: 'SDXL' },
  { test: /^qwen3\.5|^qwen3vl|^qwen_3/i, arch: 'Qwen' },
  { test: /^qwen2d/i, arch: 'Qwen2D' },
  { test: /^flux2/i, arch: 'FLUX.2' },
];

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-length', String(Buffer.byteLength(body)));
  res.end(body);
}

/** Flatten one filesystem or parse error into a short, displayable detail. */
function describe(error) {
  if (error === null || typeof error !== 'object') return String(error);
  const code = typeof error.code === 'string' ? error.code : '';
  const message = typeof error.message === 'string' ? error.message : '';
  if (code !== '' && message !== '') return code + ': ' + message;
  return code !== '' ? code : message !== '' ? message : String(error);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Answer only for the owner Peer, and only for GET. */
function admit(req, res, peer) {
  if (peer === undefined || peer.principal.kind !== 'owner') {
    sendJson(res, 403, { ok: false, error: 'forbidden' });
    return false;
  }
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('allow', 'GET');
    res.end();
    return false;
  }
  return true;
}

/**
 * Keep the LoRA file's shape: an object map of file name to metadata object.
 * A value that is not a plain object is counted as skipped instead of being
 * reshaped into something the file does not say.
 */
function normalizeLora(parsed) {
  if (!isPlainObject(parsed)) return null;
  const items = [];
  let skipped = 0;
  for (const file of Object.keys(parsed)) {
    const meta = parsed[file];
    if (!isPlainObject(meta)) {
      skipped += 1;
      continue;
    }
    items.push({ file, meta });
  }
  return { items, skipped };
}

/** The LoRA route: one fixed file, re-read per request. */
async function serveLora(req, res, peer) {
  if (!admit(req, res, peer)) return;

  let raw;
  try {
    raw = await readFile(LORA.path, 'utf8');
  } catch (error) {
    sendJson(res, 200, { ok: false, error: 'unreadable', path: LORA.path, detail: describe(error) });
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    sendJson(res, 200, { ok: false, error: 'parse-failed', path: LORA.path, detail: describe(error) });
    return;
  }

  const normalized = normalizeLora(parsed);
  if (normalized === null) {
    sendJson(res, 200, {
      ok: false,
      error: 'shape',
      path: LORA.path,
      detail: 'top-level JSON value is not an object map',
    });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    path: LORA.path,
    readAt: new Date().toISOString(),
    count: normalized.items.length,
    skipped: normalized.skipped,
    items: normalized.items,
  });
}

/** Collect weight files below `dir`, keeping the path relative to `base`. */
async function walk(dir, base, depth, out, warnings) {
  if (depth > MAX_DEPTH) return;
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    warnings.push(relative(base, dir) + ': ' + describe(error));
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, base, depth + 1, out, warnings);
      continue;
    }
    if (!entry.isFile()) continue;
    if (!MODEL_EXTENSIONS.has(extname(entry.name).toLowerCase())) continue;
    out.push({ full, rel: relative(base, full), name: entry.name });
  }
}

/** Read the optional ledger: file name -> metadata object. A broken ledger never blocks the scan. */
async function readLedger(warnings) {
  const byFile = new Map();
  let loaded = false;
  let error = null;
  let raw;
  try {
    raw = await readFile(MODELS.metaPath, 'utf8');
  } catch (caught) {
    return { byFile, loaded, error: describe(caught) };
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (caught) {
    return { byFile, loaded, error: describe(caught) };
  }
  if (!isPlainObject(parsed)) {
    return { byFile, loaded, error: 'top-level JSON value is not an object map' };
  }
  for (const section of Object.keys(parsed)) {
    const group = parsed[section];
    if (!isPlainObject(group)) {
      warnings.push('ledger section skipped: ' + section);
      continue;
    }
    for (const file of Object.keys(group)) {
      const meta = group[file];
      if (!isPlainObject(meta)) {
        warnings.push('ledger entry skipped: ' + section + '/' + file);
        continue;
      }
      byFile.set(file, meta);
    }
  }
  loaded = true;
  return { byFile, loaded, error };
}

/** The ledger's `arch` first, then a name rule, else empty. */
function archOf(name, meta) {
  if (meta !== null && typeof meta.arch === 'string' && meta.arch.trim() !== '') return meta.arch.trim();
  for (const rule of ARCH_RULES) {
    if (rule.test.test(name)) return rule.arch;
  }
  return '';
}

/** The model route: walk the four model folders and layer the ledger on top. */
async function serveModels(req, res, peer) {
  if (!admit(req, res, peer)) return;

  const warnings = [];
  const ledger = await readLedger(warnings);

  const sections = [];
  const seen = new Set();
  let total = 0;
  let registered = 0;

  for (const key of MODEL_DIRS) {
    const base = join(MODELS.root, key);
    const found = [];
    await walk(base, base, 0, found, warnings);

    const items = [];
    for (const file of found) {
      let sizeBytes = null;
      try {
        const info = await stat(file.full);
        sizeBytes = info.size;
      } catch (error) {
        warnings.push(file.rel + ': ' + describe(error));
      }
      const meta = ledger.byFile.has(file.name) ? ledger.byFile.get(file.name) : null;
      seen.add(file.name);
      if (meta !== null) registered += 1;
      items.push({
        file: file.name,
        rel: file.rel,
        sizeBytes,
        arch: archOf(file.name, meta),
        registered: meta !== null,
        meta: meta === null ? {} : meta,
      });
    }
    items.sort((left, right) => left.rel.localeCompare(right.rel));
    total += items.length;
    sections.push({ key, items });
  }

  // Entries the ledger describes but the disk does not have: reported, not shown.
  const missing = [];
  for (const file of ledger.byFile.keys()) {
    if (!seen.has(file)) missing.push(file);
  }

  sendJson(res, 200, {
    ok: true,
    path: MODELS.metaPath,
    root: MODELS.root,
    readAt: new Date().toISOString(),
    sections,
    total,
    registered,
    unregistered: total - registered,
    missing,
    warnings,
    ledgerLoaded: ledger.loaded,
    ledgerError: ledger.error,
    skipped: warnings.length,
  });
}

export function apply(ctx) {
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: LORA.route,
        auth: 'required',
        handler: (req, res, peer) => serveLora(req, res, peer),
      }),
    'model-panel: GET ' + LORA.route,
  );

  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'exact',
        path: MODELS.route,
        auth: 'required',
        handler: (req, res, peer) => serveModels(req, res, peer),
      }),
    'model-panel: GET ' + MODELS.route,
  );
}
