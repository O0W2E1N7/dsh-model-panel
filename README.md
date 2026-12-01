# dsh-model-panel

A read-only **模型 / Models** panel for [DeepSeek Harness](https://github.com/deepseek-ai) that answers one question without leaving the app: *what image models do I actually have on this machine, and how do I call them?*

Two tabs, one sidebar entry.

## What it shows

### LoRA tab

Reads a metadata file (`lora_meta.json` by default) and groups every entry by `base_group` — the ordering is `MOSS`, `Anima`, `Illustrious / SDXL`, `Pony`, `Krea 2`, anything else follows in data order, and entries without a group land in `未分组`.

Each card carries the Civitai title, version, alias, kind, file name and default weight, plus a `需串联 CLIP` badge when the entry's `loader` is `LoraLoader`.

**Trigger words collapse.** A list longer than 120 characters renders as three lines with an ellipsis and a `N 字符` counter; `展开` shows the whole thing (capped at 40vh with its own scroll), `复制触发词` copies it in full. The 13,448-character list of one Wuthering Waves LoRA no longer swallows the page.

The footer copies `file:weight` for `gen.py --lora`. Entries without a `default_weight` say `权重待填` and offer no copy button rather than inventing a number.

### Base-model tab

This one **scans the disk** instead of trusting a hand-written ledger. Every request walks `checkpoints`, `diffusion_models`, `text_encoders` and `vae` under the configured models root (recursive, depth-capped, `.safetensors/.ckpt/.pt/.pth/.bin/.gguf`), then layers the ledger on top as optional metadata.

So a freshly downloaded weight shows up without touching any file, marked `未登记` until you describe it. Ledger entries that are no longer on disk are reported separately instead of silently vanishing.

`checkpoints` and `diffusion_models` are split by **architecture** — `Anima`, `MOSS`, `Krea 2`, `SDXL` in that order, unknown ones last. Grouping follows the architecture, never the family a fine-tune belongs to: `One obsession_animaV5turbo` is an Anima file, `oneobsession_base_int8` is MOSS. The ledger's `arch` wins; for undescribed files the name is used only when it literally contains `anima` / `moss` / `krea2` / `illustrious` / `qwen*` / `flux2*`, otherwise the card stays `未分类` rather than guessing.

Encoders and VAEs stay one flat grid; their badge already says what they are.

Cards show name, architecture badge, file name (with subdirectory), size on disk, sampling recipe, speed, dependencies (`encoder: … · vae: …`) and notes. Empty fields are omitted, not rendered as a dash.

### Shared

Search matches names, file names, aliases, kinds, triggers, notes and arch — deliberately **not** URLs, hashes or weights, so typing `safetensors` does not match every row. Both tabs show `磁盘 N 个 · 台账 M 个 · 未登记 K 个`, the file path in use, and the time of the last read. Tabs are `role=tablist` with roving `tabIndex` and ←/→/Home/End support; the chosen tab is remembered in `localStorage`.

## Data sources

Three constants at the top of `index.js` — change them to match your layout:

```js
const LORA   = { route: '/model-panel/lora',   path: 'D:\\CreativeModels\\lora_meta.json' };
const MODELS = {
  route: '/model-panel/models',
  metaPath: 'D:\\CreativeModels\\model_meta.json',
  root: 'D:\\CreativeModels\\ComfyUI\\models',
};
const MODEL_DIRS = ['checkpoints', 'diffusion_models', 'text_encoders', 'vae'];
```

Shapes:

- `lora_meta.json` — `{ "<file name>": { base_group, civitai_title, civitai_version, alias, kind, trigger, default_weight, loader } }`
- `model_meta.json` — `{ "<section>": { "<file name>": { arch, name, params, speed, needs: { encoder, vae, latent }, notes } } }`

Both are optional in the sense that the panel degrades honestly: a missing or broken ledger shows the concrete reason (and the path) while the disk scan still renders.

## Host routes

Two exact routes, both restricted to the owner Peer, both `GET` only, both `cache-control: no-store`:

| Route | Reads |
|---|---|
| `GET /model-panel/lora` | the LoRA ledger, re-read per request |
| `GET /model-panel/models` | the four model folders, re-walked per request, ledger layered on top |

Non-owner → `403`, non-`GET` → `405`. No other path is reachable. Nothing is written, nothing is cached across requests, and no model is ever loaded.

## Install

Copy this directory into your profile's `created-plugins` and add a `link:` dependency, or install it as a bundle:

```
github:O0W2E1N7/dsh-model-panel
```

then enable `dsh-model-panel` in the plugin manager. Requires DSH `^0.2.3-alpha.2`.

## Files

| File | Role |
|---|---|
| `index.js` | Host half: the two routes, the directory walk, the ledger overlay, the name→arch rules. |
| `client.js` | Client half: sidebar entry, main page, both tabs, zh/en strings, all styles. |
| `cordis.patch.yml` | Inserts the `dsh-model-panel:model-panel` row. |
| `locale/*.json` | Plugin detail titles and descriptions. |
| `icon.svg` | Plugin icon. |

## Notes

- Names and UI text are Chinese-first (the author's working language); the `en` dictionary is complete, so an English locale works too.
- The panel is intentionally read-only: no writing, no ComfyUI calls, no queueing. It tells you what you have and how to call it; running the graph is the ComfyUI workbench's job.
