import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const client = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const windowsModel = {
  file: 'anima.safetensors',
  rel: 'custom\\anima.safetensors',
  arch: 'Anima',
  meta: { name: 'Studio Base', notes: 'sampler\\preset' },
};
const posixModel = { file: 'encoder.safetensors', rel: 'nested/text/encoder.safetensors' };
const rootModel = { file: 'root.safetensors', arch: 'SDXL' };
const lora = {
  file: 'styles\\ink.safetensors',
  rel: 'ignored/ink.safetensors',
  meta: { alias: 'Ink Lines', trigger: 'fine hatching', preview_url: 'hidden-preview' },
};

function renderSearch(tab, query) {
  const states = [
    tab,
    query,
    { phase: 'ready', data: { items: [lora] } },
    0,
    {
      phase: 'ready',
      data: {
        total: 3,
        sections: [
          { key: 'checkpoints', items: [windowsModel, rootModel] },
          { key: 'text_encoders', items: [posixModel] },
        ],
      },
    },
    0,
  ];
  // Supply the page with ready hook state and inspect the cards it renders.
  const react = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    Fragment: Symbol('Fragment'),
    useCallback: (callback) => callback,
    useEffect: () => {},
    useMemo: (calculate) => calculate(),
    useState: () => [states.shift(), () => {}],
  };
  let Page;
  runInNewContext(client, {
    window: {
      __ModuleLoader__: {
        load({ factory }) {
          factory(() => react).apply({
            effect: (apply) => apply(),
            locale: { register() {}, bind: () => (key) => key },
            slots: {
              inject: (name, register) => register(),
              register({ name }, component) {
                if (name === 'main') Page = component;
              },
            },
          });
        },
      },
    },
  });

  const files = [];
  function visit(node) {
    if (Array.isArray(node)) node.forEach(visit);
    else if (node?.props?.item) files.push(node.props.item.file);
    else if (node?.children) node.children.forEach(visit);
  }
  visit(Page({ t: (key) => key }));
  return files;
}

const cases = [
  ['models', 'custom', [windowsModel.file]],
  ['models', '  CUSTOM\\ANIMA.SAFETENSORS  ', [windowsModel.file]],
  ['models', 'custom/anima.safetensors', [windowsModel.file]],
  ['models', 'custom\\\\anima.safetensors', [windowsModel.file]],
  ['models', 'nested/text', [posixModel.file]],
  ['models', 'nested\\text\\encoder.safetensors', [posixModel.file]],
  ['models', 'nested//text/\\encoder.safetensors', [posixModel.file]],
  ['models', 'anima', [windowsModel.file]],
  ['models', 'root.safetensors', [rootModel.file]],
  ['models', 'sdxl', [rootModel.file]],
  ['models', 'studio base', [windowsModel.file]],
  ['models', 'sampler\\preset', [windowsModel.file]],
  ['models', 'sampler/preset', []],
  ['models', 'not-a-model', []],
  ['models', '', [windowsModel.file, rootModel.file, posixModel.file]],
  ['lora', 'styles\\ink.safetensors', [lora.file]],
  ['lora', 'styles/ink.safetensors', [lora.file]],
  ['lora', 'STYLES//INK.SAFETENSORS', [lora.file]],
  ['lora', 'styles\\\\ink.safetensors', [lora.file]],
  ['lora', 'ink lines', [lora.file]],
  ['lora', 'fine hatching', [lora.file]],
  ['lora', 'ignored', []],
  ['lora', 'hidden-preview', []],
];

for (const [tab, query, expected] of cases) {
  test(`${tab} search for ${JSON.stringify(query)}`, () => {
    assert.deepEqual(renderSearch(tab, query), expected);
  });
}
