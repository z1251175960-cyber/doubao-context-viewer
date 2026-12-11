(() => {
  const HOOK_VERSION = 10;
  if (window.__DBCV_MAIN_HOOK_VER__ === HOOK_VERSION) return;
  window.__DBCV_MAIN_HOOK_VER__ = HOOK_VERSION;
  window.__DBCV_MAIN_HOOKED__ = true;

  const SSE_EVENT = '__dbcv_sse__';
  const META_EVENT = '__dbcv_meta__';
  const RPC_REQ_EVENT = '__dbcv_rpc_req__';
  const RPC_RES_EVENT = '__dbcv_rpc_res__';

  const CHAT_URL_RE =
    /\/(?:samantha|alice)\/chat\/(?:completion|send|reply)|\/chat\/(?:completions?\b|async\/chunk_stream)|\/api\/v\d+\/chat\/completions?/i;
  const QUOTA_SUMMARY_RE = /\/alice\/commerce\/sale\/subscription\/quota\/summary\/?/i;
  const CARD_LIST_RE = /\/alice\/commerce\/marketing\/card\/list\/?/i;
  const CARD_BALANCE_RE = /\/alice\/commerce\/marketing\/card\/balance\/?/i;
  const ACTION_BAR_RE = /\/alice\/slot\/action_bar_v3\/brief_list\/?/i;

  function emitEvent(name, detail) {
    try {
      window.dispatchEvent(new CustomEvent(name, { detail }));
    } catch {}
  }

  function emitSse(detail) {
    emitEvent(SSE_EVENT, detail);
  }

  function emitMeta(detail) {
    emitEvent(META_EVENT, detail);
  }

  // Strictly allowlisted sanitizer modeled on Magpie's usage.mjs:
  // never copies account IDs, cookies, tokens, subscription IDs, or card grant_ids.
  function sanitizeUsageData(summary, resetCards) {
    const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const rows = (v) => (Array.isArray(v) ? v.filter(isObj) : []);
    const isAmtStr = (v) =>
      typeof v === 'string' && /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(v.trim());
    const pick = (value, fields) => {
      const out = {};
      if (!isObj(value)) return out;
      for (const [key, type] of Object.entries(fields)) {
        const item = value[key];
        if (type === 'number' && typeof item === 'number' && Number.isFinite(item)) {
          out[key] = item;
        } else if (type === 'boolean' && typeof item === 'boolean') {
          out[key] = item;
        } else if (type === 'string' && typeof item === 'string') {
          out[key] = item.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 256);
        } else if (
          type === 'amount' &&
          ((typeof item === 'number' && Number.isFinite(item) && item >= 0) || isAmtStr(item))
        ) {
          out[key] = typeof item === 'string' ? item.trim() : item;
        }
      }
      return out;
    };

    const windowFields = {
      window_type: 'number',
      item_type: 'number',
      used_percent: 'number',
      less_than_one_percent: 'boolean',
      start_time: 'number',
      end_time: 'number',
      used_amount: 'amount',
      total_amount: 'amount',
    };
    const pickSub = (v) => ({
      ...pick(v, {
        start_time: 'number',
        end_time: 'number',
        effective_time: 'number',
        status: 'number',
        subscription_type: 'number',
      }),
      ...(isObj(v?.display)
        ? { display: pick(v.display, { short_name: 'string', product_name: 'string' }) }
        : {}),
      ...(isObj(v?.trial_info)
        ? { trial_info: pick(v.trial_info, { is_trialing: 'boolean' }) }
        : {}),
    });

    const result = {};
    const src = isObj(summary) ? summary : {};
    for (const key of ['current_subscription', 'enterprise_subscription']) {
      if (isObj(src[key])) result[key] = pickSub(src[key]);
    }
    if (isObj(src.member_info)) {
      result.member_info = pick(src.member_info, {
        hasActiveSubscription: 'boolean',
        hasEnterpriseSubscription: 'boolean',
        has_business_subscription: 'boolean',
        has_team_subscription: 'boolean',
      });
    }
    if (isObj(src.switch_data)) {
      result.switch_data = pick(src.switch_data, { show_consumption: 'boolean' });
    }
    for (const key of [
      'window_limit_section',
      'enterprise_window_limit_section',
      'quota_package_section',
      'incentive_quota_section',
    ]) {
      if (!isObj(src[key])) continue;
      result[key] = {
        ...pick(src[key], { usage_exhausted: 'boolean', entitlement_count: 'number' }),
        window_limit_groups: rows(src[key].window_limit_groups).map((group) => ({
          ...pick(group, { feature_group: 'string', feature_group_name: 'string' }),
          window_limits: rows(group.window_limits).map((item) => ({
            ...pick(item, windowFields),
            ...(isObj(item.exemption)
              ? { exemption: pick(item.exemption, { active: 'boolean', end_time: 'number' }) }
              : {}),
          })),
        })),
      };
    }
    if (Array.isArray(src.enterprise_package_entitlement_groups)) {
      result.enterprise_package_entitlement_groups = rows(
        src.enterprise_package_entitlement_groups
      ).map((group) => ({
        ...pick(group, { feature_group: 'string' }),
        entitlements: rows(group.entitlements).map((item) => ({
          ...pick(item, {
            total_used_percent: 'number',
            total_less_than_one_percent: 'boolean',
            used_amount: 'amount',
            total_amount: 'amount',
            end_time: 'number',
          }),
          ...(isObj(item.display) ? { display: pick(item.display, { title: 'string' }) } : {}),
        })),
      }));
    }

    const reset = resetCards ?? src.reset_cards;
    if (isObj(reset)) {
      result.reset_cards = pick(reset, { queried_at: 'string' });
      for (const key of ['cards', 'balance']) {
        if (!isObj(reset[key])) continue;
        const status = ['ok', 'unavailable', 'failed', 'invalid'].includes(reset[key].status)
          ? reset[key].status
          : 'invalid';
        const value = reset[key].data;
        const read = (result.reset_cards[key] = { status });
        if (status !== 'ok' || !isObj(value)) continue;
        if (key === 'cards') {
          if (!Array.isArray(value.cards)) {
            read.status = 'invalid';
            continue;
          }
          const rawCards = rows(value.cards);
          const resetOnly = rawCards.filter((c) =>
            ['quota_reset_card', 'pc_quota_reset_card'].includes(c.card_key)
          );
          read.data = {
            ...pick(value, { hide_entry: 'boolean', service_current_time_ms: 'number' }),
            ...(isObj(value.limit_status)
              ? {
                  limit_status: pick(value.limit_status, {
                    is_limited: 'boolean',
                    used_percent: 'number',
                  }),
                }
              : {}),
            usedCardsCount: resetOnly.filter((c) => c.status === 3).length,
            expiredCardsCount: resetOnly.filter((c) => c.status === 4).length,
            cards: rawCards.map((card) => ({
              ...pick(card, {
                status: 'number',
                source_display_text: 'string',
                create_time: 'number',
                expire_time: 'number',
                sort_time_ms: 'number',
                usable_on_current_device: 'boolean',
              }),
              ...(['quota_reset_card', 'pc_quota_reset_card'].includes(card.card_key)
                ? { card_key: card.card_key }
                : {}),
            })),
          };
        } else {
          read.data = {
            ...pick(value, {
              available_count: 'number',
              earliest_expire_time: 'number',
              has_available_card: 'boolean',
              hide_entry: 'boolean',
            }),
            ...(isObj(value.available_count_by_card_key)
              ? {
                  available_count_by_card_key: pick(value.available_count_by_card_key, {
                    quota_reset_card: 'number',
                    pc_quota_reset_card: 'number',
                  }),
                }
              : {}),
          };
        }
      }
    }
    return result;
  }

  function sanitizeModelItem(item, mode) {
    if (!item || typeof item !== 'object') return null;
    const key = String(item.model_item_key ?? item.item_id ?? '').trim();
    const name = String(item.name || item.selected_name || '').trim();
    if (!key || !name) return null;
    const extra =
      item.model_extra_params && typeof item.model_extra_params === 'object'
        ? item.model_extra_params
        : null;
    const rawWin = Number(extra?.total_window_size);
    const windowSize = Number.isSafeInteger(rawWin) && rawWin > 0 ? rawWin : null;
    const tags = Array.isArray(item.tag_list)
      ? item.tag_list.map((t) => String(t?.text || '').trim()).filter(Boolean)
      : [];
    let rate = null;
    let rateTag = tags[0] || '';
    for (const tag of tags) {
      const m = tag.match(/(\d+(?:\.\d+)?)x/i);
      if (m) {
        const parsed = Number(m[1]);
        if (Number.isFinite(parsed) && parsed > 0) {
          rate = parsed;
          rateTag = tag;
          break;
        }
      }
    }
    const efforts = Array.isArray(item.reasoning_effort_config?.option_list)
      ? item.reasoning_effort_config.option_list
          .map((o) => ({
            name: String(o?.name || '').trim(),
            level: Number(o?.level),
          }))
          .filter((o) => o.name)
      : [];
    return {
      modeId: String(mode?.mode_id || ''),
      modeName: String(mode?.name || ''),
      agentMode: mode?.agent_mode ?? item.agent_mode ?? null,
      key,
      name,
      selectedName: String(item.selected_name || name).trim(),
      windowSize,
      tags,
      rate,
      rateTag,
      efforts,
      needUpgrade: item.subscribe_config?.need_upgrade === true,
    };
  }

  function parseCatalogFromV2Config(v2, legacyList) {
    const models = [];
    const seen = new Set();
    const add = (item, mode) => {
      const m = sanitizeModelItem(item, mode);
      if (!m) return;
      const id = `${m.modeId || 'default'}/${m.key}`;
      if (seen.has(id)) return;
      seen.add(id);
      models.push(m);
    };
    if (v2?.mode_list?.item_list?.length) {
      for (const mode of v2.mode_list.item_list) {
        for (const item of mode.model_list?.item_list || []) add(item, mode);
        if (!v2.use_mode_model_list || !mode.model_list?.item_list?.length) {
          for (const item of v2.model_list?.item_list || []) {
            if (
              !mode.support_models?.length ||
              mode.support_models.some(
                (r) =>
                  String(r?.model_item_key ?? r?.item_id ?? r) ===
                  String(item?.model_item_key ?? item?.item_id)
              )
            ) {
              add(item, mode);
            }
          }
        }
      }
    } else {
      for (const item of v2?.model_list?.item_list || legacyList || []) add(item, null);
    }
    return models;
  }

  function extractCatalogFromBriefList(resp) {
    if (!resp || resp.code !== 0) return null;
    const entry = resp.data?.entry_list?.find((e) => e?.action_bar_key === 'coco_deep_thinking');
    const conf = entry?.active_switch_conf;
    if (!conf) return null;
    return parseCatalogFromV2Config(conf.menu_conf_v2, conf.menu_conf?.item_list);
  }

  // Passive store for observed JSON responses (useful on web doubao.com fallback too)
  const passiveCache = (window.__DBCV_PASSIVE_META__ ||= {
    summary: null,
    cards: null,
    balance: null,
    catalog: null,
    updatedAt: 0,
  });

  function handlePassiveJson(url, parsed) {
    if (!parsed || typeof parsed !== 'object') return;
    if (parsed.code !== undefined && parsed.code !== 0) return;
    const data = parsed.data;
    if (!data || typeof data !== 'object') return;

    if (QUOTA_SUMMARY_RE.test(url)) {
      passiveCache.summary = data;
      passiveCache.updatedAt = Date.now();
      const sanitized = sanitizeUsageData(data, {
        queried_at: new Date().toISOString(),
        ...(passiveCache.cards ? { cards: { status: 'ok', data: passiveCache.cards } } : {}),
        ...(passiveCache.balance ? { balance: { status: 'ok', data: passiveCache.balance } } : {}),
      });
      emitMeta({ kind: 'quota', sanitized, source: 'passive' });
    } else if (CARD_LIST_RE.test(url) && Array.isArray(data.cards)) {
      passiveCache.cards = data;
      if (passiveCache.summary) {
        const sanitized = sanitizeUsageData(passiveCache.summary, {
          queried_at: new Date().toISOString(),
          cards: { status: 'ok', data },
          ...(passiveCache.balance ? { balance: { status: 'ok', data: passiveCache.balance } } : {}),
        });
        emitMeta({ kind: 'quota', sanitized, source: 'passive' });
      }
    } else if (CARD_BALANCE_RE.test(url)) {
      passiveCache.balance = data;
      if (passiveCache.summary) {
        const sanitized = sanitizeUsageData(passiveCache.summary, {
          queried_at: new Date().toISOString(),
          ...(passiveCache.cards ? { cards: { status: 'ok', data: passiveCache.cards } } : {}),
          balance: { status: 'ok', data },
        });
        emitMeta({ kind: 'quota', sanitized, source: 'passive' });
      }
    } else if (ACTION_BAR_RE.test(url)) {
      const catalog = extractCatalogFromBriefList(parsed);
      if (catalog && catalog.length) {
        passiveCache.catalog = catalog;
        emitMeta({ kind: 'catalog', catalog, source: 'passive' });
      }
    }
  }

  function isMetaUrl(url) {
    return (
      QUOTA_SUMMARY_RE.test(url) ||
      CARD_LIST_RE.test(url) ||
      CARD_BALANCE_RE.test(url) ||
      ACTION_BAR_RE.test(url)
    );
  }

  // --- Cached Webpack Runtime Discovery (Desktop & Web) ---
  async function getWebpackRequire() {
    if (typeof window.__DBCV_WEBPACK_REQ__ === 'function' && window.__DBCV_WEBPACK_REQ__.m) {
      return window.__DBCV_WEBPACK_REQ__;
    }
    const queueKey = Object.keys(window).find((k) => {
      if (!k.includes('@flow-web/desktop') && !k.startsWith('webpackChunk')) return false;
      try {
        return typeof window[k]?.push === 'function';
      } catch {
        return false;
      }
    });
    if (!queueKey) return null;
    const queue = window[queueKey];
    try {
      const req = await Promise.race([
        new Promise((resolve) =>
          queue.push([['dbcv_rt_' + Math.random().toString(36).slice(2, 10)], {}, resolve])
        ),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500)),
      ]);
      if (typeof req === 'function' && req.m) {
        window.__DBCV_WEBPACK_REQ__ = req;
        return req;
      }
    } catch {}
    return null;
  }

  function estimateTokensFast(text) {
    const str = String(text || '');
    if (!str) return { chars: 0, tokens: 0 };
    const cjkMatches = str.match(/[\u3400-\u9FFF\uF900-\uFAFF]/g);
    const cjkCount = cjkMatches ? cjkMatches.length : 0;
    const withoutCjk = str.replace(/[\u3400-\u9FFF\uF900-\uFAFF]/g, ' ');
    const wordMatches = withoutCjk.match(/[A-Za-z0-9_]+/g) || [];
    let wordTokens = 0;
    let wordChars = 0;
    for (let i = 0; i < wordMatches.length; i++) {
      const len = wordMatches[i].length;
      wordChars += len;
      wordTokens += Math.max(1, Math.ceil(len / 4));
    }
    const nonSpaceChars = withoutCjk.replace(/\s+/g, '').length;
    const symbolCount = Math.max(0, nonSpaceChars - wordChars);
    const spaceCount = Math.max(0, withoutCjk.length - nonSpaceChars);
    const tokens = Math.max(
      1,
      Math.ceil(cjkCount * 0.68) +
        wordTokens +
        Math.ceil(symbolCount * 0.35) +
        Math.floor(spaceCount * 0.08)
    );
    return { chars: str.length, tokens };
  }

  function getIocStoreGetter(req) {
    if (typeof window.__DBCV_IOC_GET_STORE__ === 'function') {
      return window.__DBCV_IOC_GET_STORE__;
    }
    if (!req?.m) return null;
    const matches = Object.entries(req.m).filter(([, f]) => {
      try {
        return f.toString().includes('chat-ioc-manager: store');
      } catch {
        return false;
      }
    });
    if (matches.length !== 1) return null;
    const mgrMod = req(matches[0][0]);
    const getStoreFn = Object.values(mgrMod).find((fn) => {
      if (typeof fn !== 'function') return false;
      try {
        const s = fn.toString();
        return s.includes('chat-ioc-manager: store') && !s.trim().startsWith('async');
      } catch {
        return false;
      }
    });
    if (getStoreFn) window.__DBCV_IOC_GET_STORE__ = getStoreFn;
    return getStoreFn || null;
  }

  function getUseMessageStore(req) {
    if (typeof window.__DBCV_MSG_STORE__?.getState === 'function') {
      return window.__DBCV_MSG_STORE__;
    }
    if (!req?.m) return null;
    for (const [mid, f] of Object.entries(req.m)) {
      try {
        const s = f.toString();
        if (s.includes('useMessageStore') && s.includes('createStore')) {
          const mod = req(mid);
          for (const val of Object.values(mod)) {
            if (typeof val?.getState === 'function' && val.getState()?.messageMap) {
              window.__DBCV_MSG_STORE__ = val;
              return val;
            }
          }
        }
      } catch {}
    }
    return null;
  }

  function fnv1aHex(str) {
    const s = String(str || '');
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function parseSafeJson(val) {
    if (!val) return null;
    if (typeof val === 'object') return val;
    if (typeof val === 'string') {
      const t = val.trim();
      if ((t.startsWith('{') || t.startsWith('[')) && t.length < 200000) {
        try {
          return JSON.parse(t);
        } catch {}
      }
    }
    return null;
  }

  function formatLocalDateKey(ms) {
    const d = new Date(ms);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const HOOK_BUILTIN_MODEL_MAP = {
    '0': '豆包 · 快速',
    '3': '豆包 · 专家',
    '4': '豆包 2.1 Turbo',
    '5': '豆包 2.1 Pro',
    '9': '豆包 · 工作自动',
    'seed-lite-7b': '豆包 2.1 Lite',
  };
  const HOOK_BARE_TIERS = new Set(['专家', '快速', '极速', '自动', '标准', '深入研究', '深度思考']);

  function resolveHookModelKey(rawKey, catalog = null) {
    const k = String(rawKey || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    if (!k) return '';
    if (Array.isArray(catalog)) {
      const hit = catalog.find((c) => c && String(c.key) === k);
      if (hit) {
        const name = String(hit.selectedName || hit.name || '').trim();
        if (name) {
          if (HOOK_BARE_TIERS.has(name)) return HOOK_BUILTIN_MODEL_MAP[k] || `豆包 · ${name}`;
          return name.slice(0, 48);
        }
      }
    }
    if (HOOK_BUILTIN_MODEL_MAP[k]) return HOOK_BUILTIN_MODEL_MAP[k];
    if (HOOK_BARE_TIERS.has(k)) return `豆包 · ${k}`;
    const cleaned = k.replace(/^person[-_]/i, '').replace(/[-_]\d{6,8}$/, '');
    const providers = [
      [/^deepseek[-_]?v?(\d+(?:[-_.]\d+)?)(?:[-_](flash|pro|max|lite|turbo|r\d+))?/i, (m) => `DeepSeek V${m[1].replace(/[-_]/g, '.')}${m[2] ? ` ${m[2][0].toUpperCase()}${m[2].slice(1)}` : ''}`],
      [/^kimi[-_]?k?(\d+(?:[-_.]\d+)?)(?:[-_](flash|pro|max|lite|turbo))?/i, (m) => `Kimi K${m[1].replace(/[-_]/g, '.')}${m[2] ? ` ${m[2][0].toUpperCase()}${m[2].slice(1)}` : ''}`],
      [/^mimo[-_]?v?(\d+(?:[-_.]\d+)?)(?:[-_](flash|pro|max|lite|turbo))?/i, (m) => `MiMo V${m[1].replace(/[-_]/g, '.')}${m[2] ? ` ${m[2][0].toUpperCase()}${m[2].slice(1)}` : ''}`],
      [/^qwen[-_]?(\d+(?:[-_.]\d+)?)(?:[-_](max|plus|turbo|flash|coder))?/i, (m) => `Qwen ${m[1].replace(/[-_]/g, '.')}${m[2] ? ` ${m[2][0].toUpperCase()}${m[2].slice(1)}` : ''}`],
      [/^glm[-_]?(\d+(?:[-_.]\d+)?)(?:[-_](flash|pro|air|plus))?/i, (m) => `GLM ${m[1].replace(/[-_]/g, '.')}${m[2] ? ` ${m[2][0].toUpperCase()}${m[2].slice(1)}` : ''}`],
      [/^(claude|gpt|gemini)[-_\s]?([\w.-]+)/i, (m) => `${m[1].toUpperCase() === 'GPT' ? 'GPT' : m[1][0].toUpperCase() + m[1].slice(1).toLowerCase()} ${m[2]}`],
    ];
    for (const [re, fmt] of providers) {
      const m = cleaned.match(re);
      if (m) return fmt(m).trim().slice(0, 48);
    }
    if (!/^\d+$/.test(k) && /[\u4e00-\u9fff]|deepseek|kimi|qwen|glm|mimo|doubao|seed/i.test(k)) {
      return k.slice(0, 48);
    }
    return '';
  }

  function extractOfficialTurnExt(m, catalog = null) {
    const out = {
      officialCtx: null,
      officialModel: '',
      officialQuota: null,
      officialTtftSec: null,
      createTimeMs: null,
    };
    const rawCt = Number(m?.create_time || m?.update_time || 0);
    if (Number.isFinite(rawCt) && rawCt > 1e9) {
      out.createTimeMs = rawCt > 1e12 ? Math.round(rawCt) : Math.round(rawCt * 1000);
    }
    const ext = m?.ext;
    if (!ext || typeof ext !== 'object') return out;

    const cu = parseSafeJson(ext.context_window_usage);
    if (cu && typeof cu === 'object') {
      const numOrZero = (v) => {
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
      };
      const systemPrompt = numOrZero(cu.system_prompt);
      const messages = numOrZero(cu.messages);
      const skills = numOrZero(cu.skills);
      const tools = numOrZero(cu.tools);
      const totalUsed = systemPrompt + messages + skills + tools;
      const winRaw = Number(cu.total_window_size);
      const totalWindowSize = Number.isFinite(winRaw) && winRaw >= 4000 ? Math.round(winRaw) : null;
      if (totalUsed > 0) {
        out.officialCtx = {
          systemPrompt,
          messages,
          skills,
          tools,
          totalWindowSize,
          totalUsed,
        };
      }
    }

    const md = parseSafeJson(ext.commerce_model_data_v1);
    if (md && typeof md === 'object') {
      const rawName =
        (Array.isArray(md.model_names) && typeof md.model_names[0] === 'string' && md.model_names[0]) ||
        (Array.isArray(md.items) && typeof md.items[0]?.value === 'string' && md.items[0].value) ||
        '';
      if (rawName) {
        out.officialModel = rawName.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 48);
      }
    }
    if (!out.officialModel) {
      const fallbackRaw = ext.model_item_key || ext.bot_model_name || ext.model_name || m?.model_item_key || '';
      const resolved = resolveHookModelKey(fallbackRaw, catalog || passiveCache.catalog);
      if (resolved) out.officialModel = resolved;
    }

    const qu = parseSafeJson(ext.commerce_usage_data_v1);
    if (qu && typeof qu === 'object') {
      const sumLabel = String(qu.summary?.label || '').trim();
      const sumVal = String(qu.summary?.value ?? '').trim();
      const itemLabel = String(qu.items?.[0]?.label || '').trim();
      const itemVal = String(qu.items?.[0]?.value ?? '').trim();
      const compactFull = String(qu.compact_full_text || qu.compact_title || '').trim();
      if (sumLabel === '免费' || /免费|减免/.test(`${sumLabel} ${itemLabel} ${compactFull}`)) {
        out.officialQuota = { free: true, cost: 0, label: '免费' };
      } else {
        const rawCostStr = sumVal || itemVal;
        const parsedCost = rawCostStr ? Number(rawCostStr.replace(/,/g, '')) : NaN;
        if (Number.isFinite(parsedCost) && parsedCost > 0) {
          const rounded = Number(parsedCost.toFixed(2));
          out.officialQuota = { free: false, cost: rounded, label: `-${rounded} 额度` };
        }
      }
    }

    const tc = parseSafeJson(ext.tea_tags_time_cost);
    if (tc && typeof tc === 'object') {
      const fpMs = Number(tc.first_packet_cost_time);
      if (Number.isFinite(fpMs) && fpMs >= 50 && fpMs <= 30000) {
        out.officialTtftSec = Number((fpMs / 1000).toFixed(2));
      }
    }

    return out;
  }

  function extractMessageBlocksSummary(m) {
    const role = Number(m?.user_type) === 1 ? 'user' : 'assistant';
    let blocks = [];
    if (Array.isArray(m?.content_blocks_v2) && m.content_blocks_v2.length) {
      blocks = m.content_blocks_v2;
    } else if (Array.isArray(m?.content_block) && m.content_block.length) {
      blocks = m.content_block;
    } else if (Array.isArray(m?.content_blocks) && m.content_blocks.length) {
      blocks = m.content_blocks;
    } else if (typeof m?.content === 'string' && m.content.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(m.content);
        if (Array.isArray(parsed?.content_block)) blocks = parsed.content_block;
        else if (Array.isArray(parsed?.content_blocks_v2)) blocks = parsed.content_blocks_v2;
      } catch {}
    } else if (m?.content && typeof m.content === 'object') {
      if (Array.isArray(m.content.content_block)) blocks = m.content.content_block;
      else if (Array.isArray(m.content.content_blocks_v2)) blocks = m.content.content_blocks_v2;
    }

    const answerParts = [];
    const askParts = [];
    const thinkingParts = [];
    let toolChars = 0;
    let toolTokens = 0;
    let toolCount = 0;

    const addToolText = (str) => {
      if (!str) return;
      const s = String(str);
      if (!s) return;
      const est = estimateTokensFast(s);
      toolChars += est.chars;
      toolTokens += est.tokens;
    };

    for (let j = 0; j < blocks.length; j++) {
      const b = blocks[j];
      if (!b || typeof b !== 'object') continue;
      const bt = Number(b.block_type);
      const inFold = Boolean(b.parent_id || b.control_info?.collapse_block_id);

      if (bt === 10000) {
        const txt = String(b.content?.text_block?.text || '').trim();
        if (!txt) continue;
        if (role === 'user' || !inFold) answerParts.push(txt);
        else thinkingParts.push(txt);
      } else if (bt === 10040) {
        const txt = String(b.content?.thinking_block?.content || '').trim();
        if (txt) thinkingParts.push(txt);
      } else if (bt === 10019) {
        toolCount += 1;
        const fo = b.content?.file_operation_block || {};
        const opStr = String(fo.display_content?.operation || '');
        const resStr = String(fo.display_content?.result || '');
        const contentStr = String(fo.content || '');
        addToolText(fo.path);
        addToolText(fo.header?.summary);
        addToolText(opStr);
        addToolText(resStr);
        if (contentStr && contentStr !== resStr) addToolText(contentStr);
      } else if (bt === 10024) {
        toolCount += 1;
        const gt = b.content?.generic_tool_block || {};
        addToolText(gt.tool_name);
        addToolText(gt.title);
        addToolText(gt.summary);
        addToolText(gt.input);
        addToolText(gt.output);
      } else if (bt === 10025) {
        toolCount += 1;
        const sq = b.content?.search_query_result_block || {};
        addToolText(sq.summary);
        if (Array.isArray(sq.queries)) {
          for (let q = 0; q < sq.queries.length; q++) addToolText(sq.queries[q]);
        }
        if (Array.isArray(sq.results)) {
          for (let r = 0; r < sq.results.length; r++) {
            const tc = sq.results[r]?.text_card;
            if (!tc || typeof tc !== 'object') continue;
            addToolText(tc.title);
            addToolText(tc.summary);
            addToolText(tc.sitename);
          }
        }
      } else if (bt === 10006) {
        toolCount += 1;
        const lr = b.content?.link_reader_block || {};
        addToolText(lr.url);
        addToolText(lr.summary);
        addToolText(lr.description);
      } else if (bt === 10068) {
        toolCount += 1;
        const gui = b.content?.gui_tool_block || {};
        addToolText(gui.tool_name);
        addToolText(gui.header?.summary);
        toolTokens += 85;
      } else if (bt === 10083) {
        toolCount += 1;
        const cua = b.content?.cua_code_block || {};
        addToolText(cua.header?.name);
        addToolText(cua.header?.summary);
        addToolText(cua.content);
        if (cua.image?.uri || cua.image?.url) toolTokens += 120;
      } else if (bt === 10084) {
        const mediaArr = b.content?.rich_media_layout_block?.media;
        const cnt = Array.isArray(mediaArr) ? Math.max(1, mediaArr.length) : 1;
        toolTokens += cnt * 120;
      } else if (bt === 10052) {
        const atts = b.content?.attachment_block?.attachments;
        const cnt = Array.isArray(atts) ? Math.max(1, atts.length) : 1;
        toolTokens += cnt * 150;
        if (Array.isArray(atts)) {
          for (let a = 0; a < atts.length; a++) addToolText(atts[a]?.local_item?.name);
        }
      } else if (bt === 10063) {
        const lf = b.content?.local_file_block || {};
        addToolText(lf.name);
        toolTokens += 120;
      } else if (bt === 10082) {
        const ask = b.content?.interaction_ask_block || {};
        if (Array.isArray(ask.questions)) {
          for (let q = 0; q < ask.questions.length; q++) {
            const title = String(ask.questions[q]?.title || '').trim();
            if (title) askParts.push(title);
          }
        }
      } else if (bt === 2074) {
        const crs = b.content?.creation_block?.creations;
        const cnt = Array.isArray(crs) ? Math.max(1, crs.length) : 1;
        toolTokens += cnt * 180;
      }
    }

    if (!answerParts.length && askParts.length) {
      answerParts.push(...askParts);
    }

    if (!blocks.length && typeof m?.content === 'string') {
      const trimmed = m.content.trim();
      if (trimmed && !trimmed.startsWith('{')) answerParts.push(trimmed);
    }

    return {
      role,
      answerText: answerParts.join('\n\n').trim(),
      thinkingText: thinkingParts.join('\n\n').trim(),
      toolChars,
      toolTokens,
      toolCount,
    };
  }

  function isInactiveOrDiscardedMessage(m) {
    if (!m || typeof m !== 'object') return true;
    const status = Number(m.status);
    if (m.is_regen === true && (m.regen_active === false || status === 2)) return true;
    if (status === 3) return true;
    return false;
  }

  function readConversationFromStore(req) {
    const msgStore = getUseMessageStore(req);
    if (!msgStore?.getState) return null;
    const st = msgStore.getState();
    if (!st || typeof st !== 'object') return null;

    const getStoreFn = getIocStoreGetter(req);
    let coreSt = null;
    try {
      coreSt = getStoreFn?.('chatViewCoreStore')?.getState?.() || null;
    } catch {}

    const routeCid = (String(location.pathname || '').match(/\/chat\/([^/?#]+)/) || [])[1] || '';
    const hasDataFor = (id) =>
      Boolean(
        id &&
          ((st.messageMap?.[id] && Object.keys(st.messageMap[id]).length > 0) ||
            (st.localMessageMap?.[id] && Object.keys(st.localMessageMap[id]).length > 0))
      );

    let cid = '';
    if (hasDataFor(routeCid)) cid = routeCid;
    else if (hasDataFor(coreSt?.currentLocalConversationId)) cid = coreSt.currentLocalConversationId;
    else if (hasDataFor(coreSt?.currentChatViewConfig?.chatId)) cid = coreSt.currentChatViewConfig.chatId;
    else if (routeCid) cid = routeCid;
    if (!cid) return null;

    const mergedMap = {
      ...(st.localMessageMap?.[cid] || {}),
      ...(st.messageMap?.[cid] || {}),
    };
    const msgs = Object.values(mergedMap).sort(
      (a, b) =>
        Number(a?.index || 0) - Number(b?.index || 0) ||
        Number(a?.create_time || 0) - Number(b?.create_time || 0)
    );
    if (!msgs.length) return null;

    const catalog = readModelStateFromReq(req)?.catalog || passiveCache.catalog || [];
    const turns = [];
    for (let i = 0; i < msgs.length; i++) {
      const m = msgs[i];
      if (isInactiveOrDiscardedMessage(m)) continue;
      const summary = extractMessageBlocksSummary(m);
      const official = extractOfficialTurnExt(m, catalog);
      if (!summary.answerText && !summary.thinkingText && summary.toolTokens <= 0 && !official.officialCtx) {
        continue;
      }

      turns.push({
        role: summary.role,
        domId: String(m.message_id || m.local_message_id || '').slice(0, 48),
        isFinished: m.ext?.is_finish === '1' || Number(m.status) === 1,
        text: summary.answerText,
        thinkingText: summary.thinkingText,
        toolChars: summary.toolChars,
        toolTokens: summary.toolTokens,
        toolCount: summary.toolCount,
        officialCtx: official.officialCtx,
        officialModel: official.officialModel,
        officialQuota: official.officialQuota,
        officialTtftSec: official.officialTtftSec,
        createTimeMs: official.createTimeMs,
      });
    }

    return turns.length > 0 ? { route: `${location.pathname}${location.search}`, turns } : null;
  }

  function readStoreHistorySummary(req) {
    const msgStore = getUseMessageStore(req);
    if (!msgStore?.getState) return null;
    const st = msgStore.getState();
    if (!st || typeof st !== 'object') return null;

    const cids = new Set([
      ...Object.keys(st.messageMap || {}),
      ...Object.keys(st.localMessageMap || {}),
    ]);
    if (!cids.size) return null;

    const catalog = readModelStateFromReq(req)?.catalog || passiveCache.catalog || [];
    const daily = {};
    const convHashes = [];
    const nowMaxMs = Date.now() + 86400000;
    let totalAssistTurns = 0;

    for (const cid of cids) {
      if (!cid) continue;
      const mergedMap = {
        ...(st.localMessageMap?.[cid] || {}),
        ...(st.messageMap?.[cid] || {}),
      };
      const msgs = Object.values(mergedMap).sort(
        (a, b) =>
          Number(a?.index || 0) - Number(b?.index || 0) ||
          Number(a?.create_time || 0) - Number(b?.create_time || 0)
      );
      if (!msgs.length) continue;

      let convModelHint = '';
      for (let i = 0; i < msgs.length; i++) {
        const m = msgs[i];
        if (isInactiveOrDiscardedMessage(m)) continue;
        const pre = extractOfficialTurnExt(m, catalog);
        if (pre.officialModel) {
          convModelHint = pre.officialModel;
          break;
        }
      }

      let convHasValidTurn = false;
      for (let i = 0; i < msgs.length; i++) {
        const m = msgs[i];
        if (isInactiveOrDiscardedMessage(m) || Number(m.user_type) === 1) continue;
        const official = extractOfficialTurnExt(m, catalog);
        if (official.officialModel) convModelHint = official.officialModel;
        if (!official.createTimeMs || official.createTimeMs < 1.6e12 || official.createTimeMs > nowMaxMs) {
          continue;
        }
        const summary = extractMessageBlocksSummary(m);
        const ansEst = estimateTokensFast(summary.answerText);
        const thinkEst = estimateTokensFast(summary.thinkingText);
        const genTokens = ansEst.tokens + thinkEst.tokens + summary.toolCount * 24;
        const genChars = ansEst.chars + thinkEst.chars;
        if (genTokens <= 0 && !official.officialQuota) continue;

        convHasValidTurn = true;
        totalAssistTurns += 1;

        const dayKey = formatLocalDateKey(official.createTimeMs);
        const hourKey = String(new Date(official.createTimeMs).getHours());
        const modelName = official.officialModel || convModelHint || '豆包默认模型';
        const qCost = official.officialQuota && !official.officialQuota.free ? Number(official.officialQuota.cost || 0) : 0;

        const dEntry = daily[dayKey] || {
          turns: 0,
          tokens: 0,
          chars: 0,
          quotaCost: 0,
          ttftSum: 0,
          ttftCount: 0,
          hourly: {},
          hourlyTurns: {},
          models: {},
          isHistorical: true,
        };
        dEntry.turns += 1;
        dEntry.tokens += Math.max(1, genTokens);
        dEntry.chars += genChars;
        dEntry.quotaCost = Number((dEntry.quotaCost + qCost).toFixed(2));
        dEntry.hourly[hourKey] = (dEntry.hourly[hourKey] || 0) + Math.max(1, genTokens);
        dEntry.hourlyTurns[hourKey] = (dEntry.hourlyTurns[hourKey] || 0) + 1;
        if (official.officialTtftSec != null) {
          dEntry.ttftSum += official.officialTtftSec;
          dEntry.ttftCount += 1;
        }

        const mv = dEntry.models[modelName] || {
          turns: 0,
          tokens: 0,
          chars: 0,
          quotaCost: 0,
          tpsSum: 0,
          tpsCount: 0,
          ttftSum: 0,
          ttftCount: 0,
        };
        mv.turns += 1;
        mv.tokens += Math.max(1, genTokens);
        mv.chars += genChars;
        mv.quotaCost = Number((mv.quotaCost + qCost).toFixed(2));
        if (official.officialTtftSec != null) {
          mv.ttftSum += official.officialTtftSec;
          mv.ttftCount += 1;
        }
        dEntry.models[modelName] = mv;
        daily[dayKey] = dEntry;
      }

      if (convHasValidTurn) {
        convHashes.push(fnv1aHex(cid));
      }
    }

    return convHashes.length > 0 ? { convHashes, totalAssistTurns, daily } : null;
  }

  function readModelStateFromReq(req) {
    const getStoreFn = getIocStoreGetter(req);
    if (!getStoreFn) return null;
    const cis = getStoreFn('chatInputStore')?.getState?.();
    if (!cis || typeof cis !== 'object') return null;

    const catalog = parseCatalogFromV2Config(
      cis.modeSelectConfigsV2,
      cis.modeSelectConfigs?.menu_item_list
    );
    const modeId = String(cis.modeSelectValueV2 ?? cis.modeSelectValue ?? '');
    const modelKey = String(cis.modelSelectValueV2 ?? '');
    const effortLevel = Number(cis.reasoningEffortValueV2);

    let activeModel =
      catalog.find((m) => m.modeId === modeId && m.key === modelKey) ||
      catalog.find((m) => m.key === modelKey) ||
      null;

    if (activeModel) {
      let effortName = '';
      if (Number.isFinite(effortLevel)) {
        const matchedEffort = activeModel.efforts.find((e) => e.level === effortLevel);
        if (matchedEffort) {
          effortName = matchedEffort.name;
        } else {
          const fallbackMap = { 0: '自动', 3: '低', 4: '中', 5: '高', 6: '极高', 7: '最高' };
          effortName = fallbackMap[effortLevel] || '';
        }
      }
      activeModel = { ...activeModel, effortLevel: Number.isFinite(effortLevel) ? effortLevel : null, effortName };
    }

    return { activeModel, catalog };
  }

  async function readQuotaFromReq(req) {
    if (!req?.m) return null;
    const apiMatches = Object.entries(req.m).filter(([, f]) => {
      try {
        const s = f.toString();
        return s.includes('initApiService') && s.includes('"commerceSale"');
      } catch {
        return false;
      }
    });
    if (apiMatches.length !== 1) return null;
    const api = req(apiMatches[0][0]);
    const quotaSvc = Object.values(api).find((v) => {
      try {
        return typeof v?.AGWGetSubscriptionQuotaSummary === 'function';
      } catch {
        return false;
      }
    });
    if (!quotaSvc) return null;

    const qRes = await quotaSvc.AGWGetSubscriptionQuotaSummary({ product_line: 'membership' });
    if (!qRes || (qRes.code !== undefined && qRes.code !== 0) || !qRes.data || typeof qRes.data !== 'object') {
      return null;
    }

    const mktSvc = Object.values(api).find((v) => {
      try {
        return typeof v?.AGWListUserCards === 'function' && typeof v?.AGWGetCardBalance === 'function';
      } catch {
        return false;
      }
    });

    const readMkt = async (method, params) => {
      if (!mktSvc) return { status: 'unavailable' };
      try {
        const res = await mktSvc[method](params);
        if (!res || (res.code !== undefined && res.code !== 0)) return { status: 'failed' };
        if (
          !res.data ||
          typeof res.data !== 'object' ||
          Array.isArray(res.data) ||
          (method === 'AGWListUserCards' && !Array.isArray(res.data.cards))
        ) {
          return { status: 'invalid' };
        }
        return { status: 'ok', data: res.data };
      } catch {
        return { status: 'failed' };
      }
    };

    const [cards, balance] = await Promise.all([
      readMkt('AGWListUserCards', { status_in: [1, 2, 3, 4], with_limit_status: true }),
      readMkt('AGWGetCardBalance', {}),
    ]);

    return sanitizeUsageData(qRes.data, {
      queried_at: new Date().toISOString(),
      cards,
      balance,
    });
  }

  async function readRuntime(opts = {}) {
    const out = { activeModel: null, catalog: null, quota: null, conversation: null, runtimeAvailable: false };
    const req = await getWebpackRequire();
    if (req) {
      out.runtimeAvailable = true;
      try {
        const modelInfo = readModelStateFromReq(req);
        if (modelInfo) {
          out.activeModel = modelInfo.activeModel;
          out.catalog = modelInfo.catalog;
        }
      } catch {}

      if (opts.includeConversation) {
        try {
          out.conversation = readConversationFromStore(req);
        } catch {}
      }

      if (opts.includeQuota) {
        try {
          out.quota = await readQuotaFromReq(req);
        } catch {}
      }
    }

    if (!out.catalog && passiveCache.catalog) {
      out.catalog = passiveCache.catalog;
    }
    if (opts.includeQuota && !out.quota && passiveCache.summary) {
      out.quota = sanitizeUsageData(passiveCache.summary, {
        queried_at: new Date(passiveCache.updatedAt || Date.now()).toISOString(),
        ...(passiveCache.cards ? { cards: { status: 'ok', data: passiveCache.cards } } : {}),
        ...(passiveCache.balance ? { balance: { status: 'ok', data: passiveCache.balance } } : {}),
      });
    }
    return out;
  }

  // Register single clean RPC handler (tearing down any prior hook version's listener)
  if (typeof window.__DBCV_RPC_HANDLER__ === 'function') {
    try {
      window.removeEventListener(RPC_REQ_EVENT, window.__DBCV_RPC_HANDLER__);
    } catch {}
  }
  const rpcHandler = async (e) => {
    const detail = e?.detail || {};
    const { reqId, action, params } = detail;
    if (!reqId || !action) return;
    try {
      if (action === 'read-runtime') {
        const data = await readRuntime(params || {});
        emitEvent(RPC_RES_EVENT, { reqId, ok: true, data });
      } else if (action === 'read-conversation') {
        const req = await getWebpackRequire();
        const data = req ? readConversationFromStore(req) : null;
        emitEvent(RPC_RES_EVENT, { reqId, ok: true, data });
      } else if (action === 'read-store-history') {
        const req = await getWebpackRequire();
        const data = req ? readStoreHistorySummary(req) : null;
        emitEvent(RPC_RES_EVENT, { reqId, ok: true, data });
      } else {
        emitEvent(RPC_RES_EVENT, { reqId, ok: false, error: 'unsupported_action' });
      }
    } catch (err) {
      emitEvent(RPC_RES_EVENT, { reqId, ok: false, error: String(err?.message || err) });
    }
  };
  window.__DBCV_RPC_HANDLER__ = rpcHandler;
  window.addEventListener(RPC_REQ_EVENT, rpcHandler);

  // --- Structured Doubao SSE Frame Parser (supports text_block 10000 & thinking_block 10040 + async chunk_stream) ---
  function extractFallbackText(val, depth = 0) {
    if (depth > 4 || val == null) return { answer: '', thinking: '' };
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
          return extractFallbackText(JSON.parse(trimmed), depth + 1);
        } catch {}
      }
      return { answer: val, thinking: '' };
    }
    if (Array.isArray(val)) {
      let answer = '';
      let thinking = '';
      for (const item of val) {
        const sub = extractFallbackText(item, depth + 1);
        answer += sub.answer;
        thinking += sub.thinking;
      }
      return { answer, thinking };
    }
    if (typeof val === 'object') {
      if (val.user_type === 1) return { answer: '', thinking: '' };
      let answer = '';
      let thinking = '';
      if (typeof val.reasoning_content === 'string') thinking += val.reasoning_content;
      if (typeof val.event_data === 'string') {
        const sub = extractFallbackText(val.event_data, depth + 1);
        answer += sub.answer;
        thinking += sub.thinking;
        if (answer || thinking) return { answer, thinking };
      }
      if (Array.isArray(val.choices) && val.choices[0]) {
        const ch = val.choices[0];
        const d = ch.delta || ch.message || {};
        if (typeof d.reasoning_content === 'string') thinking += d.reasoning_content;
        if (typeof d.content === 'string') answer += d.content;
        else if (typeof ch.text === 'string') answer += ch.text;
        return { answer, thinking };
      }
      for (const k of ['delta', 'content_delta', 'text', 'content']) {
        if (typeof val[k] === 'string') {
          answer += val[k];
          break;
        }
      }
      if (!answer && !thinking && val.data && typeof val.data === 'object') {
        return extractFallbackText(val.data, depth + 1);
      }
      return { answer, thinking };
    }
    return { answer: '', thinking: '' };
  }

  const globalSnapshotLens = new Map();
  function getSnapshotLen(key, localMap) {
    return localMap.has(key) ? localMap.get(key) : (globalSnapshotLens.get(key) || 0);
  }
  function setSnapshotLen(msgId, key, val, localMap) {
    localMap.set(key, val);
    if (msgId && msgId !== 'm') {
      if (!globalSnapshotLens.has(key) && globalSnapshotLens.size >= 400) {
        const oldest = globalSnapshotLens.keys().next().value;
        if (oldest !== undefined) globalSnapshotLens.delete(oldest);
      }
      globalSnapshotLens.set(key, val);
    }
  }

  function createSseStreamTracker(streamId, reqStart, url) {
    const isAsyncPoll = /\/chat\/async\/chunk_stream/i.test(String(url || ''));
    let buffer = '';
    let currentEvent = '';
    let firstEmitted = false;
    let lastChunkKind = 'answer';
    let lastToolEmitMs = 0;
    let activeMsgId = '';
    const snapshotLens = new Map();
    const TOOL_BLOCK_TYPES = new Set([10019, 10024, 10025, 10006, 10068, 10083]);

    const rememberMsgId = (rawId) => {
      const s = String(rawId || '').trim();
      if (s && s !== 'm') activeMsgId = s.slice(0, 48);
    };

    const extractBlocksDelta = (msgId, blocks, isAppendPatch) => {
      let answerDelta = '';
      let thinkingDelta = '';
      let sawTool = false;
      if (!Array.isArray(blocks)) return { answerDelta, thinkingDelta, sawTool };
      for (const block of blocks) {
        if (!block || typeof block !== 'object') continue;
        const bt = Number(block.block_type);
        if (TOOL_BLOCK_TYPES.has(bt)) {
          sawTool = true;
          continue;
        }
        const bid = String(block.block_id || bt || '0');
        const key = `${msgId}:${bid}`;
        let txt = '';
        let kind = '';
        if (bt === 10000) {
          txt = String(block.content?.text_block?.text || '');
          const inFold = Boolean(block.parent_id || block.control_info?.collapse_block_id);
          kind = inFold ? 'thinking' : 'answer';
        } else if (bt === 10040) {
          txt = String(block.content?.thinking_block?.content || '');
          kind = 'thinking';
        } else {
          continue;
        }
        if (!txt) continue;
        lastChunkKind = kind;
        if (isAppendPatch) {
          const prev = getSnapshotLen(key, snapshotLens);
          setSnapshotLen(msgId, key, prev + txt.length, snapshotLens);
          if (kind === 'thinking') thinkingDelta += txt;
          else answerDelta += txt;
        } else {
          const prev = getSnapshotLen(key, snapshotLens);
          if (txt.length > prev) {
            const added = txt.slice(prev);
            setSnapshotLen(msgId, key, txt.length, snapshotLens);
            if (kind === 'thinking') thinkingDelta += added;
            else answerDelta += added;
          }
        }
      }
      return { answerDelta, thinkingDelta, sawTool };
    };

    const handleFrame = (eventName, payloadStr, now) => {
      if (!payloadStr || payloadStr === '[DONE]') return;
      let parsed = null;
      if (payloadStr.startsWith('{') || payloadStr.startsWith('[')) {
        try {
          parsed = JSON.parse(payloadStr);
        } catch {
          return;
        }
      }

      if (eventName === 'SSE_ACK') {
        return;
      }
      if (eventName === 'FETCH_STREAM') {
        emitSse({ type: 'handoff', streamId, ts: now, isAsyncPoll, msgId: activeMsgId });
        return;
      }
      if (eventName === 'SSE_REPLY_END') {
        if (Number(parsed?.end_type) === 3) {
          emitSse({ type: 'reply-end', streamId, ts: now, isAsyncPoll, msgId: activeMsgId });
        }
        return;
      }

      let answerDelta = '';
      let thinkingDelta = '';
      let sawTool = false;

      if (parsed && typeof parsed === 'object') {
        if (eventName === 'STREAM_MSG_NOTIFY') {
          if (parsed.meta?.user_type === 1) return;
          const mid = String(parsed.meta?.message_id || 'm');
          rememberMsgId(parsed.meta?.message_id);
          const blks = parsed.content?.content_blocks_v2 || parsed.content?.content_block;
          const d = extractBlocksDelta(mid, blks, false);
          answerDelta += d.answerDelta;
          thinkingDelta += d.thinkingDelta;
          if (d.sawTool) sawTool = true;
        } else if (eventName === 'FULL_MSG_NOTIFY') {
          if (parsed.message?.user_type === 1) return;
          const mid = String(parsed.message?.message_id || 'm');
          rememberMsgId(parsed.message?.message_id);
          const blks = parsed.message?.content_blocks_v2 || parsed.message?.content_block;
          const d = extractBlocksDelta(mid, blks, false);
          answerDelta += d.answerDelta;
          thinkingDelta += d.thinkingDelta;
          if (d.sawTool) sawTool = true;
        } else if (eventName === 'ASYNC_CHUNK_SNAPSHOT') {
          for (const snap of parsed.message_snapshots || []) {
            if (snap?.meta?.user_type === 1) continue;
            const mid = String(snap?.meta?.message_id || 'm');
            rememberMsgId(snap?.meta?.message_id);
            const blks = snap?.content?.content_blocks_v2 || snap?.content?.content_block;
            const d = extractBlocksDelta(mid, blks, false);
            answerDelta += d.answerDelta;
            thinkingDelta += d.thinkingDelta;
            if (d.sawTool) sawTool = true;
          }
        } else if (eventName === 'STREAM_CHUNK') {
          const mid = String(parsed.message_id || 'm');
          rememberMsgId(parsed.message_id);
          for (const op of parsed.patch_op || []) {
            const blocks = op?.patch_value?.content_blocks_v2 || op?.patch_value?.content_block;
            if (!Array.isArray(blocks)) continue;
            const isAppend = Number(op.patch_type) === 1;
            for (const b of blocks) {
              const blockAppend = isAppend && Number(b?.patch_type) === 1;
              const d = extractBlocksDelta(mid, [b], blockAppend);
              answerDelta += d.answerDelta;
              thinkingDelta += d.thinkingDelta;
              if (d.sawTool) sawTool = true;
            }
          }
        } else if (eventName === 'CHUNK_DELTA') {
          const txt = String(parsed.text ?? parsed.content ?? '');
          if (txt) {
            if (lastChunkKind === 'thinking') thinkingDelta += txt;
            else answerDelta += txt;
          }
        } else {
          const fb = extractFallbackText(parsed, 0);
          answerDelta += fb.answer;
          thinkingDelta += fb.thinking;
        }
      } else if (typeof payloadStr === 'string' && !eventName) {
        answerDelta += payloadStr;
      }

      if (!firstEmitted && (answerDelta.length > 0 || thinkingDelta.length > 0)) {
        firstEmitted = true;
        emitSse({ type: 'first-token', streamId, ts: now, reqStart, isAsyncPoll, msgId: activeMsgId });
      }
      if (thinkingDelta.length > 0) {
        emitSse({ type: 'delta', streamId, ts: now, text: thinkingDelta, kind: 'thinking', isAsyncPoll, msgId: activeMsgId });
      }
      if (answerDelta.length > 0) {
        emitSse({ type: 'delta', streamId, ts: now, text: answerDelta, kind: 'answer', isAsyncPoll, msgId: activeMsgId });
      }
      if (sawTool && answerDelta.length === 0 && thinkingDelta.length === 0 && now - lastToolEmitMs >= 250) {
        lastToolEmitMs = now;
        emitSse({ type: 'tool-activity', streamId, ts: now, reqStart, isAsyncPoll, msgId: activeMsgId });
      }
    };

    const feed = (chunk, now = performance.now()) => {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (line === '') {
          currentEvent = '';
          continue;
        }
        if (line.startsWith('event:')) {
          currentEvent = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          handleFrame(currentEvent, line.slice(5).trim(), now);
        }
      }
    };

    const flush = (now = performance.now()) => {
      const tail = buffer.trim();
      buffer = '';
      if (tail.startsWith('data:')) {
        handleFrame(currentEvent, tail.slice(5).trim(), now);
      }
    };

    return { feed, flush, url, isAsyncPoll, getMsgId: () => activeMsgId };
  }

  // 1. Preserve original fetch and wrap cleanly without double-wrapping
  if (typeof window.fetch === 'function') {
    if (!window.__DBCV_ORIG_FETCH__) {
      window.__DBCV_ORIG_FETCH__ = window.fetch;
    }
    const origFetch = window.__DBCV_ORIG_FETCH__;

    window.fetch = async function wrappedFetch(input, init) {
      let url = '';
      let method = 'GET';
      try {
        url = typeof input === 'string' ? input : (input && input.url) || '';
        method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      } catch {}

      const reqStart = performance.now();
      const isChatPost = method === 'POST' && CHAT_URL_RE.test(url);
      const isMetaEndpoint = isMetaUrl(url);

      const res = await origFetch.apply(this, arguments);

      try {
        if (isMetaEndpoint && res && res.ok && typeof res.clone === 'function') {
          const ct = String(res.headers?.get('content-type') || '').toLowerCase();
          if (ct.includes('json')) {
            res
              .clone()
              .json()
              .then((parsed) => handlePassiveJson(url, parsed))
              .catch(() => {});
          }
        }

        if (!isChatPost || !res.body || typeof res.clone !== 'function') return res;
        const contentType = String((res.headers && res.headers.get('content-type')) || '').toLowerCase();
        const isStream = contentType.includes('text/event-stream') || contentType.includes('stream');
        if (isStream) {
          const clone = res.clone();
          const streamId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          const tracker = createSseStreamTracker(streamId, reqStart, url);
          emitSse({ type: 'start', streamId, ts: reqStart, url, isAsyncPoll: tracker.isAsyncPoll });

          (async () => {
            const reader = clone.body.getReader();
            const decoder = new TextDecoder('utf-8');
            try {
              while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value, { stream: true });
                tracker.feed(chunk, performance.now());
              }
              tracker.flush(performance.now());
            } catch (err) {
              emitSse({
                type: 'error',
                streamId,
                ts: performance.now(),
                isAsyncPoll: tracker.isAsyncPoll,
                msgId: tracker.getMsgId(),
                message: String(err?.message || err),
              });
            } finally {
              emitSse({
                type: 'end',
                streamId,
                ts: performance.now(),
                reqStart,
                isAsyncPoll: tracker.isAsyncPoll,
                msgId: tracker.getMsgId(),
              });
            }
          })();
        }
      } catch {}

      return res;
    };
  }

  // 2. Preserve original XMLHttpRequest open/send and hook chat SSE + passive meta endpoints
  if (typeof XMLHttpRequest === 'function' && XMLHttpRequest.prototype) {
    const proto = XMLHttpRequest.prototype;
    if (!window.__DBCV_ORIG_XHR_OPEN__) {
      window.__DBCV_ORIG_XHR_OPEN__ = proto.open;
    }
    if (!window.__DBCV_ORIG_XHR_SEND__) {
      window.__DBCV_ORIG_XHR_SEND__ = proto.send;
    }
    const origOpen = window.__DBCV_ORIG_XHR_OPEN__;
    const origSend = window.__DBCV_ORIG_XHR_SEND__;

    proto.open = function wrappedXhrOpen(method, url) {
      try {
        this.__dbcvMethod = String(method || 'GET').toUpperCase();
        this.__dbcvUrl = String(url || '');
      } catch {}
      return origOpen.apply(this, arguments);
    };

    proto.send = function wrappedXhrSend() {
      const url = String(this.__dbcvUrl || '');
      const method = String(this.__dbcvMethod || 'GET').toUpperCase();

      if (isMetaUrl(url)) {
        this.addEventListener('load', () => {
          try {
            if (this.status !== 200) return;
            if (this.responseType && this.responseType !== '' && this.responseType !== 'text' && this.responseType !== 'json') return;
            const parsed =
              this.responseType === 'json'
                ? this.response
                : typeof this.responseText === 'string' && this.responseText.trim().startsWith('{')
                  ? JSON.parse(this.responseText)
                  : null;
            if (parsed) handlePassiveJson(url, parsed);
          } catch {}
        });
      }

      if (method === 'POST' && CHAT_URL_RE.test(url)) {
        const reqStart = performance.now();
        const streamId = `xhr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const tracker = createSseStreamTracker(streamId, reqStart, url);
        let isSseConfirmed = false;
        let startEmitted = false;
        let endEmitted = false;
        let processedLen = 0;

        const processDelta = () => {
          try {
            if (this.readyState < 2) return;
            if (!isSseConfirmed) {
              const ct = String(this.getResponseHeader('content-type') || '').toLowerCase();
              if (!ct.includes('text/event-stream')) return;
              isSseConfirmed = true;
            }
            if (!startEmitted) {
              startEmitted = true;
              emitSse({ type: 'start', streamId, ts: reqStart, url, isAsyncPoll: tracker.isAsyncPoll });
            }
            if (this.readyState < 3) return;
            if (this.responseType && this.responseType !== '' && this.responseType !== 'text') return;
            const rawText = typeof this.responseText === 'string' ? this.responseText : '';
            if (rawText.length <= processedLen) return;
            const deltaRaw = rawText.slice(processedLen);
            processedLen = rawText.length;
            tracker.feed(deltaRaw, performance.now());
          } catch {}
        };

        const finalize = () => {
          processDelta();
          if (isSseConfirmed && startEmitted && !endEmitted) {
            endEmitted = true;
            tracker.flush(performance.now());
            emitSse({
              type: 'end',
              streamId,
              ts: performance.now(),
              reqStart,
              isAsyncPoll: tracker.isAsyncPoll,
              msgId: tracker.getMsgId(),
            });
          }
        };

        this.addEventListener('progress', processDelta);
        this.addEventListener('readystatechange', () => {
          processDelta();
          if (this.readyState === 4) finalize();
        });
        this.addEventListener('error', finalize);
        this.addEventListener('abort', finalize);
      }

      return origSend.apply(this, arguments);
    };
  }
})();
