(() => {
  const HOOK_VERSION = 4;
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

  function readModelStateFromReq(req) {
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
    const out = { activeModel: null, catalog: null, quota: null, runtimeAvailable: false };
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

  function createSseStreamTracker(streamId, reqStart, url) {
    let buffer = '';
    let currentEvent = '';
    let firstEmitted = false;
    let lastChunkKind = 'answer';
    const snapshotLens = new Map();

    const extractBlocksDelta = (msgId, blocks, isAppendPatch) => {
      let answerDelta = '';
      let thinkingDelta = '';
      if (!Array.isArray(blocks)) return { answerDelta, thinkingDelta };
      for (const block of blocks) {
        if (!block || typeof block !== 'object') continue;
        const bt = Number(block.block_type);
        const bid = String(block.block_id || bt || '0');
        const key = `${msgId}:${bid}`;
        let txt = '';
        let kind = '';
        if (bt === 10000) {
          txt = String(block.content?.text_block?.text || '');
          kind = 'answer';
        } else if (bt === 10040) {
          txt = String(block.content?.thinking_block?.content || '');
          kind = 'thinking';
        } else {
          continue;
        }
        if (!txt) continue;
        lastChunkKind = kind;
        if (isAppendPatch) {
          const prev = snapshotLens.get(key) || 0;
          snapshotLens.set(key, prev + txt.length);
          if (kind === 'thinking') thinkingDelta += txt;
          else answerDelta += txt;
        } else {
          const prev = snapshotLens.get(key) || 0;
          if (txt.length > prev) {
            const added = txt.slice(prev);
            snapshotLens.set(key, txt.length);
            if (kind === 'thinking') thinkingDelta += added;
            else answerDelta += added;
          }
        }
      }
      return { answerDelta, thinkingDelta };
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
        emitSse({ type: 'handoff', streamId, ts: now });
        return;
      }
      if (eventName === 'SSE_REPLY_END') {
        if (Number(parsed?.end_type) === 3) {
          emitSse({ type: 'reply-end', streamId, ts: now });
        }
        return;
      }

      let answerDelta = '';
      let thinkingDelta = '';

      if (parsed && typeof parsed === 'object') {
        if (eventName === 'STREAM_MSG_NOTIFY') {
          if (parsed.meta?.user_type === 1) return;
          const mid = String(parsed.meta?.message_id || 'm');
          const d = extractBlocksDelta(mid, parsed.content?.content_block, false);
          answerDelta += d.answerDelta;
          thinkingDelta += d.thinkingDelta;
        } else if (eventName === 'FULL_MSG_NOTIFY') {
          if (parsed.message?.user_type === 1) return;
          const mid = String(parsed.message?.message_id || 'm');
          const d = extractBlocksDelta(mid, parsed.message?.content_block, false);
          answerDelta += d.answerDelta;
          thinkingDelta += d.thinkingDelta;
        } else if (eventName === 'ASYNC_CHUNK_SNAPSHOT') {
          for (const snap of parsed.message_snapshots || []) {
            if (snap?.meta?.user_type === 1) continue;
            const mid = String(snap?.meta?.message_id || 'm');
            const d = extractBlocksDelta(mid, snap?.content?.content_block, false);
            answerDelta += d.answerDelta;
            thinkingDelta += d.thinkingDelta;
          }
        } else if (eventName === 'STREAM_CHUNK') {
          const mid = String(parsed.message_id || 'm');
          for (const op of parsed.patch_op || []) {
            const blocks = op?.patch_value?.content_block;
            if (!Array.isArray(blocks)) continue;
            const isAppend = Number(op.patch_type) === 1;
            for (const b of blocks) {
              const blockAppend = isAppend && Number(b?.patch_type) === 1;
              const d = extractBlocksDelta(mid, [b], blockAppend);
              answerDelta += d.answerDelta;
              thinkingDelta += d.thinkingDelta;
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
        emitSse({ type: 'first-token', streamId, ts: now, reqStart });
      }
      if (thinkingDelta.length > 0) {
        emitSse({ type: 'delta', streamId, ts: now, text: thinkingDelta, kind: 'thinking' });
      }
      if (answerDelta.length > 0) {
        emitSse({ type: 'delta', streamId, ts: now, text: answerDelta, kind: 'answer' });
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

    return { feed, flush, url };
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
          emitSse({ type: 'start', streamId, ts: reqStart, url });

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
                message: String(err?.message || err),
              });
            } finally {
              emitSse({ type: 'end', streamId, ts: performance.now(), reqStart });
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
              emitSse({ type: 'start', streamId, ts: reqStart, url });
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
            emitSse({ type: 'end', streamId, ts: performance.now(), reqStart });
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
