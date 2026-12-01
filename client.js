window.__ModuleLoader__.load({
  id: 'dsh-model-panel',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const NS = 'model-panel';
    /** One id addresses both the sidebar entry and the main panel it opens. */
    const PANEL_ID = 'dsh-model-panel.models';
    /** Document-relative forms of the two Host routes. */
    const ROUTE_LORA = 'model-panel/lora';
    const ROUTE_MODELS = 'model-panel/models';
    /** LoRA groups in the order the panel lists them; anything else follows in data order. */
    const LORA_GROUP_ORDER = ['MOSS', 'Anima', 'Illustrious / SDXL', 'Pony', 'Krea 2'];
    /** Tabs, and the key the last chosen tab is remembered under. */
    const TAB_KEY = 'dsh.model-panel.tab';
    const TAB_LORA = 'lora';
    const TAB_MODELS = 'models';
    /** A trigger list longer than this gets an expand button (about three card lines). */
    const TRIGGER_MIN_COLLAPSE = 120;
    /** Hard cap on characters rendered while collapsed, so one huge list stays cheap. */
    const TRIGGER_PREVIEW = 1200;
    /** Architecture groups of the base-model tab, in the order they are listed. */
    const ARCH_ORDER = ['Anima', 'MOSS', 'Krea 2', 'SDXL', 'Qwen', 'Qwen2D', 'FLUX.2'];
    /** Entry fields the search box looks at, keeping URLs and hashes out of the match surface. */
    const SEARCH_FIELDS = [
      'civitai_title',
      'civitai_version',
      'alias',
      'kind',
      'trigger',
      'trigger_alt',
      'note',
      'name',
      'arch',
      'params',
      'notes',
    ];

    const zh = {
      entry: '模型',
      'page.title': '模型',
      'page.close': '返回对话',
      'page.refresh': '重新读取',
      'page.loading': '正在读取…',
      'page.readOnly': '只读 · 每次打开重新读取',
      'page.readAt': '上次读取 {time}',
      'page.skipped': '跳过 {count} 条非对象条目',
      'page.retry': '重试',
      'tab.lora': 'LoRA',
      'tab.models': '底模',
      'search.placeholder': '搜索名称、文件名、触发词…',
      'search.clear': '清除',
      'search.empty': '没有匹配的条目。',
      'search.otherTab': '去「{tab}」找',
      'search.hit': '匹配 {count} / {total}',
      'list.empty': '这个文件里没有条目',
      'error.read': '读取失败',
      'error.unreadable': '读不到文件',
      'error.parse-failed': 'JSON 解析失败',
      'error.shape': '顶层不是「文件名 → 元数据」的对象',
      'error.http': '请求失败（HTTP {status}）',
      'error.network': '请求没有到达 Host',
      'error.body': '响应不是合法 JSON',
      'error.forbidden': '这条路由只允许本机会话访问',
      'group.unknown': '未分组',
      'lora.count': '共 {count} 支',
      'lora.version': '版本',
      'lora.alias': '别名',
      'lora.file': '文件',
      'lora.kind': '类型',
      'lora.trigger': '触发词',
      'lora.weight': '权重',
      'lora.weightMissing': '权重待填',
      'lora.clip': '需串联 CLIP',
      'lora.copy': '复制 {text}',
      'lora.copyShort': '复制',
      'lora.copyTrigger': '复制触发词',
      'lora.copied': '已复制',
      'lora.copyFailed': '复制失败',
      'lora.noTrigger': '无触发词',
      'lora.chars': '{count} 字符',
      'lora.expand': '展开',
      'lora.collapse': '收起',
      'model.count': '共 {count} 项',
      'model.copy': '复制文件名',
      'model.file': '文件',
      'model.size': '大小',
      'model.archUnknown': '未分类',
      'model.unregistered': '未登记',
      'model.sampling': '采样',
      'model.speed': '速度',
      'model.needs': '依赖',
      'models.stats': '磁盘 {total} 个 · 台账 {registered} 个 · 未登记 {unregistered} 个',
      'models.missing': '台账里 {count} 条在磁盘上找不到（{list}）',
      'models.ledgerError': '台账没读到：{detail}（以下只有磁盘扫描结果）',
      'models.warnings': '{count} 条扫描警告',
      'section.checkpoints': 'Checkpoint（完整底模）',
      'section.diffusion_models': 'Diffusion Model（UNet / DiT 单模型）',
      'section.text_encoders': '文本编码器',
      'section.vae': 'VAE',
      'section.other': '未分类',
    };

    const en = {
      entry: 'Models',
      'page.title': 'Models',
      'page.close': 'Back to conversation',
      'page.refresh': 'Read again',
      'page.loading': 'Reading…',
      'page.readOnly': 'Read-only · re-read on every open',
      'page.readAt': 'Read {time}',
      'page.skipped': 'Skipped {count} non-object entries',
      'page.retry': 'Retry',
      'tab.lora': 'LoRA',
      'tab.models': 'Base models',
      'search.placeholder': 'Search names, files, triggers…',
      'search.clear': 'Clear',
      'search.empty': 'Nothing matches.',
      'search.otherTab': 'Try “{tab}”',
      'search.hit': 'Matches {count} / {total}',
      'list.empty': 'This file has no entries',
      'error.read': 'Read failed',
      'error.unreadable': 'Cannot read the file',
      'error.parse-failed': 'JSON parse failed',
      'error.shape': 'Top level is not a “file name → metadata” object',
      'error.http': 'Request failed (HTTP {status})',
      'error.network': 'The request never reached the Host',
      'error.body': 'The response is not valid JSON',
      'error.forbidden': 'This route is limited to the local session',
      'group.unknown': 'Ungrouped',
      'lora.count': '{count} LoRAs',
      'lora.version': 'Version',
      'lora.alias': 'Alias',
      'lora.file': 'File',
      'lora.kind': 'Kind',
      'lora.trigger': 'Trigger',
      'lora.weight': 'Weight',
      'lora.weightMissing': 'Weight missing',
      'lora.clip': 'Chain CLIP too',
      'lora.copy': 'Copy {text}',
      'lora.copyShort': 'Copy',
      'lora.copyTrigger': 'Copy trigger',
      'lora.copied': 'Copied',
      'lora.copyFailed': 'Copy failed',
      'lora.noTrigger': 'No trigger words',
      'lora.chars': '{count} chars',
      'lora.expand': 'Expand',
      'lora.collapse': 'Collapse',
      'model.count': '{count} models',
      'model.copy': 'Copy file name',
      'model.file': 'File',
      'model.size': 'Size',
      'model.archUnknown': 'Unclassified',
      'model.unregistered': 'Not in ledger',
      'model.sampling': 'Sampling',
      'model.speed': 'Speed',
      'model.needs': 'Needs',
      'models.stats': '{total} on disk · {registered} in ledger · {unregistered} unlisted',
      'models.missing': '{count} ledger entries are missing from disk ({list})',
      'models.ledgerError': 'The ledger could not be read: {detail} (disk scan only)',
      'models.warnings': '{count} scan warnings',
      'section.checkpoints': 'Checkpoints',
      'section.diffusion_models': 'Diffusion models (UNet / DiT)',
      'section.text_encoders': 'Text encoders',
      'section.vae': 'VAE',
      'section.other': 'Unclassified',
    };

    const CSS = [
      '.mp-root{box-sizing:border-box;flex:1 1 auto;min-height:0;height:100%;overflow:auto;',
      'padding:28px clamp(20px,4vw,48px) 44px;color:var(--dsw-alias-label-primary);',
      'background:var(--dsw-alias-bg-base)}',
      '.mp-inner{max-width:1180px;margin:0 auto;display:flex;flex-direction:column;gap:16px}',
      '.mp-head{display:flex;align-items:flex-start;gap:16px;justify-content:space-between}',
      '.mp-title{margin:0;font-size:18px;font-weight:600;line-height:1.3}',
      '.mp-sub{margin:6px 0 0;display:flex;flex-wrap:wrap;gap:4px 12px;',
      'font-size:12px;line-height:1.5;color:var(--dsw-alias-state-idle-primary)}',
      '.mp-path{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px}',
      '.mp-actions{flex:none;display:flex;gap:8px}',
      '.mp-btn{font:inherit;font-size:12px;padding:5px 12px;border-radius:8px;max-width:100%;',
      'overflow-wrap:anywhere;',
      'border:1px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);',
      'cursor:pointer}',
      '.mp-btn:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-brand-primary)}',
      '.mp-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.mp-btn[disabled]{opacity:.5;cursor:default}',
      '.mp-tabs{display:flex;gap:2px;border-bottom:1px solid var(--dsw-alias-border-l1)}',
      '.mp-tab{position:relative;font:inherit;font-size:13px;font-weight:600;padding:8px 14px 9px;',
      'border:0;border-bottom:2px solid transparent;background:transparent;',
      'color:var(--dsw-alias-state-idle-primary);cursor:pointer;margin-bottom:-1px}',
      '.mp-tab:hover{color:var(--dsw-alias-label-primary)}',
      '.mp-tab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.mp-tabOn{color:var(--dsw-alias-label-primary);border-bottom-color:var(--dsw-alias-brand-primary)}',
      '.mp-tabCount{font-size:11.5px;font-weight:400;color:var(--dsw-alias-state-idle-primary);margin-left:6px;',
      'font-variant-numeric:tabular-nums}',
      '.mp-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.mp-search{flex:1 1 260px;min-width:180px;box-sizing:border-box;font:inherit;font-size:12.5px;',
      'padding:6px 10px;border-radius:8px;border:1px solid var(--dsw-alias-border-l2);',
      'background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary)}',
      '.mp-search:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.mp-hint{font-size:11.5px;color:var(--dsw-alias-state-idle-primary)}',
      '.mp-note{margin:0;font-size:12px;color:var(--dsw-alias-state-warn-primary)}',
      '.mp-group{display:flex;flex-direction:column;gap:10px;min-width:0}',
      '.mp-groupHead{display:flex;align-items:baseline;gap:8px;font-size:13px;font-weight:600;',
      'color:var(--dsw-alias-label-secondary)}',
      '.mp-groupCount{font-size:12px;font-weight:400;color:var(--dsw-alias-state-idle-primary)}',
      '.mp-subGroup{display:flex;flex-direction:column;gap:8px;min-width:0}',
      '.mp-subGroupHead{display:flex;align-items:baseline;gap:6px;font-size:12px;font-weight:600;',
      'color:var(--dsw-alias-state-idle-primary)}',
      '.mp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(286px,1fr));gap:12px}',
      '.mp-card{display:flex;flex-direction:column;gap:8px;box-sizing:border-box;min-width:0;',
      'padding:12px 14px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);',
      'background:var(--dsw-alias-bg-layer-1)}',
      '.mp-cardHead{display:flex;align-items:flex-start;gap:8px;justify-content:space-between}',
      '.mp-cardTitle{font-size:13px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}',
      '.mp-badge{flex:none;font-size:10.5px;line-height:1.6;padding:0 6px;border-radius:999px;',
      'border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);white-space:nowrap}',
      '.mp-badges{display:flex;flex-wrap:wrap;gap:4px;flex:none;justify-content:flex-end}',
      '.mp-badgeWarn{color:var(--dsw-alias-state-warn-primary)}',
      '.mp-rows{display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 10px;margin:0;font-size:12px}',
      '.mp-rowLabel{color:var(--dsw-alias-state-idle-primary);white-space:nowrap}',
      '.mp-rowValue{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}',
      '.mp-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px}',
      '.mp-notes{margin:0;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}',
      '.mp-trigger{display:flex;flex-direction:column;gap:5px;padding-top:7px;',
      'border-top:1px dashed var(--dsw-alias-border-l1)}',
      '.mp-triggerHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;',
      'font-size:11px;color:var(--dsw-alias-state-idle-primary)}',
      '.mp-triggerLabel{font-weight:600;color:var(--dsw-alias-label-secondary)}',
      '.mp-triggerMeta{font-variant-numeric:tabular-nums}',
      '.mp-link{font:inherit;font-size:11px;padding:1px 6px;border-radius:6px;cursor:pointer;max-width:100%;',
      'border:1px solid var(--dsw-alias-border-l2);background:transparent;',
      'color:var(--dsw-alias-label-secondary)}',
      '.mp-link:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-brand-primary)}',
      '.mp-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.mp-triggerText{margin:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;',
      'overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere;',
      'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;',
      'font-size:11px;line-height:1.5;color:var(--dsw-alias-label-secondary)}',
      '.mp-triggerTextOpen{display:block;-webkit-line-clamp:none;max-height:40vh;overflow:auto}',
      '.mp-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;padding-top:8px;',
      'border-top:1px solid var(--dsw-alias-border-l1);font-size:12px}',
      '.mp-weight{font-weight:600;font-variant-numeric:tabular-nums}',
      '.mp-weightMissing{font-weight:600;color:var(--dsw-alias-state-warn-primary)}',
      '.mp-status{margin-left:auto;font-size:11px;color:var(--dsw-alias-label-secondary);',
      'min-height:1.5em;text-align:right;overflow-wrap:anywhere}',
      '.mp-statusOk{color:var(--dsw-alias-state-success-primary)}',
      '.mp-statusWarn{color:var(--dsw-alias-state-warn-primary)}',
      '.mp-message{display:flex;flex-direction:column;gap:10px;align-items:flex-start;',
      'padding:16px 18px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1);',
      'background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-secondary)}',
      '.mp-messageHead{font-size:13px;font-weight:600;color:var(--dsw-alias-state-error-primary)}',
      '.mp-detail{margin:0;max-height:8em;overflow:auto;overflow-wrap:anywhere;',
      'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px}',
      '.mp-panelBody{display:flex;flex-direction:column;gap:16px;min-width:0}',
      '.mp-panelBody:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:4px}',
    ].join('');

    /** Sidebar entry glyph: a cube with a stacked weight below it. */
    function ModelPanelIcon(props) {
      const size = props !== undefined && typeof props.size === 'number' ? props.size : 16;
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          focusable: 'false',
          'aria-hidden': 'true',
          style: { display: 'block' },
        },
        h('path', {
          d: 'M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6z',
          stroke: 'currentColor',
          strokeWidth: 1.6,
          strokeLinejoin: 'round',
        }),
        h('path', { d: 'M4 7.6 12 12l8-4.4', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' }),
        h('path', { d: 'M12 12v8.8', stroke: 'currentColor', strokeWidth: 1.6, opacity: 0.6 }),
        h('circle', { cx: 18.4, cy: 19.4, r: 2.1, fill: 'currentColor' }),
      );
    }

    function text(value, empty) {
      if (typeof value === 'string' && value !== '') return value;
      if (typeof value === 'number' && Number.isFinite(value)) return String(value);
      return empty;
    }

    function isPlainObject(value) {
      return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    /** `HH:mm:ss` out of an ISO timestamp the Host stamped; empty when unusable. */
    function clockOf(iso) {
      if (typeof iso !== 'string' || iso === '') return '';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      const pad = (value) => (value < 10 ? '0' + String(value) : String(value));
      return pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
    }

    /** A weight file's size in GB/MB; empty when the Host could not stat it. */
    function formatBytes(bytes) {
      if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
      const gb = bytes / (1024 * 1024 * 1024);
      if (gb >= 1) return gb.toFixed(2) + ' GB';
      const mb = bytes / (1024 * 1024);
      return mb.toFixed(mb >= 100 ? 0 : 1) + ' MB';
    }

    function weightOf(meta) {
      const value = meta.default_weight;
      return typeof value === 'number' && Number.isFinite(value) ? value : null;
    }

    /**
     * One lower-cased haystack per entry, built once so typing in the search box
     * stays cheap. Only human-meaningful fields are searched: `safetensors`,
     * `civitai` or `0.7` must not turn into a 54-of-54 match.
     */
    function haystackOf(file, meta) {
      const parts = [file];
      for (const key of SEARCH_FIELDS) {
        const value = meta[key];
        if (typeof value === 'string') parts.push(value);
        else if (typeof value === 'number' && Number.isFinite(value)) parts.push(String(value));
      }
      return parts.join(' ').toLowerCase();
    }

    /** Group LoRA entries by `base_group`, honouring the preferred order. */
    function groupLora(items, unknownLabel) {
      const buckets = new Map();
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        const raw = typeof item.meta.base_group === 'string' ? item.meta.base_group.trim() : '';
        let bucket = buckets.get(raw);
        if (bucket === undefined) {
          bucket = { key: raw, name: raw === '' ? unknownLabel : raw, items: [] };
          buckets.set(raw, bucket);
        }
        bucket.items.push(item);
      }
      const ordered = [];
      for (const name of LORA_GROUP_ORDER) {
        const bucket = buckets.get(name);
        if (bucket !== undefined) {
          ordered.push(bucket);
          buckets.delete(name);
        }
      }
      for (const key of Array.from(buckets.keys())) ordered.push(buckets.get(key));
      return ordered;
    }

    /** Base-model cards grouped by architecture, in ARCH_ORDER, unlabelled last. */
    function groupByArch(items, unknownLabel) {
      const buckets = new Map();
      for (const item of items) {
        const key = typeof item.arch === 'string' ? item.arch.trim() : '';
        let bucket = buckets.get(key);
        if (bucket === undefined) {
          bucket = { key, name: key === '' ? unknownLabel : key, items: [] };
          buckets.set(key, bucket);
        }
        bucket.items.push(item);
      }
      const ordered = [];
      for (const name of ARCH_ORDER) {
        const bucket = buckets.get(name);
        if (bucket !== undefined) {
          ordered.push(bucket);
          buckets.delete(name);
        }
      }
      const rest = Array.from(buckets.values()).sort((left, right) => {
        if (left.key === '') return 1;
        if (right.key === '') return -1;
        return left.key.localeCompare(right.key);
      });
      return ordered.concat(rest);
    }

    function errorText(t, error) {
      if (error === null || error === undefined) return t('error.read');
      if (error.kind === 'http') {
        return error.status === 403 ? t('error.forbidden') : t('error.http', { status: String(error.status) });
      }
      if (error.kind === 'network') return t('error.network');
      if (error.kind === 'unreadable') return t('error.unreadable');
      if (error.kind === 'parse-failed') return t('error.parse-failed');
      if (error.kind === 'shape') return t('error.shape');
      if (error.kind === 'body') return t('error.body');
      return t('error.read');
    }

    /** Read one Host route whenever `enabled` turns true; keep the last payload while refreshing. */
    function useRemoteData(route, enabled) {
      const [state, setState] = useState({ phase: 'loading', data: null, error: null });
      const [attempt, setAttempt] = useState(0);

      useEffect(() => {
        if (enabled !== true) return undefined;
        const controller = new AbortController();
        let cancelled = false;
        setState((previous) =>
          previous.data === null
            ? { phase: 'loading', data: null, error: null }
            : { phase: 'refreshing', data: previous.data, error: null },
        );
        fetch(route, {
          signal: controller.signal,
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
          .then((response) => {
            if (!response.ok) throw { kind: 'http', status: response.status };
            return response.json();
          })
          .then((payload) => {
            if (cancelled) return;
            if (!isPlainObject(payload) || payload.ok !== true) {
              setState({
                phase: 'error',
                data: null,
                error: {
                  kind: isPlainObject(payload) ? payload.error : 'read',
                  detail: isPlainObject(payload) ? payload.detail : undefined,
                  path: isPlainObject(payload) && typeof payload.path === 'string' ? payload.path : undefined,
                },
              });
              return;
            }
            setState({ phase: 'ready', data: payload, error: null });
          })
          .catch((error) => {
            if (cancelled || controller.signal.aborted) return;
            if (isPlainObject(error) && error.kind === 'http') {
              setState({ phase: 'error', data: null, error });
              return;
            }
            const malformed = error instanceof SyntaxError;
            setState({
              phase: 'error',
              data: null,
              error: {
                kind: malformed ? 'body' : 'network',
                detail: isPlainObject(error) ? String(error.message) : String(error),
              },
            });
          });
        return () => {
          cancelled = true;
          controller.abort();
        };
      }, [route, enabled, attempt]);

      const reload = useCallback(() => setAttempt((value) => value + 1), []);
      return { phase: state.phase, data: state.data, error: state.error, reload };
    }

    /**
     * A copy button with its own short-lived status text. `label` is the visible
     * caption and stays short; `title` carries the full value for hover and
     * screen readers, so a long `file:weight` never widens the card.
     */
    function CopyControl(props) {
      const t = props.t;
      const value = props.value;
      const label = props.label;
      const title = typeof props.title === 'string' && props.title !== '' ? props.title : label;
      const className = props.className === undefined ? 'mp-btn' : props.className;
      const [notice, setNotice] = useState(null);
      const timer = useRef(null);

      useEffect(
        () => () => {
          if (timer.current !== null) clearTimeout(timer.current);
        },
        [],
      );

      const onCopy = useCallback(() => {
        const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
        if (clipboard === undefined || clipboard === null || typeof clipboard.writeText !== 'function') {
          setNotice({ kind: 'warn', message: t('lora.copyFailed') });
          return;
        }
        clipboard.writeText(value).then(
          () => setNotice({ kind: 'ok', message: t('lora.copied') }),
          () => setNotice({ kind: 'warn', message: t('lora.copyFailed') }),
        );
      }, [value, t]);

      useEffect(() => {
        if (notice === null) return undefined;
        if (timer.current !== null) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          timer.current = null;
          setNotice(null);
        }, 1600);
        return () => {
          if (timer.current !== null) {
            clearTimeout(timer.current);
            timer.current = null;
          }
        };
      }, [notice]);

      return h(
        React.Fragment,
        null,
        h(
          'button',
          {
            type: 'button',
            className,
            title,
            'aria-label': title,
            onClick: onCopy,
          },
          label,
        ),
        notice === null
          ? null
          : h(
              'span',
              {
                className: notice.kind === 'ok' ? 'mp-status mp-statusOk' : 'mp-status mp-statusWarn',
                role: 'status',
              },
              notice.message,
            ),
      );
    }

    /** One LoRA card: identity rows, a collapsible trigger list, and copy actions. */
    function LoraCard(props) {
      const t = props.t;
      const item = props.item;
      const meta = isPlainObject(item.meta) ? item.meta : {};
      const file = typeof item.file === 'string' ? item.file : '';
      const title = text(meta.civitai_title, file);
      const weight = weightOf(meta);
      const copyText = weight === null ? null : file + ':' + String(weight);
      const trigger = typeof meta.trigger === 'string' ? meta.trigger : '';
      const collapsible = trigger.length > TRIGGER_MIN_COLLAPSE;
      const [open, setOpen] = useState(false);
      const triggerId = 'mp-trigger-' + file.replace(/[^A-Za-z0-9_-]/g, '_');

      const rows = [
        { label: t('lora.version'), value: text(meta.civitai_version, '') },
        { label: t('lora.alias'), value: text(meta.alias, ''), mono: true },
        { label: t('lora.kind'), value: text(meta.kind, '') },
        { label: t('lora.file'), value: file, mono: true },
      ].filter((row) => row.value !== '');

      const shownTrigger = collapsible && !open ? trigger.slice(0, TRIGGER_PREVIEW) + '…' : trigger;

      return h(
        'div',
        { className: 'mp-card' },
        h(
          'div',
          { className: 'mp-cardHead' },
          h('span', { className: 'mp-cardTitle' }, title),
          meta.loader === 'LoraLoader' ? h('span', { className: 'mp-badge mp-badgeWarn' }, t('lora.clip')) : null,
        ),
        rows.length > 0
          ? h(
              'div',
              { className: 'mp-rows' },
              rows.map((row, index) =>
                h(
                  React.Fragment,
                  { key: 'r' + String(index) },
                  h('span', { className: 'mp-rowLabel' }, row.label),
                  h(
                    'span',
                    { className: row.mono === true ? 'mp-rowValue mp-mono' : 'mp-rowValue' },
                    row.value,
                  ),
                ),
              ),
            )
          : null,
        h(
          'div',
          { className: 'mp-trigger' },
          h(
            'div',
            { className: 'mp-triggerHead' },
            h('span', { className: 'mp-triggerLabel' }, t('lora.trigger')),
            h(
              'span',
              { className: 'mp-triggerMeta' },
              trigger === '' ? t('lora.noTrigger') : t('lora.chars', { count: String(trigger.length) }),
            ),
            collapsible
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'mp-link',
                    'aria-expanded': open ? 'true' : 'false',
                    'aria-controls': triggerId,
                    'aria-label': (open ? t('lora.collapse') : t('lora.expand')) + ' ' + title,
                    onClick: () => setOpen((value) => !value),
                  },
                  open ? t('lora.collapse') : t('lora.expand'),
                )
              : null,
            trigger !== ''
              ? h(CopyControl, {
                  t,
                  value: trigger,
                  label: t('lora.copyTrigger'),
                  title: t('lora.copyTrigger') + ' · ' + t('lora.chars', { count: String(trigger.length) }),
                  className: 'mp-link',
                })
              : null,
          ),
          trigger === ''
            ? null
            : h(
                'p',
                { id: triggerId, className: open ? 'mp-triggerText mp-triggerTextOpen' : 'mp-triggerText' },
                shownTrigger,
              ),
        ),
        h(
          'div',
          { className: 'mp-foot' },
          h('span', { className: 'mp-hint' }, t('lora.weight')),
          weight === null
            ? h('span', { className: 'mp-weightMissing' }, t('lora.weightMissing'))
            : h('span', { className: 'mp-weight' }, String(weight)),
          copyText === null
            ? null
            : h(CopyControl, {
                t,
                value: copyText,
                label: t('lora.copyShort'),
                title: t('lora.copy', { text: copyText }),
              }),
        ),
      );
    }

    /** One base-model card: identity, size, sampling recipe, dependencies, and notes. */
    function ModelCard(props) {
      const t = props.t;
      const item = props.item;
      const meta = isPlainObject(item.meta) ? item.meta : {};
      const file = typeof item.file === 'string' ? item.file : '';
      const rel = typeof item.rel === 'string' && item.rel !== '' ? item.rel : file;
      const title = text(meta.name, file);
      const arch = typeof item.arch === 'string' ? item.arch : '';
      const needs = isPlainObject(meta.needs)
        ? Object.keys(meta.needs)
            .map((key) => key + ': ' + String(meta.needs[key]))
            .join(' · ')
        : '';

      const rows = [
        { label: t('model.file'), value: rel, mono: true },
        { label: t('model.size'), value: formatBytes(item.sizeBytes) },
        { label: t('model.sampling'), value: text(meta.params, ''), mono: true },
        { label: t('model.speed'), value: text(meta.speed, '') },
        { label: t('model.needs'), value: needs, mono: true },
      ].filter((row) => row.value !== '');

      return h(
        'div',
        { className: 'mp-card' },
        h(
          'div',
          { className: 'mp-cardHead' },
          h('span', { className: 'mp-cardTitle' }, title),
          h(
            'span',
            { className: 'mp-badges' },
            arch === '' ? null : h('span', { className: 'mp-badge' }, arch),
            item.registered === true
              ? null
              : h('span', { className: 'mp-badge mp-badgeWarn' }, t('model.unregistered')),
          ),
        ),
        rows.length > 0
          ? h(
              'div',
              { className: 'mp-rows' },
              rows.map((row, index) =>
                h(
                  React.Fragment,
                  { key: 'r' + String(index) },
                  h('span', { className: 'mp-rowLabel' }, row.label),
                  h('span', { className: row.mono === true ? 'mp-rowValue mp-mono' : 'mp-rowValue' }, row.value),
                ),
              ),
            )
          : null,
        typeof meta.notes === 'string' && meta.notes !== ''
          ? h('p', { className: 'mp-notes' }, meta.notes)
          : null,
        h(
          'div',
          { className: 'mp-foot' },
          h(CopyControl, { t, value: rel, label: t('model.copy'), title: t('model.copy') + ' · ' + rel }),
        ),
      );
    }

    function ErrorBlock(props) {
      const t = props.t;
      const error = props.error;
      const reload = props.reload;
      return h(
        'div',
        { className: 'mp-message', role: 'alert' },
        h('span', { className: 'mp-messageHead' }, errorText(t, error)),
        isPlainObject(error) && typeof error.path === 'string' && error.path !== ''
          ? h('p', { className: 'mp-path' }, error.path)
          : null,
        isPlainObject(error) && typeof error.detail === 'string' && error.detail !== ''
          ? h('p', { className: 'mp-detail' }, error.detail)
          : null,
        h('button', { type: 'button', className: 'mp-btn', onClick: reload }, t('page.retry')),
      );
    }

    function readStoredTab() {
      try {
        const stored = window.localStorage.getItem(TAB_KEY);
        return stored === TAB_MODELS ? TAB_MODELS : TAB_LORA;
      } catch (error) {
        return TAB_LORA;
      }
    }

    function ModelPanelPage(props) {
      const t = props.t;
      const close = props.close;
      const usePanelInfo =
        typeof props.usePanelInfo === 'function'
          ? props.usePanelInfo
          : (selector) => selector({ activePanelId: PANEL_ID });
      const active = usePanelInfo((info) => info.activePanelId === PANEL_ID);

      const [tab, setTab] = useState(readStoredTab);
      const [query, setQuery] = useState('');

      useEffect(() => {
        try {
          window.localStorage.setItem(TAB_KEY, tab);
        } catch (error) {
          /* A blocked storage area only costs the remembered tab. */
        }
      }, [tab]);

      const lora = useRemoteData(ROUTE_LORA, active === true && tab === TAB_LORA);
      const models = useRemoteData(ROUTE_MODELS, active === true && tab === TAB_MODELS);
      const current = tab === TAB_MODELS ? models : lora;

      const needle = query.trim().toLowerCase();

      const loraItems = lora.data !== null && Array.isArray(lora.data.items) ? lora.data.items : [];
      const loraFiltered = useMemo(() => {
        if (needle === '') return loraItems;
        const pathNeedle = needle.replace(/[\\/]+/g, '/');
        return loraItems.filter(
          (item) =>
            haystackOf(typeof item.file === 'string' ? item.file : '', isPlainObject(item.meta) ? item.meta : {}).includes(
              needle,
            ) ||
            (typeof item.file === 'string' && item.file.toLowerCase().replace(/[\\/]+/g, '/').includes(pathNeedle)),
        );
      }, [loraItems, needle]);
      const loraGroups = useMemo(() => groupLora(loraFiltered, t('group.unknown')), [loraFiltered, t]);

      const modelSections = models.data !== null && Array.isArray(models.data.sections) ? models.data.sections : [];
      const modelFiltered = useMemo(() => {
        const pathNeedle = needle.replace(/[\\/]+/g, '/');
        const sections = [];
        for (const section of modelSections) {
          const items = Array.isArray(section.items) ? section.items : [];
          const kept =
            needle === ''
              ? items
              : items.filter((item) =>
                  haystackOf(
                    typeof item.file === 'string' ? item.file : '',
                    isPlainObject(item.meta) ? item.meta : {},
                  ).includes(needle) ||
                  (typeof item.arch === 'string' && item.arch.toLowerCase().includes(needle)) ||
                  (typeof item.rel === 'string' && item.rel.toLowerCase().replace(/[\\/]+/g, '/').includes(pathNeedle)),
                );
          if (kept.length > 0) sections.push({ key: section.key, items: kept });
        }
        return sections;
      }, [modelSections, needle]);

      const sectionLabel = useCallback(
        (key) => {
          if (key === 'checkpoints' || key === 'diffusion_models' || key === 'text_encoders' || key === 'vae') {
            return t('section.' + key);
          }
          return key === '' ? t('section.other') : key;
        },
        [t],
      );

      const loraTotal = loraItems.length;
      const loraShown = loraFiltered.length;
      const loraReady = lora.data !== null;
      const modelsReady = models.data !== null;
      const modelTotal = modelsReady && typeof models.data.total === 'number' ? models.data.total : 0;
      const modelShown = modelFiltered.reduce((sum, section) => sum + section.items.length, 0);

      const skippedLora = loraReady && typeof lora.data.skipped === 'number' ? lora.data.skipped : 0;
      const skippedModels = modelsReady && typeof models.data.skipped === 'number' ? models.data.skipped : 0;
      const skipped = tab === TAB_MODELS ? skippedModels : skippedLora;

      const path = current.data !== null && typeof current.data.path === 'string' ? current.data.path : undefined;
      const readClock = clockOf(current.data !== null ? current.data.readAt : undefined);

      const header = h(
        'div',
        { className: 'mp-head' },
        h(
          'div',
          null,
          h('h1', { className: 'mp-title' }, t('page.title')),
          h(
            'p',
            { className: 'mp-sub' },
            path !== undefined ? h('span', { className: 'mp-path' }, path) : null,
            h('span', null, t('page.readOnly')),
            readClock === '' ? null : h('span', null, t('page.readAt', { time: readClock })),
            tab === TAB_MODELS && modelsReady
              ? h('span', null, t('model.count', { count: String(modelTotal) }))
              : null,
            tab === TAB_LORA && loraReady
              ? h('span', null, t('lora.count', { count: String(loraTotal) }))
              : null,
          ),
        ),
        h(
          'div',
          { className: 'mp-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'mp-btn',
              onClick: () => current.reload(),
              disabled: current.phase === 'loading',
            },
            t('page.refresh'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'mp-btn',
              'aria-label': t('page.close'),
              onClick: () => {
                if (typeof close === 'function') close();
              },
            },
            t('page.close'),
          ),
        ),
      );

      const onTabKeyDown = (event) => {
        const key = event.key;
        let next = null;
        if (key === 'ArrowRight' || key === 'ArrowDown') next = tab === TAB_LORA ? TAB_MODELS : TAB_LORA;
        else if (key === 'ArrowLeft' || key === 'ArrowUp') next = tab === TAB_LORA ? TAB_MODELS : TAB_LORA;
        else if (key === 'Home') next = TAB_LORA;
        else if (key === 'End') next = TAB_MODELS;
        if (next === null || next === tab) return;
        event.preventDefault();
        setTab(next);
        const node = event.currentTarget.ownerDocument.getElementById('mp-tab-' + next);
        if (node !== null) node.focus();
      };

      const tabButton = (value, label, count, ready) =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            id: 'mp-tab-' + value,
            'aria-selected': tab === value ? 'true' : 'false',
            'aria-controls': 'mp-panel-' + value,
            tabIndex: tab === value ? 0 : -1,
            className: tab === value ? 'mp-tab mp-tabOn' : 'mp-tab',
            onClick: () => setTab(value),
          },
          label,
          ready === true ? h('span', { className: 'mp-tabCount' }, String(count)) : null,
        );

      const tabs = h(
        'div',
        { className: 'mp-tabs', role: 'tablist', 'aria-label': t('page.title'), onKeyDown: onTabKeyDown },
        tabButton(TAB_LORA, t('tab.lora'), loraTotal, loraReady),
        tabButton(TAB_MODELS, t('tab.models'), modelTotal, modelsReady),
      );

      const toolbar = h(
        'div',
        { className: 'mp-toolbar' },
        h('input', {
          className: 'mp-search',
          type: 'text',
          value: query,
          placeholder: t('search.placeholder'),
          'aria-label': t('search.placeholder'),
          onChange: (event) => setQuery(event.target.value),
        }),
        needle === ''
          ? null
          : h(
              'span',
              { className: 'mp-hint' },
              t('search.hit', {
                count: String(tab === TAB_MODELS ? modelShown : loraShown),
                total: String(tab === TAB_MODELS ? modelTotal : loraTotal),
              }),
            ),
        needle === ''
          ? null
          : h(
              'button',
              { type: 'button', className: 'mp-btn', onClick: () => setQuery('') },
              t('search.clear'),
            ),
      );

      /** Nothing to show: say whether the file is empty or only this tab missed. */
      const emptyNote = (shownCount) => {
        if (shownCount > 0) return null;
        if (needle === '') return h('p', { className: 'mp-note' }, t('list.empty'));
        const other = tab === TAB_LORA ? t('tab.models') : t('tab.lora');
        return h(
          'p',
          { className: 'mp-note' },
          t('search.empty'),
          ' ',
          h(
            'button',
            {
              type: 'button',
              className: 'mp-link',
              onClick: () => setTab(tab === TAB_LORA ? TAB_MODELS : TAB_LORA),
            },
            t('search.otherTab', { tab: other }),
          ),
        );
      };

      let body;
      if (current.phase === 'loading') {
        body = h('p', { className: 'mp-note', role: 'status', 'aria-busy': 'true' }, t('page.loading'));
      } else if (current.phase === 'error') {
        body = h(ErrorBlock, { t, error: current.error, reload: current.reload });
      } else if (tab === TAB_LORA) {
        body = h(
          React.Fragment,
          null,
          skipped > 0 ? h('p', { className: 'mp-note' }, t('page.skipped', { count: String(skipped) })) : null,
          emptyNote(loraShown),
          loraGroups.map((group) =>
            h(
              'section',
              { className: 'mp-group', key: group.key === '' ? '__unknown__' : group.key },
              h(
                'div',
                { className: 'mp-groupHead' },
                h('span', null, group.name),
                h('span', { className: 'mp-groupCount' }, String(group.items.length)),
              ),
              h(
                'div',
                { className: 'mp-grid' },
                group.items.map((item) => h(LoraCard, { key: item.file, t, item })),
              ),
            ),
          ),
        );
      } else {
        const missing = modelsReady && Array.isArray(models.data.missing) ? models.data.missing : [];
        const ledgerError =
          modelsReady && typeof models.data.ledgerError === 'string' ? models.data.ledgerError : '';
        body = h(
          React.Fragment,
          null,
          modelsReady
            ? h(
                'p',
                { className: 'mp-hint' },
                t('models.stats', {
                  total: String(modelTotal),
                  registered: String(typeof models.data.registered === 'number' ? models.data.registered : 0),
                  unregistered: String(
                    typeof models.data.unregistered === 'number' ? models.data.unregistered : 0,
                  ),
                }),
              )
            : null,
          ledgerError === ''
            ? null
            : h('p', { className: 'mp-note' }, t('models.ledgerError', { detail: ledgerError })),
          missing.length === 0
            ? null
            : h(
                'p',
                { className: 'mp-note' },
                t('models.missing', {
                  count: String(missing.length),
                  list: missing.slice(0, 3).join('、'),
                }),
              ),
          skipped > 0 ? h('p', { className: 'mp-note' }, t('models.warnings', { count: String(skipped) })) : null,
          emptyNote(modelShown),
          modelFiltered.map((section) => {
            // Only the two model folders hold several architectures worth splitting;
            // encoders and VAEs stay one flat grid, their badge already says what they are.
            const splitByArch = section.key === 'checkpoints' || section.key === 'diffusion_models';
            const archGroups = splitByArch
              ? groupByArch(section.items, t('model.archUnknown'))
              : [{ key: '', name: '', items: section.items }];
            return h(
              'section',
              { className: 'mp-group', key: section.key },
              h(
                'div',
                { className: 'mp-groupHead' },
                h('span', null, sectionLabel(section.key)),
                h('span', { className: 'mp-groupCount' }, String(section.items.length)),
              ),
              archGroups.map((group) =>
                h(
                  'div',
                  { className: 'mp-subGroup', key: group.key === '' ? '__unknown__' : group.key },
                  archGroups.length > 1 || group.key !== ''
                    ? h(
                        'div',
                        { className: 'mp-subGroupHead' },
                        h('span', null, group.name),
                        h('span', { className: 'mp-groupCount' }, String(group.items.length)),
                      )
                    : null,
                  h(
                    'div',
                    { className: 'mp-grid' },
                    group.items.map((item) => h(ModelCard, { key: item.file, t, item })),
                  ),
                ),
              ),
            );
          }),
        );
      }

      return h(
        'div',
        { className: 'mp-root' },
        h('style', null, CSS),
        h(
          'div',
          { className: 'mp-inner' },
          header,
          tabs,
          toolbar,
          h(
            'div',
            {
              role: 'tabpanel',
              id: 'mp-panel-' + tab,
              'aria-labelledby': 'mp-tab-' + tab,
              tabIndex: 0,
              className: 'mp-panelBody',
            },
            body,
          ),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'zh', zh), 'model-panel: zh dictionary');
        ctx.effect(() => ctx.locale.register(NS, 'en', en), 'model-panel: en dictionary');
        const t = ctx.locale.bind(NS);

        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.panellist', () =>
              ctx.slots.register(
                { name: 'sidebar.panellist', id: PANEL_ID, order: 60, label: () => t('entry'), locale: NS },
                ModelPanelIcon,
              ),
            ),
          'model-panel: sidebar entry',
        );

        ctx.effect(
          () =>
            ctx.slots.inject('main', () =>
              ctx.slots.register(
                {
                  name: 'main',
                  key: PANEL_ID,
                  locale: NS,
                  inject: () => ({
                    close: () => {
                      ctx.layout.selectPanel(null);
                    },
                  }),
                },
                ModelPanelPage,
              ),
            ),
          'model-panel: main panel',
        );

        // Leaving the page only if this plugin owns the open panel: never reset another plugin's page.
        ctx.effect(
          () => () => {
            if (ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) ctx.layout.selectPanel(null);
          },
          'model-panel: leave panel on unload',
        );
      },
    };
  },
});
