((rootGlobal) => {
  const VERSION = '2.2.0';
  const GITHUB_REPO = 'z1251175960-cyber/doubao-context-viewer';
  const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`;
  const GITHUB_API_LATEST = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
  const UPDATE_CACHE_KEY = 'dbcv_update_cache_v1';

  const DEFAULT_SETTINGS = {
    dockMode: 'toolbar',
    dockModeUserSet: false,
    idleSpeedMode: 'autohide',
    speedUnit: 'tok',
    contextBudget: 'auto',
    contextBudgetUserSet: false,
    quotaDisplayMode: 'left',
    heatmapPalette: 'emerald',
    usageScope: 'merged',
    autoCheckUpdate: true,
    theme: 'auto',
    exportUserLabel: '我',
    exportAssistantLabel: '豆包',
    exportFontPt: 11,
    exportBrandHeader: true,
    exportIncludeThinking: false,
    exportScope: 'all',
    topbarPos: null,
  };

  const GITHUB_MARK_SVG =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" style="flex:none;display:block" aria-hidden="true">' +
    '<path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.07.78 2.15 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/>' +
    '</svg>';

  function compareSemver(a, b) {
    const parse = (v) =>
      String(v || '0.0.0')
        .trim()
        .replace(/^v/i, '')
        .split('-')[0]
        .split('.')
        .map((x) => {
          const n = Number(x);
          return Number.isFinite(n) && n >= 0 ? n : 0;
        });
    const pa = parse(a);
    const pb = parse(b);
    const len = Math.max(3, pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const da = pa[i] || 0;
      const db = pb[i] || 0;
      if (da > db) return 1;
      if (da < db) return -1;
    }
    return 0;
  }

  const DOUBAO_COLOR_SVG =
    '<svg viewBox="0 0 24 24" width="16" height="16" style="flex:none;display:block" aria-hidden="true">' +
    '<path d="M5.31 15.756c.172-3.75 1.883-5.999 2.549-6.739-3.26 2.058-5.425 5.658-6.358 8.308v1.12C1.501 21.513 4.226 24 7.59 24a6.59 6.59 0 002.2-.375c.353-.12.7-.248 1.039-.378.913-.899 1.65-1.91 2.243-2.992-4.877 2.431-7.974.072-7.763-4.5l.002.001z" fill="#1E37FC"/>' +
    '<path d="M22.57 10.283c-1.212-.901-4.109-2.404-7.397-2.8.295 3.792.093 8.766-2.1 12.773a12.782 12.782 0 01-2.244 2.992c3.764-1.448 6.746-3.457 8.596-5.219 2.82-2.683 3.353-5.178 3.361-6.66a2.737 2.737 0 00-.216-1.084v-.002z" fill="#37E1BE"/>' +
    '<path d="M14.303 1.867C12.955.7 11.248 0 9.39 0 7.532 0 5.883.677 4.545 1.807 2.791 3.29 1.627 5.557 1.5 8.125v9.201c.932-2.65 3.097-6.25 6.357-8.307.5-.318 1.025-.595 1.569-.829 1.883-.801 3.878-.932 5.746-.706-.222-2.83-.718-5.002-.87-5.617h.001z" fill="#A569FF"/>' +
    '<path d="M17.305 4.961a199.47 199.47 0 01-1.08-1.094c-.202-.213-.398-.419-.586-.622l-1.333-1.378c.151.615.648 2.786.869 5.617 3.288.395 6.185 1.898 7.396 2.8-1.306-1.275-3.475-3.487-5.266-5.323z" fill="#1E37FC"/>' +
    '</svg>';

  const WAFFLE_PART_ORDER = ['system', 'user', 'assistant', 'thinking', 'media'];
  const WAFFLE_PART_LABELS = {
    system: '系统·技能',
    user: '用户提问',
    assistant: '助手回复',
    thinking: '思考推理',
    media: '工具·代码·附件',
  };
  const WAFFLE_PART_NOTES = {
    system: '豆包内置系统提示词与挂载技能指令',
    user: '你发出的提问与指令',
    assistant: '模型输出的正文回答',
    thinking: '深度思考 / 思维链与执行步骤',
    media: '工具/文件上下文、检索结果、代码块与附件',
  };

  function fnv1aHex(str) {
    const s = String(str || '');
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  function estimateTokens(text) {
    const str = String(text || '');
    if (!str) return { chars: 0, tokens: 0 };
    const cjkMatches = str.match(/[\u3400-\u9FFF\uF900-\uFAFF]/g);
    const cjkCount = cjkMatches ? cjkMatches.length : 0;
    const withoutCjk = str.replace(/[\u3400-\u9FFF\uF900-\uFAFF]/g, ' ');
    const wordMatches = withoutCjk.match(/[A-Za-z0-9_]+/g) || [];
    let wordTokens = 0;
    let wordChars = 0;
    for (const w of wordMatches) {
      wordChars += w.length;
      wordTokens += Math.max(1, Math.ceil(w.length / 4));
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

  function formatCompact(n) {
    const v = Number(n || 0);
    if (!Number.isFinite(v)) return '0';
    if (v >= 1000000) return `${(v / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
    if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return String(Math.round(v));
  }

  function formatNumberComma(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '0';
    return Math.round(v).toLocaleString('en-US');
  }

  function formatDateKey(dateInput = new Date()) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanMessageText(el) {
    if (!el) return '';
    const clone = typeof el.cloneNode === 'function' ? el.cloneNode(true) : el;
    try {
      if (typeof clone.querySelectorAll === 'function') {
        clone
          .querySelectorAll(
            '[data-testid="message_action_bar"], [data-testid*="action_bar"], [data-testid="preamble-elapsed-timer"], button, [role="tooltip"], svg, style, script, noscript'
          )
          .forEach((n) => n.remove());
      }
    } catch {}
    const txt = (clone.innerText || clone.textContent || '')
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return txt;
  }

  // --- Magpie Quota Sanitizer & Calculator (Pure, Exported & Tested) ---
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

  function parseQuotaAmount(v) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) return v;
    if (typeof v === 'string') {
      const cleaned = v.trim().replace(/,/g, '');
      if (!cleaned) return undefined;
      const n = Number(cleaned);
      if (Number.isFinite(n) && n >= 0) return n;
    }
    return undefined;
  }

  function formatResetCountdown(targetMs, nowMs = Date.now(), isExpiry = false) {
    if (!Number.isFinite(targetMs) || targetMs <= 0) return { inText: '', clockText: '' };
    const diffMs = targetMs - nowMs;
    const verb = isExpiry ? '到期' : '重置';
    const d = new Date(targetMs);
    const nowD = new Date(nowMs);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const sameDay =
      d.getFullYear() === nowD.getFullYear() &&
      d.getMonth() === nowD.getMonth() &&
      d.getDate() === nowD.getDate();
    const clockText = sameDay
      ? `今日 ${hh}:${mm}`
      : `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${hh}:${mm}`;

    if (diffMs <= 0) {
      return { inText: `已${verb}`, clockText };
    }
    const totalMin = Math.ceil(diffMs / 60000);
    if (totalMin < 60) {
      return { inText: `${totalMin}分钟后${verb}`, clockText };
    }
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hours < 24) {
      return { inText: mins > 0 ? `${hours}小时${mins}分后${verb}` : `${hours}小时后${verb}`, clockText };
    }
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    return { inText: remH > 0 ? `${days}天${remH}小时后${verb}` : `${days}天后${verb}`, clockText };
  }

  function computeQuotaView(rawInput, opts = {}) {
    if (!rawInput || typeof rawInput !== 'object') return null;
    const data = sanitizeUsageData(rawInput);
    const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
    const sections = [
      ['window_limit_section', '个人套餐'],
      ['enterprise_window_limit_section', '企业套餐'],
      ['quota_package_section', '创作额度包'],
      ['incentive_quota_section', '活动额度'],
    ];
    const periods = { 1: '5小时', 2: '近7天', 3: '总额', 4: '月度' };
    const spans = { 1: 18000, 2: 604800 };

    const member = data.member_info;
    const hasActiveWindow = (key) =>
      data[key]?.window_limit_groups?.some((g) =>
        (g.window_limits || []).some((it) => [1, 2, 4].includes(it.window_type))
      );

    let primaryKey;
    if (
      member?.hasEnterpriseSubscription === true &&
      !data.enterprise_window_limit_section?.usage_exhausted &&
      hasActiveWindow('enterprise_window_limit_section')
    ) {
      primaryKey = 'enterprise_window_limit_section';
    } else if (
      member?.hasActiveSubscription === true &&
      !data.window_limit_section?.usage_exhausted &&
      hasActiveWindow('window_limit_section')
    ) {
      primaryKey = 'window_limit_section';
    } else if (member?.hasEnterpriseSubscription === true) {
      primaryKey = 'enterprise_window_limit_section';
    } else if (member?.hasActiveSubscription === true || !member) {
      primaryKey = 'window_limit_section';
    }

    const toIso = (ms) =>
      typeof ms === 'number' && Number.isFinite(ms) && ms > 0 && ms <= 8640000000000000
        ? new Date(ms).toISOString()
        : null;

    const windows = [];
    for (const [secKey, secLabel] of sections) {
      const sec = data[secKey];
      if (!sec) continue;
      const exhausted = sec.usage_exhausted === true;
      for (const group of sec.window_limit_groups || []) {
        const gName =
          group.feature_group_name ||
          (group.feature_group === 'general' ? '通用' : group.feature_group) ||
          '额度';
        for (const item of group.window_limits || []) {
          const unlimited = item.window_type === 1 && item.exemption?.active === true;
          const usedAmt = parseQuotaAmount(item.used_amount);
          const totalAmt = parseQuotaAmount(item.total_amount);
          const hasAmounts = usedAmt !== undefined && totalAmt !== undefined && totalAmt > 0;
          const reportedPct =
            typeof item.used_percent === 'number' && Number.isFinite(item.used_percent) && item.used_percent >= 0
              ? item.used_percent
              : undefined;
          const measuredPct =
            reportedPct !== undefined
              ? reportedPct
              : hasAmounts
                ? (usedAmt / totalAmt) * 100
                : undefined;
          const usedPct = unlimited
            ? 0
            : exhausted
              ? Math.max(100, Math.round(measuredPct ?? 100))
              : Math.min(100, Math.max(0, Math.round(measuredPct ?? 0)));
          const leftPct = Math.max(0, 100 - usedPct);
          const leftAmt = hasAmounts ? Math.max(0, totalAmt - usedAmt) : undefined;

          const periodLabel = periods[item.window_type] || `窗口${item.window_type ?? ''}`;
          const resetMs = unlimited ? item.exemption?.end_time : item.end_time;
          const resetsAtIso = toIso(resetMs);
          const isExpiry = secKey === 'incentive_quota_section' || secKey === 'quota_package_section' || item.window_type === 3;
          const countdown = resetsAtIso ? formatResetCountdown(resetMs, nowMs, isExpiry) : { inText: '', clockText: '' };

          // Magpie Pace calculation: compares usedPct against linear time elapsed in window span
          let pacePct = null;
          let paceText = '';
          const spanSec = spans[item.window_type];
          const startMs =
            typeof item.start_time === 'number' && item.start_time > 0
              ? item.start_time
              : spanSec && resetsAtIso
                ? resetMs - spanSec * 1000
                : 0;
          const totalSpanMs = startMs > 0 && resetsAtIso ? resetMs - startMs : 0;
          if (!unlimited && resetsAtIso && measuredPct !== undefined && totalSpanMs > 0 && nowMs >= startMs && nowMs <= resetMs) {
            const elapsedPct = ((nowMs - startMs) / totalSpanMs) * 100;
            pacePct = Math.round(usedPct - elapsedPct);
            if (Math.abs(pacePct) >= 3) {
              paceText = pacePct > 0 ? `偏快 +${pacePct}%` : `宽裕 ${pacePct}%`;
            } else {
              paceText = '节奏均衡';
            }
          }

          let dailyAllowance = null;
          let dailyAllowanceText = '';
          if (isExpiry && !unlimited && !exhausted && hasAmounts && leftAmt > 0 && resetsAtIso && resetMs > nowMs) {
            const remDays = Math.max(1, (resetMs - nowMs) / 86400000);
            const rawPerDay = leftAmt / remDays;
            dailyAllowance = rawPerDay >= 10 ? Math.round(rawPerDay) : Math.max(0.1, Number(rawPerDay.toFixed(1)));
            dailyAllowanceText = `日均可用 ${formatNumberComma(dailyAllowance)}/天`;
          }

          let displayUsed = '未上报';
          let displayLeft = '未上报';
          if (unlimited) {
            displayUsed = '暂无限制';
            displayLeft = '暂无限制';
          } else if (hasAmounts) {
            displayUsed = `${formatNumberComma(usedAmt)} / ${formatNumberComma(totalAmt)}`;
            displayLeft = `${formatNumberComma(leftAmt)} / ${formatNumberComma(totalAmt)}`;
          } else if (item.less_than_one_percent === true) {
            displayUsed = '<1%';
            displayLeft = '>99%';
          } else if (measuredPct !== undefined) {
            displayUsed = `${usedPct}%`;
            displayLeft = `${leftPct}%`;
          }

          const isPrimary = secKey === primaryKey && group.feature_group === 'general';
          const shortTitle =
            secKey === 'incentive_quota_section'
              ? gName
              : `${secLabel} · ${periodLabel}`;

          windows.push({
            id: `${secKey}:${group.feature_group || 'g'}:${item.window_type ?? 0}`,
            sectionKey: secKey,
            sectionLabel: secLabel,
            groupName: gName,
            periodLabel,
            title: shortTitle,
            fullTitle: `${secLabel} · ${gName} · ${periodLabel}`,
            isPrimary,
            aside: !isPrimary,
            unlimited,
            exhausted,
            usedPct,
            leftPct,
            usedAmount: usedAmt,
            totalAmount: totalAmt,
            leftAmount: leftAmt,
            hasAmounts,
            displayUsed,
            displayLeft,
            resetsAtIso,
            resetInText: countdown.inText,
            resetClockText: countdown.clockText,
            pacePct,
            paceText,
            dailyAllowance,
            dailyAllowanceText,
          });
        }
      }
    }

    // Determine which pool is currently being consumed first (e.g., incentive reward pool with remaining > 0)
    const activeIncentive = windows.find(
      (w) =>
        (w.sectionKey === 'incentive_quota_section' || w.sectionKey === 'quota_package_section') &&
        !w.exhausted &&
        !w.unlimited &&
        w.leftPct > 0 &&
        (w.usedPct > 0 || windows.every((other) => other === w || other.usedPct === 0))
    );
    const primaryWin = windows.find((w) => w.isPrimary) || windows[0] || null;

    for (const w of windows) {
      if (activeIncentive && w === activeIncentive) {
        w.priorityTag = '当前优先扣减';
      } else if (w.isPrimary) {
        w.priorityTag = '主套餐';
      } else if (w.sectionKey === 'incentive_quota_section') {
        w.priorityTag = '赠送额度';
      } else if (w.sectionKey === 'quota_package_section') {
        w.priorityTag = '额度包';
      } else {
        w.priorityTag = '';
      }
    }

    // Order so the actively consuming pool appears first if present
    if (activeIncentive && windows[0] !== activeIncentive) {
      const idx = windows.indexOf(activeIncentive);
      if (idx > 0) {
        windows.splice(idx, 1);
        windows.unshift(activeIncentive);
      }
    }

    const capsuleWindow = activeIncentive || primaryWin || windows[0] || null;

    // Reset cards summary
    const rc = data.reset_cards;
    const listData = rc?.cards?.status === 'ok' ? rc.cards.data : null;
    const balData = rc?.balance?.status === 'ok' ? rc.balance.data : null;
    const cardsArr = listData?.cards || [];
    const availCards = cardsArr.filter(
      (c) => c.status === 1 && ['quota_reset_card', 'pc_quota_reset_card'].includes(c.card_key)
    );
    const hidden = listData?.hide_entry === true || balData?.hide_entry === true;
    const availableCount = hidden
      ? 0
      : typeof balData?.available_count === 'number'
        ? balData.available_count
        : listData
          ? availCards.length
          : null;
    const usedHistoryCount =
      typeof listData?.usedCardsCount === 'number'
        ? listData.usedCardsCount
        : cardsArr.filter((c) => c.status === 3).length;
    const expiredHistoryCount =
      typeof listData?.expiredCardsCount === 'number'
        ? listData.expiredCardsCount
        : cardsArr.filter((c) => c.status === 4).length;
    const earliestExpireIso = !hidden && availableCount > 0 ? toIso(balData?.earliest_expire_time) : null;

    const sub =
      primaryKey === 'enterprise_window_limit_section'
        ? data.enterprise_subscription
        : data.current_subscription;

    return {
      planName: sub?.display?.short_name || '',
      productName: sub?.display?.product_name || '',
      planUntilIso: toIso(sub?.end_time),
      windows,
      primaryWindow: primaryWin,
      capsuleWindow,
      resets: {
        availableCount,
        usedHistoryCount,
        expiredHistoryCount,
        earliestExpireIso,
        hideEntry: hidden,
        statusOk: rc?.cards?.status === 'ok' || rc?.balance?.status === 'ok',
      },
      queriedAt: rc?.queried_at || new Date(nowMs).toISOString(),
    };
  }

  // Magpie's largest-remainder 200-cell waffle grid allocator
  function allocateWaffleCells(partsMap, budgetTokens, totalCells = 200) {
    const budget = Math.max(1, Number(budgetTokens || 128000));
    const entries = WAFFLE_PART_ORDER.map((kind) => ({
      kind,
      tokens: Math.max(0, Number(partsMap?.[kind] || 0)),
    })).filter((p) => p.tokens > 0);
    const totalUsed = entries.reduce((s, p) => s + p.tokens, 0);
    if (totalUsed <= 0) {
      return new Array(totalCells).fill(null);
    }
    const scale = Math.max(budget, totalUsed, 1);
    const rawUsedCells = Math.round((totalUsed / scale) * totalCells);
    const usedCells = Math.min(totalCells, Math.max(entries.length, rawUsedCells));

    const wants = entries.map((p) => (p.tokens / totalUsed) * usedCells);
    const got = wants.map((w) => Math.max(1, Math.floor(w)));
    let left = usedCells - got.reduce((s, n) => s + n, 0);
    const order = wants
      .map((w, i) => [w - Math.floor(w), i])
      .sort((a, b) => b[0] - a[0]);
    for (let j = 0; left > 0 && order.length; j = (j + 1) % order.length, left--) {
      got[order[j][1]] += 1;
    }
    for (let j = got.length - 1; left < 0 && j >= 0; j--) {
      while (left < 0 && got[j] > 1) {
        got[j] -= 1;
        left += 1;
      }
    }

    const cells = [];
    entries.forEach((p, idx) => {
      for (let c = 0; c < got[idx]; c++) cells.push(p.kind);
    });
    while (cells.length < totalCells) cells.push(null);
    return cells.slice(0, totalCells);
  }

  // Magpie's median positive turn-step headroom estimator
  function computeHeadroomTurns(turnSeries, freeTokens) {
    if (!Array.isArray(turnSeries) || turnSeries.length < 2) return null;
    const free = Math.max(0, Number(freeTokens || 0));
    const steps = [];
    for (let i = 1; i < turnSeries.length; i++) {
      const prev = Number(turnSeries[i - 1]?.tokens || 0);
      const cur = Number(turnSeries[i]?.tokens || 0);
      const d = cur - prev;
      if (d > 0 && cur >= prev * 0.6) steps.push(d);
    }
    if (!steps.length) return null;
    steps.sort((a, b) => a - b);
    const medianStep = steps[steps.length >> 1];
    return medianStep > 0 ? Math.floor(free / medianStep) : null;
  }

  function buildMarkdownExport(turns, meta = {}) {
    const title = meta.title || '豆包对话记录';
    const userLabel = meta.userLabel || '我';
    const assistantLabel = meta.assistantLabel || '豆包';
    const exportedAt = meta.exportedAt || new Date().toLocaleString('zh-CN');
    const includeBrand = meta.brandHeader !== false;

    const lines = [];
    lines.push(`# ${title}`);
    lines.push('');
    lines.push(`- 导出时间：${exportedAt}`);
    if (meta.modelName) {
      lines.push(`- 当前模型：${meta.modelName}`);
    }
    lines.push(`- 消息条数：${turns.length} 条`);
    if (meta.totalTokens != null) {
      lines.push(`- 估算上下文：${formatCompact(meta.totalTokens)} tokens (${meta.totalChars || 0} 字符)`);
    }
    if (includeBrand) {
      lines.push(`- 生成工具：Doubao Context Viewer v${VERSION}`);
    }
    lines.push('');
    lines.push('---');
    lines.push('');

    const includeThinking = meta.includeThinking === true;
    turns.forEach((turn, idx) => {
      const roleTitle = turn.role === 'user' ? userLabel : assistantLabel;
      lines.push(`### ${idx + 1}. ${roleTitle}`);
      lines.push('');
      if (includeThinking && (turn.thinkingText || turn.toolCount > 0)) {
        const stepNote = turn.toolCount > 0 ? ` (${turn.toolCount} 步工具/文件上下文)` : '';
        lines.push(`<details><summary>深度思考与工具执行${stepNote}</summary>`);
        lines.push('');
        lines.push(String(turn.thinkingText || '（本轮包含折叠工具/文件上下文调用）').trim());
        lines.push('');
        lines.push('</details>');
        lines.push('');
      }
      lines.push(String(turn.text || '').trim());
      lines.push('');
    });

    if (includeBrand) {
      lines.push('---');
      lines.push(`*Exported by Doubao Context Viewer v${VERSION}*`);
    }
    return lines.join('\n');
  }

  function buildHtmlExport(turns, meta = {}) {
    const title = meta.title || '豆包对话记录';
    const userLabel = meta.userLabel || '我';
    const assistantLabel = meta.assistantLabel || '豆包';
    const exportedAt = meta.exportedAt || new Date().toLocaleString('zh-CN');
    const fontPt = Number(meta.fontPt || 11);
    const includeBrand = meta.brandHeader !== false;
    const includeThinking = meta.includeThinking === true;

    const turnsHtml = turns
      .map((turn, idx) => {
        const isUser = turn.role === 'user';
        const roleName = isUser ? userLabel : assistantLabel;
        const body = escapeHtml(String(turn.text || '').trim()).replace(/\n/g, '<br/>');
        let thinkBlockHtml = '';
        if (includeThinking && (turn.thinkingText || turn.toolCount > 0)) {
          const stepNote = turn.toolCount > 0 ? ` (${turn.toolCount} 步工具/文件上下文)` : '';
          const thinkBody = escapeHtml(
            String(turn.thinkingText || '（本轮包含折叠工具/文件上下文调用）').trim()
          ).replace(/\n/g, '<br/>');
          thinkBlockHtml = `<details class="think-box"><summary>深度思考与工具执行${escapeHtml(stepNote)}</summary><div class="think-body">${thinkBody}</div></details>`;
        }
        return `
        <article class="turn ${isUser ? 'user' : 'assistant'}">
          <div class="turn-head">
            <span class="badge">${idx + 1}. ${escapeHtml(roleName)}</span>
            <span class="meta">${turn.chars || String(turn.text || '').length} 字 · ~${formatCompact(turn.tokens || estimateTokens(turn.text).tokens)} tok</span>
          </div>
          ${thinkBlockHtml}
          <div class="turn-body">${body}</div>
        </article>`;
      })
      .join('\n');

    const modelSegment = meta.modelName ? ` · 模型：${escapeHtml(meta.modelName)}` : '';

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { margin: 18mm 16mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", system-ui, sans-serif;
      font-size: ${fontPt}pt;
      line-height: 1.65;
      color: #1c1c21;
      background: #ffffff;
      max-width: 820px;
      margin: 0 auto;
      padding: 28px 20px;
    }
    .doc-header {
      border-bottom: 1.5px solid #e3e3e8;
      padding-bottom: 14px;
      margin-bottom: 22px;
    }
    .brand {
      display: inline-block;
      font-size: 9pt;
      font-weight: 600;
      color: #4f46e5;
      background: #eeedfd;
      padding: 2px 8px;
      border-radius: 999px;
      margin-bottom: 8px;
    }
    h1 { font-size: 18pt; margin: 0 0 8px 0; }
    .sub { font-size: 9.5pt; color: #63636b; }
    .turn {
      margin-bottom: 14px;
      padding: 12px 15px;
      border-radius: 10px;
      border: 1px solid #e3e3e8;
      break-inside: avoid;
    }
    .turn.user { background: #f9f9fb; border-left: 3.5px solid #4f46e5; }
    .turn.assistant { background: #ffffff; border-left: 3.5px solid #189a58; }
    .turn-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
      font-size: 9.5pt;
    }
    .badge { font-weight: 600; color: #1c1c21; }
    .meta { color: #85858d; font-size: 8.5pt; font-variant-numeric: tabular-nums; }
    .turn-body { white-space: normal; word-break: break-word; }
    .think-box { margin: 0 0 8px 0; padding: 7px 10px; border-radius: 7px; background: #f3f3f8; border: 1px solid #e3e3ec; font-size: 9pt; color: #4b4b55; }
    .think-box summary { cursor: pointer; font-weight: 600; color: #4f46e5; }
    .think-body { margin-top: 6px; white-space: normal; word-break: break-word; }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #e3e3e8;
      text-align: center;
      font-size: 9pt;
      color: #85858d;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <header class="doc-header">
    ${includeBrand ? '<div class="brand">Doubao Context Viewer · 对话归档</div>' : ''}
    <h1>${escapeHtml(title)}</h1>
    <div class="sub">导出时间：${escapeHtml(exportedAt)}${modelSegment} · 共 ${turns.length} 条消息 · 约 ${formatCompact(meta.totalTokens || 0)} tokens</div>
  </header>
  <main>${turnsHtml}</main>
  ${includeBrand ? `<footer class="footer">Generated by Doubao Context Viewer v${VERSION}</footer>` : ''}
</body>
</html>`;
  }

  function extractFencedCodeBlocks(text) {
    const str = String(text || '');
    if (!str || !str.includes('```')) return [];
    const matches = str.match(/```[\w+#.-]*[ \t]*\r?\n[\s\S]*?```/g) || [];
    return matches.map((b) => b.trim()).filter(Boolean);
  }

  function filterTurnsForExport(turns, scope = 'all') {
    const list = Array.isArray(turns) ? turns : [];
    const normScope = ['all', 'assistant', 'code'].includes(scope) ? scope : 'all';
    const filtered = [];
    let codeBlockCount = 0;

    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (!t || typeof t !== 'object') continue;
      const blocks = extractFencedCodeBlocks(t.text);
      if (normScope === 'assistant') {
        if (t.role !== 'assistant') continue;
        codeBlockCount += blocks.length;
        filtered.push(t);
      } else if (normScope === 'code') {
        if (!blocks.length) continue;
        codeBlockCount += blocks.length;
        const joined = blocks.join('\n\n');
        const est = estimateTokens(joined);
        filtered.push({
          ...t,
          text: joined,
          chars: est.chars,
          tokens: est.tokens,
        });
      } else {
        codeBlockCount += blocks.length;
        filtered.push(t);
      }
    }

    let totalTokens = 0;
    let totalChars = 0;
    for (let i = 0; i < filtered.length; i++) {
      const t = filtered[i];
      const textStr = String(t.text || '');
      totalChars += Number(t.chars || textStr.length);
      totalTokens += Number(t.tokens || estimateTokens(textStr).tokens);
    }

    return {
      scope: normScope,
      turns: filtered,
      totalTokens,
      totalChars,
      codeBlockCount,
    };
  }

  function buildJsonConversationExport(turns, meta = {}) {
    const list = Array.isArray(turns) ? turns : [];
    const userLabel = meta.userLabel || '我';
    const assistantLabel = meta.assistantLabel || '豆包';
    const includeBrand = meta.brandHeader !== false;
    const includeThinking = meta.includeThinking === true;

    let sumTokens = 0;
    let sumChars = 0;
    const messages = list.map((turn, idx) => {
      const isUser = turn?.role === 'user';
      const text = String(turn?.text || '').trim();
      const est = estimateTokens(text);
      const tokens = Number(turn?.tokens || est.tokens);
      const chars = Number(turn?.chars || text.length);
      sumTokens += tokens;
      sumChars += chars;
      const entry = {
        index: idx + 1,
        role: isUser ? 'user' : 'assistant',
        author: isUser ? userLabel : assistantLabel,
        text,
        tokens,
        chars,
      };
      if (includeThinking && (turn?.thinkingText || Number(turn?.toolCount || 0) > 0)) {
        entry.thinkingText = String(turn?.thinkingText || '').trim();
      }
      if (Number(turn?.toolCount || 0) > 0) {
        entry.toolCount = Number(turn.toolCount);
      }
      if (turn?.officialModel) {
        entry.model = String(turn.officialModel);
      }
      if (turn?.officialQuota?.label) {
        entry.quota = String(turn.officialQuota.label);
      }
      return entry;
    });

    const payload = {
      schema: 'doubao-context-viewer.conversation.v1',
      exportedAt: meta.exportedAt || new Date().toISOString(),
      ...(includeBrand ? { generator: `Doubao Context Viewer v${VERSION}` } : {}),
      title: meta.title || '豆包对话记录',
      scope: meta.scope || 'all',
      modelName: meta.modelName || '',
      messageCount: messages.length,
      totalTokens: meta.totalTokens != null ? Number(meta.totalTokens) : sumTokens,
      totalChars: meta.totalChars != null ? Number(meta.totalChars) : sumChars,
      messages,
    };
    return JSON.stringify(payload, null, 2);
  }

  // --- v1.7.0 Pure Analytics, Model Resolution, Cost & SVG Geometry Helpers ---
  const BUILTIN_MODEL_KEY_MAP = {
    '0': '豆包 · 快速',
    '3': '豆包 · 专家',
    '4': '豆包 2.1 Turbo',
    '5': '豆包 2.1 Pro',
    '9': '豆包 · 工作自动',
    'seed-lite-7b': '豆包 2.1 Lite',
  };

  const BARE_DOUBAO_TIER_SET = new Set(['专家', '快速', '极速', '自动', '标准', '深入研究', '深度思考']);

  function normalizeDoubaoModelDisplay(name) {
    const clean = String(name || '').trim();
    if (!clean) return '豆包默认模型';
    if (BARE_DOUBAO_TIER_SET.has(clean)) return `豆包 · ${clean}`;
    return clean;
  }

  function resolveDoubaoModelName(rawKey, catalog = null) {
    if (rawKey === null || rawKey === undefined || rawKey === '') return '豆包默认模型';
    const keyStr = String(rawKey).trim();
    if (!keyStr) return '豆包默认模型';

    if (Array.isArray(catalog)) {
      const hit = catalog.find((item) => item && String(item.key) === keyStr && item.name);
      if (hit) return normalizeDoubaoModelDisplay(hit.name);
    }

    if (BUILTIN_MODEL_KEY_MAP[keyStr]) return BUILTIN_MODEL_KEY_MAP[keyStr];

    // Strip leading "person-" and trailing 6-digit release date stamp (e.g. -261017)
    if (/^person-/i.test(keyStr) || /[a-z]/i.test(keyStr)) {
      let slug = keyStr
        .replace(/^person-/i, '')
        .replace(/[-_]\d{6,8}$/, '')
        .trim();
      if (!slug) return `未知模型 (${keyStr.slice(0, 24)})`;

      // Merge dotted version numbers: v4-1 -> V4.1, k3-1 -> K3.1, 5-4 -> 5.4, 2-6 -> 2.6
      slug = slug
        .replace(/\b([vk])(\d+)-(\d+)\b/gi, (_, p, a, b) => `${p.toUpperCase()}${a}.${b}`)
        .replace(/\b(\d+)-(\d+)\b/g, '$1.$2')
        .replace(/\bqwen(\d+(?:\.\d+)?)\b/gi, 'Qwen $1')
        .replace(/\bglm(\d+(?:\.\d+)?)\b/gi, 'GLM $1');

      const tokenMap = {
        deepseek: 'DeepSeek',
        kimi: 'Kimi',
        qwen: 'Qwen',
        glm: 'GLM',
        mimo: 'MiMo',
        claude: 'Claude',
        gpt: 'GPT',
        gemini: 'Gemini',
        doubao: '豆包',
        seed: 'Seed',
        flash: 'Flash',
        pro: 'Pro',
        max: 'Max',
        turbo: 'Turbo',
        lite: 'Lite',
        mini: 'Mini',
        ultra: 'Ultra',
        plus: 'Plus',
        r1: 'R1',
      };

      const formatted = slug
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((tok) => {
          const low = tok.toLowerCase();
          if (tokenMap[low]) return tokenMap[low];
          if (/^[vk]\d/i.test(tok)) return tok.toUpperCase();
          if (/^\d/.test(tok)) return tok;
          return tok.charAt(0).toUpperCase() + tok.slice(1);
        })
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      return formatted ? normalizeDoubaoModelDisplay(formatted) : `未知模型 (${keyStr.slice(0, 24)})`;
    }

    return `未知模型 (${keyStr.slice(0, 24)})`;
  }

  function estimateApiReferenceCny(modelName, tokens) {
    const tok = Math.max(0, Number(tokens || 0));
    const low = String(modelName || '').toLowerCase();
    let ratePer1M = 3.5;

    if (low.includes('qwen') && low.includes('max')) {
      ratePer1M = 12.0;
    } else if (low.includes('kimi') && (low.includes('pro') || low.includes('k3') || low.includes('k2'))) {
      ratePer1M = 12.0;
    } else if (low.includes('glm') && !low.includes('flash') && (low.includes('5') || low.includes('4') || low.includes('pro'))) {
      ratePer1M = 8.0;
    } else if (low.includes('deepseek') && (low.includes('r1') || low.includes('pro'))) {
      ratePer1M = 6.0;
    } else if (low.includes('deepseek')) {
      ratePer1M = 2.5;
    } else if (low.includes('mimo')) {
      ratePer1M = 2.0;
    } else if (low.includes('专家') || low.includes('2.1 pro') || low.includes('工作')) {
      ratePer1M = 4.5;
    } else if (low.includes('turbo')) {
      ratePer1M = 2.2;
    } else if (low.includes('lite') || low.includes('快速') || low.includes('flash')) {
      ratePer1M = 1.2;
    }

    return {
      cny: (tok / 1000000) * ratePer1M,
      ratePer1M,
    };
  }

  function formatCny(amount) {
    const v = Number(amount || 0);
    if (!Number.isFinite(v) || v <= 0) return '¥0.00';
    if (v < 0.01) return '¥<0.01';
    if (v < 10) return `¥${v.toFixed(2)}`;
    if (v < 100) return `¥${v.toFixed(1)}`;
    return `¥${Math.round(v).toLocaleString('en-US')}`;
  }

  // Monotone cubic Hermite (Fritsch-Carlson) SVG Bezier path generator — guarantees zero overshoot below baseline
  function buildSmoothWavePaths(values, width = 640, height = 156, pad = { l: 38, r: 14, t: 16, b: 22 }) {
    const vals = Array.isArray(values) && values.length > 0 ? values.map((v) => Math.max(0, Number(v || 0))) : [0];
    const plotW = Math.max(10, width - pad.l - pad.r);
    const plotH = Math.max(10, height - pad.t - pad.b);
    const baselineY = pad.t + plotH;
    const rawMax = Math.max(...vals, 0);
    const maxVal = rawMax > 0 ? rawMax * 1.12 : 100;
    const n = vals.length;

    const points = vals.map((val, i) => {
      const x = n === 1 ? pad.l + plotW / 2 : pad.l + (i / (n - 1)) * plotW;
      const ratio = rawMax > 0 ? val / maxVal : 0;
      const y = baselineY - ratio * plotH;
      return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), val };
    });

    if (n === 1) {
      const p = points[0];
      const linePath = `M${pad.l.toFixed(2)},${p.y.toFixed(2)} L${(pad.l + plotW).toFixed(2)},${p.y.toFixed(2)}`;
      const areaPath = `${linePath} L${(pad.l + plotW).toFixed(2)},${baselineY.toFixed(2)} L${pad.l.toFixed(2)},${baselineY.toFixed(2)} Z`;
      return { linePath, areaPath, points, maxVal: rawMax || 100, baselineY };
    }

    // Secant slopes d[k] and Fritsch-Carlson monotone tangents m[k]
    const d = [];
    const h = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = Math.max(0.0001, points[i + 1].x - points[i].x);
      h.push(dx);
      d.push((points[i + 1].y - points[i].y) / dx);
    }

    const m = new Array(n).fill(0);
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) {
        m[i] = 0;
      } else {
        const w1 = 2 * h[i] + h[i - 1];
        const w2 = h[i] + 2 * h[i - 1];
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }

    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) {
        m[i] = 0;
        m[i + 1] = 0;
      } else {
        const alpha = m[i] / d[i];
        const beta = m[i + 1] / d[i];
        const s = alpha * alpha + beta * beta;
        if (s > 9) {
          const tau = 3 / Math.sqrt(s);
          m[i] = tau * alpha * d[i];
          m[i + 1] = tau * beta * d[i];
        }
      }
    }

    const clampY = (y) => Math.max(pad.t, Math.min(baselineY, y));
    let linePath = `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
    for (let i = 0; i < n - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const dx = h[i] / 3;
      const cp1x = p0.x + dx;
      const cp1y = clampY(p0.y + m[i] * dx);
      const cp2x = p1.x - dx;
      const cp2y = clampY(p1.y - m[i + 1] * dx);
      linePath += ` C${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p1.x.toFixed(2)},${p1.y.toFixed(2)}`;
    }
    const areaPath = `${linePath} L${points[n - 1].x.toFixed(2)},${baselineY.toFixed(2)} L${points[0].x.toFixed(2)},${baselineY.toFixed(2)} Z`;

    return { linePath, areaPath, points, maxVal: rawMax || 100, baselineY };
  }

  function computeDonutSegments(items, radius = 42) {
    const clean = (Array.isArray(items) ? items : [])
      .map((it) => ({
        name: String(it?.name || ''),
        value: Math.max(0, Number(it?.value || 0)),
        color: String(it?.color || 'var(--c1)'),
      }))
      .filter((it) => it.value > 0);
    const total = clean.reduce((sum, it) => sum + it.value, 0);
    const circumference = Number((2 * Math.PI * radius).toFixed(3));
    if (total <= 0 || clean.length === 0) {
      return { total: 0, circumference, segments: [] };
    }

    const gap = clean.length > 1 ? Math.min(2.6, circumference * 0.012) : 0;
    let accum = 0;
    const rawPcts = clean.map((it) => (it.value / total) * 100);
    const floorPcts = rawPcts.map((p) => Math.floor(p));
    let rem = 100 - floorPcts.reduce((s, p) => s + p, 0);
    const order = rawPcts
      .map((p, idx) => [p - Math.floor(p), idx])
      .sort((a, b) => b[0] - a[0]);
    for (let i = 0; rem > 0 && order.length; i = (i + 1) % order.length, rem--) {
      floorPcts[order[i][1]] += 1;
    }

    const segments = clean.map((it, idx) => {
      const share = it.value / total;
      const arcLen = Math.max(1.5, share * circumference - gap);
      const dashOffset = Number((-accum).toFixed(3));
      accum += share * circumference;
      return {
        name: it.name,
        value: it.value,
        pct: floorPcts[idx],
        color: it.color,
        dashArray: `${arcLen.toFixed(3)} ${(circumference - arcLen).toFixed(3)}`,
        dashOffset,
      };
    });

    return { total, circumference, segments };
  }

  // Official context_window_usage calibrator: guarantees system + user + assistant + thinking + media === totalTokens
  function calibrateOfficialContext(estUpToOfficial = {}, officialCtx = null, trailingEst = {}) {
    if (!officialCtx || typeof officialCtx !== 'object') return null;
    const sysTok = Math.max(0, Math.round(Number(officialCtx.systemPrompt || 0) + Number(officialCtx.skills || 0)));
    const officialMsgTok = Math.max(0, Math.round(Number(officialCtx.messages || 0)));
    const officialToolsTok = Math.max(0, Math.round(Number(officialCtx.tools || 0)));
    const baseTotal = sysTok + officialMsgTok + officialToolsTok;
    if (baseTotal <= 0) return null;

    const rawUser = Math.max(0, Number(estUpToOfficial.user || 0));
    const rawAssist = Math.max(0, Number(estUpToOfficial.assistant || 0));
    const rawThink = Math.max(0, Number(estUpToOfficial.thinking || 0));
    const rawCode = Math.max(0, Number(estUpToOfficial.code || 0));

    const buckets = [
      { k: 'user', v: rawUser },
      { k: 'assistant', v: rawAssist },
      { k: 'thinking', v: rawThink },
      { k: 'code', v: rawCode },
    ];
    const estMsgSum = rawUser + rawAssist + rawThink + rawCode;
    const scaled = { user: 0, assistant: 0, thinking: 0, code: 0 };

    if (officialMsgTok > 0) {
      if (estMsgSum > 0) {
        let assigned = 0;
        let maxKey = 'assistant';
        let maxRaw = -1;
        for (const b of buckets) {
          if (b.v > maxRaw) {
            maxRaw = b.v;
            maxKey = b.k;
          }
          const sVal = Math.floor((b.v / estMsgSum) * officialMsgTok);
          scaled[b.k] = sVal;
          assigned += sVal;
        }
        const rem = officialMsgTok - assigned;
        if (rem !== 0) scaled[maxKey] = Math.max(0, scaled[maxKey] + rem);
      } else {
        scaled.assistant = officialMsgTok;
      }
    }

    const trailUser = Math.max(0, Math.round(Number(trailingEst.user || 0)));
    const trailAssist = Math.max(0, Math.round(Number(trailingEst.assistant || 0)));
    const trailThink = Math.max(0, Math.round(Number(trailingEst.thinking || 0)));
    const trailMedia = Math.max(0, Math.round(Number(trailingEst.media || 0)));

    const parts = {
      system: sysTok,
      user: scaled.user + trailUser,
      assistant: scaled.assistant + trailAssist,
      thinking: scaled.thinking + trailThink,
      media: officialToolsTok + scaled.code + trailMedia,
    };
    const totalTokens = parts.system + parts.user + parts.assistant + parts.thinking + parts.media;
    const winRaw = Number(officialCtx.totalWindowSize);
    const officialWindowSize = Number.isFinite(winRaw) && winRaw >= 4000 ? Math.round(winRaw) : null;

    return {
      totalTokens,
      parts,
      officialWindowSize,
      officialTotalUsed: baseTotal,
    };
  }

  function detectContextCompactions(series) {
    if (!Array.isArray(series) || series.length < 2) return [];
    const compactions = [];
    for (let i = 1; i < series.length; i++) {
      const prev = Number(series[i - 1]?.tokens || 0);
      const cur = Number(series[i]?.tokens || 0);
      if (prev > 0 && cur > 0 && cur < prev * 0.72 && prev - cur >= 15000) {
        compactions.push({
          idx: series[i]?.idx ?? i,
          seriesIdx: i,
          beforeTokens: prev,
          afterTokens: cur,
          savedTokens: prev - cur,
        });
      }
    }
    return compactions;
  }

  function repairLedgerAnomalies(rawLedger, storeHistoryDaily = null) {
    const src = rawLedger && typeof rawLedger === 'object' ? rawLedger : {};
    const prevRev = Number(src.repairRev || 0);

    // 1. Scrub outlier TTFT/TPS and collapse rapid <25s phantom polling duplicates in recent[]
    const rawRecent = Array.isArray(src.recent) ? src.recent.filter((r) => r && Number.isFinite(Number(r.ts))) : [];
    const chrono = [...rawRecent].sort((a, b) => Number(a.ts) - Number(b.ts));
    const cleanedRecent = [];
    const collapsedSubTurnsByDay = {};
    for (const item of chrono) {
      const r = { ...item };
      const ttftN = Number(r.ttft);
      if (!Number.isFinite(ttftN) || ttftN < 0.05 || ttftN > 30) r.ttft = null;
      const tpsN = Number(r.tps);
      if (
        !Number.isFinite(tpsN) ||
        tpsN <= 0 ||
        tpsN > 2000 ||
        (tpsN >= 179.9 && Number(r.tokens || 0) < 40) ||
        (prevRev < 4 && (tpsN === 180 || tpsN === 150))
      ) {
        r.tps = null;
      }

      const prev = cleanedRecent[cleanedRecent.length - 1];
      if (prev) {
        const sameModel = String(prev.model || '') === String(r.model || '');
        const dt = Math.abs(Number(r.ts) - Number(prev.ts));
        const sameHash = Boolean(r.h && prev.h && r.h === prev.h);
        const charDiff = Math.abs(Number(r.chars || 0) - Number(prev.chars || 0));
        const isPhantomBurst =
          sameHash ||
          (sameModel &&
            dt < 25000 &&
            (prev.tps == null || r.tps == null || charDiff <= 24));
        const isTinySubTurn =
          !isPhantomBurst &&
          prevRev < 4 &&
          sameModel &&
          dt < 180000 &&
          Number(prev.tokens || 0) <= 30 &&
          Number(r.tokens || 0) <= 30;
        if (isPhantomBurst || isTinySubTurn) {
          if (isTinySubTurn) {
            const dk = formatDateKey(new Date(Number(r.ts)));
            const mn = normalizeDoubaoModelDisplay(r.model || '豆包');
            const cb = collapsedSubTurnsByDay[dk] || { total: 0, models: {} };
            cb.total += 1;
            cb.models[mn] = (cb.models[mn] || 0) + 1;
            collapsedSubTurnsByDay[dk] = cb;
            prev.tokens = Number(prev.tokens || 0) + Number(r.tokens || 0);
            prev.chars = Number(prev.chars || 0) + Number(r.chars || 0);
          } else {
            prev.tokens = Math.max(Number(prev.tokens || 0), Number(r.tokens || 0));
            prev.chars = Math.max(Number(prev.chars || 0), Number(r.chars || 0));
          }
          prev.tps = r.tps != null ? r.tps : prev.tps;
          prev.ttft = prev.ttft != null ? prev.ttft : r.ttft;
          prev.ts = Number(r.ts);
          if (r.h && !prev.h) prev.h = r.h;
          if (r.quotaCost != null && prev.quotaCost == null) prev.quotaCost = r.quotaCost;
          continue;
        }
      }
      cleanedRecent.push(r);
    }
    const finalRecent = cleanedRecent.reverse().slice(0, 60);

    const maxValidRecentTps = Math.max(
      0,
      ...finalRecent.map((r) => Number(r.tps || 0)).filter((v) => v > 0 && v < 179.5)
    );

    // Group cleaned recent speed stats by day for accurate day-level restoration
    const recentSpeedByDay = {};
    for (const r of finalRecent) {
      const dk = formatDateKey(new Date(Number(r.ts)));
      const bucket = recentSpeedByDay[dk] || {
        tpsSum: 0,
        tpsCount: 0,
        peakTps: 0,
        ttftSum: 0,
        ttftCount: 0,
        models: {},
      };
      const mn = normalizeDoubaoModelDisplay(r.model || '豆包');
      const mb = bucket.models[mn] || { tpsSum: 0, tpsCount: 0, ttftSum: 0, ttftCount: 0 };
      if (r.tps != null && r.tps > 0 && r.tps < 179.5) {
        bucket.tpsSum += r.tps;
        bucket.tpsCount += 1;
        bucket.peakTps = Math.max(bucket.peakTps, r.tps);
        mb.tpsSum += r.tps;
        mb.tpsCount += 1;
      }
      if (r.ttft != null && r.ttft >= 0.05 && r.ttft <= 30) {
        bucket.ttftSum += r.ttft;
        bucket.ttftCount += 1;
        mb.ttftSum += r.ttft;
        mb.ttftCount += 1;
      }
      bucket.models[mn] = mb;
      recentSpeedByDay[dk] = bucket;
    }

    // 2. Clean daily{} anomalies and reconcile phantom-inflated days against storeHistoryDaily ground truth
    const cleanedDaily = {};
    for (const [dk, rawSt] of Object.entries(src.daily || {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dk) || !rawSt || typeof rawSt !== 'object') continue;
      const st = {
        ...rawSt,
        hourly: { ...(rawSt.hourly || {}) },
        hourlyTurns: { ...(rawSt.hourlyTurns || {}) },
        models: {},
      };
      for (const [mn, mv] of Object.entries(rawSt.models || {})) {
        if (mv && typeof mv === 'object') st.models[mn] = { ...mv };
      }

      const recDay = recentSpeedByDay[dk] || null;
      const storeDay = storeHistoryDaily && storeHistoryDaily[dk] ? storeHistoryDaily[dk] : null;
      const storeTurns = Number(storeDay?.turns || 0);
      const curTurns = Number(st.turns || 0);
      const isPhantomInflated =
        prevRev < 3 &&
        storeDay &&
        storeTurns > 0 &&
        (curTurns > Math.max(storeTurns * 1.6, storeTurns + 10) || (prevRev === 2 && curTurns < storeTurns));

      if (isPhantomInflated) {
        st.turns = storeTurns;
        st.tokens = Math.max(Number(storeDay.tokens || 0), 0);
        st.chars = Math.max(Number(storeDay.chars || 0), 0);
        st.hourly = { ...(storeDay.hourly || {}) };
        st.hourlyTurns = { ...(storeDay.hourlyTurns || {}) };
        st.quotaCost = Number(storeDay.quotaCost || 0);
        st.ttftSum = Number(storeDay.ttftSum || 0);
        st.ttftCount = Number(storeDay.ttftCount || 0);
        if (recDay && recDay.tpsCount > 0) {
          st.tpsSum = recDay.tpsSum;
          st.tpsCount = recDay.tpsCount;
          st.peakTps = recDay.peakTps;
        }
        st.models = {};
        for (const [rawMn, mv] of Object.entries(storeDay.models || {})) {
          const mn = normalizeDoubaoModelDisplay(rawMn);
          const rm = recDay?.models?.[mn];
          st.models[mn] = {
            turns: Number(mv.turns || 0),
            tokens: Number(mv.tokens || 0),
            chars: Number(mv.chars || 0),
            quotaCost: Number(mv.quotaCost || 0),
            tpsSum: rm ? rm.tpsSum : 0,
            tpsCount: rm ? rm.tpsCount : 0,
            ttftSum: Number(mv.ttftSum || 0),
            ttftCount: Number(mv.ttftCount || 0),
          };
        }
      } else {
        const cb = collapsedSubTurnsByDay[dk];
        if (cb && cb.total > 0) {
          st.turns = Math.max(1, Number(st.turns || 0) - cb.total);
          for (const [mn, cnt] of Object.entries(cb.models || {})) {
            if (st.models[mn]) {
              st.models[mn].turns = Math.max(1, Number(st.models[mn].turns || 0) - cnt);
            }
          }
        }
        if ((st.peakTps === 150 || st.peakTps === 180) && maxValidRecentTps > 0) {
          st.peakTps = recDay?.peakTps || maxValidRecentTps;
        }
        if (st.ttftCount > 0 && st.ttftSum / st.ttftCount > 20) {
          if (storeDay && Number(storeDay.ttftCount || 0) > 0) {
            st.ttftSum = Number(storeDay.ttftSum || 0);
            st.ttftCount = Number(storeDay.ttftCount || 0);
          } else if (recDay && recDay.ttftCount > 0) {
            st.ttftSum = recDay.ttftSum;
            st.ttftCount = recDay.ttftCount;
          } else {
            st.ttftSum = 0;
            st.ttftCount = 0;
          }
          for (const mv of Object.values(st.models)) {
            if (mv.ttftCount > 0 && mv.ttftSum / mv.ttftCount > 20) {
              mv.ttftSum = 0;
              mv.ttftCount = 0;
            }
          }
        }
      }

      // Always reconcile day/model peakTps & missing in-place turnHash speed samples against cleaned recent[]
      if (recDay && recDay.tpsCount > 0) {
        st.peakTps = Math.max(Number(st.peakTps || 0), recDay.peakTps);
        if (recDay.tpsCount > Number(st.tpsCount || 0)) {
          st.tpsSum = Math.max(Number(st.tpsSum || 0), recDay.tpsSum);
          st.tpsCount = recDay.tpsCount;
        }
        for (const [mn, rm] of Object.entries(recDay.models || {})) {
          if (st.models[mn] && rm.tpsCount > Number(st.models[mn].tpsCount || 0)) {
            st.models[mn].tpsSum = Math.max(Number(st.models[mn].tpsSum || 0), rm.tpsSum);
            st.models[mn].tpsCount = rm.tpsCount;
          }
        }
      }

      cleanedDaily[dk] = st;
    }

    // 3. Recompute top-level aggregates & models cleanly from cleanedDaily
    let totalTurns = 0;
    let totalTokens = 0;
    let totalChars = 0;
    let tpsSum = 0;
    let tpsCount = 0;
    let peakTps = 0;
    let ttftSum = 0;
    let ttftCount = 0;
    const rebuiltModels = {};
    for (const st of Object.values(cleanedDaily)) {
      totalTurns += Number(st.turns || 0);
      totalTokens += Number(st.tokens || 0);
      totalChars += Number(st.chars || 0);
      tpsSum += Number(st.tpsSum || 0);
      tpsCount += Number(st.tpsCount || 0);
      peakTps = Math.max(peakTps, Number(st.peakTps || 0));
      ttftSum += Number(st.ttftSum || 0);
      ttftCount += Number(st.ttftCount || 0);
      for (const [mn, mv] of Object.entries(st.models || {})) {
        const acc = rebuiltModels[mn] || {
          turns: 0,
          tokens: 0,
          chars: 0,
          quotaCost: 0,
          tpsSum: 0,
          tpsCount: 0,
          ttftSum: 0,
          ttftCount: 0,
        };
        acc.turns += Number(mv.turns || 0);
        acc.tokens += Number(mv.tokens || 0);
        acc.chars += Number(mv.chars || 0);
        acc.quotaCost = Number(((acc.quotaCost || 0) + Number(mv.quotaCost || 0)).toFixed(2));
        acc.tpsSum += Number(mv.tpsSum || 0);
        acc.tpsCount += Number(mv.tpsCount || 0);
        acc.ttftSum += Number(mv.ttftSum || 0);
        acc.ttftCount += Number(mv.ttftCount || 0);
        rebuiltModels[mn] = acc;
      }
    }
    if ((peakTps === 150 || peakTps === 180) && maxValidRecentTps > 0) {
      peakTps = maxValidRecentTps;
    }

    return {
      repairRev: storeHistoryDaily ? Math.max(4, prevRev) : Math.max(1, prevRev),
      daily: cleanedDaily,
      models: rebuiltModels,
      recent: finalRecent,
      totalTurns,
      totalTokens,
      totalChars,
      tpsSum,
      tpsCount,
      peakTps,
      ttftSum,
      ttftCount,
    };
  }

  function resolveFloatingCapsuleCoords(rect, capW, capH, winW, toBottomRect = null) {
    let left = Math.round(Math.max(12, Math.min(winW - capW - 12, rect.right - capW)));
    let top = Math.max(12, Math.round(rect.top - capH - 8));
    if (toBottomRect && toBottomRect.width > 0 && toBottomRect.height > 0) {
      const br = toBottomRect;
      const hOverlap = !(left + capW < br.left - 4 || left > br.right + 4);
      const vOverlap = !(top + capH < br.top - 4 || top > br.bottom + 4);
      if (hOverlap && vOverlap) {
        const minLeft = Math.max(12, Math.round(rect.left));
        const maxRight = Math.min(winW - 12, Math.round(rect.right));
        const shiftedLeft = Math.round(br.left - capW - 8);
        const shiftedRight = Math.round(br.right + 8);
        if (shiftedLeft >= minLeft) {
          left = shiftedLeft;
        } else if (shiftedRight + capW <= maxRight) {
          left = shiftedRight;
        } else {
          top = Math.max(12, Math.min(top, Math.round(br.top - capH - 6)));
        }
      }
    }
    return { left, top };
  }

  function resolveTopbarCapsuleCoords(
    winW,
    winH,
    capW,
    capH,
    savedPos = null,
    rightObstacleLeft = null,
    leftTitleRight = null
  ) {
    if (savedPos && typeof savedPos === 'object' && Number.isFinite(Number(savedPos.top)) && winW >= 520) {
      const rawLeft = Number.isFinite(Number(savedPos.rightOffset))
        ? winW - Number(savedPos.rightOffset) - capW
        : Number(savedPos.left || 0);
      const left = Math.round(Math.max(8, Math.min(winW - capW - 8, rawLeft)));
      const top = Math.round(Math.max(8, Math.min(winH - capH - 8, Number(savedPos.top))));
      return { left, top, needsCompact: false, isCustom: true };
    }
    const rightEdge =
      Number.isFinite(rightObstacleLeft) && rightObstacleLeft > 160 ? rightObstacleLeft - 10 : winW - 96;
    const left = Math.round(Math.max(10, Math.min(winW - capW - 10, rightEdge - capW)));
    const top = 12;
    const needsCompact = Boolean(
      Number.isFinite(leftTitleRight) && leftTitleRight > 0 && left < leftTitleRight + 10
    );
    return { left, top, needsCompact, isCustom: false };
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = {
        VERSION,
        GITHUB_REPO,
        DEFAULT_SETTINGS,
        compareSemver,
        fnv1aHex,
        estimateTokens,
        formatCompact,
        formatDateKey,
        cleanMessageText,
        sanitizeUsageData,
        computeQuotaView,
        allocateWaffleCells,
        computeHeadroomTurns,
        calibrateOfficialContext,
        detectContextCompactions,
        repairLedgerAnomalies,
        normalizeDoubaoModelDisplay,
        resolveDoubaoModelName,
        estimateApiReferenceCny,
        formatCny,
        buildSmoothWavePaths,
        computeDonutSegments,
        resolveFloatingCapsuleCoords,
        resolveTopbarCapsuleCoords,
        filterTurnsForExport,
        buildMarkdownExport,
        buildHtmlExport,
        buildJsonConversationExport,
      };
    }
    return;
  }

  if (
    window.__DBCV_CONTENT_ACTIVE__ &&
    typeof window.__DBCV_TEARDOWN__ === 'function' &&
    rootGlobal.__DBCV_NEW_BUNDLE_HASH__ &&
    rootGlobal.__DBCV_BUNDLE_HASH__ === rootGlobal.__DBCV_NEW_BUNDLE_HASH__ &&
    document.getElementById('doubao-context-viewer-root')
  ) {
    return;
  }

  if (typeof window.__DBCV_TEARDOWN__ === 'function') {
    try {
      window.__DBCV_TEARDOWN__();
    } catch {}
  }

  if (window.__DBCV_CONTENT_ACTIVE__) return;
  window.__DBCV_CONTENT_ACTIVE__ = true;
  if (rootGlobal.__DBCV_NEW_BUNDLE_HASH__) {
    rootGlobal.__DBCV_BUNDLE_HASH__ = rootGlobal.__DBCV_NEW_BUNDLE_HASH__;
  }

  const LEDGER_KEY = 'dbcv_ledger_v1';
  const SETTINGS_KEY = 'dbcv_settings_v1';
  const ROOT_ID = 'doubao-context-viewer-root';

  let settings = { ...DEFAULT_SETTINGS };
  let ledger = {
    repairRev: 0,
    daily: {},
    models: {},
    recent: [],
    totalTurns: 0,
    totalTokens: 0,
    totalChars: 0,
    tpsSum: 0,
    tpsCount: 0,
    peakTps: 0,
    ttftSum: 0,
    ttftCount: 0,
  };

  let idbHistoryState = {
    loaded: false,
    loading: false,
    lastSyncMs: 0,
    daily: {},
    totalConvs: 0,
    activeDays: 0,
  };

  let currentRoute = `${location.pathname}${location.search}`;
  let conversationSnapshot = {
    turns: [],
    totalChars: 0,
    totalTokens: 0,
    totalToolCount: 0,
    officialCalibrated: false,
    officialWindowSize: null,
    sessionQuotaCost: 0,
    sessionQuotaCount: 0,
    sessionAllFree: false,
    lastTurnQuota: null,
    compactions: [],
    parts: { system: 0, user: 0, assistant: 0, thinking: 0, media: 0 },
    cumulativeSeries: [],
  };
  let domConversationSnapshot = conversationSnapshot;
  let routeSettledAt = performance.now() + 3200;
  let consecutiveIdleGrowth = 0;
  let tornDown = false;
  let settingsUpdatedAt = 0;
  let lastDaemonSyncMs = 0;
  let daemonSyncInFlight = false;

  // Magpie runtime metadata (read-only from main-world-hook.js v7)
  let runtimeState = {
    activeModel: null,
    catalog: null,
    rawQuota: null,
    quotaView: null,
    quotaLastFetchedMs: 0,
    quotaLoading: false,
    quotaSupported: null,
    runtimeAvailable: false,
    storeActive: false,
    storeRoute: '',
  };

  // 4-phase state machine: 'idle' | 'waiting' | 'streaming' | 'settled'
  let speedState = {
    phase: 'idle',
    waitStartMs: 0,
    waitElapsedSec: 0,
    streamStartMs: 0,
    lastDeltaMs: 0,
    activeStreamMs: 0,
    measuredTokens: 0,
    measuredChars: 0,
    measuredMs: 0,
    chunkCount: 0,
    isPausedForTool: false,
    streamMsgId: '',
    isAsyncPoll: false,
    ttftSec: null,
    streamChars: 0,
    streamTokens: 0,
    firstChunkTokens: 0,
    firstChunkChars: 0,
    streamThinkingTokens: 0,
    streamAnswerTokens: 0,
    emaTps: null,
    emaCps: null,
    settledTps: null,
    settledCps: null,
    sseActive: false,
    sseHandoffUntil: 0,
    sawBreakBtn: false,
    baselineAssistantChars: 0,
    baselineAssistantCount: 0,
    recordedTurnSignature: '',
  };

  let waitTimer = null;
  let fastPollTimer = null;
  let fastSettleTimer = null;
  let settleIdleTimer = null;
  let autoHideTimer = null;
  let scanTimer = null;
  let lastScanMs = 0;
  let posRafId = null;
  let hoverPopTimer = null;
  let initQuotaTimer = null;
  let postTurnQuotaTimer = null;
  let initUpdateTimer = null;
  let initHealTimer = null;

  let updateState = {
    checking: false,
    applying: false,
    checkedAt: 0,
    hasUpdate: false,
    hasReleaseUpdate: false,
    hasCommitUpdate: false,
    latestVersion: VERSION,
    localCommit: null,
    remoteCommit: null,
    behindCount: 0,
    mode: 'browser',
    releaseNotes: '',
    releaseUrl: `${GITHUB_REPO_URL}/releases/latest`,
    error: '',
  };

  const autostartState = {
    loaded: false,
    loading: false,
    supported: false,
    enabled: false,
  };

  const trackedListeners = [];
  const trackedIntervals = new Set();
  const rpcPending = new Map();
  let domObserver = null;
  let resizeObserver = null;
  let observedComposerBox = null;

  function addTrackedListener(target, type, handler, options) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener(type, handler, options);
    trackedListeners.push({ target, type, handler, options });
  }

  function addTrackedInterval(fn, ms) {
    const id = setInterval(fn, ms);
    trackedIntervals.add(id);
    return id;
  }

  let dashboardOpen = false;
  let activeTab = 'session';
  let customTopbarPos = null;
  let toastTimer = null;
  let cachedHostDark = null;
  let inlineSlotState = { active: false, tier: 'full', maxWidth: 0 };
  let ctxFilterTab = 'all';
  let ctxSearchQuery = '';
  let ctxShowAll = false;
  let expandedTurnIdx = null;
  let themeDetectCache = { val: true, at: 0 };
  let usageRange = '30d';
  let usageSubView = 'overview';
  let usageVisualType = 'wave';
  let usageMetric = 'tokens';
  let feedModelFilter = 'all';
  let selectedHeatmapDay = null;
  let hoveredBarIdx = null;
  let clearConfirmArmed = false;
  let clearConfirmTimer = null;
  let lastModalTurnSig = '';
  let lastModalQuotaSig = '';
  let lastModalUsageSig = '';
  let quickPopVisible = false;

  function hasChromeStorage() {
    return Boolean(typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local);
  }

  function normalizeLoadedSettings(raw) {
    const merged = { ...DEFAULT_SETTINGS, ...(raw || {}) };
    let migrated = false;
    if (!merged.dockModeUserSet && merged.dockMode === 'composer') {
      merged.dockMode = 'toolbar';
      migrated = true;
    }
    if (!merged.contextBudgetUserSet && Number(merged.contextBudget) === 128000) {
      merged.contextBudget = 'auto';
      migrated = true;
    }
    if (!['left', 'used'].includes(merged.quotaDisplayMode)) {
      merged.quotaDisplayMode = 'left';
      migrated = true;
    }
    if (!['emerald', 'violet', 'ocean', 'amber', 'rose'].includes(merged.heatmapPalette)) {
      merged.heatmapPalette = 'emerald';
      migrated = true;
    }
    if (!['merged', 'measured'].includes(merged.usageScope)) {
      merged.usageScope = 'merged';
      migrated = true;
    }
    if (!['all', 'assistant', 'code'].includes(merged.exportScope)) {
      merged.exportScope = 'all';
      migrated = true;
    }
    return { settings: merged, migrated };
  }

  async function loadPersistentState() {
    let needsSave = false;
    try {
      const localRaw = localStorage.getItem(SETTINGS_KEY);
      if (localRaw) {
        const res = normalizeLoadedSettings(JSON.parse(localRaw));
        settings = res.settings;
        if (res.migrated) needsSave = true;
      }
    } catch {}
    try {
      const ledgerRaw = localStorage.getItem(LEDGER_KEY);
      if (ledgerRaw) {
        ledger = {
          daily: {},
          models: {},
          recent: [],
          totalTurns: 0,
          totalTokens: 0,
          totalChars: 0,
          tpsSum: 0,
          tpsCount: 0,
          peakTps: 0,
          ttftSum: 0,
          ttftCount: 0,
          ...JSON.parse(ledgerRaw),
        };
        if (!Array.isArray(ledger.recent)) ledger.recent = [];
      }
    } catch {}
    if (hasChromeStorage()) {
      try {
        const res = await chrome.storage.local.get([SETTINGS_KEY, LEDGER_KEY]);
        if (res?.[SETTINGS_KEY]) {
          const norm = normalizeLoadedSettings(res[SETTINGS_KEY]);
          settings = norm.settings;
          if (norm.migrated) needsSave = true;
        }
        if (res?.[LEDGER_KEY]) {
          ledger = {
            daily: {},
            models: {},
            recent: [],
            totalTurns: 0,
            totalTokens: 0,
            totalChars: 0,
            tpsSum: 0,
            tpsCount: 0,
            peakTps: 0,
            ttftSum: 0,
            ttftCount: 0,
            ...res[LEDGER_KEY],
          };
          if (!Array.isArray(ledger.recent)) ledger.recent = [];
        }
      } catch {}
    }
    settingsUpdatedAt = Number(settings._updatedAt || 0);
    if (needsSave) saveSettings();
    if (Number(ledger.repairRev || 0) < 1 && (ledger.totalTurns > 0 || (ledger.recent || []).length > 0)) {
      ledger = repairLedgerAnomalies(ledger, null);
      saveLedger(true);
    }
  }

  function saveSettings(skipDaemonSync = false) {
    if (!skipDaemonSync || !settingsUpdatedAt) {
      settingsUpdatedAt = Date.now();
    }
    settings._updatedAt = settingsUpdatedAt;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
    if (hasChromeStorage()) {
      try {
        chrome.storage.local.set({ [SETTINGS_KEY]: settings });
      } catch {}
    }
    if (!skipDaemonSync) syncStateWithDaemon({ pushSettings: true });
  }

  function saveLedger(skipDaemonSync = false) {
    try {
      localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
    } catch {}
    if (hasChromeStorage()) {
      try {
        chrome.storage.local.set({ [LEDGER_KEY]: ledger });
      } catch {}
    }
    if (!skipDaemonSync) syncStateWithDaemon({ pushSettings: false });
  }

  async function syncStateWithDaemon({ pushSettings = false, clearLedger = false } = {}) {
    if (tornDown) return;
    const daemon = getDaemonInfo();
    if (!daemon) return;
    if (!pushSettings && !clearLedger && daemonSyncInFlight) return;
    if (!pushSettings && !clearLedger && Date.now() - lastDaemonSyncMs < 1500) return;
    daemonSyncInFlight = true;
    try {
      const hasLocalSettings = Boolean(localStorage.getItem(SETTINGS_KEY));
      const payload = {
        clearLedger: Boolean(clearLedger),
        ledger: clearLedger ? undefined : ledger,
        ledgerUpdatedAt: Date.now(),
        settings: pushSettings || hasLocalSettings ? settings : undefined,
        settingsUpdatedAt: pushSettings ? settingsUpdatedAt || Date.now() : hasLocalSettings ? settingsUpdatedAt || 1 : 0,
      };
      const res = await fetch(`${daemon.url}/api/sync-state`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-DBCV-Token': daemon.token },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok) return;
      lastDaemonSyncMs = Date.now();

      let changed = false;
      if (data.ledger && typeof data.ledger === 'object') {
        const prevSig = `${ledger.repairRev || 0}:${ledger.totalTurns}:${ledger.totalTokens}:${(ledger.recent || []).length}`;
        const nextSig = `${data.ledger.repairRev || 0}:${data.ledger.totalTurns || 0}:${data.ledger.totalTokens || 0}:${(data.ledger.recent || []).length}`;
        const remoteRev = Number(data.ledger.repairRev || 0);
        const localRev = Number(ledger.repairRev || 0);
        const shouldAdopt =
          clearLedger ||
          remoteRev > localRev ||
          (remoteRev === localRev &&
            (Number(data.ledger.totalTokens || 0) > Number(ledger.totalTokens || 0) ||
              Number(data.ledger.totalTurns || 0) > Number(ledger.totalTurns || 0) ||
              Number(data.ledger.peakTps || 0) > Number(ledger.peakTps || 0) ||
              (data.ledger.recent || []).length > (ledger.recent || []).length));
        if (shouldAdopt) {
          ledger = {
            repairRev: remoteRev,
            daily: {},
            models: {},
            recent: [],
            totalTurns: 0,
            totalTokens: 0,
            totalChars: 0,
            tpsSum: 0,
            tpsCount: 0,
            peakTps: 0,
            ttftSum: 0,
            ttftCount: 0,
            ...data.ledger,
          };
          if (!Array.isArray(ledger.recent)) ledger.recent = [];
          saveLedger(true);
          if (prevSig !== nextSig) changed = true;
        }
      }

      if (!pushSettings && data.settings && typeof data.settings === 'object') {
        const remoteTs = Number(data.settingsUpdatedAt || 0);
        if (!hasLocalSettings || remoteTs > settingsUpdatedAt) {
          const norm = normalizeLoadedSettings(data.settings);
          settings = norm.settings;
          settingsUpdatedAt = remoteTs || Date.now();
          settings._updatedAt = settingsUpdatedAt;
          customTopbarPos = null;
          themeDetectCache.at = 0;
          saveSettings(true);
          changed = true;
        }
      }

      if (changed && !tornDown) {
        renderAll();
      }
    } catch {
    } finally {
      daemonSyncInFlight = false;
    }
  }

  function buildSnapshotFromStoreTurns(rawTurns) {
    if (!Array.isArray(rawTurns) || !rawTurns.length) return null;
    const turns = [];
    let totalChars = 0;
    let totalTokens = 0;
    let totalToolCount = 0;
    const parts = { system: 0, user: 0, assistant: 0, thinking: 0, media: 0 };
    const cumulativeSeries = [];
    let lastOfficialIdx = -1;
    let lastOfficialCtx = null;
    let sessionQuotaCost = 0;
    let sessionQuotaCount = 0;
    let sessionFreeCount = 0;
    let lastTurnQuota = null;

    for (let i = 0; i < rawTurns.length; i++) {
      const rt = rawTurns[i];
      if (!rt || typeof rt !== 'object') continue;
      const role = rt.role === 'user' ? 'user' : 'assistant';
      const answerText = String(rt.text || '');
      const thinkingText = String(rt.thinkingText || '');
      const ansEst = estimateTokens(answerText);
      const thinkEst = estimateTokens(thinkingText);
      const toolChars = Math.max(0, Number(rt.toolChars || 0));
      const toolTokens = Math.max(0, Number(rt.toolTokens || 0));
      const toolCount = Math.max(0, Number(rt.toolCount || 0));
      const officialCtx = rt.officialCtx && Number(rt.officialCtx.totalUsed) > 0 ? rt.officialCtx : null;
      const officialModel = String(rt.officialModel || '').trim();
      const officialQuota = rt.officialQuota && typeof rt.officialQuota === 'object' ? rt.officialQuota : null;
      const officialTtftSec = Number.isFinite(Number(rt.officialTtftSec)) ? Number(rt.officialTtftSec) : null;

      let codeTokens = 0;
      if (role === 'assistant' && answerText.includes('```')) {
        const blocks = answerText.match(/```[\s\S]*?```/g) || [];
        for (const cb of blocks) codeTokens += estimateTokens(cb).tokens;
        codeTokens = Math.min(ansEst.tokens, codeTokens);
      }

      const userTokens = role === 'user' ? ansEst.tokens : 0;
      const assistantTokens = role === 'assistant' ? Math.max(0, ansEst.tokens - codeTokens) : 0;
      const thinkingTokens = thinkEst.tokens;
      const mediaTokens = toolTokens + (role === 'assistant' ? codeTokens : 0);
      const turnTokens = userTokens + assistantTokens + thinkingTokens + mediaTokens;
      const turnChars = ansEst.chars + thinkEst.chars + toolChars;
      if (turnTokens <= 0 && turnChars <= 0 && !officialCtx) continue;

      let dominantPart = role === 'user' ? 'user' : 'assistant';
      if (role === 'assistant') {
        if (mediaTokens >= assistantTokens && mediaTokens >= thinkingTokens && mediaTokens > 0) {
          dominantPart = 'media';
        } else if (thinkingTokens > assistantTokens && thinkingTokens > mediaTokens) {
          dominantPart = 'thinking';
        }
      }

      let domEl = null;
      const domId = String(rt.domId || '');
      if (domId) {
        try {
          const escId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(domId) : domId.replace(/"/g, '');
          domEl = document.querySelector(`[data-message-id="${escId}"]`);
        } catch {}
      }

      const turnIdx = turns.length;
      if (officialCtx) {
        lastOfficialIdx = turnIdx;
        lastOfficialCtx = officialCtx;
      }
      if (officialQuota) {
        sessionQuotaCount += 1;
        lastTurnQuota = officialQuota;
        if (officialQuota.free) sessionFreeCount += 1;
        else sessionQuotaCost = Number((sessionQuotaCost + Number(officialQuota.cost || 0)).toFixed(2));
      }

      turns.push({
        role,
        domId,
        text: answerText || (toolCount > 0 ? `（执行了 ${toolCount} 步工具/文件上下文）` : thinkingText.slice(0, 180)),
        thinkingText,
        toolCount,
        toolChars,
        toolTokens,
        codeTokens,
        officialCtx,
        officialModel,
        officialQuota,
        officialTtftSec,
        chars: turnChars,
        tokens: turnTokens,
        el: domEl,
        userTokens,
        assistantTokens,
        thinkingTokens,
        mediaTokens,
        dominantPart,
      });

      totalChars += turnChars;
      totalTokens += turnTokens;
      totalToolCount += toolCount;
      parts.user += userTokens;
      parts.assistant += assistantTokens;
      parts.thinking += thinkingTokens;
      parts.media += mediaTokens;
      cumulativeSeries.push({ idx: turnIdx, role, tokens: totalTokens });
    }

    if (!turns.length) return null;

    let officialCalibrated = false;
    let officialWindowSize = null;
    let finalTotalTokens = totalTokens;
    let finalParts = parts;
    let finalCumulativeSeries = cumulativeSeries;

    if (lastOfficialIdx >= 0 && lastOfficialCtx) {
      const estUpTo = { user: 0, assistant: 0, thinking: 0, code: 0 };
      const trailingEst = { user: 0, assistant: 0, thinking: 0, media: 0 };
      for (let i = 0; i < turns.length; i++) {
        const t = turns[i];
        if (i <= lastOfficialIdx) {
          estUpTo.user += t.userTokens || 0;
          estUpTo.assistant += t.assistantTokens || 0;
          estUpTo.thinking += t.thinkingTokens || 0;
          estUpTo.code += t.codeTokens || 0;
        } else {
          trailingEst.user += t.userTokens || 0;
          trailingEst.assistant += t.assistantTokens || 0;
          trailingEst.thinking += t.thinkingTokens || 0;
          trailingEst.media += t.mediaTokens || 0;
        }
      }
      const cal = calibrateOfficialContext(estUpTo, lastOfficialCtx, trailingEst);
      if (cal) {
        officialCalibrated = true;
        officialWindowSize = cal.officialWindowSize;
        finalTotalTokens = cal.totalTokens;
        finalParts = cal.parts;

        // Build official-calibrated per-turn growth trajectory using officialCtx checkpoints
        const officialPoints = [];
        for (let i = 0; i < turns.length; i++) {
          if (turns[i].officialCtx) {
            officialPoints.push({ idx: i, role: turns[i].role, tokens: turns[i].officialCtx.totalUsed });
          }
        }
        if (officialPoints.length >= 2) {
          if (lastOfficialIdx < turns.length - 1) {
            officialPoints.push({ idx: turns.length - 1, role: turns[turns.length - 1].role, tokens: finalTotalTokens });
          }
          finalCumulativeSeries = officialPoints;
        } else if (officialPoints.length === 1 && turns.length >= 2) {
          const sysBase = Math.max(0, (lastOfficialCtx.systemPrompt || 0) + (lastOfficialCtx.skills || 0));
          finalCumulativeSeries = [
            { idx: 0, role: turns[0].role, tokens: Math.min(finalTotalTokens, sysBase + (turns[0].tokens || 0)) },
            { idx: turns.length - 1, role: turns[turns.length - 1].role, tokens: finalTotalTokens },
          ];
        }
      }
    }

    const compactions = detectContextCompactions(finalCumulativeSeries);

    return {
      turns,
      totalChars,
      totalTokens: finalTotalTokens,
      totalToolCount,
      officialCalibrated,
      officialWindowSize,
      sessionQuotaCost,
      sessionQuotaCount,
      sessionAllFree: sessionQuotaCount > 0 && sessionFreeCount === sessionQuotaCount,
      lastTurnQuota,
      compactions,
      parts: finalParts,
      cumulativeSeries: finalCumulativeSeries,
    };
  }

  // --- Main-world Runtime RPC (Read-only) ---
  function callMainRpc(action, params = {}, timeoutMs = 4500) {
    if (tornDown) return Promise.resolve(null);
    return new Promise((resolve) => {
      const reqId = `rpc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const timer = setTimeout(() => {
        rpcPending.delete(reqId);
        resolve(null);
      }, timeoutMs);
      rpcPending.set(reqId, (res) => {
        clearTimeout(timer);
        resolve(res);
      });
      try {
        window.dispatchEvent(
          new CustomEvent('__dbcv_rpc_req__', { detail: { reqId, action, params } })
        );
      } catch {
        clearTimeout(timer);
        rpcPending.delete(reqId);
        resolve(null);
      }
    });
  }

  function applyQuotaData(sanitized) {
    if (!sanitized || typeof sanitized !== 'object') return false;
    const view = computeQuotaView(sanitized, { mode: settings.quotaDisplayMode });
    if (!view || (!view.windows.length && !view.planName)) return false;
    runtimeState.rawQuota = sanitized;
    runtimeState.quotaView = view;
    runtimeState.quotaLastFetchedMs = Date.now();
    runtimeState.quotaSupported = true;
    return true;
  }

  async function syncRuntimeMeta({ includeQuota = false, includeConversation = true, force = false } = {}) {
    if (tornDown) return;
    if (includeQuota) {
      if (runtimeState.quotaLoading) return;
      if (!force && runtimeState.quotaLastFetchedMs && Date.now() - runtimeState.quotaLastFetchedMs < 3000) {
        return;
      }
      runtimeState.quotaLoading = true;
      updateQuotaRefreshSpin(true);
    }

    try {
      const res = await callMainRpc(
        'read-runtime',
        { includeQuota, includeConversation },
        includeQuota ? 6500 : 2200
      );
      if (tornDown) return;
      if (res?.ok && res.data) {
        runtimeState.runtimeAvailable = Boolean(res.data.runtimeAvailable);
        let changed = false;
        if (res.data.catalog && res.data.catalog.length) {
          runtimeState.catalog = res.data.catalog;
        }
        if (res.data.activeModel) {
          const prevKey = `${runtimeState.activeModel?.modeId}/${runtimeState.activeModel?.key}/${runtimeState.activeModel?.effortName}/${runtimeState.activeModel?.windowSize}`;
          const nextKey = `${res.data.activeModel.modeId}/${res.data.activeModel.key}/${res.data.activeModel.effortName}/${res.data.activeModel.windowSize}`;
          runtimeState.activeModel = res.data.activeModel;
          if (prevKey !== nextKey) changed = true;
        }
        if (includeConversation) {
          const conv = res.data.conversation;
          const curRouteNow = `${location.pathname}${location.search}`;
          if (conv && conv.route === curRouteNow && Array.isArray(conv.turns) && conv.turns.length > 0) {
            const snap = buildSnapshotFromStoreTurns(conv.turns);
            if (snap) {
              const prevSig = `${conversationSnapshot.turns.length}:${conversationSnapshot.totalTokens}:${conversationSnapshot.totalToolCount || 0}:${conversationSnapshot.officialCalibrated}:${runtimeState.storeActive}`;
              conversationSnapshot = snap;
              runtimeState.storeActive = true;
              runtimeState.storeRoute = curRouteNow;
              const nextSig = `${snap.turns.length}:${snap.totalTokens}:${snap.totalToolCount || 0}:${snap.officialCalibrated}:true`;
              if (prevSig !== nextSig) changed = true;
            }
          } else if (runtimeState.storeRoute !== curRouteNow) {
            runtimeState.storeActive = false;
            runtimeState.storeRoute = '';
          }
        }
        if (includeQuota) {
          if (res.data.quota && applyQuotaData(res.data.quota)) {
            changed = true;
          } else if (runtimeState.quotaSupported === null) {
            runtimeState.quotaSupported = false;
            changed = true;
          }
        }
        if (changed) {
          renderAll();
        }
      } else if (includeQuota && runtimeState.quotaSupported === null) {
        runtimeState.quotaSupported = false;
        if (dashboardOpen && activeTab === 'session') patchOrUpdateSessionTab();
      }
    } finally {
      if (includeQuota) {
        runtimeState.quotaLoading = false;
        updateQuotaRefreshSpin(false);
      }
    }
  }

  function updateQuotaRefreshSpin(spinning) {
    const btn = els.modalBody?.querySelector('#quotaRefreshBtn');
    if (btn) btn.classList.toggle('spinning', Boolean(spinning));
  }

  function getEffectiveContextBudget() {
    if (settings.contextBudget === 'auto' || !settings.contextBudget) {
      const modelWin = Number(runtimeState.activeModel?.windowSize);
      if (Number.isFinite(modelWin) && modelWin >= 4000) return modelWin;
      const officialWin = Number(conversationSnapshot.officialWindowSize);
      if (Number.isFinite(officialWin) && officialWin >= 4000) return officialWin;
      return 128000;
    }
    return Math.max(4000, Number(settings.contextBudget) || 128000);
  }

  function detectCurrentModelName() {
    if (runtimeState.activeModel?.name) {
      return normalizeDoubaoModelDisplay(runtimeState.activeModel.name).slice(0, 32);
    }
    try {
      const btn = document.querySelector('[data-testid="chat_input_action_model"]');
      const raw = (btn?.innerText || btn?.textContent || '').replace(/\s+/g, ' ').trim();
      if (raw) {
        const cleaned = raw
          .replace(
            /(?:^|\s)(?:最高|极高|超高|极速|标准|快速|深度思考|自动|智能|xhigh|high|medium|low|max|fast)(?:\s|$)/gi,
            ' '
          )
          .replace(/\s+[高中低]\s*$/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (cleaned && cleaned.length >= 2) {
          return normalizeDoubaoModelDisplay(cleaned).slice(0, 32);
        }
      }
    } catch {}
    return '豆包';
  }

  function getActiveModelDisplayLine() {
    const m = runtimeState.activeModel;
    if (m?.name) {
      const parts = [m.name];
      if (m.effortName) parts.push(m.effortName);
      if (m.windowSize) parts.push(formatCompact(m.windowSize));
      if (m.rateTag) parts.push(m.rateTag);
      return parts.join(' · ');
    }
    return `${detectCurrentModelName()} · ${formatCompact(getEffectiveContextBudget())}`;
  }

  async function healLedgerWithStoreIfNeeded() {
    if (tornDown || Number(ledger.repairRev || 0) >= 4) return;
    try {
      const storeRes = await callMainRpc('read-store-history', {}, 3200);
      if (tornDown || !storeRes?.ok || !storeRes.data?.daily) return;
      ledger = repairLedgerAnomalies(ledger, storeRes.data.daily);
      saveLedger(false);
      renderAll();
    } catch {}
  }

  function recordSettledTurn(turnTokens, turnChars, meta = {}) {
    if (turnTokens <= 0 && turnChars <= 0) return;
    const now = new Date();
    const key = formatDateKey(now);
    const hourKey = String(now.getHours());
    const modelName = String(meta.model || '豆包').trim() || '豆包';
    const turnHash = String(meta.turnHash || '').trim();

    if (!ledger.daily) ledger.daily = {};
    if (!ledger.models) ledger.models = {};
    if (!Array.isArray(ledger.recent)) ledger.recent = [];

    const tpsVal = Number(meta.tps);
    const validTps = Number.isFinite(tpsVal) && tpsVal > 0 && tpsVal < 2000;
    const ttftVal = Number(meta.ttftSec);
    const validTtft = Number.isFinite(ttftVal) && ttftVal >= 0.05 && ttftVal <= 30;
    const qCostVal = Number(meta.quotaCost);
    const validQCost = Number.isFinite(qCostVal) && qCostVal > 0 ? Number(qCostVal.toFixed(2)) : 0;

    // Idempotent in-place update when the same assistant message_id settles across async chunks
    if (turnHash) {
      const existing = ledger.recent.slice(0, 10).find((r) => r && r.h === turnHash);
      if (existing) {
        const entryKey = formatDateKey(new Date(Number(existing.ts || now.getTime())));
        const entry = ledger.daily[entryKey] || ledger.daily[key];
        const dm = entry?.models?.[modelName];
        const lm = ledger.models?.[modelName];
        const deltaTok = Math.max(0, turnTokens - Number(existing.tokens || 0));
        const deltaChars = Math.max(0, turnChars - Number(existing.chars || 0));
        if (entry && (deltaTok > 0 || deltaChars > 0)) {
          entry.tokens = (entry.tokens || 0) + deltaTok;
          entry.chars = (entry.chars || 0) + deltaChars;
          if (!entry.hourly) entry.hourly = {};
          entry.hourly[hourKey] = (entry.hourly[hourKey] || 0) + deltaTok;
          if (dm) {
            dm.tokens = (dm.tokens || 0) + deltaTok;
            dm.chars = (dm.chars || 0) + deltaChars;
          }
          ledger.totalTokens = (ledger.totalTokens || 0) + deltaTok;
          ledger.totalChars = (ledger.totalChars || 0) + deltaChars;
          if (lm) {
            lm.tokens = (lm.tokens || 0) + deltaTok;
            lm.chars = (lm.chars || 0) + deltaChars;
          }
        }
        existing.tokens = Math.max(Number(existing.tokens || 0), turnTokens);
        existing.chars = Math.max(Number(existing.chars || 0), turnChars);
        if (validTps && existing.tps == null) {
          existing.tps = Number(tpsVal.toFixed(1));
          if (entry) {
            entry.tpsSum = (entry.tpsSum || 0) + tpsVal;
            entry.tpsCount = (entry.tpsCount || 0) + 1;
            entry.peakTps = Math.max(entry.peakTps || 0, tpsVal);
          }
          if (dm) {
            dm.tpsSum = (dm.tpsSum || 0) + tpsVal;
            dm.tpsCount = (dm.tpsCount || 0) + 1;
          }
          if (lm) {
            lm.tpsSum = (lm.tpsSum || 0) + tpsVal;
            lm.tpsCount = (lm.tpsCount || 0) + 1;
          }
          ledger.tpsSum = (ledger.tpsSum || 0) + tpsVal;
          ledger.tpsCount = (ledger.tpsCount || 0) + 1;
          ledger.peakTps = Math.max(ledger.peakTps || 0, tpsVal);
        }
        if (validTtft && existing.ttft == null) {
          existing.ttft = Number(ttftVal.toFixed(2));
          if (entry) {
            entry.ttftSum = (entry.ttftSum || 0) + ttftVal;
            entry.ttftCount = (entry.ttftCount || 0) + 1;
          }
          if (dm) {
            dm.ttftSum = (dm.ttftSum || 0) + ttftVal;
            dm.ttftCount = (dm.ttftCount || 0) + 1;
          }
          if (lm) {
            lm.ttftSum = (lm.ttftSum || 0) + ttftVal;
            lm.ttftCount = (lm.ttftCount || 0) + 1;
          }
          ledger.ttftSum = (ledger.ttftSum || 0) + ttftVal;
          ledger.ttftCount = (ledger.ttftCount || 0) + 1;
        }
        if (validQCost > 0) {
          const prevQ = Number(existing.quotaCost || 0);
          const deltaQ = Number(Math.max(0, validQCost - prevQ).toFixed(2));
          if (deltaQ > 0) {
            if (entry) entry.quotaCost = Number(((entry.quotaCost || 0) + deltaQ).toFixed(2));
            if (dm) dm.quotaCost = Number(((dm.quotaCost || 0) + deltaQ).toFixed(2));
            if (lm) lm.quotaCost = Number(((lm.quotaCost || 0) + deltaQ).toFixed(2));
          }
          existing.quotaCost = Math.max(prevQ, validQCost);
        }
        existing.ts = now.getTime();
        saveLedger();
        return;
      }
    }

    const entry = ledger.daily[key] || { turns: 0, tokens: 0, chars: 0 };
    entry.turns = (entry.turns || 0) + 1;
    entry.tokens = (entry.tokens || 0) + turnTokens;
    entry.chars = (entry.chars || 0) + turnChars;
    if (validQCost > 0) entry.quotaCost = Number(((entry.quotaCost || 0) + validQCost).toFixed(2));

    if (!entry.hourly) entry.hourly = {};
    entry.hourly[hourKey] = (entry.hourly[hourKey] || 0) + turnTokens;
    if (!entry.hourlyTurns) entry.hourlyTurns = {};
    entry.hourlyTurns[hourKey] = (entry.hourlyTurns[hourKey] || 0) + 1;

    if (!entry.models) entry.models = {};
    const dm = entry.models[modelName] || {
      turns: 0,
      tokens: 0,
      chars: 0,
      quotaCost: 0,
      tpsSum: 0,
      tpsCount: 0,
      ttftSum: 0,
      ttftCount: 0,
    };
    dm.turns = (dm.turns || 0) + 1;
    dm.tokens = (dm.tokens || 0) + turnTokens;
    dm.chars = (dm.chars || 0) + turnChars;
    if (validQCost > 0) dm.quotaCost = Number(((dm.quotaCost || 0) + validQCost).toFixed(2));

    if (validTps) {
      entry.tpsSum = (entry.tpsSum || 0) + tpsVal;
      entry.tpsCount = (entry.tpsCount || 0) + 1;
      entry.peakTps = Math.max(entry.peakTps || 0, tpsVal);
      dm.tpsSum = (dm.tpsSum || 0) + tpsVal;
      dm.tpsCount = (dm.tpsCount || 0) + 1;
      ledger.tpsSum = (ledger.tpsSum || 0) + tpsVal;
      ledger.tpsCount = (ledger.tpsCount || 0) + 1;
      ledger.peakTps = Math.max(ledger.peakTps || 0, tpsVal);
    }

    if (validTtft) {
      entry.ttftSum = (entry.ttftSum || 0) + ttftVal;
      entry.ttftCount = (entry.ttftCount || 0) + 1;
      dm.ttftSum = (dm.ttftSum || 0) + ttftVal;
      dm.ttftCount = (dm.ttftCount || 0) + 1;
      ledger.ttftSum = (ledger.ttftSum || 0) + ttftVal;
      ledger.ttftCount = (ledger.ttftCount || 0) + 1;
    }
    entry.models[modelName] = dm;

    ledger.daily[key] = entry;
    ledger.totalTurns = (ledger.totalTurns || 0) + 1;
    ledger.totalTokens = (ledger.totalTokens || 0) + turnTokens;
    ledger.totalChars = (ledger.totalChars || 0) + turnChars;

    const lm = ledger.models[modelName] || {
      turns: 0,
      tokens: 0,
      chars: 0,
      quotaCost: 0,
      tpsSum: 0,
      tpsCount: 0,
      ttftSum: 0,
      ttftCount: 0,
    };
    lm.turns = (lm.turns || 0) + 1;
    lm.tokens = (lm.tokens || 0) + turnTokens;
    lm.chars = (lm.chars || 0) + turnChars;
    if (validQCost > 0) lm.quotaCost = Number(((lm.quotaCost || 0) + validQCost).toFixed(2));
    if (validTps) {
      lm.tpsSum = (lm.tpsSum || 0) + tpsVal;
      lm.tpsCount = (lm.tpsCount || 0) + 1;
    }
    if (validTtft) {
      lm.ttftSum = (lm.ttftSum || 0) + ttftVal;
      lm.ttftCount = (lm.ttftCount || 0) + 1;
    }
    ledger.models[modelName] = lm;

    ledger.recent.unshift({
      ts: now.getTime(),
      ...(turnHash ? { h: turnHash } : {}),
      model: modelName,
      tokens: turnTokens,
      chars: turnChars,
      tps: validTps ? Number(tpsVal.toFixed(1)) : null,
      ttft: validTtft ? Number(ttftVal.toFixed(2)) : null,
      ...(validQCost > 0 ? { quotaCost: validQCost } : {}),
    });
    if (ledger.recent.length > 60) ledger.recent.length = 60;
    saveLedger();
  }

  function detectThemeIsDark(forceSample = false) {
    if (settings.theme === 'dark') return true;
    if (settings.theme === 'light') return false;
    const now = Date.now();
    if (!forceSample && themeDetectCache.at > 0 && now - themeDetectCache.at < 1500) {
      return themeDetectCache.val;
    }
    let resolved = true;
    try {
      const attrTheme =
        document.documentElement.getAttribute('data-theme') ||
        document.body?.getAttribute('data-theme') ||
        '';
      if (/dark/i.test(attrTheme)) {
        resolved = true;
      } else if (/light/i.test(attrTheme)) {
        resolved = false;
      } else {
        const bg = getComputedStyle(document.body || document.documentElement).backgroundColor;
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (m) {
          const lum = 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]);
          resolved = lum < 128;
        } else {
          resolved = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
      }
    } catch {
      resolved = Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    themeDetectCache = { val: resolved, at: now };
    return resolved;
  }

  function isExcludedElement(el) {
    if (!el || typeof el.closest !== 'function') return true;
    if (el.id === ROOT_ID || el.closest(`#${ROOT_ID}`)) return true;
    if (
      el.closest(
        'nav, aside, [data-testid="flow_chat_sidebar"], [data-testid="chat_route_layout_leftside_nav"], [data-testid="samantha_layout_right_side"], [class*="sidebar"], [class*="sider-"], [class*="left-panel"]'
      )
    ) {
      return true;
    }
    return false;
  }

  function isElementVisible(el) {
    if (!el || el.hidden) return false;
    try {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) {
        return false;
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    } catch {
      return false;
    }
  }

  function isDoubaoGeneratingDom() {
    const selectors =
      '[data-testid="chat_input_local_break_button"], [data-testid*="local_break_button"], [data-testid*="stop_button"], button[aria-label*="停止"], [role="button"][aria-label*="停止"]';
    const elsFound = Array.from(document.querySelectorAll(selectors));
    return elsFound.some((el) => !isExcludedElement(el) && isElementVisible(el));
  }

  function findActiveComposer() {
    const candidates = Array.from(
      document.querySelectorAll(
        '.ProseMirror[contenteditable="true"], [data-testid="chat_input_input"] [contenteditable="true"], [data-testid="chat_input"] textarea, textarea, [contenteditable="true"][role="textbox"], [contenteditable="true"]'
      )
    );
    let best = null;
    let bestScore = -1;
    for (const el of candidates) {
      if (isExcludedElement(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 140 || rect.height < 18 || rect.bottom < window.innerHeight * 0.35) continue;
      const score = rect.width + rect.bottom + (el.classList?.contains('ProseMirror') ? 200 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }

  function measureTurnSubParts(el, role, totalTokens) {
    let thinkingTokens = 0;
    let mediaTokens = 0;
    try {
      if (role === 'assistant') {
        const thinkNodes = Array.from(
          el.querySelectorAll('[class*="thinking-box"], [class*="cot-summary"], [data-thinking-box]')
        );
        const topThink = thinkNodes.filter(
          (n) => !thinkNodes.some((o) => o !== n && o.contains(n))
        );
        for (const tn of topThink) {
          const t = cleanMessageText(tn);
          if (t) thinkingTokens += estimateTokens(t).tokens;
        }
        const preNodes = Array.from(el.querySelectorAll('pre')).filter(
          (pre) => !topThink.some((tn) => tn.contains(pre))
        );
        for (const pre of preNodes) {
          const t = (pre.innerText || pre.textContent || '').trim();
          if (t) mediaTokens += estimateTokens(t).tokens;
        }
      }
      const attachNodes = Array.from(
        el.querySelectorAll(
          'img:not([data-thinking-icon-image]), [data-testid*="file"], [data-testid*="attachment"]'
        )
      ).filter((n) => {
        const r = n.getBoundingClientRect();
        return r.width >= 24 && r.height >= 24;
      });
      if (attachNodes.length > 0) {
        mediaTokens += attachNodes.length * 85;
      }
    } catch {}

    thinkingTokens = Math.min(totalTokens, thinkingTokens);
    mediaTokens = Math.min(Math.max(0, totalTokens - thinkingTokens), mediaTokens);
    const primaryTokens = Math.max(0, totalTokens - thinkingTokens - mediaTokens);

    let dominantPart = role === 'user' ? 'user' : 'assistant';
    if (role === 'assistant') {
      if (thinkingTokens > primaryTokens && thinkingTokens >= mediaTokens) dominantPart = 'thinking';
      else if (mediaTokens > primaryTokens && mediaTokens > thinkingTokens) dominantPart = 'media';
    } else if (mediaTokens > primaryTokens) {
      dominantPart = 'media';
    }

    return {
      userTokens: role === 'user' ? primaryTokens : 0,
      assistantTokens: role === 'assistant' ? primaryTokens : 0,
      thinkingTokens,
      mediaTokens,
      dominantPart,
    };
  }

  function extractConversation() {
    const matched = Array.from(
      document.querySelectorAll(
        '[data-testid="send_message"], [data-testid="receive_message"], [data-message-id]'
      )
    ).filter((el) => !isExcludedElement(el));

    const primaryEls = matched.filter(
      (el) => !matched.some((other) => other !== el && other.contains(el))
    );

    const turns = [];
    if (primaryEls.length > 0) {
      for (const el of primaryEls) {
        const testId = el.getAttribute('data-testid') || '';
        const cls = String(el.className || '');
        const text = cleanMessageText(el);
        if (!text) continue;
        let role = 'assistant';
        if (
          testId === 'send_message' ||
          el.closest('[data-testid="send_message"]') ||
          /user|send|human|self/i.test(`${testId} ${cls}`)
        ) {
          role = 'user';
        }
        const est = estimateTokens(text);
        const sub = measureTurnSubParts(el, role, est.tokens);
        turns.push({ role, text, chars: est.chars, tokens: est.tokens, el, ...sub });
      }
    } else if (
      !document.querySelector(
        '[data-testid="chat-route-layout"], [data-testid="flow_chat_guidance_page"], [data-testid="message-list"]'
      )
    ) {
      const composer = findActiveComposer();
      const allScrolls = Array.from(document.querySelectorAll('main, section, div')).filter((el) => {
        if (isExcludedElement(el)) return false;
        if (composer && el.contains(composer)) return false;
        const rect = el.getBoundingClientRect();
        if (rect.width < 320 || rect.height < 200) return false;
        const cs = getComputedStyle(el);
        return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight >= el.clientHeight;
      });
      allScrolls.sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight);
      const scrollBox = allScrolls[0] || document.querySelector('main');

      if (scrollBox) {
        const boxRect = scrollBox.getBoundingClientRect();
        const blocks = Array.from(
          scrollBox.querySelectorAll('[class*="message"], [class*="msg-"], [data-index]')
        ).filter((el) => !isExcludedElement(el));
        const topBlocks = blocks.filter(
          (el) => !blocks.some((other) => other !== el && other.contains(el))
        );
        for (const el of topBlocks) {
          const text = cleanMessageText(el);
          if (!text || text.length < 1) continue;
          const r = el.getBoundingClientRect();
          const cls = String(el.className || '');
          const looksUser =
            /user|send|right|self|question/i.test(cls) ||
            (boxRect.width > 400 && r.left - boxRect.left > boxRect.width * 0.28 && r.width < boxRect.width * 0.72);
          const role = looksUser ? 'user' : 'assistant';
          const est = estimateTokens(text);
          const sub = measureTurnSubParts(el, role, est.tokens);
          turns.push({ role, text, chars: est.chars, tokens: est.tokens, el, ...sub });
        }
      }
    }

    let totalChars = 0;
    let totalTokens = 0;
    const parts = { system: 0, user: 0, assistant: 0, thinking: 0, media: 0 };
    const cumulativeSeries = [];
    for (let i = 0; i < turns.length; i++) {
      const t = turns[i];
      totalChars += t.chars;
      totalTokens += t.tokens;
      parts.user += t.userTokens || 0;
      parts.assistant += t.assistantTokens || 0;
      parts.thinking += t.thinkingTokens || 0;
      parts.media += t.mediaTokens || 0;
      cumulativeSeries.push({ idx: i, role: t.role, tokens: totalTokens });
    }
    return {
      turns,
      totalChars,
      totalTokens,
      totalToolCount: 0,
      officialCalibrated: false,
      officialWindowSize: null,
      sessionQuotaCost: 0,
      sessionQuotaCount: 0,
      sessionAllFree: false,
      lastTurnQuota: null,
      parts,
      cumulativeSeries,
    };
  }

  function getLastAssistantSnapshot(snap) {
    let count = 0;
    let lastChars = 0;
    let lastTokens = 0;
    let userCount = 0;
    for (const t of snap.turns) {
      if (t.role === 'user') {
        userCount += 1;
      } else {
        count += 1;
        lastChars = t.chars;
        lastTokens = t.tokens;
      }
    }
    return { count, lastChars, lastTokens, userCount };
  }

  function clearSpeedTimers() {
    if (waitTimer) {
      clearInterval(waitTimer);
      waitTimer = null;
    }
    if (fastPollTimer) {
      clearInterval(fastPollTimer);
      fastPollTimer = null;
    }
    if (fastSettleTimer) {
      clearTimeout(fastSettleTimer);
      fastSettleTimer = null;
    }
    if (settleIdleTimer) {
      clearTimeout(settleIdleTimer);
      settleIdleTimer = null;
    }
    if (autoHideTimer) {
      clearTimeout(autoHideTimer);
      autoHideTimer = null;
    }
  }

  function startFastPollIfNeeded() {
    if (fastPollTimer || tornDown) return;
    fastPollTimer = setInterval(() => {
      if (tornDown) {
        clearInterval(fastPollTimer);
        fastPollTimer = null;
        return;
      }
      if (speedState.phase === 'waiting' || speedState.phase === 'streaming') {
        if (speedState.phase === 'streaming') {
          const pausedNow =
            !speedState.sseActive &&
            isDoubaoGeneratingDom() &&
            performance.now() - speedState.lastDeltaMs > 1800;
          if (pausedNow !== speedState.isPausedForTool) {
            speedState.isPausedForTool = pausedNow;
            renderCapsuleOnly();
          }
        }
        refreshConversationAndCheckGrowth();
      } else {
        clearInterval(fastPollTimer);
        fastPollTimer = null;
      }
    }, 120);
  }

  function enterIdleState() {
    clearSpeedTimers();
    consecutiveIdleGrowth = 0;
    speedState.phase = 'idle';
    speedState.waitStartMs = 0;
    speedState.sseActive = false;
    speedState.sseHandoffUntil = 0;
    speedState.sawBreakBtn = false;
    speedState.activeStreamMs = 0;
    speedState.measuredTokens = 0;
    speedState.measuredChars = 0;
    speedState.measuredMs = 0;
    speedState.chunkCount = 0;
    speedState.isPausedForTool = false;
    speedState.streamMsgId = '';
    speedState.isAsyncPoll = false;
    renderCapsuleOnly();
  }

  function scheduleAutoHideIfNeeded() {
    if (autoHideTimer) clearTimeout(autoHideTimer);
    if (settings.idleSpeedMode === 'autohide') {
      autoHideTimer = setTimeout(() => {
        if (!tornDown && speedState.phase === 'settled') {
          speedState.phase = 'idle';
          renderCapsuleOnly();
        }
      }, 12000);
    }
  }

  function enterWaitingState(startMs = performance.now(), snapshotOverride = null) {
    clearSpeedTimers();
    consecutiveIdleGrowth = 0;
    const lastAssist = getLastAssistantSnapshot(snapshotOverride || conversationSnapshot);
    speedState.phase = 'waiting';
    speedState.waitStartMs = startMs;
    speedState.waitElapsedSec = 0;
    speedState.activeStreamMs = 0;
    speedState.measuredTokens = 0;
    speedState.measuredChars = 0;
    speedState.measuredMs = 0;
    speedState.chunkCount = 0;
    speedState.isPausedForTool = false;
    speedState.ttftSec = null;
    speedState.streamChars = 0;
    speedState.streamTokens = 0;
    speedState.firstChunkTokens = 0;
    speedState.firstChunkChars = 0;
    speedState.streamThinkingTokens = 0;
    speedState.streamAnswerTokens = 0;
    speedState.emaTps = null;
    speedState.emaCps = null;
    speedState.sawBreakBtn = isDoubaoGeneratingDom();
    speedState.baselineAssistantCount = lastAssist.count;
    speedState.baselineAssistantChars = lastAssist.lastChars;
    speedState.recordedTurnSignature = '';

    waitTimer = setInterval(() => {
      if (tornDown || speedState.phase !== 'waiting') return;
      speedState.waitElapsedSec = Math.max(0, (performance.now() - speedState.waitStartMs) / 1000);
      renderCapsuleOnly();
      if (speedState.waitElapsedSec > 90) {
        enterIdleState();
      }
    }, 100);
    startFastPollIfNeeded();
    renderCapsuleOnly();
  }

  function enterStreamingState(firstTokenMs = performance.now(), reqStartMs = 0) {
    if (waitTimer) {
      clearInterval(waitTimer);
      waitTimer = null;
    }
    if (fastSettleTimer) {
      clearTimeout(fastSettleTimer);
      fastSettleTimer = null;
    }
    const waitDelta = speedState.waitStartMs > 0 ? firstTokenMs - speedState.waitStartMs : -1;
    const reqDelta = reqStartMs > 0 ? firstTokenMs - reqStartMs : -1;
    let nextTtft = speedState.ttftSec != null && speedState.ttftSec <= 30 ? speedState.ttftSec : null;
    if (waitDelta >= 0 && waitDelta <= 30000) {
      nextTtft = Math.max(0.05, waitDelta / 1000);
    } else if (reqDelta >= 0 && reqDelta <= 30000) {
      nextTtft = Math.max(0.05, reqDelta / 1000);
    }
    speedState.phase = 'streaming';
    speedState.ttftSec = nextTtft;
    speedState.streamStartMs = firstTokenMs;
    speedState.lastDeltaMs = firstTokenMs;
    speedState.activeStreamMs = 0;
    speedState.measuredTokens = 0;
    speedState.measuredChars = 0;
    speedState.measuredMs = 0;
    speedState.chunkCount = 0;
    speedState.firstChunkTokens = 0;
    speedState.firstChunkChars = 0;
    speedState.isPausedForTool = false;
    startFastPollIfNeeded();
    resetSettleIdleTimer();
    renderCapsuleOnly();
  }

  function recordStreamDelta(deltaText, nowMs = performance.now(), kind = 'answer') {
    if (speedState.phase === 'idle' || speedState.phase === 'settled') {
      enterWaitingState(nowMs);
    }
    if (speedState.phase === 'waiting') {
      enterStreamingState(nowMs);
    }
    if (fastSettleTimer) {
      clearTimeout(fastSettleTimer);
      fastSettleTimer = null;
    }

    const est = estimateTokens(deltaText);
    const isContiguous = speedState.chunkCount >= 1;
    const gap = isContiguous ? Math.max(0, nowMs - speedState.lastDeltaMs) : 0;
    if (isContiguous) {
      if (gap > 0 && gap <= 700) {
        // Pure contiguous token-streaming interval: include both elapsed ms and delta tokens
        speedState.activeStreamMs += gap;
        speedState.measuredMs += gap;
        speedState.measuredTokens += est.tokens;
        speedState.measuredChars += est.chars;
      } else {
        // Post-pause resumption chunk (>700ms tool/thinking gap): re-anchor segment without diluting or spiking rate
        speedState.activeStreamMs += 120;
      }
    }
    speedState.chunkCount += 1;
    speedState.isPausedForTool = false;

    if (speedState.chunkCount === 1) {
      speedState.firstChunkTokens = est.tokens;
      speedState.firstChunkChars = est.chars;
    }
    speedState.streamChars += est.chars;
    speedState.streamTokens += est.tokens;
    if (kind === 'thinking') speedState.streamThinkingTokens += est.tokens;
    else speedState.streamAnswerTokens += est.tokens;
    speedState.lastDeltaMs = nowMs;

    // Prefer contiguous-segment velocity (immune to initial snapshot & post-tool batch bursts)
    if (speedState.measuredMs >= 320 && speedState.measuredTokens >= 3) {
      const segSec = speedState.measuredMs / 1000;
      const instantTps = Math.min(180, speedState.measuredTokens / segSec);
      const instantCps = Math.min(300, speedState.measuredChars / segSec);
      speedState.emaTps =
        speedState.emaTps == null ? instantTps : speedState.emaTps * 0.58 + instantTps * 0.42;
      speedState.emaCps =
        speedState.emaCps == null ? instantCps : speedState.emaCps * 0.58 + instantCps * 0.42;
    } else if (speedState.chunkCount >= 2 && speedState.activeStreamMs >= 380 && speedState.measuredMs === 0) {
      const activeSec = speedState.activeStreamMs / 1000;
      const effTokens =
        speedState.firstChunkTokens > 20
          ? Math.max(1, speedState.streamTokens - speedState.firstChunkTokens)
          : speedState.streamTokens;
      const effChars =
        speedState.firstChunkTokens > 20
          ? Math.max(1, speedState.streamChars - speedState.firstChunkChars)
          : speedState.streamChars;
      const instantTps = Math.min(180, effTokens / activeSec);
      const instantCps = Math.min(300, effChars / activeSec);
      speedState.emaTps =
        speedState.emaTps == null ? instantTps : speedState.emaTps * 0.55 + instantTps * 0.45;
      speedState.emaCps =
        speedState.emaCps == null ? instantCps : speedState.emaCps * 0.55 + instantCps * 0.45;
    }

    resetSettleIdleTimer();
    renderCapsuleOnly();
  }

  function settleStream(endMs = performance.now()) {
    if (speedState.phase !== 'streaming' && speedState.phase !== 'waiting') return;
    clearSpeedTimers();
    const settledMsgId = speedState.streamMsgId;
    speedState.waitStartMs = 0;
    speedState.sseActive = false;
    speedState.sseHandoffUntil = 0;
    speedState.sawBreakBtn = false;
    speedState.isPausedForTool = false;
    speedState.isAsyncPoll = false;

    const lastAssist = getLastAssistantSnapshot(domConversationSnapshot);
    const storeLastAssist = [...(conversationSnapshot.turns || [])].reverse().find((t) => t.role === 'assistant') || null;

    // Zero-delta guard: a background/heartbeat SSE stream that emitted zero chunks and grew no new message must never record an old DOM reply
    if (
      speedState.streamTokens === 0 &&
      speedState.chunkCount === 0 &&
      lastAssist.count <= speedState.baselineAssistantCount &&
      lastAssist.lastChars <= speedState.baselineAssistantChars
    ) {
      enterIdleState();
      return;
    }

    const storeGenTokens = storeLastAssist
      ? (storeLastAssist.assistantTokens || 0) + (storeLastAssist.thinkingTokens || 0)
      : 0;
    const storeGenChars = storeLastAssist
      ? String(storeLastAssist.text || '').length + String(storeLastAssist.thinkingText || '').length
      : 0;
    const finalChars = Math.max(speedState.streamChars, lastAssist.lastChars, speedState.streamChars === 0 ? storeGenChars : 0);
    const finalTokens = Math.max(speedState.streamTokens, lastAssist.lastTokens, speedState.streamTokens === 0 ? storeGenTokens : 0);
    const hasMeasuredSeg = speedState.measuredMs >= 280 && speedState.measuredTokens >= 3;
    const rawElapsedMs = hasMeasuredSeg
      ? speedState.measuredMs
      : speedState.activeStreamMs > 0
        ? speedState.activeStreamMs
        : endMs - (speedState.streamStartMs || endMs);
    const validRate = hasMeasuredSeg || (speedState.chunkCount >= 2 && speedState.activeStreamMs >= 280);
    const activeSec = Math.max(0.35, rawElapsedMs / 1000);

    const effTokens = hasMeasuredSeg
      ? speedState.measuredTokens
      : validRate && speedState.firstChunkTokens > 20
        ? Math.max(1, finalTokens - speedState.firstChunkTokens)
        : finalTokens;
    const effChars = hasMeasuredSeg
      ? speedState.measuredChars
      : validRate && speedState.firstChunkTokens > 20
        ? Math.max(1, finalChars - speedState.firstChunkChars)
        : finalChars;
    const fallbackTps = Math.min(180, effTokens / activeSec);
    const fallbackCps = Math.min(300, effChars / activeSec);
    speedState.phase = 'settled';
    speedState.settledTps = hasMeasuredSeg
      ? Math.min(180, speedState.measuredTokens / (speedState.measuredMs / 1000))
      : speedState.emaTps ?? (validRate ? fallbackTps : null);
    speedState.settledCps = hasMeasuredSeg
      ? Math.min(300, speedState.measuredChars / (speedState.measuredMs / 1000))
      : speedState.emaCps ?? (validRate ? fallbackCps : null);

    const turnUid =
      storeLastAssist?.domId ||
      settledMsgId ||
      `${currentRoute}:a${Math.max(1, lastAssist.count || conversationSnapshot.turns.length)}`;
    const turnHash = fnv1aHex(turnUid);
    const sig = `${turnHash}:${finalChars}`;
    if (
      sig !== speedState.recordedTurnSignature &&
      finalTokens > 0 &&
      (conversationSnapshot.turns.length > 0 || lastAssist.count > 0) &&
      (lastAssist.count > 0 || Boolean(storeLastAssist))
    ) {
      speedState.recordedTurnSignature = sig;
      const settledModel = storeLastAssist?.officialModel || detectCurrentModelName();
      recordSettledTurn(finalTokens, finalChars, {
        turnHash,
        tps: validRate ? speedState.settledTps : null,
        ttftSec: speedState.ttftSec ?? storeLastAssist?.officialTtftSec ?? null,
        model: settledModel,
        quotaCost:
          storeLastAssist?.officialQuota && !storeLastAssist.officialQuota.free
            ? storeLastAssist.officialQuota.cost
            : null,
      });
      if (postTurnQuotaTimer) clearTimeout(postTurnQuotaTimer);
      postTurnQuotaTimer = setTimeout(() => {
        postTurnQuotaTimer = null;
        if (!tornDown) syncRuntimeMeta({ includeQuota: true, includeConversation: true, force: true });
      }, 1200);
    }

    speedState.streamMsgId = '';
    scheduleAutoHideIfNeeded();
    renderAll();
  }

  function resetSettleIdleTimer() {
    if (settleIdleTimer) clearTimeout(settleIdleTimer);
    settleIdleTimer = setTimeout(() => {
      if (tornDown || speedState.phase !== 'streaming') return;
      const now = performance.now();
      const generatingDom = isDoubaoGeneratingDom();
      // Never settle mid-turn while Doubao's stop/break button is still active (up to 10 min for long Slides/Agent tasks)
      if (generatingDom && now - (speedState.streamStartMs || now) < 600000) {
        if (now - speedState.lastDeltaMs > 1500 && !speedState.isPausedForTool) {
          speedState.isPausedForTool = true;
          renderCapsuleOnly();
        }
        resetSettleIdleTimer();
        return;
      }
      if (!generatingDom && speedState.streamTokens === 0 && speedState.chunkCount === 0) {
        enterIdleState();
        return;
      }
      if (!speedState.sseActive) {
        settleStream(now);
      } else if (now - speedState.lastDeltaMs > 2500) {
        settleStream(now);
      } else {
        resetSettleIdleTimer();
      }
    }, 1600);
  }

  function scheduleScan() {
    if (tornDown) return;
    const now = performance.now();
    const minInterval =
      speedState.phase === 'waiting' || speedState.phase === 'streaming' ? 100 : 220;
    const elapsed = now - lastScanMs;
    if (elapsed >= minInterval && !scanTimer) {
      lastScanMs = now;
      refreshConversationAndCheckGrowth();
      return;
    }
    if (!scanTimer) {
      const waitMs = Math.max(20, minInterval - elapsed);
      scanTimer = setTimeout(() => {
        scanTimer = null;
        if (!tornDown) {
          lastScanMs = performance.now();
          refreshConversationAndCheckGrowth();
        }
      }, waitMs);
    }
  }

  function sampleAssistantTailText(snap, charLen) {
    const lastTurn = [...snap.turns].reverse().find((t) => t.role === 'assistant');
    if (lastTurn && lastTurn.text) {
      return lastTurn.text.slice(-Math.max(1, charLen));
    }
    return 'a'.repeat(Math.max(1, charLen));
  }

  function refreshConversationAndCheckGrowth() {
    if (tornDown) return;
    const nextRoute = `${location.pathname}${location.search}`;
    const prevDomSnapshot = domConversationSnapshot;
    const prevLast = getLastAssistantSnapshot(prevDomSnapshot);

    if (nextRoute !== currentRoute) {
      currentRoute = nextRoute;
      runtimeState.storeActive = false;
      runtimeState.storeRoute = '';
      domConversationSnapshot = extractConversation();
      conversationSnapshot = domConversationSnapshot;
      const currLast = getLastAssistantSnapshot(domConversationSnapshot);
      const genDom = isDoubaoGeneratingDom();
      const recentWait =
        (speedState.phase === 'waiting' || speedState.phase === 'streaming') &&
        performance.now() - (speedState.waitStartMs || speedState.streamStartMs) < 10000 &&
        domConversationSnapshot.turns.length <= 3;

      if (genDom || recentWait) {
        speedState.sawBreakBtn = genDom;
        if (currLast.count === 0) {
          speedState.baselineAssistantCount = 0;
          speedState.baselineAssistantChars = 0;
        } else if (currLast.lastChars > 0) {
          if (speedState.phase === 'waiting') {
            speedState.baselineAssistantCount = 0;
            speedState.baselineAssistantChars = 0;
          }
          recordStreamDelta(
            sampleAssistantTailText(domConversationSnapshot, currLast.lastChars),
            performance.now()
          );
        }
        renderAll();
        syncRuntimeMeta({ includeQuota: false, includeConversation: true });
        return;
      }

      routeSettledAt = performance.now() + 1500;
      enterIdleState();
      renderAll();
      syncRuntimeMeta({ includeQuota: false, includeConversation: true });
      return;
    }

    domConversationSnapshot = extractConversation();
    if (!runtimeState.storeActive || runtimeState.storeRoute !== nextRoute) {
      conversationSnapshot = domConversationSnapshot;
    }
    const currLast = getLastAssistantSnapshot(domConversationSnapshot);

    if (!speedState.sseActive) {
      const genDom = isDoubaoGeneratingDom();
      const deltaChars =
        currLast.count > prevLast.count
          ? currLast.lastChars
          : Math.max(0, currLast.lastChars - prevLast.lastChars);

      if (speedState.phase === 'idle' || speedState.phase === 'settled') {
        if (genDom) {
          consecutiveIdleGrowth = 0;
          enterWaitingState(performance.now(), prevDomSnapshot);
          if (deltaChars > 0) {
            recordStreamDelta(
              sampleAssistantTailText(domConversationSnapshot, deltaChars),
              performance.now()
            );
          }
        } else if (document.readyState === 'complete' && performance.now() > routeSettledAt) {
          const incrementalSameTurn =
            currLast.count > 0 &&
            currLast.count === prevLast.count &&
            deltaChars > 0 &&
            deltaChars < 500;
          if (incrementalSameTurn) {
            consecutiveIdleGrowth += 1;
            if (consecutiveIdleGrowth >= 2) {
              consecutiveIdleGrowth = 0;
              enterWaitingState(performance.now(), prevDomSnapshot);
              recordStreamDelta(
                sampleAssistantTailText(domConversationSnapshot, deltaChars),
                performance.now()
              );
            }
          } else {
            consecutiveIdleGrowth = 0;
          }
        } else {
          consecutiveIdleGrowth = 0;
        }
      } else if (speedState.phase === 'waiting') {
        if (genDom) speedState.sawBreakBtn = true;
        const grew =
          currLast.count > speedState.baselineAssistantCount ||
          (currLast.count === speedState.baselineAssistantCount &&
            currLast.lastChars > speedState.baselineAssistantChars);
        if (grew) {
          const growChars =
            currLast.count > prevLast.count
              ? currLast.lastChars
              : currLast.count > speedState.baselineAssistantCount
                ? Math.max(1, deltaChars || currLast.lastChars)
                : Math.max(1, deltaChars || currLast.lastChars - speedState.baselineAssistantChars);
          recordStreamDelta(
            sampleAssistantTailText(domConversationSnapshot, growChars),
            performance.now()
          );
        } else if (speedState.sawBreakBtn && !genDom && performance.now() - speedState.waitStartMs > 450) {
          enterIdleState();
        }
      } else if (speedState.phase === 'streaming') {
        if (genDom) speedState.sawBreakBtn = true;
        if (deltaChars > 0) {
          recordStreamDelta(
            sampleAssistantTailText(domConversationSnapshot, deltaChars),
            performance.now()
          );
        } else if (speedState.sawBreakBtn && !genDom && !fastSettleTimer) {
          fastSettleTimer = setTimeout(() => {
            fastSettleTimer = null;
            if (
              !tornDown &&
              speedState.phase === 'streaming' &&
              !isDoubaoGeneratingDom() &&
              performance.now() - speedState.lastDeltaMs >= 300
            ) {
              settleStream(performance.now());
            }
          }, 350);
        }
      }
    }

    renderAll();
  }

  // --- UI Mounting (Shadow DOM — Magpie Design Language) ---
  let hostEl = null;
  let shadow = null;
  let els = {};

  function buildStyles() {
    return `
      :host {
        all: initial;
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 1000;
        font-family: "Segoe UI Variable Text", "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", system-ui, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      :host(.modal-open) {
        z-index: 2147483000;
      }
      .dbcv-wrap {
        --bg: #1b1c20;
        --bg-panel: rgba(27, 28, 32, 0.94);
        --card: #24252b;
        --card-2: #1f2025;
        --pill: #2e2f36;
        --pill-hover: #383942;
        --seg-track: rgba(255, 255, 255, 0.045);
        --seg-thumb: rgba(255, 255, 255, 0.14);
        --seg-edge: inset 0 0.5px 0 rgba(255, 255, 255, 0.09), 0 1px 2px rgba(0, 0, 0, 0.3);
        --line: rgba(255, 255, 255, 0.085);
        --line-2: rgba(255, 255, 255, 0.055);
        --fg: #ededf1;
        --fg-2: #b9b9c1;
        --muted: #8e8e98;
        --faint: #62626c;
        --accent: #a5b4fc;
        --accent-soft: #2b2c47;
        --accent-fg: #14142a;
        --green: #6fd99b;
        --green-soft: #1e3a2b;
        --amber: #f2b544;
        --amber-soft: #3f3220;
        --red: #f28b82;
        --red-soft: #45272a;
        --c1: #a5b4fc;
        --c2: #7dd3fc;
        --c3: #6ee7b7;
        --c4: #fcd34d;
        --c5: #f9a8d4;
        --c6: #c4b5fd;
        --k-system: #38bdf8;
        --k-user: #a5b4fc;
        --k-assistant: #6ee7b7;
        --k-thinking: #c4b5fd;
        --k-media: #fcd34d;
        --k-free: rgba(255, 255, 255, 0.065);
        --code: "Cascadia Mono", Consolas, "Microsoft YaHei UI", "Microsoft YaHei", monospace;
        --shadow: 0 18px 48px rgba(0, 0, 0, 0.54), 0 2px 10px rgba(0, 0, 0, 0.28), 0 0 0 0.5px rgba(255, 255, 255, 0.09);
        color: var(--fg);
        font-size: 12.5px;
        line-height: 1.4;
      }
      .dbcv-wrap.light {
        --bg: #f4f4f6;
        --bg-panel: rgba(255, 255, 255, 0.94);
        --card: #ffffff;
        --card-2: #f9f9fb;
        --pill: #f1f1f4;
        --pill-hover: #e7e7ec;
        --seg-track: #e6e6eb;
        --seg-thumb: #ffffff;
        --seg-edge: 0 1px 2px rgba(0, 0, 0, 0.12), 0 0 0 0.5px rgba(0, 0, 0, 0.06);
        --line: #e3e3e8;
        --line-2: #ececf0;
        --fg: #1c1c21;
        --fg-2: #4b4b53;
        --muted: #76767f;
        --faint: #a7a7b0;
        --accent: #4f46e5;
        --accent-soft: #eeedfd;
        --accent-fg: #ffffff;
        --green: #189a58;
        --green-soft: #e4f6ec;
        --amber: #b45309;
        --amber-soft: #fbf0df;
        --red: #d64545;
        --red-soft: #fbe9e9;
        --c1: #4f46e5;
        --c2: #0ea5e9;
        --c3: #10b981;
        --c4: #f59e0b;
        --c5: #ec4899;
        --c6: #8b5cf6;
        --k-system: #0284c7;
        --k-user: #4f46e5;
        --k-assistant: #10b981;
        --k-thinking: #8b5cf6;
        --k-media: #f59e0b;
        --k-free: rgba(28, 28, 33, 0.075);
        --shadow: 0 16px 44px rgba(20, 22, 30, 0.15), 0 2px 8px rgba(20, 22, 30, 0.06), 0 0 0 0.5px rgba(20, 22, 30, 0.09);
      }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      code { font-family: var(--code); font-size: 11px; }

      /* Inline / Floating Capsule */
      .capsule {
        position: fixed;
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        height: 29px;
        padding: 0 10px;
        border-radius: 999px;
        background: var(--bg-panel);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        color: var(--fg);
        user-select: none;
        cursor: pointer;
        max-width: calc(100vw - 20px);
        overflow: hidden;
        transition: opacity 0.16s ease, border-color 0.16s ease, background 0.16s ease;
        font-variant-numeric: tabular-nums;
        font-size: 11.5px;
      }
      .capsule:hover { border-color: var(--accent); }
      .capsule.yield-hidden { opacity: 0 !important; pointer-events: none !important; }
      .capsule.inline-toolbar {
        height: 25px;
        padding: 0 8px;
        gap: 5px;
        font-size: 11px;
        background: rgba(255, 255, 255, 0.055);
        border-color: var(--line);
        box-shadow: none;
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }
      .light .capsule.inline-toolbar {
        background: rgba(28, 28, 33, 0.045);
        border-color: rgba(28, 28, 33, 0.11);
      }
      .capsule.inline-toolbar:hover {
        background: var(--pill-hover);
        border-color: var(--accent);
      }
      .capsule.inline-toolbar .ctx-ring-sm { width: 13px; height: 13px; }
      .capsule.inline-toolbar .sep { height: 10px; }
      .capsule.tier-compact #exportSep,
      .capsule.tier-compact #quickExportBtn,
      .capsule.tier-compact #ctxWarn { display: none; }
      .capsule.tier-slim #exportSep,
      .capsule.tier-slim #quickExportBtn,
      .capsule.tier-slim #ctxWarn,
      .capsule.tier-slim .quota-mini-bar { display: none; }
      .capsule.tier-slim.is-idle #speedText,
      .capsule.tier-slim.is-idle #speedSep { display: none; }
      .capsule.tier-ultra #exportSep,
      .capsule.tier-ultra #quickExportBtn,
      .capsule.tier-ultra #ctxWarn,
      .capsule.tier-ultra #quotaSlot,
      .capsule.tier-ultra #quotaSep { display: none; }

      .sep { width: 1px; height: 11px; background: var(--line); flex: none; }
      .speed-slot, .ctx-slot, .quota-slot {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-weight: 500;
        white-space: nowrap;
      }
      .quota-slot { color: var(--fg-2); }
      .quota-mini-bar {
        width: 18px;
        height: 4px;
        border-radius: 2px;
        background: var(--k-free);
        overflow: hidden;
        display: inline-block;
        flex: none;
      }
      .quota-mini-bar > i {
        display: block;
        height: 100%;
        border-radius: 2px;
        background: var(--green);
      }
      .dot {
        width: 6.5px;
        height: 6.5px;
        border-radius: 50%;
        background: var(--muted);
        flex: none;
      }
      .dot.waiting { background: var(--amber); animation: dbcvPulse 1.1s infinite ease-in-out; }
      .dot.streaming { background: var(--accent); animation: dbcvPulse 0.8s infinite ease-in-out; }
      .dot.settled, .dot.ready { background: var(--green); }
      .dot.ready { opacity: 0.8; }
      @keyframes dbcvPulse {
        0%, 100% { transform: scale(0.9); opacity: 0.65; }
        50% { transform: scale(1.22); opacity: 1; }
      }
      .ctx-ring-sm { width: 14px; height: 14px; transform: rotate(-90deg); flex: none; }
      .warn-pill {
        font-size: 10px;
        padding: 1px 6px;
        border-radius: 999px;
        background: var(--red-soft);
        color: var(--red);
        font-weight: 600;
      }
      .cap-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 19px;
        height: 19px;
        border-radius: 5px;
        border: none;
        background: transparent;
        color: var(--muted);
        cursor: pointer;
        padding: 0;
      }
      .cap-btn:hover { color: var(--fg); background: var(--pill); }

      /* Zero-blocking Magpie Hover Quick-HUD Popover */
      .quick-pop {
        position: fixed;
        pointer-events: none;
        width: 300px;
        padding: 11px 13px;
        border-radius: 12px;
        background: var(--bg-panel);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        color: var(--fg);
        font-variant-numeric: tabular-nums;
        display: flex;
        flex-direction: column;
        gap: 9px;
        z-index: 1001;
        animation: dbcvPopIn 0.14s ease-out;
      }
      @keyframes dbcvPopIn {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .qp-head {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }
      .qp-head b { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .qp-head .qp-tag {
        margin-left: auto;
        flex: none;
        font-size: 10px;
        padding: 1px 6px;
        border-radius: 5px;
        background: var(--pill);
        color: var(--fg-2);
        font-family: var(--code);
      }
      .qp-section { display: flex; flex-direction: column; gap: 6px; padding-top: 7px; border-top: 1px solid var(--line-2); }
      .qp-row { display: flex; flex-direction: column; gap: 3px; }
      .qp-row-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 11px; }
      .qp-row-top .k { color: var(--fg-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .qp-row-top .v { color: var(--fg); font-weight: 600; white-space: nowrap; }
      .qp-bar { height: 5px; border-radius: 3px; background: var(--k-free); overflow: hidden; }
      .qp-bar > i { display: block; height: 100%; border-radius: 3px; }
      .qp-sub { font-size: 10.5px; color: var(--muted); display: flex; justify-content: space-between; gap: 6px; }
      .qp-foot { font-size: 10.5px; color: var(--faint); text-align: right; }

      /* Magpie Tactile Segmented Controls (.segs) */
      .segs {
        display: inline-flex;
        align-items: center;
        gap: 1px;
        padding: 2px;
        border-radius: 8px;
        background: var(--seg-track);
        border: 1px solid var(--line-2);
      }
      .segs .opt {
        border: none;
        background: transparent;
        color: var(--muted);
        height: 22px;
        padding: 0 9px;
        border-radius: 6px;
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        transition: color 0.12s ease, background 0.12s ease;
        font-family: inherit;
      }
      .segs .opt:hover { color: var(--fg); }
      .segs .opt.active {
        background: var(--seg-thumb);
        color: var(--fg);
        font-weight: 600;
        box-shadow: var(--seg-edge);
      }

      /* Modal Shell */
      .modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(10, 11, 15, 0.56);
        backdrop-filter: blur(5px);
        -webkit-backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: auto;
        padding: 16px;
      }
      .modal {
        width: min(820px, 95vw);
        max-height: min(760px, 92vh);
        background: var(--bg);
        border: 1px solid var(--line);
        border-radius: 16px;
        box-shadow: var(--shadow);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        color: var(--fg);
      }
      .modal-head {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--line);
        background: var(--card-2);
      }
      .brand-title {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 13.5px;
        font-weight: 600;
        letter-spacing: -0.01em;
      }
      .brand-badge {
        font-family: var(--code);
        font-size: 10.5px;
        padding: 1px 6px;
        border-radius: 6px;
        background: var(--pill);
        color: var(--fg-2);
        font-weight: 500;
        cursor: pointer;
        border: 1px solid transparent;
        transition: border-color 0.12s ease, color 0.12s ease;
      }
      .brand-badge:hover { border-color: var(--accent); color: var(--fg); }
      .head-update-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 22px;
        padding: 0 8px;
        border-radius: 999px;
        border: 1px solid var(--line);
        background: var(--pill);
        color: var(--fg-2);
        font-size: 10.5px;
        font-weight: 500;
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
        transition: border-color 0.14s ease, color 0.14s ease, background 0.14s ease, filter 0.14s ease;
      }
      .head-update-pill:hover { border-color: var(--accent); color: var(--fg); background: var(--pill-hover); }
      .head-update-pill.has-new {
        border-color: color-mix(in srgb, var(--green) 46%, transparent);
        background: var(--green-soft);
        color: var(--green);
        font-weight: 600;
      }
      .head-update-pill.has-new:hover { filter: brightness(1.08); }
      .head-update-pill.checking svg { animation: dbcvSpin 0.8s linear infinite; }
      .modal-head .grow { flex: 1; }
      @media (max-width: 640px) {
        .modal-head { flex-wrap: wrap; gap: 8px; padding: 10px 12px; }
        .modal-head #tabBar {
          order: 4;
          width: 100%;
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
        .modal-head #tabBar .opt { padding: 0 4px; font-size: 11px; text-align: center; }
        .brand-title { font-size: 12.5px; gap: 6px; }
        .head-update-pill span { display: none; }
      }
      .close-btn {
        border: 1px solid var(--line);
        background: var(--pill);
        color: var(--fg-2);
        width: 26px;
        height: 26px;
        border-radius: 7px;
        cursor: pointer;
        font-size: 15px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .close-btn:hover { background: var(--pill-hover); color: var(--fg); }
      .modal-body {
        padding: 12px 16px 14px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 10px;
        scrollbar-width: thin;
        scrollbar-color: rgba(148, 163, 184, 0.28) transparent;
      }
      .modal-body::-webkit-scrollbar { width: 6px; height: 6px; }
      .modal-body::-webkit-scrollbar-track { background: transparent; }
      .modal-body::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.24);
        border-radius: 999px;
      }
      .modal-body::-webkit-scrollbar-thumb:hover {
        background: rgba(148, 163, 184, 0.42);
      }

      /* GitHub Update & Sync Card */
      .update-card {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        font-variant-numeric: tabular-nums;
      }
      .update-card.has-update {
        border-color: color-mix(in srgb, var(--green) 42%, var(--line));
      }
      .uc-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .uc-repo {
        font-family: var(--code);
        font-size: 12px;
        font-weight: 600;
        color: var(--fg);
        cursor: pointer;
      }
      .uc-repo:hover { color: var(--accent); text-decoration: underline; }
      .uc-mode {
        margin-left: auto;
        font-size: 10.5px;
        padding: 2px 7px;
        border-radius: 999px;
        background: var(--pill);
        color: var(--fg-2);
      }
      .uc-mode.daemon { background: var(--green-soft); color: var(--green); }
      .uc-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 11.5px;
        color: var(--fg-2);
      }
      .uc-status.ok { color: var(--green); font-weight: 600; }
      .uc-status.new { color: var(--amber); font-weight: 600; }
      .uc-status.err { color: var(--red); }
      .uc-notes {
        font-size: 11px;
        color: var(--fg-2);
        background: var(--card-2);
        border: 1px solid var(--line-2);
        border-radius: 8px;
        padding: 8px 10px;
        max-height: 92px;
        overflow-y: auto;
        white-space: pre-wrap;
        line-height: 1.45;
      }
      .uc-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

      /* Magpie Official Allowances / Quota Card */
      .mag-quota-card {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 13px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-variant-numeric: tabular-nums;
      }
      .mq-head {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .mq-head b { font-size: 13px; font-weight: 600; }
      .mq-plan {
        font-size: 11px;
        padding: 1px 7px;
        border-radius: 999px;
        background: var(--accent-soft);
        color: var(--accent);
        font-weight: 500;
      }
      .mq-until { font-size: 11px; color: var(--muted); }
      .mq-head .grow { flex: 1; }
      .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 6px;
        border: 1px solid var(--line);
        background: var(--pill);
        color: var(--fg-2);
        cursor: pointer;
        padding: 0;
      }
      .icon-btn:hover { background: var(--pill-hover); color: var(--fg); }
      .icon-btn.spinning svg { animation: dbcvSpin 0.8s linear infinite; }
      @keyframes dbcvSpin { to { transform: rotate(360deg); } }

      .quota-windows {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
        gap: 10px 16px;
      }
      .q-win {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 9px 11px;
        border-radius: 10px;
        background: var(--card-2);
        border: 1px solid var(--line-2);
      }
      .q-win.priority {
        border-color: color-mix(in srgb, var(--accent) 32%, var(--line));
      }
      .q-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 11.5px;
      }
      .q-name { font-weight: 600; color: var(--fg); display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
      .q-badge {
        font-size: 10px;
        padding: 1px 5px;
        border-radius: 4px;
        background: var(--pill);
        color: var(--fg-2);
        font-weight: 500;
        flex: none;
      }
      .q-badge.hot { background: var(--accent-soft); color: var(--accent); }
      .q-pct { font-weight: 700; font-size: 12px; white-space: nowrap; }
      .q-track {
        height: 6px;
        border-radius: 3px;
        background: var(--k-free);
        overflow: hidden;
      }
      .q-track > i {
        display: block;
        height: 100%;
        border-radius: 3px;
        transition: width 0.3s ease;
      }
      .q-sub {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-size: 11px;
        color: var(--muted);
      }
      .q-pace {
        font-size: 10.5px;
        padding: 0 5px;
        border-radius: 4px;
        background: var(--pill);
        color: var(--fg-2);
      }
      .mq-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 8px;
        border-top: 1px solid var(--line-2);
        font-size: 11px;
        color: var(--muted);
      }
      .mq-foot code {
        background: var(--pill);
        color: var(--fg-2);
        padding: 1px 6px;
        border-radius: 5px;
      }

      /* Magpie Signature Context Window Card (.ctx-card) */
      .ctx-card {
        position: relative;
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 13px;
        padding: 13px 15px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        font-variant-numeric: tabular-nums;
      }
      .ctx-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .ctx-head .grow { flex: 1; }
      .ctx-title { font-size: 13px; font-weight: 600; color: var(--fg); }
      .ctx-model {
        font-family: var(--code);
        font-size: 11px;
        color: var(--fg-2);
        background: var(--pill);
        padding: 2px 7px;
        border-radius: 5px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 260px;
      }
      .ctx-state {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 20px;
        padding: 0 8px;
        border-radius: 10px;
        font-size: 11px;
        font-weight: 500;
        background: var(--pill);
        color: var(--fg-2);
        flex: none;
      }
      .ctx-state i { width: 6px; height: 6px; border-radius: 50%; background: var(--faint); }
      .ctx-state.live { background: var(--green-soft); color: var(--green); }
      .ctx-state.live i { background: var(--green); animation: dbcvPulse 1.2s infinite ease-in-out; }
      .ctx-state.synced i { background: var(--green); }

      .ctx-top {
        display: grid;
        grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr);
        gap: 12px 24px;
      }
      @media (max-width: 580px) { .ctx-top { grid-template-columns: 1fr; } }
      .ctx-stat { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .ctx-k {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 10.5px;
        font-weight: 600;
        color: var(--muted);
      }
      .ctx-health {
        height: 17px;
        display: inline-flex;
        align-items: center;
        padding: 0 7px;
        border-radius: 9px;
        font-size: 10px;
        font-weight: 600;
      }
      .ctx-health.ok { background: var(--green-soft); color: var(--green); }
      .ctx-health.warn { background: var(--amber-soft); color: var(--amber); }
      .ctx-health.bad { background: var(--red-soft); color: var(--red); }
      .ctx-big {
        display: flex;
        align-items: baseline;
        gap: 6px;
        color: var(--muted);
        font-size: 12.5px;
        white-space: nowrap;
      }
      .ctx-big b {
        font-size: 24px;
        line-height: 1.1;
        font-weight: 650;
        letter-spacing: -0.02em;
        color: var(--fg);
      }
      .ctx-sub {
        font-size: 11px;
        color: var(--muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ctx-bar {
        position: relative;
        height: 5px;
        border-radius: 3px;
        background: var(--k-free);
        overflow: hidden;
        margin: 2px 0;
      }
      .ctx-bar > i {
        position: absolute;
        inset: 0 auto 0 0;
        border-radius: 3px;
        background: var(--green);
        transition: width 0.25s ease;
      }

      /* 200-cell (25x8) Magpie Waffle Grid */
      .ctx-waffle {
        display: grid;
        grid-template-columns: repeat(25, minmax(0, 1fr));
        gap: 2.5px;
      }
      .ctx-waffle > i {
        aspect-ratio: 1;
        border-radius: 2.5px;
        background: var(--k, var(--k-free));
        transition: opacity 0.14s ease, transform 0.14s ease;
      }
      .ctx-waffle > i.k-system { --k: var(--k-system); cursor: pointer; }
      .ctx-waffle > i.k-user { --k: var(--k-user); cursor: pointer; }
      .ctx-waffle > i.k-assistant { --k: var(--k-assistant); cursor: pointer; }
      .ctx-waffle > i.k-thinking { --k: var(--k-thinking); cursor: pointer; }
      .ctx-waffle > i.k-media { --k: var(--k-media); cursor: pointer; }
      .ctx-waffle > i.free { --k: var(--k-free); }
      .ctx-waffle[data-f] > i { opacity: 0.18; }
      .ctx-waffle[data-f="system"] > i.k-system,
      .ctx-waffle[data-f="user"] > i.k-user,
      .ctx-waffle[data-f="assistant"] > i.k-assistant,
      .ctx-waffle[data-f="thinking"] > i.k-thinking,
      .ctx-waffle[data-f="media"] > i.k-media,
      .ctx-waffle[data-f="free"] > i.free { opacity: 1; }
      .ctx-waffle > i:hover { transform: scale(1.18); }

      .ctx-tip {
        position: absolute;
        z-index: 6;
        min-width: 170px;
        max-width: 260px;
        padding: 7px 10px;
        border-radius: 9px;
        background: #141418;
        color: #ededf1;
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
        font-size: 11.5px;
        pointer-events: none;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .ctx-tip-head { display: flex; align-items: center; gap: 6px; }
      .ctx-tip-head .grow { flex: 1; }
      .ctx-tip-sub { color: #a1a1aa; font-size: 10.5px; }
      .light .ctx-tip {
        background: #ffffff;
        color: #1c1c21;
        border-color: #d8d8e0;
        box-shadow: 0 10px 26px rgba(20, 22, 30, 0.14);
      }
      .light .ctx-tip-sub { color: #666670; }

      i.pdot {
        display: inline-block;
        flex: none;
        width: 8px;
        height: 8px;
        border-radius: 2.5px;
        background: var(--k, var(--k-free));
      }
      i.pdot.k-system { --k: var(--k-system); }
      i.pdot.k-user { --k: var(--k-user); }
      i.pdot.k-assistant { --k: var(--k-assistant); }
      i.pdot.k-thinking { --k: var(--k-thinking); }
      i.pdot.k-media { --k: var(--k-media); }
      i.pdot.free { --k: var(--k-free); box-shadow: inset 0 0 0 1px var(--line); }

      .ctx-legend {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        margin-top: -4px;
      }
      .ctx-leg {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11.5px;
        color: var(--fg-2);
        cursor: pointer;
        padding: 1px 0;
      }
      .ctx-leg .v { color: var(--muted); }
      .ctx-leg:hover { color: var(--fg); }

      /* Session Growth Sparkline */
      .ctx-session {
        display: flex;
        align-items: center;
        gap: 10px;
        padding-top: 8px;
        border-top: 1px solid var(--line-2);
      }
      .ctx-spark { position: relative; flex: 1; height: 28px; display: block; }
      .ctx-spark svg { display: block; width: 100%; height: 100%; overflow: visible; }
      .ctx-spark .area { fill: color-mix(in srgb, var(--k-user) 16%, transparent); }
      .ctx-spark .line { fill: none; stroke: var(--k-user); stroke-width: 1.5; stroke-linejoin: round; }
      .ctx-spark .compact-mark { stroke: var(--amber); stroke-width: 1.25; stroke-dasharray: 2 2; opacity: 0.9; }

      /* Contents Part-by-Part Turn List */
      .ctx-contents {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-top: 10px;
        border-top: 1px solid var(--line-2);
      }
      .ctx-contents-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .ctx-contents-head .grow { flex: 1; }
      .ctx-search {
        height: 24px;
        width: 152px;
        padding: 0 8px;
        border-radius: 7px;
        border: 1px solid var(--line);
        background: var(--card-2);
        color: var(--fg);
        font-size: 11px;
        font-family: inherit;
        outline: none;
        transition: border-color 0.14s ease, width 0.16s ease;
      }
      .ctx-search::placeholder { color: var(--muted); }
      .ctx-search:focus { border-color: var(--accent); width: 184px; }
      .ctx-copy-btn {
        flex: none;
        border: 1px solid transparent;
        background: transparent;
        color: var(--muted);
        border-radius: 5px;
        padding: 1px 6px;
        font-size: 10px;
        cursor: pointer;
        font-family: inherit;
        opacity: 0;
        transition: opacity 0.12s ease, background 0.12s ease, color 0.12s ease;
      }
      .ctx-row:hover .ctx-copy-btn, .ctx-copy-btn:focus { opacity: 1; }
      .ctx-copy-btn:hover { background: var(--card); border-color: var(--line); color: var(--fg); }
      .ctx-detail-btn {
        flex: none;
        border: 1px solid var(--line-2);
        background: var(--card-2);
        color: var(--muted);
        border-radius: 5px;
        padding: 1px 6px;
        font-size: 10px;
        cursor: pointer;
        font-family: inherit;
        transition: background 0.12s ease, color 0.12s ease, border-color 0.12s ease;
      }
      .ctx-detail-btn:hover, .ctx-detail-btn.open { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
      .ctx-turn-drawer {
        margin: 2px 0 6px 14px;
        padding: 8px 10px;
        border-radius: 9px;
        background: var(--card-2);
        border: 1px solid var(--line);
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 11px;
        color: var(--fg-2);
        overflow-x: hidden;
        word-break: break-word;
      }
      .ctx-td-meta { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
      .ctx-td-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 1px 6px;
        border-radius: 5px;
        background: var(--pill);
        color: var(--fg-2);
        font-family: var(--code);
        font-size: 10px;
      }
      .ctx-td-chip.hi { background: var(--accent-soft); color: var(--accent); }
      .ctx-td-think {
        margin-top: 2px;
        padding: 6px 8px;
        border-radius: 7px;
        background: var(--bg);
        border: 1px solid var(--line-2);
        max-height: 112px;
        overflow-y: auto;
        font-size: 10.5px;
        line-height: 1.48;
        color: var(--muted);
        white-space: pre-wrap;
        word-break: break-word;
      }
      .ctx-td-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .ctx-rows { display: flex; flex-direction: column; gap: 2px; }
      .ctx-row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 28px;
        padding: 3px 7px;
        margin: 0 -7px;
        border-radius: 7px;
        font-size: 12px;
        cursor: pointer;
      }
      .ctx-row:hover { background: var(--pill); }
      .ctx-row-name {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: baseline;
        gap: 6px;
        overflow: hidden;
        white-space: nowrap;
      }
      .ctx-row-name b { font-weight: 500; color: var(--fg); flex: none; font-size: 11.5px; }
      .ctx-row-name span { color: var(--muted); font-size: 11.5px; overflow: hidden; text-overflow: ellipsis; }
      .ctx-tag {
        flex: none;
        font-family: var(--code);
        font-size: 10px;
        padding: 1px 5px;
        border-radius: 4px;
        background: var(--pill);
        color: var(--muted);
      }
      .ctx-qtag {
        flex: none;
        font-family: var(--code);
        font-size: 9.5px;
        padding: 1px 5px;
        border-radius: 4px;
        background: var(--green-soft);
        color: var(--green);
      }
      .ctx-qtag.paid {
        background: var(--amber-soft);
        color: var(--amber);
      }
      .ctx-mini {
        flex: none;
        width: 60px;
        height: 4px;
        border-radius: 2px;
        background: var(--k-free);
        overflow: hidden;
      }
      .ctx-mini > i { display: block; height: 100%; border-radius: 2px; background: var(--k, var(--accent)); }
      .ctx-mini > i.k-user { --k: var(--k-user); }
      .ctx-mini > i.k-assistant { --k: var(--k-assistant); }
      .ctx-mini > i.k-thinking { --k: var(--k-thinking); }
      .ctx-mini > i.k-media { --k: var(--k-media); }
      .ctx-v { flex: none; width: 46px; text-align: right; color: var(--fg-2); font-size: 11.5px; }
      .ctx-more {
        align-self: flex-start;
        border: none;
        background: transparent;
        color: var(--accent);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        padding: 4px 2px;
      }
      .ctx-more:hover { text-decoration: underline; }

      /* v1.6.0 Aurora Bento Multi-View Usage Analytics */
      .u-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      .u-topbar-right {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .u-scope-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        height: 26px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid var(--line);
        background: var(--card);
        color: var(--fg-2);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
        transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
      }
      .u-scope-btn:hover { border-color: var(--accent); color: var(--fg); }
      .u-scope-btn.merged {
        border-color: color-mix(in srgb, var(--accent) 44%, var(--line));
        background: color-mix(in srgb, var(--accent) 13%, var(--card));
        color: var(--accent);
        font-weight: 600;
      }
      .range-badge {
        font-size: 11px;
        color: var(--muted);
        padding: 3px 9px;
        border-radius: 999px;
        background: var(--card);
        border: 1px solid var(--line);
      }

      /* 4 Glowing Bento Hero Cards */
      .u-hero-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 9px;
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 680px) {
        .u-hero-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .u-hero {
        --hero-c: #818cf8;
        position: relative;
        overflow: hidden;
        border-radius: 13px;
        padding: 11px 12px 10px;
        background:
          radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, var(--hero-c) 17%, transparent) 0%, transparent 62%),
          linear-gradient(180deg, color-mix(in srgb, var(--hero-c) 7%, var(--card)) 0%, var(--card) 74%);
        border: 1px solid color-mix(in srgb, var(--hero-c) 24%, var(--line));
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        transition: border-color 0.16s ease, transform 0.16s ease;
      }
      .light .u-hero {
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8), 0 1px 3px rgba(15, 23, 42, 0.05);
      }
      .u-hero:hover { border-color: color-mix(in srgb, var(--hero-c) 52%, var(--line)); }
      .u-hero-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .u-hero-label { font-size: 11px; color: var(--fg-2); font-weight: 500; white-space: nowrap; }
      .u-hero-ico {
        width: 22px;
        height: 22px;
        border-radius: 7px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: color-mix(in srgb, var(--hero-c) 16%, transparent);
        color: var(--hero-c);
        flex: none;
      }
      .u-hero-mid {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 6px;
        min-height: 27px;
      }
      .u-hero-val {
        font-size: 20px;
        font-weight: 700;
        letter-spacing: -0.025em;
        line-height: 1.08;
        color: var(--fg);
        white-space: nowrap;
      }
      .u-hero-chip {
        font-size: 10px;
        font-weight: 600;
        padding: 2px 6px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--hero-c) 16%, transparent);
        color: var(--hero-c);
        white-space: nowrap;
      }
      .u-hero-spark { width: 56px; height: 22px; flex: none; display: block; overflow: visible; }
      .u-speed-meter {
        display: inline-flex;
        align-items: flex-end;
        gap: 2.5px;
        height: 16px;
        padding-bottom: 2px;
        flex: none;
      }
      .u-speed-meter > i {
        width: 3.5px;
        border-radius: 2px;
        background: var(--k-free);
        transition: background 0.2s ease;
      }
      .u-speed-meter > i.on { background: var(--hero-c); }
      .u-hero-sub {
        font-size: 10.5px;
        color: var(--muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* Bento Panel Card */
      .panel-card, .u-bento-card {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 13px;
        padding: 12px 14px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.045);
        font-variant-numeric: tabular-nums;
      }
      .light .panel-card, .light .u-bento-card {
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
      }
      .panel-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 10px;
      }
      .panel-title {
        font-size: 12.5px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .detail-pill {
        font-size: 11px;
        color: var(--accent);
        background: var(--accent-soft);
        padding: 2px 9px;
        border-radius: 999px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 340px;
      }
      .trend-svg { width: 100%; height: 138px; display: block; overflow: visible; }
      .wave-hit, .trend-bar { cursor: pointer; }
      .trend-bar-visual.bar-active { filter: brightness(1.18); }
      .trend-bar-visual.bar-dim { opacity: 0.55; }

      /* 24H Polar Radial Clock Layout */
      .u-clock-wrap {
        display: grid;
        grid-template-columns: 184px minmax(0, 1fr);
        gap: 14px;
        align-items: center;
        min-height: 138px;
      }
      @media (max-width: 600px) { .u-clock-wrap { grid-template-columns: 1fr; } }
      .u-clock-svg-box {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .u-clock-svg { width: 152px; height: 152px; display: block; overflow: visible; }
      .u-clock-wedge { cursor: pointer; transition: opacity 0.14s ease, filter 0.14s ease; }
      .u-clock-wedge:hover { filter: brightness(1.22); }
      .u-rhythm-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .u-rhythm-card {
        padding: 9px 10px;
        border-radius: 10px;
        background: var(--card-2);
        border: 1px solid var(--line-2);
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .u-rhythm-top { display: flex; justify-content: space-between; align-items: center; font-size: 11px; gap: 6px; }
      .u-rhythm-top b { color: var(--fg); font-weight: 600; }
      .u-rhythm-top span { color: var(--muted); font-size: 10.5px; }
      .u-rhythm-bar { height: 5px; border-radius: 3px; background: var(--k-free); overflow: hidden; }
      .u-rhythm-bar > i { display: block; height: 100%; border-radius: 3px; }
      .u-rhythm-sub { font-size: 10.5px; color: var(--muted); display: flex; justify-content: space-between; }

      /* Bottom Split Grid (14-week GitHub Heatmap + Donut) */
      .u-split-grid {
        display: grid;
        grid-template-columns: 1.32fr 1fr;
        gap: 10px;
      }
      @media (max-width: 660px) { .u-split-grid { grid-template-columns: 1fr; } }

      /* 5-Theme GitHub Contribution Heatmap (14 Weeks x 7 Days) */
      .u-hm-card {
        --hm-0: rgba(255, 255, 255, 0.055);
        --hm-1: #14462a;
        --hm-2: #1d6f42;
        --hm-3: #2ea043;
        --hm-4: #56d364;
      }
      .u-hm-card[data-hm-palette="violet"] { --hm-1: #2b2458; --hm-2: #4c3d99; --hm-3: #7c66dc; --hm-4: #b4a5ff; }
      .u-hm-card[data-hm-palette="ocean"]  { --hm-1: #133c55; --hm-2: #1b6ca8; --hm-3: #22a6f2; --hm-4: #7ce0ff; }
      .u-hm-card[data-hm-palette="amber"]  { --hm-1: #473014; --hm-2: #7c4f16; --hm-3: #c97d16; --hm-4: #fbbf24; }
      .u-hm-card[data-hm-palette="rose"]   { --hm-1: #4a1c33; --hm-2: #832854; --hm-3: #c83e7c; --hm-4: #f48fb1; }
      .light .u-hm-card {
        --hm-0: rgba(28, 28, 33, 0.065);
        --hm-1: #bbf7d0;
        --hm-2: #4ade80;
        --hm-3: #16a34a;
        --hm-4: #15803d;
      }
      .light .u-hm-card[data-hm-palette="violet"] { --hm-1: #ddd6fe; --hm-2: #a78bfa; --hm-3: #7c3aed; --hm-4: #5b21b6; }
      .light .u-hm-card[data-hm-palette="ocean"]  { --hm-1: #bae6fd; --hm-2: #38bdf8; --hm-3: #0284c7; --hm-4: #0369a1; }
      .light .u-hm-card[data-hm-palette="amber"]  { --hm-1: #fde68a; --hm-2: #fbbf24; --hm-3: #d97706; --hm-4: #b45309; }
      .light .u-hm-card[data-hm-palette="rose"]   { --hm-1: #fbcfe8; --hm-2: #f472b6; --hm-3: #db2777; --hm-4: #be185d; }

      .hm-pal-bar { display: inline-flex; align-items: center; gap: 5px; }
      .hm-pal-dot {
        width: 13px;
        height: 13px;
        border-radius: 50%;
        border: 1.5px solid transparent;
        padding: 0;
        cursor: pointer;
        transition: transform 0.12s ease, box-shadow 0.12s ease;
      }
      .hm-pal-dot:hover { transform: scale(1.18); }
      .hm-pal-dot.active {
        border-color: var(--fg);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--fg) 22%, transparent);
      }
      .u-hm-matrix-wrap {
        overflow-x: auto;
        padding-bottom: 2px;
      }
      .u-hm-months {
        display: grid;
        grid-template-columns: repeat(14, 1fr);
        gap: 3px;
        margin-left: 20px;
        margin-bottom: 4px;
        font-size: 9.5px;
        color: var(--muted);
        text-align: center;
        line-height: 1;
        min-width: 240px;
      }
      .u-hm-body {
        display: flex;
        align-items: stretch;
        gap: 6px;
        min-width: 260px;
      }
      .u-hm-dows {
        display: grid;
        grid-template-rows: repeat(7, 15px);
        gap: 3px;
        width: 14px;
        font-size: 9.5px;
        color: var(--muted);
        text-align: right;
        align-items: center;
        flex: none;
      }
      .u-hm-grid {
        flex: 1;
        display: grid;
        grid-template-rows: repeat(7, 15px);
        grid-template-columns: repeat(14, 1fr);
        grid-auto-flow: column;
        gap: 3px;
      }
      .hm-cell {
        width: 15px;
        height: 15px;
        justify-self: center;
        align-self: center;
        border-radius: 3.5px;
        background: var(--hm-0);
        cursor: pointer;
        transition: transform 0.1s ease, box-shadow 0.1s ease;
      }
      .hm-cell.lv-1 { background: var(--hm-1); }
      .hm-cell.lv-2 { background: var(--hm-2); }
      .hm-cell.lv-3 { background: var(--hm-3); }
      .hm-cell.lv-4 { background: var(--hm-4); }
      .hm-cell:hover { transform: scale(1.24); box-shadow: 0 0 0 1.5px var(--fg); z-index: 2; position: relative; }
      .hm-cell.hm-today { box-shadow: inset 0 0 0 1.5px var(--fg); }
      .hm-cell.hm-selected { outline: 1.5px solid var(--fg); outline-offset: 1px; z-index: 2; position: relative; }
      .hm-cell.hm-future { background: transparent; border: 1px dashed var(--line-2); opacity: 0.25; pointer-events: none; }

      .hm-detail-bar {
        margin-top: 9px;
        padding: 6px 9px;
        border-radius: 8px;
        background: var(--card-2);
        border: 1px solid var(--line-2);
        font-size: 11px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        font-variant-numeric: tabular-nums;
      }
      .hm-src-tag {
        font-size: 9.5px;
        padding: 1px 6px;
        border-radius: 999px;
        font-weight: 600;
      }
      .hm-src-tag.measured { background: var(--green-soft); color: var(--green); }
      .hm-src-tag.history { background: var(--accent-soft); color: var(--accent); }
      .hm-legend { display: inline-flex; align-items: center; gap: 3px; font-size: 10px; color: var(--muted); }
      .hm-swatch { width: 9px; height: 9px; border-radius: 2.5px; display: inline-block; background: var(--hm-0); }
      .hm-swatch.lv-1 { background: var(--hm-1); }
      .hm-swatch.lv-2 { background: var(--hm-2); }
      .hm-swatch.lv-3 { background: var(--hm-3); }
      .hm-swatch.lv-4 { background: var(--hm-4); }

      /* Interactive SVG Donut + Top Models Card */
      .u-donut-box {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .u-donut-svg-wrap {
        position: relative;
        width: 104px;
        height: 104px;
        flex: none;
      }
      .u-donut-svg-wrap.lg { width: 142px; height: 142px; }
      .u-donut-svg { width: 100%; height: 100%; display: block; }
      .donut-seg { cursor: pointer; transition: opacity 0.15s ease, stroke-width 0.15s ease; }
      .donut-seg.dim { opacity: 0.28; }
      .u-donut-center {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        pointer-events: none;
        padding: 14px;
      }
      .u-donut-center b { font-size: 15px; font-weight: 700; line-height: 1.1; color: var(--fg); }
      .u-donut-svg-wrap.lg .u-donut-center b { font-size: 19px; }
      .u-donut-center span { font-size: 9.5px; color: var(--muted); margin-top: 2px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      .u-mini-models {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .u-mini-mrow {
        display: flex;
        flex-direction: column;
        gap: 3px;
        padding: 3px 5px;
        margin: -3px -5px;
        border-radius: 7px;
        cursor: pointer;
        transition: background 0.12s ease;
      }
      .u-mini-mrow:hover { background: var(--pill); }
      .u-mini-mrow-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 11px;
      }
      .u-mini-mname {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-weight: 500;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .u-mini-mpct { color: var(--fg-2); font-weight: 600; font-size: 10.5px; white-space: nowrap; }
      .u-mini-mtrack { height: 4px; border-radius: 2px; background: var(--k-free); overflow: hidden; }
      .u-mini-mtrack > i { display: block; height: 100%; border-radius: 2px; }
      .u-link-btn {
        border: none;
        background: transparent;
        color: var(--accent);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        padding: 0;
        font-family: inherit;
      }
      .u-link-btn:hover { text-decoration: underline; }

      /* Sub-View 2: Models & Value Leaderboard */
      .u-models-split {
        display: grid;
        grid-template-columns: 230px minmax(0, 1fr);
        gap: 10px;
      }
      @media (max-width: 640px) { .u-models-split { grid-template-columns: 1fr; } }
      .u-value-summary {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        text-align: center;
      }
      .u-value-kv {
        width: 100%;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 7px;
        padding-top: 8px;
        border-top: 1px solid var(--line-2);
      }
      .u-value-kv-item {
        padding: 6px 8px;
        border-radius: 8px;
        background: var(--card-2);
        border: 1px solid var(--line-2);
        text-align: left;
      }
      .u-value-kv-item span { display: block; font-size: 10px; color: var(--muted); }
      .u-value-kv-item b { display: block; font-size: 12.5px; color: var(--fg); margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .u-lb-list { display: flex; flex-direction: column; gap: 8px; max-height: 330px; overflow-y: auto; padding-right: 2px; }
      .u-lb-row {
        padding: 8px 10px;
        border-radius: 10px;
        background: var(--card-2);
        border: 1px solid var(--line-2);
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .u-lb-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11.5px; }
      .u-lb-left { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
      .u-lb-rank {
        font-family: var(--code);
        font-size: 10px;
        color: var(--muted);
        background: var(--pill);
        padding: 1px 5px;
        border-radius: 4px;
        flex: none;
      }
      .u-lb-name { font-weight: 600; color: var(--fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .u-lb-cost {
        font-family: var(--code);
        font-size: 11px;
        font-weight: 600;
        color: var(--amber);
        background: var(--amber-soft);
        padding: 1px 7px;
        border-radius: 999px;
        flex: none;
      }
      .u-lb-bar { height: 5px; border-radius: 3px; background: var(--k-free); overflow: hidden; }
      .u-lb-bar > i { display: block; height: 100%; border-radius: 3px; }
      .u-lb-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-size: 10.5px;
        color: var(--muted);
        flex-wrap: wrap;
      }

      /* Sub-View 3: Live Recent Turns Feed Table */
      .u-feed-filters { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 9px; }
      .u-feed-pill {
        border: 1px solid var(--line);
        background: var(--card-2);
        color: var(--fg-2);
        border-radius: 999px;
        padding: 3px 9px;
        font-size: 11px;
        cursor: pointer;
        font-family: inherit;
      }
      .u-feed-pill:hover { border-color: var(--accent); color: var(--fg); }
      .u-feed-pill.active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); font-weight: 600; }
      .u-feed-wrap {
        max-height: 300px;
        overflow-y: auto;
        border: 1px solid var(--line-2);
        border-radius: 10px;
        background: var(--card-2);
      }
      .u-feed-table { width: 100%; border-collapse: collapse; font-size: 11.5px; font-variant-numeric: tabular-nums; }
      .u-feed-table th {
        position: sticky;
        top: 0;
        background: var(--card);
        color: var(--muted);
        font-weight: 600;
        font-size: 10.5px;
        text-align: left;
        padding: 7px 10px;
        border-bottom: 1px solid var(--line);
      }
      .u-feed-table td {
        padding: 7px 10px;
        border-bottom: 1px solid var(--line-2);
        color: var(--fg-2);
        vertical-align: middle;
      }
      .u-feed-table tr:last-child td { border-bottom: none; }
      .u-feed-table tr:hover td { background: rgba(255, 255, 255, 0.025); }
      .light .u-feed-table tr:hover td { background: rgba(28, 28, 33, 0.035); }
      .u-speed-badge {
        display: inline-flex;
        align-items: center;
        padding: 1px 7px;
        border-radius: 999px;
        font-family: var(--code);
        font-size: 10.5px;
        font-weight: 600;
        background: var(--green-soft);
        color: var(--green);
      }
      .u-speed-badge.muted { background: var(--pill); color: var(--muted); font-weight: 500; }
      @media (max-width: 580px) {
        .u-feed-table { table-layout: fixed; width: 100%; }
        .u-feed-table th, .u-feed-table td { padding: 5px 4px; font-size: 10px; overflow: hidden; text-overflow: ellipsis; }
        .u-feed-table .col-ttft, .u-feed-table .col-cost, .u-feed-chars, .u-feed-date { display: none; }
        .u-feed-table .u-speed-badge { padding: 1px 5px; font-size: 9.5px; }
      }

      .usage-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
      }
      .usage-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }

      /* Magpie Settings & Export Lists (.prefs) */
      .prefs {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 12px;
        overflow: hidden;
      }
      .form-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 14px;
        border-bottom: 1px solid var(--line-2);
      }
      .form-row:last-child { border-bottom: none; }
      .form-title { font-weight: 600; font-size: 12.5px; color: var(--fg); }
      .form-desc { font-size: 11px; color: var(--muted); margin-top: 2px; }
      input[type="text"] {
        background: var(--card-2);
        color: var(--fg);
        border: 1px solid var(--line);
        border-radius: 7px;
        padding: 5px 9px;
        font-size: 12px;
        font-family: inherit;
      }
      .btn-row {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }
      .action-btn {
        border: 1px solid var(--line);
        background: var(--card);
        color: var(--fg);
        border-radius: 9px;
        padding: 9px 13px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .action-btn:hover { background: var(--pill-hover); }
      .action-btn.primary {
        border-color: transparent;
        background: var(--accent);
        color: var(--accent-fg);
      }
      .action-btn.primary:hover { opacity: 0.92; }
      .action-btn.sm { padding: 6px 11px; font-size: 11.5px; border-radius: 8px; }
      .action-btn.danger-armed {
        border-color: var(--red);
        color: var(--red);
        background: var(--red-soft);
      }

      .toast {
        position: fixed;
        bottom: 22px;
        left: 50%;
        transform: translateX(-50%);
        background: var(--card);
        border: 1px solid var(--accent);
        color: var(--fg);
        padding: 7px 14px;
        border-radius: 999px;
        font-size: 12px;
        box-shadow: var(--shadow);
        pointer-events: none;
      }
    `;
  }

  function ensureMounted() {
    if (hostEl && document.documentElement.contains(hostEl)) return;
    hostEl = document.getElementById(ROOT_ID);
    if (!hostEl) {
      hostEl = document.createElement('div');
      hostEl.id = ROOT_ID;
      document.documentElement.appendChild(hostEl);
    }
    shadow = hostEl.shadowRoot || hostEl.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>${buildStyles()}</style>
      <div class="dbcv-wrap" id="wrap">
        <div class="capsule" id="capsule" title="点击打开豆包额度与上下文看板">
          <div class="speed-slot" id="speedSlot">
            <span class="dot" id="speedDot"></span>
            <span id="speedText">就绪</span>
          </div>
          <div class="sep" id="speedSep"></div>
          <div class="quota-slot" id="quotaSlot" hidden>
            <span class="quota-mini-bar"><i id="quotaMiniFill" style="width:0%"></i></span>
            <span id="quotaText"></span>
          </div>
          <div class="sep" id="quotaSep" hidden></div>
          <div class="ctx-slot" id="ctxSlot">
            <svg class="ctx-ring-sm" viewBox="0 0 20 20">
              <circle cx="10" cy="10" r="7.5" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="2.6"></circle>
              <circle id="ctxArc" cx="10" cy="10" r="7.5" fill="none" stroke="#6fd99b" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="47.12" stroke-dashoffset="47.12"></circle>
            </svg>
            <span id="ctxText">0 / 128K</span>
            <span class="warn-pill" id="ctxWarn" hidden>建议新开</span>
          </div>
          <div class="sep" id="exportSep"></div>
          <button class="cap-btn" id="quickExportBtn" title="导出当前对话">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </button>
        </div>

        <div class="quick-pop" id="quickPop" hidden></div>

        <div class="modal-backdrop" id="backdrop" hidden>
          <div class="modal" id="modal">
            <div class="modal-head">
              <div class="brand-title">
                ${DOUBAO_COLOR_SVG}
                <span>豆包额度与上下文看板</span>
                <span class="brand-badge" id="brandBadge" title="查看 GitHub 仓库与版本更新">v${VERSION}</span>
                <button class="head-update-pill" id="headUpdateBtn" type="button" title="从 GitHub 检查最新版本">检查更新</button>
              </div>
              <span class="grow"></span>
              <div class="segs" id="tabBar">
                <button class="opt active" data-tab="session">额度与上下文</button>
                <button class="opt" data-tab="usage">用量统计</button>
                <button class="opt" data-tab="export">导出对话</button>
                <button class="opt" data-tab="settings">设置</button>
              </div>
              <button class="close-btn" id="closeModalBtn" title="关闭">×</button>
            </div>
            <div class="modal-body" id="modalBody"></div>
          </div>
        </div>

        <div class="toast" id="toast" hidden></div>
      </div>
    `;

    els = {
      wrap: shadow.getElementById('wrap'),
      capsule: shadow.getElementById('capsule'),
      speedSlot: shadow.getElementById('speedSlot'),
      speedSep: shadow.getElementById('speedSep'),
      speedDot: shadow.getElementById('speedDot'),
      speedText: shadow.getElementById('speedText'),
      quotaSlot: shadow.getElementById('quotaSlot'),
      quotaSep: shadow.getElementById('quotaSep'),
      quotaMiniFill: shadow.getElementById('quotaMiniFill'),
      quotaText: shadow.getElementById('quotaText'),
      ctxArc: shadow.getElementById('ctxArc'),
      ctxText: shadow.getElementById('ctxText'),
      ctxWarn: shadow.getElementById('ctxWarn'),
      exportSep: shadow.getElementById('exportSep'),
      quickExportBtn: shadow.getElementById('quickExportBtn'),
      quickPop: shadow.getElementById('quickPop'),
      backdrop: shadow.getElementById('backdrop'),
      modalBody: shadow.getElementById('modalBody'),
      closeModalBtn: shadow.getElementById('closeModalBtn'),
      brandBadge: shadow.getElementById('brandBadge'),
      headUpdateBtn: shadow.getElementById('headUpdateBtn'),
      tabBar: shadow.getElementById('tabBar'),
      toast: shadow.getElementById('toast'),
    };

    bindUiEvents();
  }

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (els.toast) els.toast.hidden = true;
    }, 2400);
  }

  function hideQuickPop() {
    if (hoverPopTimer) {
      clearTimeout(hoverPopTimer);
      hoverPopTimer = null;
    }
    quickPopVisible = false;
    if (els.quickPop) els.quickPop.hidden = true;
  }

  function getQuotaToneColor(usedPct) {
    if (usedPct >= 90) return 'var(--red)';
    if (usedPct >= 75) return 'var(--amber)';
    return 'var(--green)';
  }

  function showQuickPop() {
    if (tornDown || dashboardOpen || !els.quickPop || !els.capsule) return;
    if (els.capsule.classList.contains('yield-hidden')) return;

    const budget = getEffectiveContextBudget();
    const used = conversationSnapshot.totalTokens || 0;
    const pct = Math.min(100, Math.round((used / budget) * 100));
    const headroom = computeHeadroomTurns(conversationSnapshot.cumulativeSeries, Math.max(0, budget - used));
    const qv = runtimeState.quotaView;
    const isLeft = settings.quotaDisplayMode !== 'used';

    let quotaHtml = '';
    if (qv && qv.windows.length) {
      const rows = qv.windows.slice(0, 3).map((w) => {
        const showPct = isLeft ? w.leftPct : w.usedPct;
        const barW = Math.min(100, Math.max(0, isLeft ? w.leftPct : w.usedPct));
        const valText = w.unlimited
          ? '不限'
          : `${isLeft ? '余' : '用'} ${showPct}%${w.hasAmounts ? ` (${isLeft ? w.displayLeft : w.displayUsed})` : ''}`;
        const rightMeta = [w.dailyAllowanceText, w.paceText, w.resetInText].filter(Boolean).slice(0, 2).join(' · ');
        return `
          <div class="qp-row">
            <div class="qp-row-top">
              <span class="k">${escapeHtml(w.title)}</span>
              <span class="v">${escapeHtml(valText)}</span>
            </div>
            <div class="qp-bar"><i style="width:${barW}%;background:${getQuotaToneColor(w.usedPct)}"></i></div>
            ${rightMeta ? `<div class="qp-sub"><span>${escapeHtml(w.priorityTag || '')}</span><span>${escapeHtml(rightMeta)}</span></div>` : ''}
          </div>
        `;
      }).join('');
      quotaHtml = `<div class="qp-section">${rows}</div>`;
    }

    const sp = getSpeedDisplay();
    const m = runtimeState.activeModel;
    const tagStr = m?.rateTag || (m?.windowSize ? formatCompact(m.windowSize) : '');
    const headroomStr =
      headroom == null
        ? `剩余 ${formatCompact(Math.max(0, budget - used))}`
        : headroom >= 500
          ? '余量充裕'
          : `预计还可 ~${headroom} 轮`;
    const ctxLabel = conversationSnapshot.officialCalibrated ? '当前会话上下文 · 官方精确' : '当前会话上下文';
    const lastQ = conversationSnapshot.lastTurnQuota;
    const quotaFootPart = lastQ ? `上轮 ${lastQ.label} · ` : '';

    els.quickPop.innerHTML = `
      <div class="qp-head">
        ${DOUBAO_COLOR_SVG}
        <b>${escapeHtml(m?.name || detectCurrentModelName())}${m?.effortName ? ` · ${escapeHtml(m.effortName)}` : ''}</b>
        ${tagStr ? `<span class="qp-tag">${escapeHtml(tagStr)}</span>` : ''}
      </div>
      ${quotaHtml}
      <div class="qp-section">
        <div class="qp-row">
          <div class="qp-row-top">
            <span class="k">${ctxLabel}</span>
            <span class="v">${formatCompact(used)} / ${formatCompact(budget)} (${pct}%)</span>
          </div>
          <div class="qp-bar"><i style="width:${Math.max(used > 0 ? 2 : 0, pct)}%;background:${getContextTierColor(pct)}"></i></div>
          <div class="qp-sub">
            <span>${escapeHtml(sp.text)}</span>
            <span>${escapeHtml(headroomStr)}</span>
          </div>
        </div>
      </div>
      <div class="qp-foot">${escapeHtml(quotaFootPart)}点击胶囊或按 Alt+D 打开看板</div>
    `;

    els.quickPop.hidden = false;
    quickPopVisible = true;
    const capRect = els.capsule.getBoundingClientRect();
    const popW = els.quickPop.offsetWidth || 300;
    const popH = els.quickPop.offsetHeight || 160;
    let left = Math.round(capRect.left + capRect.width / 2 - popW / 2);
    left = Math.max(10, Math.min(window.innerWidth - popW - 10, left));
    let top = Math.round(capRect.top - popH - 10);
    if (top < 10) top = Math.round(capRect.bottom + 10);
    els.quickPop.style.left = `${left}px`;
    els.quickPop.style.top = `${top}px`;
  }

  function bindUiEvents() {
    let dragging = false;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let origLeft = 0;
    let origTop = 0;

    els.capsule.addEventListener('pointerenter', () => {
      if (dashboardOpen || dragging) return;
      if (hoverPopTimer) clearTimeout(hoverPopTimer);
      hoverPopTimer = setTimeout(() => {
        hoverPopTimer = null;
        if (!dragging && !dashboardOpen) showQuickPop();
      }, 260);
    });
    els.capsule.addEventListener('pointerleave', hideQuickPop);

    els.capsule.addEventListener('mousedown', (e) => {
      hideQuickPop();
      if (settings.dockMode !== 'topbar' || e.target.closest('#quickExportBtn')) return;
      dragging = true;
      dragMoved = false;
      const r = els.capsule.getBoundingClientRect();
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      origLeft = r.left;
      origTop = r.top;
    });

    addTrackedListener(window, 'mousemove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragMoved = true;
      if (dragMoved) {
        customTopbarPos = {
          left: Math.max(8, Math.min(window.innerWidth - 180, origLeft + dx)),
          top: Math.max(8, Math.min(window.innerHeight - 44, origTop + dy)),
        };
        positionCapsule();
      }
    });

    addTrackedListener(window, 'mouseup', () => {
      if (dragging && dragMoved && settings.dockMode === 'topbar' && customTopbarPos) {
        const capW = els.capsule?.offsetWidth || 260;
        settings.topbarPos = {
          rightOffset: Math.max(8, Math.round(window.innerWidth - (customTopbarPos.left + capW))),
          top: Math.round(customTopbarPos.top),
        };
        saveSettings();
      }
      dragging = false;
    });

    els.capsule.addEventListener('click', (e) => {
      hideQuickPop();
      if (dragMoved) {
        dragMoved = false;
        return;
      }
      if (e.target.closest('#quickExportBtn')) {
        openDashboard('export');
        return;
      }
      openDashboard('session');
    });

    els.closeModalBtn.addEventListener('click', closeDashboard);
    els.backdrop.addEventListener('click', (e) => {
      if (e.target === els.backdrop) closeDashboard();
    });
    addTrackedListener(window, 'keydown', (e) => {
      if (quickPopVisible) hideQuickPop();
      if (e.key === 'Escape' && dashboardOpen) {
        closeDashboard();
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && String(e.code || '').toLowerCase() === 'keyd') {
        e.preventDefault();
        if (dashboardOpen) closeDashboard();
        else openDashboard('session');
      }
    });

    els.tabBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      clearConfirmArmed = false;
      activeTab = btn.dataset.tab || 'session';
      renderDashboard();
    });

    els.brandBadge?.addEventListener('click', () => {
      activeTab = 'settings';
      renderDashboard();
    });

    els.headUpdateBtn?.addEventListener('click', () => {
      if (updateState.hasUpdate) {
        if (activeTab === 'settings') {
          applyOneClickUpdate();
        } else {
          activeTab = 'settings';
          renderDashboard();
        }
      } else {
        checkUpdates({ silent: false });
      }
    });
  }

  function openDashboard(tab = 'session') {
    hideQuickPop();
    activeTab = tab;
    dashboardOpen = true;
    lastModalTurnSig = '';
    lastModalQuotaSig = '';
    ensureMounted();
    if (hostEl) hostEl.classList.add('modal-open');
    els.backdrop.hidden = false;
    renderDashboard();
    syncDoubaoIndexedDbHistory();
    syncStateWithDaemon();
    if (!runtimeState.quotaLastFetchedMs || Date.now() - runtimeState.quotaLastFetchedMs > 45000) {
      syncRuntimeMeta({ includeQuota: true, includeConversation: true });
    } else {
      syncRuntimeMeta({ includeQuota: false, includeConversation: true });
    }
  }

  function closeDashboard() {
    dashboardOpen = false;
    clearConfirmArmed = false;
    if (clearConfirmTimer) {
      clearTimeout(clearConfirmTimer);
      clearConfirmTimer = null;
    }
    if (hostEl) hostEl.classList.remove('modal-open');
    if (els.backdrop) els.backdrop.hidden = true;
    schedulePositionCapsule();
  }

  function schedulePositionCapsule() {
    if (tornDown || posRafId != null) return;
    posRafId = requestAnimationFrame(() => {
      posRafId = null;
      if (!tornDown) positionCapsule();
    });
  }

  function hasOverlappingHostPopup(capRect) {
    if (!capRect || capRect.width <= 0 || capRect.height <= 0) return false;
    try {
      const popups = document.querySelectorAll(
        '[role="menu"], [role="listbox"], [role="dialog"], [data-radix-popper-content-wrapper], [class*="popover"], [class*="dropdown"], [class*="select-popup"], .semi-portal [class*="content"]'
      );
      for (const el of popups) {
        if (!el || (hostEl && (el === hostEl || hostEl.contains(el)))) continue;
        if (el.querySelector?.('[data-testid="chat_input"]')) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 40 || r.height <= 40) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
        const overlaps = !(
          capRect.right <= r.left - 2 ||
          capRect.left >= r.right + 2 ||
          capRect.bottom <= r.top - 2 ||
          capRect.top >= r.bottom + 2
        );
        if (overlaps) return true;
      }
    } catch {}
    return false;
  }

  function applyPopupYield(capRect) {
    if (!els.capsule) return;
    const shouldYield = !dashboardOpen && hasOverlappingHostPopup(capRect);
    els.capsule.classList.toggle('yield-hidden', shouldYield);
    if (shouldYield && quickPopVisible) hideQuickPop();
  }

  function ensureResizeObserver(chatInputEl) {
    if (typeof ResizeObserver !== 'function') return;
    if (!resizeObserver) {
      resizeObserver = new ResizeObserver(() => schedulePositionCapsule());
      if (document.body) resizeObserver.observe(document.body);
    }
    if (chatInputEl && observedComposerBox !== chatInputEl) {
      if (observedComposerBox) {
        try {
          resizeObserver.unobserve(observedComposerBox);
        } catch {}
      }
      observedComposerBox = chatInputEl;
      try {
        resizeObserver.observe(chatInputEl);
      } catch {}
    }
  }

  function measureComposerToolbarSlot(composer) {
    if (!composer) return { fits: false };
    const container =
      composer.closest('[data-testid="chat_input"]') ||
      composer.closest('[class*="chat-input"], [class*="composer"], form');
    if (!container) return { fits: false };

    const cir = container.getBoundingClientRect();
    if (cir.width < 340 || cir.height < 54) return { fits: false };

    // Anchor strictly to the bottom toolbar band so multi-line textarea growth never breaks slot measurement
    const rowTopBound = cir.bottom - 54;
    const items = Array.from(container.querySelectorAll('button, [role="button"]'))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(
        ({ el, r }) =>
          !isExcludedElement(el) &&
          r.width > 0 &&
          r.height > 0 &&
          r.top >= rowTopBound &&
          r.bottom <= cir.bottom + 8
      )
      .sort((a, b) => a.r.left - b.r.left);

    if (items.length < 2) return { fits: false };

    let bestGap = null;
    let maxRight = items[0].r.right;
    let rowCenterY = items[0].r.top + items[0].r.height / 2;
    const modelBtn = container.querySelector('[data-testid="chat_input_action_model"]');
    if (modelBtn && isElementVisible(modelBtn)) {
      const mr = modelBtn.getBoundingClientRect();
      rowCenterY = mr.top + mr.height / 2;
    }

    for (let i = 1; i < items.length; i++) {
      const cur = items[i].r;
      const gapW = cur.left - maxRight;
      if (!bestGap || gapW > bestGap.width) {
        bestGap = { left: maxRight, right: cur.left, width: gapW };
      }
      if (cur.right > maxRight) maxRight = cur.right;
    }

    if (!bestGap || bestGap.width < 96) return { fits: false };
    return {
      fits: true,
      leftBound: bestGap.left + 5,
      rightBound: bestGap.right - 5,
      maxWidth: bestGap.width - 10,
      centerY: rowCenterY,
    };
  }

  function applyCapsuleTexts(sp, used, budget, pct, tier = 'full') {
    if (!els.speedText || !els.ctxText || !els.capsule) return;
    const isCompact = tier === 'compact' || tier === 'slim' || tier === 'ultra' || tier === 'micro';
    const unitShort = settings.speedUnit === 'char' ? '字/s' : 't/s';

    let speedLabel = sp.text;
    if (isCompact) {
      if (sp.compactText) {
        speedLabel = sp.compactText;
      } else if (speedState.phase === 'waiting') {
        speedLabel = tier === 'slim' ? `${speedState.waitElapsedSec.toFixed(1)}s` : `首字 ${speedState.waitElapsedSec.toFixed(1)}s`;
      } else if (speedState.phase === 'streaming' || speedState.phase === 'settled') {
        const rate =
          speedState.phase === 'streaming'
            ? settings.speedUnit === 'char'
              ? speedState.emaCps
              : speedState.emaTps
            : settings.speedUnit === 'char'
              ? speedState.settledCps
              : speedState.settledTps;
        if (rate != null && Number.isFinite(rate)) {
          const numStr = `${rate >= 100 ? rate.toFixed(0) : rate.toFixed(1)}`;
          speedLabel = tier === 'slim' ? `${numStr}${unitShort}` : `${numStr} ${unitShort}`;
        } else {
          speedLabel = speedState.phase === 'settled' ? '完成' : '计算中';
        }
      } else if (settings.idleSpeedMode === 'keep' && speedState.settledTps != null) {
        const rate = settings.speedUnit === 'char' ? speedState.settledCps : speedState.settledTps;
        const numStr =
          rate != null && Number.isFinite(rate) ? `${rate >= 100 ? rate.toFixed(0) : rate.toFixed(1)}` : '--';
        speedLabel = `${numStr}`;
      } else {
        speedLabel = '就绪';
      }
    }

    const qWin = runtimeState.quotaView?.capsuleWindow || null;
    const isLeft = settings.quotaDisplayMode !== 'used';
    if (qWin && !qWin.unlimited && els.quotaSlot && els.quotaSep && els.quotaText && els.quotaMiniFill) {
      const showPct = isLeft ? qWin.leftPct : qWin.usedPct;
      els.quotaSlot.hidden = false;
      els.quotaSep.hidden = false;
      els.quotaMiniFill.style.width = `${Math.min(100, Math.max(4, showPct))}%`;
      els.quotaMiniFill.style.background = getQuotaToneColor(qWin.usedPct);
      els.quotaText.textContent =
        tier === 'full' ? `${isLeft ? '余' : '用'} ${showPct}%` : `${isLeft ? '余' : '用'}${showPct}%`;
    } else if (els.quotaSlot && els.quotaSep) {
      els.quotaSlot.hidden = true;
      els.quotaSep.hidden = true;
    }

    let ctxLabel;
    if (tier === 'micro') {
      ctxLabel = `${pct}%`;
    } else if (tier === 'ultra') {
      ctxLabel = `${formatCompact(used)}/${formatCompact(budget)}`;
    } else if (tier === 'slim') {
      ctxLabel = `${formatCompact(used)}·${pct}%`;
    } else if (tier === 'compact') {
      ctxLabel = `${formatCompact(used)}`;
    } else {
      ctxLabel = `${formatCompact(used)} / ${formatCompact(budget)} (${pct}%)`;
    }

    els.capsule.classList.toggle('is-idle', speedState.phase === 'idle' && settings.idleSpeedMode !== 'keep');
    els.speedText.textContent = speedLabel;
    els.ctxText.textContent = ctxLabel;

    const qTitlePart = qWin && !qWin.unlimited
      ? ` · ${qWin.title} ${isLeft ? '剩余' : '已用'} ${isLeft ? qWin.leftPct : qWin.usedPct}%`
      : '';
    els.capsule.title = `${getActiveModelDisplayLine()} · ${sp.text}${qTitlePart} · 上下文 ${formatCompact(used)} / ${formatCompact(budget)} (${pct}%) · 点击打开看板`;
  }

  function clearInlineToolbarMode(meta) {
    const hadInline = inlineSlotState.active || els.capsule.classList.contains('inline-toolbar');
    inlineSlotState = { active: false, tier: 'full', maxWidth: 0 };
    els.capsule.classList.remove('inline-toolbar', 'tier-compact', 'tier-slim', 'tier-ultra');
    if (hadInline && meta) {
      applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, 'full');
    }
  }

  function buildCapsuleMeta() {
    const budget = getEffectiveContextBudget();
    const used = conversationSnapshot.totalTokens || 0;
    const pct = Math.min(100, Math.round((used / budget) * 100));
    return { sp: getSpeedDisplay(), used, budget, pct };
  }

  function measureTopbarObstacles() {
    let rightObstacleLeft = null;
    let leftTitleRight = null;
    try {
      const winW = window.innerWidth;
      const btns = document.querySelectorAll(
        '[data-testid="conversation_header_more_button"], [data-testid="thread_share_btn_right_side"], button, [role="button"]'
      );
      for (const el of btns) {
        if (!el || isExcludedElement(el) || !isElementVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.top > 48 || r.height > 44 || r.width > 160) continue;
        if (r.left > winW * 0.62) {
          if (rightObstacleLeft == null || r.left < rightObstacleLeft) {
            rightObstacleLeft = r.left;
          }
        }
      }
      const titles = document.querySelectorAll(
        '[data-testid="editable_conversation_name"], [data-testid="conversation_header_tip_text"]'
      );
      for (const el of titles) {
        if (!el || isExcludedElement(el) || !isElementVisible(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.top > 52 || r.width <= 0) continue;
        if (leftTitleRight == null || r.right > leftTitleRight) {
          leftTitleRight = r.right;
        }
      }
    } catch {}
    return { rightObstacleLeft, leftTitleRight };
  }

  function positionCapsule(metaInput = null) {
    if (!els.capsule) return;
    const meta = metaInput || buildCapsuleMeta();

    if (settings.dockMode === 'topbar') {
      clearInlineToolbarMode(meta);
      ensureResizeObserver(null);
      const initTier = window.innerWidth < 460 ? 'compact' : 'full';
      applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, initTier);
      const savedTopbar = customTopbarPos
        ? { left: customTopbarPos.left, top: customTopbarPos.top }
        : settings.topbarPos;
      const obs = savedTopbar && window.innerWidth >= 520 ? { rightObstacleLeft: null, leftTitleRight: null } : measureTopbarObstacles();
      let capW = els.capsule.offsetWidth || 260;
      let capH = els.capsule.offsetHeight || 29;
      let coords = resolveTopbarCapsuleCoords(
        window.innerWidth,
        window.innerHeight,
        capW,
        capH,
        savedTopbar,
        obs.rightObstacleLeft,
        obs.leftTitleRight
      );
      if (coords.needsCompact) {
        for (const tryTier of ['compact', 'slim']) {
          applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, tryTier);
          capW = els.capsule.offsetWidth || capW;
          capH = els.capsule.offsetHeight || capH;
          coords = resolveTopbarCapsuleCoords(
            window.innerWidth,
            window.innerHeight,
            capW,
            capH,
            null,
            obs.rightObstacleLeft,
            obs.leftTitleRight
          );
          if (!coords.needsCompact) break;
        }
      }
      els.capsule.style.left = `${coords.left}px`;
      els.capsule.style.top = `${coords.top}px`;
      els.capsule.style.right = 'auto';
      els.capsule.style.bottom = 'auto';
      applyPopupYield({
        left: coords.left,
        top: coords.top,
        right: coords.left + capW,
        bottom: coords.top + capH,
        width: capW,
        height: capH,
      });
      return;
    }

    const composer = findActiveComposer();
    if (composer) {
      const observedBox =
        composer.closest('[data-testid="chat_input"]') ||
        composer.closest('[class*="chat-input"], [class*="composer"], form') ||
        composer.parentElement;
      ensureResizeObserver(observedBox);
    }

    if (composer && settings.dockMode === 'toolbar') {
      const slot = measureComposerToolbarSlot(composer);
      if (slot.fits) {
        els.capsule.classList.add('inline-toolbar');
        const tryTiers =
          slot.maxWidth >= 290
            ? ['full', 'compact', 'slim', 'ultra', 'micro']
            : ['compact', 'slim', 'ultra', 'micro'];
        for (const tier of tryTiers) {
          els.capsule.classList.toggle('tier-compact', tier === 'compact');
          els.capsule.classList.toggle('tier-slim', tier === 'slim');
          els.capsule.classList.toggle('tier-ultra', tier === 'ultra' || tier === 'micro');
          inlineSlotState = { active: true, tier, maxWidth: slot.maxWidth };
          applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, tier);
          const capW = els.capsule.offsetWidth || 120;
          const capH = els.capsule.offsetHeight || 25;
          if (capW <= slot.maxWidth + 2) {
            const left = Math.max(Math.round(slot.leftBound), Math.round(slot.rightBound - capW));
            const top = Math.round(slot.centerY - capH / 2);
            els.capsule.style.left = `${left}px`;
            els.capsule.style.top = `${top}px`;
            els.capsule.style.right = 'auto';
            els.capsule.style.bottom = 'auto';
            applyPopupYield({
              left,
              top,
              right: left + capW,
              bottom: top + capH,
              width: capW,
              height: capH,
            });
            return;
          }
        }
      }
    }

    clearInlineToolbarMode(meta);

    if (composer) {
      const container =
        composer.closest('[data-testid="chat_input"]') ||
        composer.closest('[class*="chat-input"], [class*="composer"], form') ||
        composer.closest('[class*="input"], [class*="editor"]') ||
        composer.parentElement;
      const rect = (container || composer).getBoundingClientRect();
      const maxFloatW = Math.min(rect.width, window.innerWidth - 24);
      applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, 'full');
      if ((rect.width < 450 || window.innerWidth < 460) && (els.capsule.offsetWidth || 0) > maxFloatW) {
        applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, 'compact');
      }
      const toBottomBtn = document.querySelector('[data-testid="to-bottom-button"]');
      const br =
        toBottomBtn && !isExcludedElement(toBottomBtn) && isElementVisible(toBottomBtn)
          ? toBottomBtn.getBoundingClientRect()
          : null;
      let capW = els.capsule.offsetWidth || 230;
      let capH = els.capsule.offsetHeight || 30;
      let coords = resolveFloatingCapsuleCoords(rect, capW, capH, window.innerWidth, br);

      // When a centered to-bottom-button forces a vertical jump on split-pane composers,
      // try compact/slim capsule text so it stays neatly docked at rect.top - capH - 8 beside the button.
      if (br && coords.top < Math.max(12, Math.round(rect.top - capH - 8))) {
        const origTier = (rect.width < 450 || window.innerWidth < 460) && capW > maxFloatW ? 'compact' : 'full';
        let dockedBeside = false;
        for (const tryTier of ['compact', 'slim']) {
          applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, tryTier);
          const tryW = els.capsule.offsetWidth || capW;
          const tryH = els.capsule.offsetHeight || capH;
          const tryCoords = resolveFloatingCapsuleCoords(rect, tryW, tryH, window.innerWidth, br);
          if (tryCoords.top === Math.max(12, Math.round(rect.top - tryH - 8))) {
            capW = tryW;
            capH = tryH;
            coords = tryCoords;
            dockedBeside = true;
            break;
          }
        }
        if (!dockedBeside) {
          applyCapsuleTexts(meta.sp, meta.used, meta.budget, meta.pct, origTier);
        }
      }
      const { left, top } = coords;

      els.capsule.style.left = `${left}px`;
      els.capsule.style.top = `${top}px`;
      els.capsule.style.right = 'auto';
      els.capsule.style.bottom = 'auto';
      applyPopupYield({
        left,
        top,
        right: left + capW,
        bottom: top + capH,
        width: capW,
        height: capH,
      });
    } else {
      els.capsule.style.right = '22px';
      els.capsule.style.bottom = '20px';
      els.capsule.style.left = 'auto';
      els.capsule.style.top = 'auto';
      applyPopupYield(els.capsule.getBoundingClientRect());
    }
  }

  function getSpeedDisplay() {
    const unit = settings.speedUnit === 'char' ? '字/s' : 'tok/s';
    if (speedState.phase === 'waiting') {
      return {
        visible: true,
        dotClass: 'waiting',
        text: `等待首字 ${speedState.waitElapsedSec.toFixed(1)}s`,
        title: '正在等待模型输出首个字符',
      };
    }
    if (speedState.phase === 'streaming') {
      const rate = settings.speedUnit === 'char' ? speedState.emaCps : speedState.emaTps;
      const numStr =
        rate != null && Number.isFinite(rate) ? `${rate >= 100 ? rate.toFixed(0) : rate.toFixed(1)}` : null;
      const ttftStr = speedState.ttftSec != null ? ` · 首字 ${speedState.ttftSec.toFixed(1)}s` : '';
      const nowPerf = performance.now();
      const stalledForThinking =
        numStr == null &&
        speedState.streamStartMs > 0 &&
        nowPerf - speedState.streamStartMs > 1800 &&
        nowPerf - (speedState.lastDeltaMs || speedState.streamStartMs) > 1200;
      if (speedState.isPausedForTool || stalledForThinking) {
        return {
          visible: true,
          dotClass: 'waiting',
          text: `思考/执行中${ttftStr}`,
          compactText: '执行中',
          title: '模型正在思考或调用工具，完成后继续测速',
        };
      }
      return {
        visible: true,
        dotClass: 'streaming',
        text: numStr ? `${numStr} ${unit}${ttftStr}` : `计算中${ttftStr}`,
        title: '实时生成中，点击查看详细统计',
      };
    }
    if (speedState.phase === 'settled') {
      const rate = settings.speedUnit === 'char' ? speedState.settledCps : speedState.settledTps;
      const numStr =
        rate != null && Number.isFinite(rate) ? `${rate >= 100 ? rate.toFixed(0) : rate.toFixed(1)}` : null;
      const ttftStr = speedState.ttftSec != null ? ` · 首字 ${speedState.ttftSec.toFixed(1)}s` : '';
      return {
        visible: true,
        dotClass: 'settled',
        text: numStr ? `${numStr} ${unit}${ttftStr}` : `已结束${ttftStr}`,
        title: '本轮生成已结束，点击查看详情',
      };
    }
    if (settings.idleSpeedMode === 'keep' && speedState.settledTps != null) {
      const rate = settings.speedUnit === 'char' ? speedState.settledCps : speedState.settledTps;
      const numStr =
        rate != null && Number.isFinite(rate) ? `${rate >= 100 ? rate.toFixed(0) : rate.toFixed(1)}` : '--';
      const lastTtft = speedState.ttftSec != null ? ` · 首字 ${speedState.ttftSec.toFixed(1)}s` : '';
      return {
        visible: true,
        dotClass: 'settled',
        text: `上次 ${numStr} ${unit}`,
        title: `上一轮：${numStr} ${unit}${lastTtft} · 点击查看详情`,
      };
    }
    if (speedState.settledTps != null) {
      const rate = settings.speedUnit === 'char' ? speedState.settledCps : speedState.settledTps;
      const numStr =
        rate != null && Number.isFinite(rate) ? `${rate >= 100 ? rate.toFixed(0) : rate.toFixed(1)}` : '--';
      const lastTtft = speedState.ttftSec != null ? ` · 首字 ${speedState.ttftSec.toFixed(1)}s` : '';
      return {
        visible: true,
        dotClass: 'ready',
        text: '就绪',
        title: `上一轮：${numStr} ${unit}${lastTtft} · 点击查看详情`,
      };
    }
    return {
      visible: true,
      dotClass: 'ready',
      text: '就绪',
      title: '实时生成速率监控就绪，发送消息即可测速',
    };
  }

  function getContextTierColor(pct) {
    if (pct >= 90) return '#f28b82';
    if (pct >= 75) return '#f2b544';
    if (pct >= 50) return '#7dd3fc';
    return '#6fd99b';
  }

  function renderCapsuleOnly() {
    ensureMounted();
    const isDark = detectThemeIsDark();
    if (cachedHostDark !== isDark) {
      cachedHostDark = isDark;
      els.wrap.classList.toggle('light', !isDark);
    }

    const sp = getSpeedDisplay();
    const budget = getEffectiveContextBudget();
    const used = conversationSnapshot.totalTokens || 0;
    const pct = Math.min(100, Math.round((used / budget) * 100));
    const circ = 47.12;

    els.speedSlot.hidden = !sp.visible;
    els.speedSep.hidden = !sp.visible;
    els.speedDot.className = `dot ${sp.dotClass}`;
    els.speedSlot.title = sp.title || '';
    els.ctxArc.setAttribute('stroke-dashoffset', String((circ * (1 - pct / 100)).toFixed(2)));
    els.ctxArc.setAttribute('stroke', getContextTierColor(pct));
    els.ctxWarn.hidden = pct < 90;

    applyCapsuleTexts(sp, used, budget, pct, inlineSlotState.active ? inlineSlotState.tier : 'full');
    positionCapsule({ sp, used, budget, pct });
  }

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function openPrintPdf(htmlStr) {
    try {
      const win = window.open('', '_blank', 'width=900,height=760');
      if (win) {
        win.document.open();
        win.document.write(htmlStr);
        win.document.close();
        setTimeout(() => {
          try {
            win.focus();
            win.print();
          } catch {}
        }, 300);
        return;
      }
    } catch {}
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    iframe.contentDocument.open();
    iframe.contentDocument.write(htmlStr);
    iframe.contentDocument.close();
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch {}
      setTimeout(() => iframe.remove(), 2000);
    }, 300);
  }

  // --- Tab 1: Magpie Official Allowances + Context Window Card ---
  function buildQuotaCardInnerHtml() {
    const qv = runtimeState.quotaView;
    const isLeft = settings.quotaDisplayMode !== 'used';
    const modelLine = getActiveModelDisplayLine();

    if (!qv) {
      const emptyMsg = runtimeState.quotaLoading
        ? '正在读取豆包官方套餐与额度信息…'
        : runtimeState.quotaSupported === false
          ? '当前窗口未挂载额度接口（主对话窗口可实时查看官方套餐与重置卡）'
          : '点击右侧按钮刷新豆包官方套餐与额度';
      return `
        <div class="mq-head">
          ${DOUBAO_COLOR_SVG}
          <b>豆包套餐与额度</b>
          <span class="grow"></span>
          <button class="icon-btn ${runtimeState.quotaLoading ? 'spinning' : ''}" id="quotaRefreshBtn" type="button" title="刷新豆包官方额度">
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3"/></svg>
          </button>
        </div>
        <div style="font-size:11.5px;color:var(--muted);padding:2px 0">${escapeHtml(emptyMsg)}</div>
        <div class="mq-foot">
          <span>当前模型：<code>${escapeHtml(modelLine)}</code></span>
        </div>
      `;
    }

    const untilStr = qv.planUntilIso ? `有效期至 ${qv.planUntilIso.slice(5, 10)}` : '';
    const updatedAgoSec = runtimeState.quotaLastFetchedMs
      ? Math.max(0, Math.round((Date.now() - runtimeState.quotaLastFetchedMs) / 1000))
      : 0;
    const updatedLabel = updatedAgoSec < 15 ? '刚刚更新' : updatedAgoSec < 60 ? `${updatedAgoSec}秒前` : `${Math.round(updatedAgoSec / 60)}分钟前`;

    const windowsHtml = qv.windows
      .map((w) => {
        const pctVal = isLeft ? w.leftPct : w.usedPct;
        const barWidth = w.unlimited ? 100 : Math.min(100, Math.max(0, isLeft ? w.leftPct : w.usedPct));
        const tone = w.unlimited ? 'var(--green)' : getQuotaToneColor(w.usedPct);
        const amtText = w.unlimited
          ? '暂无限制'
          : w.hasAmounts
            ? `${isLeft ? '剩余' : '已用'} ${isLeft ? w.displayLeft : w.displayUsed}`
            : `${isLeft ? '剩余' : '已用'} ${pctVal}%`;
        const resetLabel = w.resetInText
          ? `${w.resetInText}${w.resetClockText ? ` (${w.resetClockText})` : ''}`
          : '持续有效';
        const isPriority = w.priorityTag === '当前优先扣减';
        return `
          <div class="q-win ${isPriority ? 'priority' : ''}">
            <div class="q-top">
              <span class="q-name">
                <span>${escapeHtml(w.title)}</span>
                ${w.priorityTag ? `<span class="q-badge ${isPriority ? 'hot' : ''}">${escapeHtml(w.priorityTag)}</span>` : ''}
              </span>
              <span class="q-pct" style="color:${tone}">${w.unlimited ? '不限' : `${isLeft ? '余 ' : ''}${pctVal}%`}</span>
            </div>
            <div class="q-track"><i style="width:${barWidth}%;background:${tone}"></i></div>
            <div class="q-sub">
              <span>${escapeHtml(amtText)}</span>
              <span>
                ${w.dailyAllowanceText ? `<span class="q-pace">${escapeHtml(w.dailyAllowanceText)}</span> ` : ''}
                ${w.paceText ? `<span class="q-pace">${escapeHtml(w.paceText)}</span> ` : ''}
                ${escapeHtml(resetLabel)}
              </span>
            </div>
          </div>
        `;
      })
      .join('');

    const rc = qv.resets;
    let cardFoot = '重置卡：未读取';
    if (rc && rc.availableCount !== null) {
      const histParts = [];
      if (rc.usedHistoryCount > 0) histParts.push(`历史已用 ${rc.usedHistoryCount} 张`);
      if (rc.expiredHistoryCount > 0) histParts.push(`已过期 ${rc.expiredHistoryCount} 张`);
      const expStr = rc.earliestExpireIso ? ` · 最早 ${rc.earliestExpireIso.slice(5, 10)} 过期` : '';
      cardFoot = `重置卡：${rc.availableCount} 张可用${expStr}${histParts.length ? `（${histParts.join(' / ')}）` : ''}`;
    }

    return `
      <div class="mq-head">
        ${DOUBAO_COLOR_SVG}
        <b>豆包套餐与额度</b>
        ${qv.planName ? `<span class="mq-plan">${escapeHtml(qv.planName)}${qv.productName ? ` · ${escapeHtml(qv.productName)}` : ''}</span>` : ''}
        ${untilStr ? `<span class="mq-until">${escapeHtml(untilStr)}</span>` : ''}
        <span class="grow"></span>
        <div class="segs" id="quotaModeSegs">
          <button class="opt ${isLeft ? 'active' : ''}" data-qmode="left" type="button">剩余</button>
          <button class="opt ${!isLeft ? 'active' : ''}" data-qmode="used" type="button">已用</button>
        </div>
        <button class="icon-btn ${runtimeState.quotaLoading ? 'spinning' : ''}" id="quotaRefreshBtn" type="button" title="刷新豆包官方额度 (${updatedLabel})">
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3"/></svg>
        </button>
      </div>
      <div class="quota-windows">${windowsHtml}</div>
      <div class="mq-foot">
        <span>${escapeHtml(cardFoot)}</span>
        <span>当前模型：<code>${escapeHtml(modelLine)}</code></span>
      </div>
    `;
  }

  function buildSparklineSvg(series, budget, compactions = []) {
    if (!Array.isArray(series) || series.length < 2) return '';
    const W = 260;
    const H = 28;
    const pad = 3;
    const peak = Math.max(...series.map((p) => p.tokens), 1);
    const top = budget && peak > budget * 0.6 ? Math.max(budget, peak) : peak * 1.18;
    const x = (i) => pad + (i / (series.length - 1)) * (W - pad * 2);
    const y = (v) => H - pad - (v / top) * (H - pad * 2);
    const pts = series.map((p, i) => `${x(i).toFixed(1)},${y(p.tokens).toFixed(1)}`);
    const area = `M${pts[0]} L${pts.slice(1).join(' L')} L${x(series.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;
    const compactMarks = (Array.isArray(compactions) ? compactions : [])
      .filter((c) => Number.isInteger(c?.seriesIdx) && c.seriesIdx > 0 && c.seriesIdx < series.length)
      .map((c) => {
        const cx = x(c.seriesIdx).toFixed(1);
        return `<line class="compact-mark" x1="${cx}" y1="${pad}" x2="${cx}" y2="${H - pad}"><title>自动压缩：${formatCompact(c.beforeTokens)} → ${formatCompact(c.afterTokens)}（释放 ${formatCompact(c.savedTokens)}）</title></line>`;
      })
      .join('');
    return `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <path class="area" d="${area}"></path>
        <polyline class="line" points="${pts.join(' ')}"></polyline>
        ${compactMarks}
      </svg>
    `;
  }

  function formatSparkSummaryText() {
    const base = `${conversationSnapshot.turns.length} 条增长轨迹`;
    const comps = Array.isArray(conversationSnapshot.compactions) ? conversationSnapshot.compactions : [];
    if (!comps.length) return { text: base, title: base };
    const saved = comps.reduce((s, c) => s + Number(c.savedTokens || 0), 0);
    const detail = comps
      .map((c) => `${formatCompact(c.beforeTokens)}→${formatCompact(c.afterTokens)}`)
      .join('，');
    return {
      text: `${base} · 自动压缩 ×${comps.length} (省 ${formatCompact(saved)})`,
      title: `检测到服务端上下文自动压缩：${detail}`,
    };
  }

  function getFilteredTurns() {
    const turns = conversationSnapshot.turns || [];
    let list = turns.map((t, idx) => ({ t, idx }));
    if (ctxFilterTab === 'user') {
      list = list.filter(({ t }) => t.role === 'user');
    } else if (ctxFilterTab === 'assistant') {
      list = list.filter(({ t }) => t.role === 'assistant');
    } else if (ctxFilterTab === 'thinking') {
      list = list.filter(({ t }) => (t.thinkingTokens || 0) > 0 || (t.mediaTokens || 0) > 0);
    }
    const q = String(ctxSearchQuery || '').trim().toLowerCase();
    if (q) {
      list = list.filter(({ t }) => String(t.text || '').toLowerCase().includes(q));
    }
    return list;
  }

  function buildContextRowsHtml() {
    const filtered = getFilteredTurns();
    if (!filtered.length) {
      const emptyNote = ctxSearchQuery.trim()
        ? `未找到包含“${escapeHtml(ctxSearchQuery.trim())}”的消息`
        : '当前筛选下暂无对话消息，发送一条消息即可开始实时统计。';
      return `<div style="text-align:center;padding:16px 8px;color:var(--muted);font-size:11.5px">${emptyNote}</div>`;
    }
    const maxTok = Math.max(1, ...filtered.map(({ t }) => t.tokens || 0));
    const totalConvTok = Math.max(1, conversationSnapshot.totalTokens || 1);
    const defaultCap = 6;
    const limit = ctxShowAll ? filtered.length : Math.min(filtered.length, defaultCap);
    const rowsHtml = filtered
      .slice(0, limit)
      .map(({ t, idx }) => {
        const part = t.dominantPart || (t.role === 'user' ? 'user' : 'assistant');
        const roleName = t.role === 'user' ? settings.exportUserLabel : settings.exportAssistantLabel;
        const preview = escapeHtml(t.text.replace(/\s+/g, ' ').slice(0, 96));
        const pctW = Math.max(3, Math.round((t.tokens / maxTok) * 100));
        const sharePct = Math.max(1, Math.round((t.tokens / totalConvTok) * 100));
        const tag =
          t.toolCount > 0
            ? `工具 ${t.toolCount}步`
            : t.thinkingTokens > 0
              ? `思考 ${formatCompact(t.thinkingTokens)}`
              : t.mediaTokens > 0
                ? `代码/附件`
                : t.role === 'user'
                  ? '提问'
                  : '回答';
        const qBadge =
          t.officialQuota && t.role === 'assistant'
            ? `<code class="ctx-qtag ${t.officialQuota.free ? '' : 'paid'}">${escapeHtml(t.officialQuota.label)}</code>`
            : '';
        const modelTip = t.officialModel ? ` · 模型 ${t.officialModel}` : '';
        const canInspect = Boolean(
          t.role === 'assistant' &&
            (t.officialCtx || t.officialModel || t.officialQuota || t.thinkingText || t.toolCount > 0)
        );
        const isExpanded = canInspect && expandedTurnIdx === idx;
        const detailBtn = canInspect
          ? `<button class="ctx-detail-btn ${isExpanded ? 'open' : ''}" data-detail-turn="${idx}" type="button" title="展开/收起第 #${idx + 1} 条消息官方遥测与思考详情">${isExpanded ? '收起' : '详情'}</button>`
          : '';
        let drawerHtml = '';
        if (isExpanded) {
          const chips = [];
          if (t.officialModel) chips.push(`<span class="ctx-td-chip hi">模型 ${escapeHtml(t.officialModel)}</span>`);
          if (t.officialCtx) {
            const oc = t.officialCtx;
            const sysK = formatCompact((oc.systemPrompt || 0) + (oc.skills || 0));
            chips.push(
              `<span class="ctx-td-chip">官方上下文 ${formatCompact(oc.totalUsed)} (系统 ${sysK} · 消息 ${formatCompact(oc.messages || 0)} · 工具 ${formatCompact(oc.tools || 0)})</span>`
            );
          }
          if (t.toolCount > 0) chips.push(`<span class="ctx-td-chip">工具调用 ${t.toolCount} 步</span>`);
          if (t.officialTtftSec != null) chips.push(`<span class="ctx-td-chip">首包 ${t.officialTtftSec.toFixed(2)}s</span>`);
          if (t.officialQuota) chips.push(`<span class="ctx-td-chip">${escapeHtml(t.officialQuota.label)}</span>`);
          const thinkHtml = t.thinkingText
            ? `<div class="ctx-td-think">${escapeHtml(t.thinkingText.slice(0, 1200))}${t.thinkingText.length > 1200 ? '…' : ''}</div>`
            : '';
          const thinkCopyBtn = t.thinkingText
            ? `<button class="ctx-detail-btn" data-copy-think="${idx}" type="button">复制思考 (${formatCompact(t.thinkingText.length)} 字)</button>`
            : '';
          drawerHtml = `
            <div class="ctx-turn-drawer">
              <div class="ctx-td-meta">${chips.join('')}</div>
              ${thinkHtml}
              ${thinkCopyBtn ? `<div class="ctx-td-actions">${thinkCopyBtn}</div>` : ''}
            </div>
          `;
        }
        return `
          <div class="ctx-row" data-turn-idx="${idx}" data-part="${part}" title="占本会话 ${sharePct}%${escapeHtml(modelTip)} · 点击定位到豆包原对话第 ${idx + 1} 条消息">
            <i class="pdot k-${part}"></i>
            <span class="ctx-row-name">
              <b>#${idx + 1} ${escapeHtml(roleName)}</b>
              <span>${preview}</span>
            </span>
            <button class="ctx-copy-btn" data-copy-turn="${idx}" type="button" title="复制第 #${idx + 1} 条消息正文">复制</button>
            ${detailBtn}
            ${qBadge}
            <code class="ctx-tag">${escapeHtml(tag)}</code>
            <span class="ctx-mini"><i class="k-${part}" style="width:${pctW}%"></i></span>
            <span class="ctx-v">${formatCompact(t.tokens)}</span>
          </div>
          ${drawerHtml}
        `;
      })
      .join('');

    const moreBtn =
      filtered.length > defaultCap
        ? `<button class="ctx-more" id="ctxMoreBtn" type="button">${ctxShowAll ? '收起列表' : `展开全部 ${filtered.length} 条消息`}</button>`
        : '';
    return rowsHtml + moreBtn;
  }

  function bindSessionInteractiveHandlers() {
    const quotaBox = els.modalBody?.querySelector('#magQuotaCard');
    if (quotaBox) {
      quotaBox.querySelector('#quotaModeSegs')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-qmode]');
        if (!btn) return;
        settings.quotaDisplayMode = btn.dataset.qmode === 'used' ? 'used' : 'left';
        saveSettings();
        if (runtimeState.rawQuota) {
          runtimeState.quotaView = computeQuotaView(runtimeState.rawQuota, {
            mode: settings.quotaDisplayMode,
          });
        }
        lastModalQuotaSig = '';
        quotaBox.innerHTML = buildQuotaCardInnerHtml();
        bindQuotaCardHandlersOnly();
        renderCapsuleOnly();
      });
      quotaBox.querySelector('#quotaRefreshBtn')?.addEventListener('click', () => {
        syncRuntimeMeta({ includeQuota: true, force: true });
      });
    }

    const ctxCard = els.modalBody?.querySelector('#magCtxCard');
    ctxCard?.querySelector('#ctxCopySummaryBtn')?.addEventListener('click', async () => {
      const budget = getEffectiveContextBudget();
      const used = conversationSnapshot.totalTokens || 0;
      const pct = Math.min(100, Math.round((used / budget) * 100));
      const p = conversationSnapshot.parts || {};
      const partBits = WAFFLE_PART_ORDER
        .filter((k) => Number(p[k] || 0) > 0)
        .map((k) => `${WAFFLE_PART_LABELS[k]} ${formatCompact(p[k])}`)
        .join(' / ');
      const sp = getSpeedDisplay();
      const qWin = runtimeState.quotaView?.capsuleWindow || null;
      const isLeft = settings.quotaDisplayMode !== 'used';
      const qLine = qWin
        ? `${qWin.title}：${isLeft ? '余' : '用'} ${isLeft ? qWin.leftPct : qWin.usedPct}%${qWin.dailyAllowanceText ? ` (${qWin.dailyAllowanceText})` : ''}${qWin.resetInText ? ` · ${qWin.resetInText}` : ''}`
        : '官方额度：未同步';
      const lines = [
        `豆包会话状态摘要 (Doubao Context Viewer v${VERSION})`,
        `- 当前模型：${getActiveModelDisplayLine()}`,
        `- 上下文占用：${formatCompact(used)} / ${formatCompact(budget)} (${pct}%，共 ${conversationSnapshot.turns.length} 条消息${conversationSnapshot.officialCalibrated ? ' · 官方精确' : ''})${partBits ? ` [${partBits}]` : ''}`,
        `- 生成速率：${sp.text} · ${qLine}`,
      ];
      try {
        await navigator.clipboard.writeText(lines.join('\n'));
        showToast('已复制当前会话状态摘要');
      } catch {
        showToast('剪贴板写入失败');
      }
    });
    const grid = els.modalBody?.querySelector('#ctxWaffle');
    const tip = els.modalBody?.querySelector('#ctxTip');
    if (ctxCard && grid && tip) {
      const showCellTip = (cellEl) => {
        const kind = cellEl.dataset.kind || 'free';
        const budget = getEffectiveContextBudget();
        const used = conversationSnapshot.totalTokens || 0;
        const free = Math.max(0, budget - used);
        const parts = conversationSnapshot.parts || {};
        if (kind === 'free') {
          tip.innerHTML = `
            <div class="ctx-tip-head"><i class="pdot free"></i><b>空闲上下文</b><span class="grow"></span><span>${formatCompact(free)}</span></div>
            <div class="ctx-tip-sub">窗口总容量 ${formatCompact(budget)} tokens</div>
          `;
        } else {
          const val = Number(parts[kind] || 0);
          const share = used > 0 ? Math.round((val / used) * 100) : 0;
          tip.innerHTML = `
            <div class="ctx-tip-head"><i class="pdot k-${kind}"></i><b>${WAFFLE_PART_LABELS[kind]}</b><span class="grow"></span><span>${formatCompact(val)} · ${share}%</span></div>
            <div class="ctx-tip-sub">${WAFFLE_PART_NOTES[kind]}</div>
          `;
        }
        grid.dataset.f = kind;
        tip.hidden = false;
        const cr = ctxCard.getBoundingClientRect();
        const br = cellEl.getBoundingClientRect();
        const tw = tip.offsetWidth || 180;
        const th = tip.offsetHeight || 46;
        let left = br.left - cr.left + br.width / 2 - tw / 2;
        left = Math.max(8, Math.min(cr.width - tw - 8, left));
        let topY = br.top - cr.top - th - 8;
        if (topY < 6) topY = br.bottom - cr.top + 8;
        tip.style.left = `${left}px`;
        tip.style.top = `${topY}px`;
      };

      grid.addEventListener('pointerover', (e) => {
        if (e.target.parentElement === grid) showCellTip(e.target);
      });
      grid.addEventListener('pointerleave', () => {
        tip.hidden = true;
        delete grid.dataset.f;
      });
      grid.addEventListener('click', (e) => {
        if (e.target.parentElement !== grid) return;
        const kind = e.target.dataset.kind;
        if (!kind || kind === 'free' || kind === 'system') return;
        ctxFilterTab = kind === 'media' ? 'thinking' : kind;
        ctxShowAll = false;
        updateContextFilterUI();
      });

      const legend = els.modalBody.querySelector('#ctxLegend');
      legend?.addEventListener('pointerover', (e) => {
        const leg = e.target.closest('[data-leg]');
        if (leg) grid.dataset.f = leg.dataset.leg;
      });
      legend?.addEventListener('pointerleave', () => {
        delete grid.dataset.f;
      });
      legend?.addEventListener('click', (e) => {
        const leg = e.target.closest('[data-leg]');
        if (!leg || leg.dataset.leg === 'free' || leg.dataset.leg === 'system') return;
        ctxFilterTab = leg.dataset.leg === 'media' ? 'thinking' : leg.dataset.leg;
        ctxShowAll = false;
        updateContextFilterUI();
      });
    }

    els.modalBody?.querySelector('#ctxFilterSegs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ctab]');
      if (!btn) return;
      ctxFilterTab = btn.dataset.ctab || 'all';
      ctxShowAll = false;
      updateContextFilterUI();
    });

    els.modalBody?.querySelector('#ctxSearchInput')?.addEventListener('input', (e) => {
      ctxSearchQuery = String(e.target.value || '');
      ctxShowAll = false;
      const rowsEl = els.modalBody?.querySelector('#ctxRows');
      if (rowsEl) {
        rowsEl.innerHTML = buildContextRowsHtml();
        bindContextRowClicks();
      }
    });

    bindContextRowClicks();
  }

  function bindQuotaCardHandlersOnly() {
    const quotaBox = els.modalBody?.querySelector('#magQuotaCard');
    if (!quotaBox) return;
    quotaBox.querySelector('#quotaModeSegs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-qmode]');
      if (!btn) return;
      settings.quotaDisplayMode = btn.dataset.qmode === 'used' ? 'used' : 'left';
      saveSettings();
      if (runtimeState.rawQuota) {
        runtimeState.quotaView = computeQuotaView(runtimeState.rawQuota, {
          mode: settings.quotaDisplayMode,
        });
      }
      lastModalQuotaSig = '';
      quotaBox.innerHTML = buildQuotaCardInnerHtml();
      bindQuotaCardHandlersOnly();
      renderCapsuleOnly();
    });
    quotaBox.querySelector('#quotaRefreshBtn')?.addEventListener('click', () => {
      syncRuntimeMeta({ includeQuota: true, force: true });
    });
  }

  function updateContextFilterUI() {
    els.modalBody?.querySelectorAll('#ctxFilterSegs [data-ctab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.ctab === ctxFilterTab);
    });
    const rowsEl = els.modalBody?.querySelector('#ctxRows');
    if (rowsEl) {
      rowsEl.innerHTML = buildContextRowsHtml();
      bindContextRowClicks();
    }
  }

  function bindContextRowClicks() {
    const rowsEl = els.modalBody?.querySelector('#ctxRows');
    if (!rowsEl) return;
    rowsEl.querySelectorAll('.ctx-detail-btn[data-detail-turn]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.detailTurn);
        expandedTurnIdx = expandedTurnIdx === idx ? null : idx;
        rowsEl.innerHTML = buildContextRowsHtml();
        bindContextRowClicks();
      });
    });
    rowsEl.querySelectorAll('[data-copy-think]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.copyThink);
        const turn = conversationSnapshot.turns[idx];
        if (!turn?.thinkingText) return;
        try {
          await navigator.clipboard.writeText(turn.thinkingText);
          showToast(`已复制第 #${idx + 1} 条思考过程`);
        } catch {
          showToast('剪贴板写入失败');
        }
      });
    });
    rowsEl.querySelectorAll('.ctx-copy-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.copyTurn);
        const turn = conversationSnapshot.turns[idx];
        if (!turn?.text) return;
        try {
          await navigator.clipboard.writeText(turn.text);
          showToast(`已复制第 #${idx + 1} 条消息 (${formatCompact(turn.chars)} 字)`);
        } catch {
          showToast('剪贴板写入失败');
        }
      });
    });
    rowsEl.querySelectorAll('.ctx-row').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('.ctx-copy-btn, .ctx-detail-btn')) return;
        const idx = Number(row.dataset.turnIdx);
        const targetTurn = conversationSnapshot.turns[idx];
        let targetEl = targetTurn?.el;
        if (!targetEl && targetTurn?.domId) {
          try {
            const escId =
              typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
                ? CSS.escape(targetTurn.domId)
                : targetTurn.domId.replace(/"/g, '');
            targetEl = document.querySelector(`[data-message-id="${escId}"]`);
          } catch {}
        }
        if (targetEl && document.contains(targetEl)) {
          closeDashboard();
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const prevOutline = targetEl.style.outline;
          targetEl.style.outline = '2px solid #a5b4fc';
          setTimeout(() => {
            targetEl.style.outline = prevOutline;
          }, 1800);
        } else {
          // Message is currently virtualized off-screen in v_list: scroll container proportionally
          const scroller =
            document.querySelector('[data-testid="message-list"]')?.parentElement ||
            document.querySelector('[data-testid="message-list"]');
          if (scroller && scroller.scrollHeight > scroller.clientHeight) {
            closeDashboard();
            const ratio = conversationSnapshot.turns.length > 1 ? idx / (conversationSnapshot.turns.length - 1) : 0;
            scroller.scrollTo({ top: Math.round(ratio * scroller.scrollHeight), behavior: 'smooth' });
            showToast(`已定位至第 #${idx + 1} 条消息附近（虚拟列表加载中）`);
          }
        }
      });
    });
    rowsEl.querySelector('#ctxMoreBtn')?.addEventListener('click', () => {
      ctxShowAll = !ctxShowAll;
      rowsEl.innerHTML = buildContextRowsHtml();
      bindContextRowClicks();
    });
  }

  function patchWaffleAndLegend(grid, legend, parts, budget, used) {
    const cells = allocateWaffleCells(parts, budget, 200);
    if (grid) {
      for (let i = 0; i < 200; i++) {
        let cell = grid.children[i];
        if (!cell) {
          cell = document.createElement('i');
          grid.appendChild(cell);
        }
        const kind = cells[i];
        const cls = kind ? `k-${kind}` : 'free';
        if (cell.className !== cls) cell.className = cls;
        cell.dataset.kind = kind || 'free';
      }
    }
    if (legend) {
      const items = [];
      for (const k of WAFFLE_PART_ORDER) {
        const tok = Number(parts[k] || 0);
        if (tok <= 0) continue;
        items.push(
          `<span class="ctx-leg" data-leg="${k}" title="${WAFFLE_PART_NOTES[k]}"><i class="pdot k-${k}"></i><span>${WAFFLE_PART_LABELS[k]}</span><span class="v">${formatCompact(tok)}</span></span>`
        );
      }
      const free = Math.max(0, budget - used);
      items.push(
        `<span class="ctx-leg" data-leg="free"><i class="pdot free"></i><span>空闲容量</span><span class="v">${formatCompact(free)}</span></span>`
      );
      legend.innerHTML = items.join('');
    }
  }

  function patchOrUpdateSessionTab() {
    if (!dashboardOpen || activeTab !== 'session' || !els.modalBody) return;
    const ctxCard = els.modalBody.querySelector('#magCtxCard');
    if (!ctxCard) {
      renderDashboard();
      return;
    }

    // 1. Patch Quota Card only if quota data changed
    const qSig = `${runtimeState.quotaLastFetchedMs}:${runtimeState.quotaLoading}:${runtimeState.quotaSupported}:${settings.quotaDisplayMode}:${getActiveModelDisplayLine()}`;
    if (qSig !== lastModalQuotaSig) {
      lastModalQuotaSig = qSig;
      const quotaBox = els.modalBody.querySelector('#magQuotaCard');
      if (quotaBox) {
        quotaBox.innerHTML = buildQuotaCardInnerHtml();
        bindQuotaCardHandlersOnly();
      }
    }

    // 2. Patch Context Window figures in place
    const budget = getEffectiveContextBudget();
    const used = conversationSnapshot.totalTokens || 0;
    const pct = Math.min(100, Math.round((used / budget) * 100));
    const health = pct < 75 ? ['ok', '健康'] : pct < 90 ? ['warn', '渐满'] : ['bad', '将满'];
    const headroom = computeHeadroomTurns(conversationSnapshot.cumulativeSeries, Math.max(0, budget - used));
    const sp = getSpeedDisplay();
    const ttft = speedState.ttftSec != null ? `${speedState.ttftSec.toFixed(2)}s` : '--';
    const isLive = speedState.phase === 'waiting' || speedState.phase === 'streaming';

    const modelBadge = els.modalBody.querySelector('#ctxModelBadge');
    if (modelBadge) modelBadge.textContent = getActiveModelDisplayLine();

    const statePill = els.modalBody.querySelector('#ctxStatePill');
    if (statePill) {
      const stateText = isLive
        ? '实时生成'
        : conversationSnapshot.officialCalibrated
          ? '官方精确校准'
          : runtimeState.storeActive
            ? '全量会话穿透'
            : runtimeState.activeModel
              ? '已同步模型'
              : '估算';
      statePill.className = `ctx-state ${isLive ? 'live' : conversationSnapshot.officialCalibrated || runtimeState.storeActive || runtimeState.activeModel ? 'synced' : ''}`;
      statePill.innerHTML = `<i></i><span>${stateText}</span>`;
    }

    const healthEl = els.modalBody.querySelector('#ctxHealthBadge');
    if (healthEl) {
      healthEl.className = `ctx-health ${health[0]}`;
      healthEl.textContent = health[1];
    }

    const bigUsed = els.modalBody.querySelector('#ctxBigUsed');
    if (bigUsed) bigUsed.textContent = formatCompact(used);
    const bigBudget = els.modalBody.querySelector('#ctxBigBudget');
    if (bigBudget) bigBudget.textContent = `/ ${formatCompact(budget)} tokens`;

    const subLeft = els.modalBody.querySelector('#ctxSubLeft');
    if (subLeft) {
      const hrStr =
        headroom == null
          ? `剩余 ${formatCompact(Math.max(0, budget - used))}`
          : headroom >= 500
            ? '余量充裕'
            : `预计还可对话 ~${headroom} 轮`;
      subLeft.textContent = `已占 ${pct}% · ${hrStr} · 共 ${conversationSnapshot.turns.length} 条消息`;
    }

    const bigSpeed = els.modalBody.querySelector('#ctxBigSpeed');
    if (bigSpeed) bigSpeed.textContent = sp.text.split(' · ')[0];
    const speedBar = els.modalBody.querySelector('#ctxSpeedBar');
    if (speedBar) {
      const rate =
        speedState.phase === 'streaming'
          ? speedState.emaTps
          : speedState.settledTps;
      const barPct = rate && Number.isFinite(rate) ? Math.min(100, Math.max(8, Math.round((rate / 120) * 100))) : 0;
      speedBar.style.width = `${barPct}%`;
    }
    const subRight = els.modalBody.querySelector('#ctxSubRight');
    if (subRight) {
      const thinkNote =
        speedState.streamThinkingTokens > 0
          ? ` · 思考 ${formatCompact(speedState.streamThinkingTokens)}`
          : '';
      const sessionQNote =
        conversationSnapshot.sessionQuotaCost > 0
          ? ` · 本会话消耗 ${conversationSnapshot.sessionQuotaCost} 额度`
          : conversationSnapshot.sessionAllFree
            ? ' · 本会话全免'
            : '';
      subRight.textContent = `首字延迟 ${ttft} · 字符 ${formatCompact(conversationSnapshot.totalChars)}${thinkNote}${sessionQNote}`;
    }

    const turnSig = `${conversationSnapshot.turns.length}:${conversationSnapshot.totalChars}:${conversationSnapshot.totalTokens}:${conversationSnapshot.officialCalibrated}:${budget}:${settings.exportUserLabel}:${settings.exportAssistantLabel}`;
    if (turnSig !== lastModalTurnSig) {
      lastModalTurnSig = turnSig;
      patchWaffleAndLegend(
        els.modalBody.querySelector('#ctxWaffle'),
        els.modalBody.querySelector('#ctxLegend'),
        conversationSnapshot.parts,
        budget,
        used
      );
      const sparkRow = els.modalBody.querySelector('#ctxSparkRow');
      const sparkHost = els.modalBody.querySelector('#ctxSparkHost');
      const sparkSub = els.modalBody.querySelector('#ctxSparkSub');
      if (sparkRow && sparkHost) {
        const hasSeries = conversationSnapshot.cumulativeSeries.length >= 2;
        sparkRow.hidden = !hasSeries;
        if (hasSeries) {
          sparkHost.innerHTML = buildSparklineSvg(
            conversationSnapshot.cumulativeSeries,
            budget,
            conversationSnapshot.compactions
          );
          if (sparkSub) {
            const spInfo = formatSparkSummaryText();
            sparkSub.textContent = spInfo.text;
            sparkSub.title = spInfo.title;
          }
        }
      }
      const rowsEl = els.modalBody.querySelector('#ctxRows');
      if (rowsEl) {
        const prevScroll = els.modalBody.scrollTop;
        rowsEl.innerHTML = buildContextRowsHtml();
        bindContextRowClicks();
        els.modalBody.scrollTop = prevScroll;
      }
    }
  }

  function renderSessionView() {
    const budget = getEffectiveContextBudget();
    const used = conversationSnapshot.totalTokens || 0;
    const pct = Math.min(100, Math.round((used / budget) * 100));
    const health = pct < 75 ? ['ok', '健康'] : pct < 90 ? ['warn', '渐满'] : ['bad', '将满'];
    const headroom = computeHeadroomTurns(conversationSnapshot.cumulativeSeries, Math.max(0, budget - used));
    const sp = getSpeedDisplay();
    const ttft = speedState.ttftSec != null ? `${speedState.ttftSec.toFixed(2)}s` : '--';
    const isLive = speedState.phase === 'waiting' || speedState.phase === 'streaming';
    const hrStr =
      headroom == null
        ? `剩余 ${formatCompact(Math.max(0, budget - used))}`
        : headroom >= 500
          ? '余量充裕'
          : `预计还可对话 ~${headroom} 轮`;

    const rate = speedState.phase === 'streaming' ? speedState.emaTps : speedState.settledTps;
    const speedBarPct =
      rate && Number.isFinite(rate) ? Math.min(100, Math.max(8, Math.round((rate / 120) * 100))) : 0;

    lastModalTurnSig = `${conversationSnapshot.turns.length}:${conversationSnapshot.totalChars}:${conversationSnapshot.totalTokens}:${conversationSnapshot.officialCalibrated}:${budget}:${settings.exportUserLabel}:${settings.exportAssistantLabel}`;
    lastModalQuotaSig = `${runtimeState.quotaLastFetchedMs}:${runtimeState.quotaLoading}:${runtimeState.quotaSupported}:${settings.quotaDisplayMode}:${getActiveModelDisplayLine()}`;

    const hasSeries = conversationSnapshot.cumulativeSeries.length >= 2;
    const initSessionQNote =
      conversationSnapshot.sessionQuotaCost > 0
        ? ` · 本会话消耗 ${conversationSnapshot.sessionQuotaCost} 额度`
        : conversationSnapshot.sessionAllFree
          ? ' · 本会话全免'
          : '';

    els.modalBody.innerHTML = `
      <section class="mag-quota-card" id="magQuotaCard">
        ${buildQuotaCardInnerHtml()}
      </section>

      <section class="ctx-card" id="magCtxCard">
        <div class="ctx-head">
          <span class="ctx-title">上下文窗口</span>
          <span class="grow"></span>
          <code class="ctx-model" id="ctxModelBadge">${escapeHtml(getActiveModelDisplayLine())}</code>
          <button class="ctx-detail-btn" id="ctxCopySummaryBtn" type="button" title="复制当前会话上下文、模型与官方额度摘要">复制摘要</button>
          <span class="ctx-state ${isLive ? 'live' : conversationSnapshot.officialCalibrated || runtimeState.storeActive || runtimeState.activeModel ? 'synced' : ''}" id="ctxStatePill">
            <i></i><span>${isLive ? '实时生成' : conversationSnapshot.officialCalibrated ? '官方精确校准' : runtimeState.storeActive ? '全量会话穿透' : runtimeState.activeModel ? '已同步模型' : '估算'}</span>
          </span>
        </div>

        <div class="ctx-top">
          <div class="ctx-stat">
            <div class="ctx-k">
              <span>已用上下文</span>
              <span class="ctx-health ${health[0]}" id="ctxHealthBadge">${health[1]}</span>
            </div>
            <div class="ctx-big">
              <b id="ctxBigUsed">${formatCompact(used)}</b>
              <span id="ctxBigBudget">/ ${formatCompact(budget)} tokens</span>
            </div>
            <div class="ctx-sub" id="ctxSubLeft">已占 ${pct}% · ${escapeHtml(hrStr)} · 共 ${conversationSnapshot.turns.length} 条消息</div>
          </div>

          <div class="ctx-stat">
            <div class="ctx-k"><span>生成速率与延迟</span></div>
            <div class="ctx-big">
              <b id="ctxBigSpeed">${escapeHtml(sp.text.split(' · ')[0])}</b>
            </div>
            <div class="ctx-bar"><i id="ctxSpeedBar" style="width:${speedBarPct}%"></i></div>
            <div class="ctx-sub" id="ctxSubRight">首字延迟 ${ttft} · 字符 ${formatCompact(conversationSnapshot.totalChars)}${escapeHtml(initSessionQNote)}</div>
          </div>
        </div>

        <div class="ctx-waffle" id="ctxWaffle" role="img" aria-label="上下文构成 200 格分布图"></div>
        <div class="ctx-legend" id="ctxLegend"></div>

        <div class="ctx-session" id="ctxSparkRow" ${hasSeries ? '' : 'hidden'}>
          <span class="ctx-k">本会话增长</span>
          <span class="ctx-spark" id="ctxSparkHost">${hasSeries ? buildSparklineSvg(conversationSnapshot.cumulativeSeries, budget, conversationSnapshot.compactions) : ''}</span>
          <span class="ctx-sub" id="ctxSparkSub" title="${escapeHtml(formatSparkSummaryText().title)}">${escapeHtml(formatSparkSummaryText().text)}</span>
        </div>

        <div class="ctx-contents">
          <div class="ctx-contents-head">
            <span class="ctx-k">消息构成明细</span>
            <input type="search" class="ctx-search" id="ctxSearchInput" placeholder="搜索本会话消息…" value="${escapeHtml(ctxSearchQuery)}" />
            <span class="grow"></span>
            <div class="segs" id="ctxFilterSegs">
              <button class="opt ${ctxFilterTab === 'all' ? 'active' : ''}" data-ctab="all" type="button">全部</button>
              <button class="opt ${ctxFilterTab === 'user' ? 'active' : ''}" data-ctab="user" type="button">用户</button>
              <button class="opt ${ctxFilterTab === 'assistant' ? 'active' : ''}" data-ctab="assistant" type="button">助手</button>
              <button class="opt ${ctxFilterTab === 'thinking' ? 'active' : ''}" data-ctab="thinking" type="button">思考·代码</button>
            </div>
          </div>
          <div class="ctx-rows" id="ctxRows">${buildContextRowsHtml()}</div>
        </div>

        <div class="ctx-tip" id="ctxTip" hidden></div>
      </section>
    `;

    patchWaffleAndLegend(
      els.modalBody.querySelector('#ctxWaffle'),
      els.modalBody.querySelector('#ctxLegend'),
      conversationSnapshot.parts,
      budget,
      used
    );
    bindSessionInteractiveHandlers();
  }

  // --- Tab 2: v1.6.0 Aurora Bento Multi-View Usage Analytics + Read-Only IDB History Fusion ---
  const MODEL_COLOR_PALETTE = [
    '#818cf8',
    '#38bdf8',
    '#34d399',
    '#fbbf24',
    '#f472b6',
    '#a78bfa',
    '#2dd4bf',
    '#fb923c',
  ];

  async function syncDoubaoIndexedDbHistory(force = false) {
    if (tornDown || idbHistoryState.loading) return;
    if (!force && idbHistoryState.loaded && Date.now() - idbHistoryState.lastSyncMs < 60000) return;
    if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') {
      idbHistoryState.loaded = true;
      idbHistoryState.lastSyncMs = Date.now();
      return;
    }

    idbHistoryState.loading = true;
    let db = null;
    try {
      const idbDaily = {};
      const storeCoveredHashes = new Set();
      let uniqueCount = 0;

      // 1. Prefer exact in-memory useMessageStore history (real per-message timestamps, models, tokens & TTFT)
      try {
        const storeRes = await callMainRpc('read-store-history', {}, 3000);
        if (storeRes?.ok && storeRes.data && storeRes.data.daily) {
          if (Number(ledger.repairRev || 0) < 3) {
            ledger = repairLedgerAnomalies(ledger, storeRes.data.daily);
            saveLedger(false);
          }
          for (const h of storeRes.data.convHashes || []) {
            if (h) storeCoveredHashes.add(String(h));
          }
          uniqueCount += storeCoveredHashes.size;
          for (const [dk, st] of Object.entries(storeRes.data.daily)) {
            if (!st || typeof st !== 'object') continue;
            idbDaily[dk] = {
              turns: Number(st.turns || 0),
              tokens: Number(st.tokens || 0),
              chars: Number(st.chars || 0),
              quotaCost: Number(st.quotaCost || 0),
              ttftSum: Number(st.ttftSum || 0),
              ttftCount: Number(st.ttftCount || 0),
              hourly: { ...(st.hourly || {}) },
              hourlyTurns: { ...(st.hourlyTurns || {}) },
              models: {},
              isHistorical: true,
            };
            if (st.models && typeof st.models === 'object') {
              for (const [rawMn, mv] of Object.entries(st.models)) {
                const mn = normalizeDoubaoModelDisplay(rawMn);
                const acc = idbDaily[dk].models[mn] || {
                  turns: 0,
                  tokens: 0,
                  chars: 0,
                  quotaCost: 0,
                  tpsSum: 0,
                  tpsCount: 0,
                  ttftSum: 0,
                  ttftCount: 0,
                };
                acc.turns += Number(mv.turns || 0);
                acc.tokens += Number(mv.tokens || 0);
                acc.chars += Number(mv.chars || 0);
                acc.quotaCost = Number((acc.quotaCost + Number(mv.quotaCost || 0)).toFixed(2));
                acc.ttftSum += Number(mv.ttftSum || 0);
                acc.ttftCount += Number(mv.ttftCount || 0);
                idbDaily[dk].models[mn] = acc;
              }
            }
          }
        }
      } catch {}

      const dbs = await indexedDB.databases();
      const pcDbs = Array.isArray(dbs)
        ? dbs.filter((d) => d && typeof d.name === 'string' && d.name.startsWith('DoubaoPC_'))
        : [];
      if (!pcDbs.length && uniqueCount === 0) {
        idbHistoryState.loaded = true;
        idbHistoryState.lastSyncMs = Date.now();
        return;
      }

      const allRows = [];
      for (const pc of pcDbs) {
        try {
          // Open WITHOUT version number so onupgradeneeded can never trigger
          db = await new Promise((resolve, reject) => {
            const req = indexedDB.open(pc.name);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error || new Error('open failed'));
          });

          const stores = Array.from(db.objectStoreNames || []);
          const targetStores = ['conversationListDataSnapshots', 'conversations'].filter((s) =>
            stores.includes(s)
          );

          for (const storeName of targetStores) {
            try {
              const rows = await new Promise((resolve, reject) => {
                const tx = db.transaction(storeName, 'readonly');
                const req = tx.objectStore(storeName).getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => reject(req.error);
              });
              if (Array.isArray(rows) && rows.length) allRows.push(...rows);
            } catch {}
          }
        } catch {
        } finally {
          if (db) {
            try {
              db.close();
            } catch {}
            db = null;
          }
        }
      }

      // Recursively discover conversation metadata objects (sanitized — zero titles/IDs/text stored)
      const convNodes = [];
      const walk = (node, depth) => {
        if (!node || depth > 6) return;
        if (typeof node === 'string') {
          if (node.length < 500000 && (node.startsWith('{') || node.startsWith('['))) {
            try {
              walk(JSON.parse(node), depth + 1);
            } catch {}
          }
          return;
        }
        if (Array.isArray(node)) {
          for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
          return;
        }
        if (typeof node === 'object') {
          if ('create_time' in node && ('update_time' in node || 'latest_index' in node)) {
            convNodes.push(node);
            return;
          }
          const vals = Object.values(node);
          for (let i = 0; i < vals.length; i++) walk(vals[i], depth + 1);
        }
      };
      walk(allRows, 0);

      const seenLocal = new Set(); // strictly temporary deduplication set; discarded on return
      const nowMaxMs = Date.now() + 86400000;

      const addBucket = (dayKey, hourNum, turnsVal, modelName) => {
        if (!dayKey || turnsVal <= 0) return;
        const tokVal = turnsVal * 420;
        const chVal = turnsVal * 740;
        const st = idbDaily[dayKey] || {
          turns: 0,
          tokens: 0,
          chars: 0,
          hourly: {},
          hourlyTurns: {},
          models: {},
          isHistorical: true,
        };
        st.turns += turnsVal;
        st.tokens += tokVal;
        st.chars += chVal;
        const hk = String(Math.max(0, Math.min(23, hourNum)));
        st.hourly[hk] = (st.hourly[hk] || 0) + tokVal;
        st.hourlyTurns[hk] = (st.hourlyTurns[hk] || 0) + turnsVal;
        const mv = st.models[modelName] || {
          turns: 0,
          tokens: 0,
          chars: 0,
          tpsSum: 0,
          tpsCount: 0,
          ttftSum: 0,
          ttftCount: 0,
        };
        mv.turns += turnsVal;
        mv.tokens += tokVal;
        mv.chars += chVal;
        st.models[modelName] = mv;
        idbDaily[dayKey] = st;
      };

      for (const node of convNodes) {
        const dedupKey = String(node.conversation_id || node.local_conversation_id || '');
        if (dedupKey) {
          if (seenLocal.has(dedupKey)) continue;
          seenLocal.add(dedupKey);
          if (storeCoveredHashes.has(fnv1aHex(dedupKey))) continue;
        }
        const rawUpd = Number(node.update_time || node.create_time || 0);
        const rawCre = Number(node.create_time || node.update_time || 0);
        const updMs = rawUpd > 1e12 ? rawUpd : rawUpd * 1000;
        const creMs = rawCre > 1e12 ? rawCre : rawCre * 1000;
        if (!Number.isFinite(updMs) || updMs < 1.6e12 || updMs > nowMaxMs) continue;

        uniqueCount += 1;
        const li = Number(node.latest_index || 2);
        const ctype = Number(node.conversation_type || 0);
        const estTurns = ctype === 1 && li > 100 ? 3 : Math.max(1, Math.min(60, Math.ceil(li / 2)));

        let ex = node.extra;
        if (typeof ex === 'string' && ex.startsWith('{')) {
          try {
            ex = JSON.parse(ex);
          } catch {
            ex = null;
          }
        }
        const rawModelKey =
          ex && typeof ex === 'object'
            ? (ex.model_item_key ?? (ex.agent_mode_last_used ? '9' : null))
            : null;
        const modelName = resolveDoubaoModelName(rawModelKey, runtimeState.catalog);

        const updDate = new Date(updMs);
        const updKey = formatDateKey(updDate);
        const updHour = updDate.getHours();

        if (Number.isFinite(creMs) && creMs > 1.6e12 && creMs <= updMs) {
          const creDate = new Date(creMs);
          const creKey = formatDateKey(creDate);
          if (creKey !== updKey && estTurns >= 4) {
            const creTurns = Math.max(1, Math.round(estTurns * 0.35));
            const updTurns = Math.max(1, estTurns - creTurns);
            addBucket(creKey, creDate.getHours(), creTurns, modelName);
            addBucket(updKey, updHour, updTurns, modelName);
            continue;
          }
        }
        addBucket(updKey, updHour, estTurns, modelName);
      }

      idbHistoryState = {
        loaded: true,
        loading: false,
        lastSyncMs: Date.now(),
        daily: idbDaily,
        totalConvs: uniqueCount,
        activeDays: Object.keys(idbDaily).length,
      };

      if (!tornDown && dashboardOpen && activeTab === 'usage') {
        const prevScroll = els.modalBody ? els.modalBody.scrollTop : 0;
        renderUsageView();
        if (els.modalBody) els.modalBody.scrollTop = prevScroll;
      }
    } catch {
      idbHistoryState.loaded = true;
      idbHistoryState.lastSyncMs = Date.now();
    } finally {
      idbHistoryState.loading = false;
      if (db) {
        try {
          db.close();
        } catch {}
      }
    }
  }

  function computeUsageAnalytics(rangeKey) {
    const now = new Date();
    const todayKey = formatDateKey(now);
    const useMerged = settings.usageScope !== 'measured' && idbHistoryState.loaded && idbHistoryState.totalConvs > 0;
    const rawLedgerDaily = ledger.daily || {};

    // Build effective daily map without mutating ledger on disk
    const effectiveDailyMap = {};
    const allDateKeys = new Set(Object.keys(rawLedgerDaily));
    if (useMerged) {
      for (const k of Object.keys(idbHistoryState.daily || {})) allDateKeys.add(k);
    }

    for (const k of allDateKeys) {
      const mStat = rawLedgerDaily[k];
      const hStat = useMerged ? idbHistoryState.daily?.[k] : null;
      const hasMeasured = Boolean(mStat && (Number(mStat.tokens || 0) > 0 || Number(mStat.turns || 0) > 0));

      if (hasMeasured) {
        // Normalize legacy unaccounted tokens/turns/speed/ttft on measured days so Hero & Model cards reconcile 100%
        const normModels = {};
        let accountedTok = 0;
        let accountedTurns = 0;
        let accountedTpsSum = 0;
        let accountedTpsCnt = 0;
        let accountedTtftSum = 0;
        let accountedTtftCnt = 0;
        if (mStat.models && typeof mStat.models === 'object') {
          for (const [rawMName, mv] of Object.entries(mStat.models)) {
            const mName = normalizeDoubaoModelDisplay(rawMName);
            const tk = Number(mv.tokens || 0);
            const tr = Number(mv.turns || 0);
            const ts = Number(mv.tpsSum || 0);
            const tc = Number(mv.tpsCount || 0);
            const fs = Number(mv.ttftSum || 0);
            const fc = Number(mv.ttftCount || 0);
            accountedTok += tk;
            accountedTurns += tr;
            accountedTpsSum += ts;
            accountedTpsCnt += tc;
            accountedTtftSum += fs;
            accountedTtftCnt += fc;
            const prev = normModels[mName] || {
              turns: 0,
              tokens: 0,
              chars: 0,
              quotaCost: 0,
              tpsSum: 0,
              tpsCount: 0,
              ttftSum: 0,
              ttftCount: 0,
            };
            prev.turns += tr;
            prev.tokens += tk;
            prev.chars += Number(mv.chars || 0);
            prev.quotaCost = Number(((prev.quotaCost || 0) + Number(mv.quotaCost || 0)).toFixed(2));
            prev.tpsSum += ts;
            prev.tpsCount += tc;
            prev.ttftSum += fs;
            prev.ttftCount += fc;
            normModels[mName] = prev;
          }
        }
        const remTok = Math.max(0, Number(mStat.tokens || 0) - accountedTok);
        const remTurns = Math.max(0, Number(mStat.turns || 0) - accountedTurns);
        const remTpsSum = Math.max(0, Number(mStat.tpsSum || 0) - accountedTpsSum);
        const remTpsCnt = Math.max(0, Number(mStat.tpsCount || 0) - accountedTpsCnt);
        const remTtftSum = Math.max(0, Number(mStat.ttftSum || 0) - accountedTtftSum);
        const remTtftCnt = Math.max(0, Number(mStat.ttftCount || 0) - accountedTtftCnt);
        if (remTok > 0 || remTpsCnt > 0 || remTtftCnt > 0) {
          const existingKeys = Object.keys(normModels);
          if (existingKeys.length > 0 && accountedTok > 0) {
            // Proportionally attribute legacy pre-v1.4 tokens, turns, speed & TTFT across observed models on the same day
            for (const mk of existingKeys) {
              const ratio = normModels[mk].tokens / accountedTok;
              normModels[mk].tokens += Math.round(remTok * ratio);
              normModels[mk].turns += Math.round(remTurns * ratio);
              normModels[mk].tpsSum += remTpsSum * ratio;
              normModels[mk].tpsCount += remTpsCnt * ratio;
              normModels[mk].ttftSum += remTtftSum * ratio;
              normModels[mk].ttftCount += remTtftCnt * ratio;
            }
          } else {
            const fallbackName = detectCurrentModelName() || '豆包默认模型';
            normModels[fallbackName] = {
              turns: remTurns || Number(mStat.turns || 0),
              tokens: remTok || Number(mStat.tokens || 0),
              chars: Number(mStat.chars || 0),
              tpsSum: Number(mStat.tpsSum || 0),
              tpsCount: Number(mStat.tpsCount || 0),
              ttftSum: Number(mStat.ttftSum || 0),
              ttftCount: Number(mStat.ttftCount || 0),
            };
          }
        }

        // Merge hourly & hourlyTurns from measured and reconcile pre-hourly legacy tokens so Today 24H sum matches Hero 100%
        const mergedHourly = { ...(mStat.hourly || {}) };
        const mergedHourlyTurns = { ...(mStat.hourlyTurns || {}) };
        if (Object.keys(mergedHourly).length === 0 && hStat?.hourly) {
          Object.assign(mergedHourly, hStat.hourly);
          if (hStat.hourlyTurns) Object.assign(mergedHourlyTurns, hStat.hourlyTurns);
        }
        const dayTotTok = Number(mStat.tokens || 0);
        const dayTotTurns = Number(mStat.turns || 0);
        const hKeys = Object.keys(mergedHourly).filter((hk) => Number(mergedHourly[hk] || 0) > 0);
        if (dayTotTok > 0) {
          if (hKeys.length === 0) {
            const defH = k === todayKey ? String(now.getHours()) : '14';
            mergedHourly[defH] = dayTotTok;
            mergedHourlyTurns[defH] = dayTotTurns;
          } else {
            const sumH = hKeys.reduce((s, hk) => s + Number(mergedHourly[hk] || 0), 0);
            if (dayTotTok > sumH && sumH > 0) {
              const scale = dayTotTok / sumH;
              let assigned = 0;
              hKeys.forEach((hk, idx) => {
                if (idx === hKeys.length - 1) {
                  mergedHourly[hk] = Math.max(0, dayTotTok - assigned);
                } else {
                  const val = Math.round(Number(mergedHourly[hk] || 0) * scale);
                  mergedHourly[hk] = val;
                  assigned += val;
                }
              });
            }
            const sumHT = hKeys.reduce((s, hk) => s + Number(mergedHourlyTurns[hk] || 0), 0);
            if (dayTotTurns > sumHT) {
              let assignedT = 0;
              const totScaledTok = Math.max(1, hKeys.reduce((s, hk) => s + Number(mergedHourly[hk] || 0), 0));
              hKeys.forEach((hk, idx) => {
                if (idx === hKeys.length - 1) {
                  mergedHourlyTurns[hk] = Math.max(1, dayTotTurns - assignedT);
                } else {
                  const share = Number(mergedHourly[hk] || 0) / totScaledTok;
                  const valT = Math.max(1, Math.round(dayTotTurns * share));
                  mergedHourlyTurns[hk] = valT;
                  assignedT += valT;
                }
              });
            }
          }
        }

        effectiveDailyMap[k] = {
          turns: Number(mStat.turns || 0),
          tokens: Number(mStat.tokens || 0),
          chars: Number(mStat.chars || 0),
          tpsSum: Number(mStat.tpsSum || 0),
          tpsCount: Number(mStat.tpsCount || 0),
          peakTps: Number(mStat.peakTps || 0),
          ttftSum: Number(mStat.ttftSum || 0),
          ttftCount: Number(mStat.ttftCount || 0),
          hourly: mergedHourly,
          hourlyTurns: mergedHourlyTurns,
          models: normModels,
          source: 'measured',
        };
      } else if (hStat && (hStat.tokens > 0 || hStat.turns > 0)) {
        const cleanHistModels = {};
        if (hStat.models) {
          for (const [rawMn, mv] of Object.entries(hStat.models)) {
            const mn = normalizeDoubaoModelDisplay(rawMn);
            const acc = cleanHistModels[mn] || {
              turns: 0,
              tokens: 0,
              chars: 0,
              quotaCost: 0,
              tpsSum: 0,
              tpsCount: 0,
              ttftSum: 0,
              ttftCount: 0,
            };
            acc.turns += Number(mv.turns || 0);
            acc.tokens += Number(mv.tokens || 0);
            acc.chars += Number(mv.chars || 0);
            acc.quotaCost = Number(((acc.quotaCost || 0) + Number(mv.quotaCost || 0)).toFixed(2));
            acc.ttftSum += Number(mv.ttftSum || 0);
            acc.ttftCount += Number(mv.ttftCount || 0);
            cleanHistModels[mn] = acc;
          }
        }
        effectiveDailyMap[k] = {
          turns: Number(hStat.turns || 0),
          tokens: Number(hStat.tokens || 0),
          chars: Number(hStat.chars || 0),
          tpsSum: 0,
          tpsCount: 0,
          peakTps: 0,
          ttftSum: Number(hStat.ttftSum || 0),
          ttftCount: Number(hStat.ttftCount || 0),
          hourly: { ...(hStat.hourly || {}) },
          hourlyTurns: { ...(hStat.hourlyTurns || {}) },
          models: cleanHistModels,
          source: 'history',
        };
      }
    }

    const todayStat = effectiveDailyMap[todayKey] || { turns: 0, tokens: 0, chars: 0, source: 'measured' };

    let rangeDaysCount = 30;
    if (rangeKey === 'today') rangeDaysCount = 1;
    else if (rangeKey === '7d') rangeDaysCount = 7;
    else if (rangeKey === '30d') rangeDaysCount = 30;
    else if (rangeKey === 'all') {
      const keys = Object.keys(effectiveDailyMap).sort();
      if (keys.length > 0) {
        const firstDate = new Date(`${keys[0]}T00:00:00`);
        const span = Math.floor((now.getTime() - firstDate.getTime()) / 86400000) + 1;
        rangeDaysCount = Math.max(1, Number.isFinite(span) ? span : 1);
      } else {
        rangeDaysCount = 1;
      }
    }

    let rangeTokens = 0;
    let rangeChars = 0;
    let rangeTurns = 0;
    let tpsSum = 0;
    let tpsCount = 0;
    let peakTps = 0;
    let ttftSum = 0;
    let ttftCount = 0;
    let activeDays = 0;
    let peakDayTokens = 0;
    let peakDayKey = todayKey;
    const hourlyTotals = new Array(24).fill(0);
    const hourlyTurnsTotals = new Array(24).fill(0);
    const modelTotals = {};

    const addDailyStat = (k, st) => {
      const tk = Number(st.tokens || 0);
      const ch = Number(st.chars || 0);
      const tr = Number(st.turns || 0);
      rangeTokens += tk;
      rangeChars += ch;
      rangeTurns += tr;
      if (tr > 0 || tk > 0) activeDays += 1;
      if (tk >= peakDayTokens && tk > 0) {
        peakDayTokens = tk;
        peakDayKey = k;
      }
      tpsSum += Number(st.tpsSum || 0);
      tpsCount += Number(st.tpsCount || 0);
      peakTps = Math.max(peakTps, Number(st.peakTps || 0));
      ttftSum += Number(st.ttftSum || 0);
      ttftCount += Number(st.ttftCount || 0);
      if (st.hourly) {
        for (let h = 0; h < 24; h++) {
          const hTok = Number(st.hourly[String(h)] || 0);
          hourlyTotals[h] += hTok;
          const hTr = Number(st.hourlyTurns?.[String(h)] || 0);
          hourlyTurnsTotals[h] += hTr > 0 ? hTr : hTok > 0 ? Math.max(1, Math.round(hTok / 410)) : 0;
        }
      }
      if (st.models) {
        for (const [mName, mv] of Object.entries(st.models)) {
          const acc = modelTotals[mName] || {
            turns: 0,
            tokens: 0,
            chars: 0,
            quotaCost: 0,
            tpsSum: 0,
            tpsCount: 0,
            ttftSum: 0,
            ttftCount: 0,
          };
          acc.turns += Number(mv.turns || 0);
          acc.tokens += Number(mv.tokens || 0);
          acc.chars += Number(mv.chars || 0);
          acc.quotaCost = Number(((acc.quotaCost || 0) + Number(mv.quotaCost || 0)).toFixed(2));
          acc.tpsSum += Number(mv.tpsSum || 0);
          acc.tpsCount += Number(mv.tpsCount || 0);
          acc.ttftSum += Number(mv.ttftSum || 0);
          acc.ttftCount += Number(mv.ttftCount || 0);
          modelTotals[mName] = acc;
        }
      }
    };

    if (rangeKey === 'all') {
      for (const k of Object.keys(effectiveDailyMap)) addDailyStat(k, effectiveDailyMap[k]);
      if (!tpsCount && ledger.tpsCount) {
        tpsSum = ledger.tpsSum || 0;
        tpsCount = ledger.tpsCount || 0;
        peakTps = Math.max(peakTps, Number(ledger.peakTps || 0));
      }
      if (!ttftCount && ledger.ttftCount) {
        ttftSum = ledger.ttftSum || 0;
        ttftCount = ledger.ttftCount || 0;
      }
    } else {
      for (let i = rangeDaysCount - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const k = formatDateKey(d);
        if (effectiveDailyMap[k]) addDailyStat(k, effectiveDailyMap[k]);
      }
    }

    // Fallback to global speed/TTFT stats if range had only historical dates
    const effAvgTps =
      tpsCount > 0
        ? tpsSum / tpsCount
        : ledger.tpsCount > 0
          ? ledger.tpsSum / ledger.tpsCount
          : speedState.settledTps;
    const rawPeakTps = peakTps || ledger.peakTps || speedState.settledTps || 0;
    const recentMaxTps = Math.max(
      0,
      ...(Array.isArray(ledger.recent) ? ledger.recent.map((r) => Number(r?.tps || 0)) : [])
    );
    // Clean legacy v1.3 150/180 exact integer clamp-ceiling artifact when post-guard real recent speeds exist,
    // and ensure peak never mathematically falls below effective average speed
    const cleanedPeakTps =
      (rawPeakTps === 150 || rawPeakTps === 180) && recentMaxTps > 0 && recentMaxTps < 140
        ? recentMaxTps
        : rawPeakTps;
    const effPeakTps = Math.max(effAvgTps || 0, cleanedPeakTps || 0);
    const effAvgTtft =
      ttftCount > 0
        ? ttftSum / ttftCount
        : ledger.ttftCount > 0
          ? ledger.ttftSum / ledger.ttftCount
          : speedState.ttftSec;

    // Build sorted model list + deterministic color map
    const modelList = Object.entries(modelTotals)
      .map(([name, m]) => {
        const gModel = ledger.models?.[name];
        const mTpsSum = m.tpsCount > 0 ? m.tpsSum : gModel?.tpsSum || 0;
        const mTpsCnt = m.tpsCount > 0 ? m.tpsCount : gModel?.tpsCount || 0;
        const mTtftSum = m.ttftCount > 0 ? m.ttftSum : gModel?.ttftSum || 0;
        const mTtftCnt = m.ttftCount > 0 ? m.ttftCount : gModel?.ttftCount || 0;
        const costObj = estimateApiReferenceCny(name, m.tokens);
        return {
          name,
          turns: m.turns,
          tokens: m.tokens,
          chars: m.chars,
          quotaCost: Number(m.quotaCost || 0),
          avgTps: mTpsCnt > 0 ? mTpsSum / mTpsCnt : null,
          avgTtft: mTtftCnt > 0 ? mTtftSum / mTtftCnt : null,
          cny: costObj.cny,
          ratePer1M: costObj.ratePer1M,
        };
      })
      .filter((m) => m.tokens > 0 || m.turns > 0)
      .sort((a, b) => b.tokens - a.tokens);

    const modelColorMap = new Map();
    modelList.forEach((m, idx) => {
      const col = MODEL_COLOR_PALETTE[idx % MODEL_COLOR_PALETTE.length];
      m.color = col;
      modelColorMap.set(m.name, col);
    });

    const totalApiCny = modelList.reduce((sum, m) => sum + m.cny, 0);

    const hourlySeries = hourlyTotals.map((tok, h) => {
      const hStr = String(h).padStart(2, '0');
      const hTr = hourlyTurnsTotals[h] || 0;
      return {
        hour: h,
        key: hStr,
        label: h % 3 === 0 ? `${hStr}:00` : '',
        tokens: tok,
        turns: hTr,
        detail: `${rangeKey === 'today' ? '今日 ' : ''}${hStr}:00–${hStr}:59 · ${hTr} 轮 · ${formatCompact(tok)} tok`,
      };
    });

    // Adaptive trend series:
    // - 'today' -> 24 hourly buckets (00:00..23:00)
    // - '7d' -> 7 daily points, '30d' -> 30 daily points
    // - 'all' -> exact daily points up to 45d, or 30 equal multi-day buckets spanning entire history
    const dailySeries = [];
    let seriesTitleWave = '近 30 天用量脉搏';
    let seriesTitleBars = '近 30 天模型堆叠分布';

    if (rangeKey === 'today') {
      seriesTitleWave = '今日 24 小时用量脉搏';
      seriesTitleBars = '今日 24 小时分段柱图';
      const todayTopColor = modelList[0]?.color || MODEL_COLOR_PALETTE[0];
      for (const hItem of hourlySeries) {
        dailySeries.push({
          key: hItem.key,
          startKey: todayKey,
          endKey: todayKey,
          label: hItem.label,
          tokens: hItem.tokens,
          turns: hItem.turns,
          chars: 0,
          cny: 0,
          source: 'measured',
          segments: hItem.tokens > 0 ? [{ name: modelList[0]?.name || '豆包', tokens: hItem.tokens, turns: hItem.turns, color: todayTopColor }] : [],
          detail: hItem.detail,
        });
      }
    } else if (rangeKey === 'all' && rangeDaysCount > 45) {
      const bucketCount = 30;
      const bucketSize = Math.ceil(rangeDaysCount / bucketCount);
      const totalSpan = bucketCount * bucketSize;
      seriesTitleWave = `全部历史用量脉搏 (跨 ${rangeDaysCount} 天)`;
      seriesTitleBars = `全部历史模型堆叠 (跨 ${rangeDaysCount} 天)`;

      for (let b = 0; b < bucketCount; b++) {
        const startOff = totalSpan - 1 - b * bucketSize;
        const endOff = Math.max(0, startOff - (bucketSize - 1));
        const dStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - startOff);
        const dEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - endOff);
        const startKey = formatDateKey(dStart);
        const endKey = formatDateKey(dEnd);

        let bTok = 0;
        let bTurns = 0;
        let bChars = 0;
        let bCny = 0;
        const bModels = {};
        for (let off = startOff; off >= endOff; off--) {
          const dd = new Date(now.getFullYear(), now.getMonth(), now.getDate() - off);
          const dk = formatDateKey(dd);
          const st = effectiveDailyMap[dk];
          if (!st) continue;
          bTok += Number(st.tokens || 0);
          bTurns += Number(st.turns || 0);
          bChars += Number(st.chars || 0);
          if (st.models) {
            for (const [mn, mv] of Object.entries(st.models)) {
              const acc = bModels[mn] || { tokens: 0, turns: 0 };
              acc.tokens += Number(mv.tokens || 0);
              acc.turns += Number(mv.turns || 0);
              bModels[mn] = acc;
              bCny += estimateApiReferenceCny(mn, mv.tokens || 0).cny;
            }
          }
        }
        const bSegments = Object.entries(bModels)
          .map(([mn, mv]) => ({
            name: mn,
            tokens: mv.tokens,
            turns: mv.turns,
            color: modelColorMap.get(mn) || MODEL_COLOR_PALETTE[0],
          }))
          .filter((x) => x.tokens > 0 || x.turns > 0)
          .sort((a, b2) => b2.tokens - a.tokens);

        const showLabel = b === 0 || b === bucketCount - 1 || b % 6 === 0;
        dailySeries.push({
          key: endKey,
          startKey,
          endKey,
          label: showLabel ? endKey.slice(5) : '',
          tokens: bTok,
          turns: bTurns,
          chars: bChars,
          cny: bCny,
          source: 'merged',
          segments: bSegments,
          detail: `${startKey.slice(5)}~${endKey.slice(5)} · ${bTurns} 轮 · ${formatCompact(bTok)} tok${bCny > 0 ? ` · ≈ ${formatCny(bCny)}` : ''}`,
        });
      }
    } else {
      const trendLen = rangeKey === '7d' ? 7 : rangeKey === 'all' ? Math.max(14, Math.min(45, rangeDaysCount)) : 30;
      seriesTitleWave = rangeKey === 'all' ? `全部历史用量脉搏 (${trendLen} 天)` : `近 ${trendLen} 天用量脉搏`;
      seriesTitleBars = rangeKey === 'all' ? `全部历史模型堆叠 (${trendLen} 天)` : `近 ${trendLen} 天模型堆叠分布`;

      for (let i = trendLen - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const k = formatDateKey(d);
        const st = effectiveDailyMap[k] || { turns: 0, tokens: 0, chars: 0, models: {}, source: 'measured' };
        const idxFromStart = trendLen - 1 - i;
        const labelStep = trendLen > 32 ? 7 : 5;
        const showLabel =
          trendLen <= 10 || idxFromStart === trendLen - 1 || idxFromStart === 0 || idxFromStart % labelStep === 0;
        let dayCny = 0;
        const daySegments = [];
        if (st.models) {
          const sortedMs = Object.entries(st.models)
            .map(([mn, mv]) => ({ name: mn, tokens: Number(mv.tokens || 0), turns: Number(mv.turns || 0) }))
            .filter((x) => x.tokens > 0 || x.turns > 0)
            .sort((a, b) => b.tokens - a.tokens);
          for (const item of sortedMs) {
            dayCny += estimateApiReferenceCny(item.name, item.tokens).cny;
            daySegments.push({
              name: item.name,
              tokens: item.tokens,
              turns: item.turns,
              color: modelColorMap.get(item.name) || MODEL_COLOR_PALETTE[0],
            });
          }
        } else if (st.tokens > 0) {
          dayCny = estimateApiReferenceCny('', st.tokens).cny;
        }

        const srcBadge = st.tokens > 0 ? (st.source === 'history' ? ' · 历史' : ' · 实测') : '';
        dailySeries.push({
          key: k,
          startKey: k,
          endKey: k,
          label: showLabel ? k.slice(5) : '',
          tokens: Number(st.tokens || 0),
          turns: Number(st.turns || 0),
          chars: Number(st.chars || 0),
          cny: dayCny,
          source: st.source || 'measured',
          segments: daySegments,
          detail: `${k}${srcBadge} · ${st.turns || 0} 轮 · ${formatCompact(st.tokens || 0)} tok${dayCny > 0 ? ` · ≈ ${formatCny(dayCny)}` : ''}`,
        });
      }
    }

    // 14-week (98-day) GitHub Contribution Heatmap (Monday..Sunday rows x 14 week columns)
    const todayDow = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const startOffset = 13 * 7 + todayDow;
    const heatmapDays = [];
    const heatmapMonths = [];
    const dowNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    let lastMonthTag = -1;
    for (let i = 0; i < 98; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - startOffset + i);
      const k = formatDateKey(d);
      const st = effectiveDailyMap[k] || { turns: 0, tokens: 0, chars: 0, models: {}, source: 'measured' };
      const col = Math.floor(i / 7);
      const dow = i % 7;
      if (dow === 0) {
        const mNum = d.getMonth() + 1;
        if (mNum !== lastMonthTag) {
          heatmapMonths.push({ col, label: `${mNum}月` });
          lastMonthTag = mNum;
        } else {
          heatmapMonths.push({ col, label: '' });
        }
      }
      let topModels = [];
      let dayCny = 0;
      if (st.models) {
        const entries = Object.entries(st.models).sort((a, b) => (b[1]?.tokens || 0) - (a[1]?.tokens || 0));
        topModels = entries.slice(0, 2).map(([mn]) => mn);
        for (const [mn, mv] of entries) dayCny += estimateApiReferenceCny(mn, mv.tokens || 0).cny;
      }
      heatmapDays.push({
        key: k,
        dowLabel: dowNames[dow],
        isToday: k === todayKey,
        isFuture: i > startOffset,
        tokens: Number(st.tokens || 0),
        turns: Number(st.turns || 0),
        chars: Number(st.chars || 0),
        cny: dayCny,
        source: st.source || 'measured',
        topModel: topModels.join(' · '),
      });
    }

    let streak = 0;
    for (let i = 0; i < 90; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const st = effectiveDailyMap[formatDateKey(d)];
      if (st && (st.turns > 0 || st.tokens > 0)) {
        streak += 1;
      } else if (i === 0) {
        continue;
      } else {
        break;
      }
    }

    return {
      todayKey,
      todayStat,
      useMerged,
      effectiveDailyMap,
      rangeDaysCount,
      rangeTokens,
      rangeChars,
      rangeTurns,
      totalApiCny,
      avgTps: effAvgTps,
      peakTps: effPeakTps,
      avgTtft: effAvgTtft,
      activeDays,
      streak,
      peakDayTokens,
      peakDayLabel: peakDayTokens > 0 ? peakDayKey.slice(5) : '--',
      seriesTitleWave,
      seriesTitleBars,
      dailySeries,
      hourlySeries,
      heatmapDays,
      heatmapMonths,
      modelList,
      modelColorMap,
    };
  }

  function buildHeroSparklineSvg(dailySeries) {
    const tail = dailySeries.slice(-12).map((d) => d.tokens || 0);
    const wave = buildSmoothWavePaths(tail, 56, 22, { l: 2, r: 2, t: 3, b: 2 });
    return `
      <svg class="u-hero-spark" viewBox="0 0 56 22" aria-hidden="true">
        <defs>
          <linearGradient id="dbcvHeroSpk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#818cf8" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#818cf8" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path d="${wave.areaPath}" fill="url(#dbcvHeroSpk)"/>
        <path d="${wave.linePath}" fill="none" stroke="#818cf8" stroke-width="1.6" stroke-linecap="round"/>
      </svg>
    `;
  }

  function buildPulseWaveSvg(series, metric, selectedIdx) {
    const W = 680;
    const H = 152;
    const pad = { l: 40, r: 16, t: 18, b: 22 };
    const getVal = (s) => (metric === 'turns' ? s.turns || 0 : s.tokens || 0);
    const vals = series.map(getVal);
    const wave = buildSmoothWavePaths(vals, W, H, pad);
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;
    const maxVal = wave.maxVal;
    const baselineY = wave.baselineY;
    const strokeMain = metric === 'turns' ? '#34d399' : '#818cf8';
    const strokeAccent = metric === 'turns' ? '#38bdf8' : '#38bdf8';

    const gridLines = [0, 0.5, 1]
      .map((r) => {
        const y = (pad.t + plotH * (1 - r)).toFixed(1);
        const lbl = r === 0 ? '0' : formatCompact(Math.round(maxVal * r));
        return `
          <line x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" stroke="var(--line-2)" stroke-dasharray="${r === 0 ? 'none' : '3 3'}" />
          <text x="${pad.l - 7}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="var(--muted)">${lbl}</text>
        `;
      })
      .join('');

    let peakIdx = -1;
    let peakVal = 0;
    vals.forEach((v, idx) => {
      if (v > peakVal) {
        peakVal = v;
        peakIdx = idx;
      }
    });

    const activePt = wave.points[selectedIdx] || wave.points[wave.points.length - 1];
    const slotW = plotW / Math.max(1, series.length);

    const dotsAndHits = series
      .map((item, idx) => {
        const pt = wave.points[idx];
        const val = vals[idx];
        const isPeak = idx === peakIdx && peakVal > 0;
        const hitX = Math.max(pad.l, pt.x - slotW / 2);
        const hitW = Math.min(W - pad.r - hitX, slotW);
        const dotEl =
          val > 0
            ? `<circle cx="${pt.x}" cy="${pt.y}" r="${isPeak ? 3.8 : 2.8}" fill="${strokeMain}" stroke="var(--card)" stroke-width="1.4" pointer-events="none" />`
            : `<circle cx="${pt.x}" cy="${baselineY}" r="1.4" fill="var(--faint)" opacity="0.45" pointer-events="none" />`;
        const peakTag = isPeak
          ? `<g pointer-events="none">
               <rect x="${Math.min(W - 58, Math.max(pad.l, pt.x - 24)).toFixed(1)}" y="${Math.max(2, pt.y - 19).toFixed(1)}" width="48" height="14" rx="7" fill="var(--accent-soft)" />
               <text x="${Math.min(W - 34, Math.max(pad.l + 24, pt.x)).toFixed(1)}" y="${Math.max(12, pt.y - 9).toFixed(1)}" text-anchor="middle" font-size="8.8" font-weight="700" fill="var(--accent)">${formatCompact(val)}</text>
             </g>`
          : '';
        const xLabel = item.label
          ? `<text x="${pt.x}" y="${H - 4}" text-anchor="middle" font-size="9" fill="${idx === selectedIdx ? 'var(--fg)' : 'var(--muted)'}" data-x-lbl-idx="${idx}">${escapeHtml(item.label)}</text>`
          : '';
        return `
          <g>
            ${dotEl}
            ${peakTag}
            ${xLabel}
            <rect class="wave-hit" x="${hitX.toFixed(1)}" y="${pad.t}" width="${Math.max(8, hitW).toFixed(1)}" height="${plotH + 6}" fill="transparent" data-bar-idx="${idx}" data-pt-x="${pt.x}" data-pt-y="${pt.y}" />
          </g>
        `;
      })
      .join('');

    return `
      <svg class="trend-svg" viewBox="0 0 ${W} ${H}">
        <defs>
          <linearGradient id="dbcvWaveAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${strokeMain}" stop-opacity="0.38" />
            <stop offset="68%" stop-color="${strokeAccent}" stop-opacity="0.09" />
            <stop offset="100%" stop-color="${strokeMain}" stop-opacity="0.0" />
          </linearGradient>
          <linearGradient id="dbcvWaveStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${strokeMain}" />
            <stop offset="55%" stop-color="${strokeAccent}" />
            <stop offset="100%" stop-color="#34d399" />
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${wave.areaPath}" fill="url(#dbcvWaveAreaGrad)" pointer-events="none" />
        <path d="${wave.linePath}" fill="none" stroke="url(#dbcvWaveStrokeGrad)" stroke-width="5.5" stroke-opacity="0.14" stroke-linecap="round" pointer-events="none" />
        <path d="${wave.linePath}" fill="none" stroke="url(#dbcvWaveStrokeGrad)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />
        <line id="waveCrosshair" x1="${activePt.x}" y1="${pad.t}" x2="${activePt.x}" y2="${baselineY}" stroke="var(--accent)" stroke-opacity="0.55" stroke-dasharray="3 3" pointer-events="none" />
        <circle id="waveActiveHalo" cx="${activePt.x}" cy="${activePt.y}" r="8" fill="${strokeMain}" fill-opacity="0.22" pointer-events="none" />
        <circle id="waveActiveDot" cx="${activePt.x}" cy="${activePt.y}" r="4.2" fill="var(--fg)" stroke="${strokeMain}" stroke-width="2" pointer-events="none" />
        ${dotsAndHits}
      </svg>
    `;
  }

  function buildStackedBarsSvg(series, metric, selectedIdx) {
    const W = 680;
    const H = 152;
    const padL = 40;
    const padR = 14;
    const padT = 16;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const getVal = (s) => (metric === 'turns' ? s.turns || 0 : s.tokens || 0);
    const maxVal = Math.max(metric === 'turns' ? 5 : 100, ...series.map(getVal));

    const gridLines = [0, 0.5, 1]
      .map((r) => {
        const y = (padT + plotH * (1 - r)).toFixed(1);
        const lbl = r === 0 ? '0' : formatCompact(Math.round(maxVal * r));
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--line-2)" stroke-dasharray="${r === 0 ? 'none' : '3 3'}" />
          <text x="${padL - 7}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="var(--muted)">${lbl}</text>
        `;
      })
      .join('');

    const count = Math.max(1, series.length);
    const slotW = plotW / count;
    const barW = Math.max(8, Math.min(28, slotW * 0.62));

    const barsHtml = series
      .map((item, idx) => {
        const val = getVal(item);
        const cx = padL + slotW * (idx + 0.5);
        const x = (cx - barW / 2).toFixed(1);
        const isActive = idx === selectedIdx;

        let visualHtml = '';
        if (val <= 0) {
          visualHtml = `<rect x="${x}" y="${(padT + plotH - 2.5).toFixed(1)}" width="${barW.toFixed(1)}" height="2.5" rx="1.2" fill="var(--k-free)" class="trend-bar-visual" data-bar-visual-idx="${idx}" pointer-events="none" />`;
        } else {
          // Perceptual power scaling keeps smaller active days clearly visible alongside spikes
          const scaledRatio = Math.pow(Math.min(1, val / maxVal), 0.62);
          const totalH = Math.max(8, scaledRatio * plotH);
          const segs = Array.isArray(item.segments) && item.segments.length ? item.segments : [{ tokens: val, turns: val, color: MODEL_COLOR_PALETTE[0] }];
          const segTotal = Math.max(1, segs.reduce((s, x) => s + (metric === 'turns' ? x.turns : x.tokens), 0));
          let curY = padT + plotH;
          const pieces = segs.map((seg, sIdx) => {
            const sv = metric === 'turns' ? seg.turns : seg.tokens;
            const sh = Math.max(2.5, (sv / segTotal) * totalH);
            curY -= sh;
            const isTop = sIdx === segs.length - 1;
            return `<rect x="${x}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, sh - (segs.length > 1 ? 0.8 : 0)).toFixed(1)}" rx="${isTop ? 3.5 : 1.5}" fill="${seg.color}" fill-opacity="0.92" pointer-events="none" />`;
          });
          visualHtml = `<g class="trend-bar-visual ${isActive ? 'bar-active' : ''}" data-bar-visual-idx="${idx}">${pieces.join('')}</g>`;
        }

        const labelHtml = item.label
          ? `<text x="${cx.toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="9" fill="${isActive ? 'var(--fg)' : 'var(--muted)'}">${escapeHtml(item.label)}</text>`
          : '';

        return `
          <g>
            <rect x="${(padL + slotW * idx).toFixed(1)}" y="${padT}" width="${slotW.toFixed(1)}" height="${plotH + 6}" fill="transparent" class="trend-bar" data-bar-idx="${idx}" />
            ${visualHtml}
            ${labelHtml}
          </g>
        `;
      })
      .join('');

    return `<svg class="trend-svg" viewBox="0 0 ${W} ${H}">${gridLines}${barsHtml}</svg>`;
  }

  function buildPolarClockHtml(hourlySeries) {
    const cx = 92;
    const cy = 92;
    const rInner = 30;
    const rMax = 74;
    const maxTok = Math.max(1, ...hourlySeries.map((s) => s.tokens || 0));
    const totalTok = hourlySeries.reduce((s, x) => s + (x.tokens || 0), 0);

    let peakH = 14;
    let peakVal = 0;
    hourlySeries.forEach((s) => {
      if ((s.tokens || 0) > peakVal) {
        peakVal = s.tokens;
        peakH = s.hour;
      }
    });

    const polarPt = (r, deg) => {
      const rad = ((deg - 90) * Math.PI) / 180;
      return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
    };

    const wedges = hourlySeries
      .map((s, h) => {
        const startDeg = h * 15 + 1.2;
        const endDeg = (h + 1) * 15 - 1.2;
        const val = s.tokens || 0;
        const rOut = val > 0 ? rInner + 6 + Math.pow(val / maxTok, 0.65) * (rMax - rInner - 6) : rInner + 3;
        const [x1, y1] = polarPt(rInner, startDeg);
        const [x2, y2] = polarPt(rOut, startDeg);
        const [x3, y3] = polarPt(rOut, endDeg);
        const [x4, y4] = polarPt(rInner, endDeg);
        const d = `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} A${rOut.toFixed(1)},${rOut.toFixed(1)} 0 0,1 ${x3.toFixed(1)},${y3.toFixed(1)} L${x4.toFixed(1)},${y4.toFixed(1)} A${rInner},${rInner} 0 0,0 ${x1.toFixed(1)},${y1.toFixed(1)} Z`;
        const col =
          val <= 0
            ? 'var(--k-free)'
            : h < 6
              ? '#818cf8'
              : h < 12
                ? '#34d399'
                : h < 18
                  ? '#38bdf8'
                  : '#c084fc';
        const op = val <= 0 ? '0.9' : (0.45 + 0.55 * (val / maxTok)).toFixed(2);
        return `<path class="u-clock-wedge" d="${d}" fill="${col}" fill-opacity="${op}" data-bar-idx="${h}"><title>${s.detail}</title></path>`;
      })
      .join('');

    const periods = [
      { label: '上午', span: '06–12', hours: [6, 7, 8, 9, 10, 11], col: '#34d399' },
      { label: '下午', span: '12–18', hours: [12, 13, 14, 15, 16, 17], col: '#38bdf8' },
      { label: '夜晚', span: '18–24', hours: [18, 19, 20, 21, 22, 23], col: '#c084fc' },
      { label: '深夜', span: '00–06', hours: [0, 1, 2, 3, 4, 5], col: '#818cf8' },
    ];
    const rhythmHtml = periods
      .map((p) => {
        const sum = p.hours.reduce((acc, h) => acc + (hourlySeries[h]?.tokens || 0), 0);
        const pct = totalTok > 0 ? Math.round((sum / totalTok) * 100) : 0;
        return `
          <div class="u-rhythm-card">
            <div class="u-rhythm-top">
              <b>${p.label} <span style="font-weight:400">${p.span}</span></b>
              <span style="color:${p.col};font-weight:600">${pct}%</span>
            </div>
            <div class="u-rhythm-bar"><i style="width:${Math.max(sum > 0 ? 6 : 0, pct)}%;background:${p.col}"></i></div>
            <div class="u-rhythm-sub"><span>估算消耗</span><span>${formatCompact(sum)} tok</span></div>
          </div>
        `;
      })
      .join('');

    const centerMain = peakVal > 0 ? `${String(peakH).padStart(2, '0')}:00` : '--:--';
    const centerSub = peakVal > 0 ? '峰值时段' : '暂无时段数据';

    return `
      <div class="u-clock-wrap">
        <div class="u-clock-svg-box">
          <svg class="u-clock-svg" viewBox="0 0 184 184">
            <circle cx="${cx}" cy="${cy}" r="74" fill="none" stroke="var(--line-2)" stroke-dasharray="2 3" />
            <circle cx="${cx}" cy="${cy}" r="52" fill="none" stroke="var(--line-2)" stroke-dasharray="2 3" />
            <circle cx="${cx}" cy="${cy}" r="30" fill="var(--card-2)" stroke="var(--line)" />
            ${wedges}
            <text x="${cx}" y="11" text-anchor="middle" font-size="9" fill="var(--muted)">00</text>
            <text x="175" y="${cy + 3}" text-anchor="middle" font-size="9" fill="var(--muted)">06</text>
            <text x="${cx}" y="180" text-anchor="middle" font-size="9" fill="var(--muted)">12</text>
            <text x="9" y="${cy + 3}" text-anchor="middle" font-size="9" fill="var(--muted)">18</text>
            <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--fg)">${centerMain}</text>
            <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="8.8" fill="var(--muted)">${centerSub}</text>
          </svg>
        </div>
        <div class="u-rhythm-grid">${rhythmHtml}</div>
      </div>
    `;
  }

  function buildDonutSvg(modelList, totalTokens, size = 104, strokeW = 12) {
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - strokeW / 2 - 2;
    const donut = computeDonutSegments(
      modelList.slice(0, 8).map((m) => ({ name: m.name, value: m.tokens, color: m.color })),
      radius
    );
    const arcs = donut.segments
      .map(
        (seg, idx) => `
          <circle class="donut-seg" data-donut-idx="${idx}" data-donut-name="${escapeHtml(seg.name)}" data-donut-pct="${seg.pct}%"
            cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${seg.color}" stroke-width="${strokeW}"
            stroke-dasharray="${seg.dashArray}" stroke-dashoffset="${seg.dashOffset}"
            transform="rotate(-90 ${cx} ${cy})" />
        `
      )
      .join('');

    return `
      <div class="u-donut-svg-wrap ${size > 120 ? 'lg' : ''}" id="uDonutWrap">
        <svg class="u-donut-svg" viewBox="0 0 ${size} ${size}">
          <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="var(--k-free)" stroke-width="${strokeW}" />
          ${arcs}
        </svg>
        <div class="u-donut-center">
          <b id="donutCenterVal">${formatCompact(totalTokens)}</b>
          <span id="donutCenterSub">${modelList.length > 0 ? `${modelList.length} 款模型` : 'TOKENS'}</span>
        </div>
      </div>
    `;
  }

  function renderUsageView() {
    if (!idbHistoryState.loaded && !idbHistoryState.loading) {
      syncDoubaoIndexedDbHistory();
    }

    lastModalUsageSig = `${ledger.totalTurns}:${ledger.totalTokens}:${ledger.totalChars}:${idbHistoryState.totalConvs}:${settings.usageScope}:${settings.heatmapPalette}:${usageSubView}:${usageVisualType}:${usageRange}:${usageMetric}`;
    const a = computeUsageAnalytics(usageRange);
    const rangeLabels = { today: '今日', '7d': '近 7 天', '30d': '近 30 天', all: '全部' };

    const avgTokPerTurn = a.rangeTurns > 0 ? Math.round(a.rangeTokens / a.rangeTurns) : 0;
    const avgTurnsPerActiveDay =
      a.activeDays > 0 ? (a.rangeTurns / a.activeDays).toFixed(1).replace(/\.0$/, '') : '0';
    const speedValStr =
      a.avgTps != null && Number.isFinite(a.avgTps) && a.avgTps > 0 ? `${a.avgTps.toFixed(1)} t/s` : '待测速';
    const peakTpsStr = a.peakTps > 0 ? `${a.peakTps.toFixed(1)} t/s` : '--';
    const avgTtftStr = a.avgTtft != null && Number.isFinite(a.avgTtft) ? `${a.avgTtft.toFixed(2)}s` : '--';

    const speedLevel =
      a.avgTps && Number.isFinite(a.avgTps) ? Math.min(6, Math.max(1, Math.round((a.avgTps / 90) * 6))) : 0;
    const speedBarsHtml = [1, 2, 3, 4, 5, 6]
      .map((i) => `<i class="${i <= speedLevel ? 'on' : ''}" style="height:${4 + i * 2}px"></i>`)
      .join('');

    const scopeBtnLabel = a.useMerged
      ? `✦ 融合豆包历史 (${idbHistoryState.totalConvs} 会话)`
      : idbHistoryState.totalConvs > 0
        ? '● 仅实测账本'
        : '● 本机实测账本';

    // Top 4 Glowing Bento Hero Cards
    const heroHtml = `
      <div class="u-hero-grid">
        <div class="u-hero" style="--hero-c:#818cf8">
          <div class="u-hero-head">
            <span class="u-hero-label">累计估算 Token</span>
            <span class="u-hero-ico">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 11.5 6 7.5 9.2 10 14 4.5"/><path d="M10.5 4.5H14V8"/></svg>
            </span>
          </div>
          <div class="u-hero-mid">
            <span class="u-hero-val">${formatCompact(a.rangeTokens)}</span>
            ${buildHeroSparklineSvg(a.dailySeries)}
          </div>
          <div class="u-hero-sub">${formatCompact(a.rangeChars)} 字 · 均 ${avgTokPerTurn} tok/轮</div>
        </div>

        <div class="u-hero" style="--hero-c:#34d399">
          <div class="u-hero-head">
            <span class="u-hero-label">互动轮次与活跃</span>
            <span class="u-hero-ico">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M5 1.8v2.4M11 1.8v2.4M2 6.8h12"/></svg>
            </span>
          </div>
          <div class="u-hero-mid">
            <span class="u-hero-val">${a.rangeTurns} <small style="font-size:12px;font-weight:500;color:var(--muted)">轮</small></span>
            <span class="u-hero-chip">活跃 ${a.activeDays} 天</span>
          </div>
          <div class="u-hero-sub">连续 ${a.streak} 天 · 活跃均 ${avgTurnsPerActiveDay} 轮/天</div>
        </div>

        <div class="u-hero" style="--hero-c:#38bdf8">
          <div class="u-hero-head">
            <span class="u-hero-label">生成速率与首字</span>
            <span class="u-hero-ico">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 1.5 3.5 9h4.5L7 14.5 12.5 7H8z"/></svg>
            </span>
          </div>
          <div class="u-hero-mid">
            <span class="u-hero-val">${speedValStr}</span>
            <span class="u-speed-meter" title="实测平均输出速率档位">${speedBarsHtml}</span>
          </div>
          <div class="u-hero-sub">峰值 ${peakTpsStr} · 首字延迟 ${avgTtftStr}</div>
        </div>

        <div class="u-hero" style="--hero-c:#fbbf24">
          <div class="u-hero-head">
            <span class="u-hero-label">API 等价参考价值</span>
            <span class="u-hero-ico">
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="6"/><path d="M5.7 5.2 8 8l2.3-2.8M5.5 8.8h5M5.5 10.8h5M8 8v3.8"/></svg>
            </span>
          </div>
          <div class="u-hero-mid">
            <span class="u-hero-val">${formatCny(a.totalApiCny)}</span>
            <span class="u-hero-chip">省流对照</span>
          </div>
          <div class="u-hero-sub">峰值日 ${a.peakDayLabel} (${formatCompact(a.peakDayTokens)} tok)</div>
        </div>
      </div>
    `;

    // Build active Sub-View body
    let bodyContentHtml = '';
    const activeSeries = usageVisualType === 'clock' ? a.hourlySeries : a.dailySeries;
    let defaultBarIdx = activeSeries.length - 1;
    if (usageVisualType === 'clock') {
      let maxH = 0;
      activeSeries.forEach((s, i) => {
        if ((s.tokens || 0) > maxH) {
          maxH = s.tokens;
          defaultBarIdx = i;
        }
      });
    } else {
      for (let i = activeSeries.length - 1; i >= 0; i--) {
        if ((activeSeries[i].tokens || 0) > 0 || (activeSeries[i].turns || 0) > 0) {
          defaultBarIdx = i;
          break;
        }
      }
    }
    const activeBarIdx =
      hoveredBarIdx != null && hoveredBarIdx >= 0 && hoveredBarIdx < activeSeries.length ? hoveredBarIdx : defaultBarIdx;
    const activeDetail = activeSeries[activeBarIdx]?.detail || '';

    if (usageSubView === 'overview') {
      const chartTitle =
        usageVisualType === 'wave'
          ? a.seriesTitleWave
          : usageVisualType === 'bars'
            ? a.seriesTitleBars
            : `${rangeLabels[usageRange]} 24H 极坐标时段刻盘`;

      const chartVisualHtml =
        usageVisualType === 'wave'
          ? buildPulseWaveSvg(a.dailySeries, usageMetric, activeBarIdx)
          : usageVisualType === 'bars'
            ? buildStackedBarsSvg(a.dailySeries, usageMetric, activeBarIdx)
            : buildPolarClockHtml(a.hourlySeries);

      if (!selectedHeatmapDay || !a.heatmapDays.some((d) => d.key === selectedHeatmapDay && !d.isFuture)) {
        selectedHeatmapDay = a.todayKey;
      }
      const posHmVals = a.heatmapDays.filter((d) => !d.isFuture && d.tokens > 0).map((d) => d.tokens).sort((x, y) => x - y);
      const q25 = posHmVals[Math.floor(posHmVals.length * 0.25)] || 800;
      const q55 = posHmVals[Math.floor(posHmVals.length * 0.55)] || 2500;
      const q82 = posHmVals[Math.floor(posHmVals.length * 0.82)] || 8000;

      const hmCellsHtml = a.heatmapDays
        .map((d) => {
          if (d.isFuture) return `<div class="hm-cell hm-future"></div>`;
          const lv = d.tokens <= 0 ? 0 : d.tokens >= q82 ? 4 : d.tokens >= q55 ? 3 : d.tokens >= q25 ? 2 : 1;
          const cls = ['hm-cell', lv > 0 ? `lv-${lv}` : '', d.isToday ? 'hm-today' : '', d.key === selectedHeatmapDay ? 'hm-selected' : '']
            .filter(Boolean)
            .join(' ');
          return `<div class="${cls}" data-hm-key="${d.key}" title="${d.key} (${d.dowLabel}): ${d.turns} 轮 · ${formatCompact(d.tokens)} tok"></div>`;
        })
        .join('');

      const hmMonthsHtml = a.heatmapMonths
        .map((m) => `<span>${escapeHtml(m.label)}</span>`)
        .join('');

      const selHmObj =
        a.heatmapDays.find((d) => d.key === selectedHeatmapDay) ||
        a.heatmapDays.find((d) => d.isToday) || {
          key: a.todayKey,
          dowLabel: '',
          turns: 0,
          tokens: 0,
          cny: 0,
          source: 'measured',
          isToday: true,
        };

      const palettes = [
        ['emerald', '#2ea043', '翠绿'],
        ['violet', '#8b5cf6', '极光紫'],
        ['ocean', '#0ea5e9', '深海青'],
        ['amber', '#f59e0b', '琥珀金'],
        ['rose', '#ec4899', '霓虹粉'],
      ];
      const palDotsHtml = palettes
        .map(
          ([key, hex, title]) =>
            `<button class="hm-pal-dot ${settings.heatmapPalette === key ? 'active' : ''}" data-palette="${key}" style="background:${hex}" title="热力图配色：${title}" type="button"></button>`
        )
        .join('');

      const totalModelTok = Math.max(1, a.modelList.reduce((s, m) => s + m.tokens, 0));
      const miniModelsHtml =
        a.modelList.length > 0
          ? a.modelList
              .slice(0, 4)
              .map((m, idx) => {
                const pct = Math.max(1, Math.round((m.tokens / totalModelTok) * 100));
                const subRight = m.avgTps ? `${pct}% · ${m.avgTps.toFixed(0)}t/s` : `${pct}%`;
                return `
                  <div class="u-mini-mrow" data-donut-hover="${idx}" data-donut-name="${escapeHtml(m.name)}" data-donut-pct="${pct}%">
                    <div class="u-mini-mrow-top">
                      <span class="u-mini-mname" title="${escapeHtml(m.name)}">
                        <i class="pdot" style="background:${m.color}"></i>
                        <span>${escapeHtml(m.name)}</span>
                      </span>
                      <span class="u-mini-mpct">${subRight}</span>
                    </div>
                    <div class="u-mini-mtrack"><i style="width:${pct}%;background:${m.color}"></i></div>
                  </div>
                `;
              })
              .join('')
          : '<div style="font-size:11px;color:var(--muted);padding:14px 4px">发送一条对话后自动统计各模型占比与速率</div>';

      bodyContentHtml = `
        <div class="u-bento-card">
          <div class="panel-head">
            <div class="panel-title">
              <span>${chartTitle}</span>
              <span class="detail-pill" id="chartDetailPill">${escapeHtml(activeDetail)}</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              ${
                usageVisualType !== 'clock'
                  ? `<div class="segs" id="chartMetricBar">
                      <button class="opt ${usageMetric === 'tokens' ? 'active' : ''}" data-metric="tokens" type="button">Token</button>
                      <button class="opt ${usageMetric === 'turns' ? 'active' : ''}" data-metric="turns" type="button">轮次</button>
                    </div>`
                  : ''
              }
              <div class="segs" id="chartVisualBar">
                <button class="opt ${usageVisualType === 'wave' ? 'active' : ''}" data-visual="wave" type="button">脉冲波形</button>
                <button class="opt ${usageVisualType === 'bars' ? 'active' : ''}" data-visual="bars" type="button">堆叠柱图</button>
                <button class="opt ${usageVisualType === 'clock' ? 'active' : ''}" data-visual="clock" type="button">24H 刻盘</button>
              </div>
            </div>
          </div>
          <div id="trendChartHost">${chartVisualHtml}</div>
        </div>

        <div class="u-split-grid">
          <div class="u-bento-card u-hm-card" id="hmCard" data-hm-palette="${escapeHtml(settings.heatmapPalette || 'emerald')}">
            <div class="panel-head" style="margin-bottom:8px">
              <span class="panel-title">活跃贡献矩阵 · 近 14 周</span>
              <div class="hm-pal-bar" id="hmPaletteBar">${palDotsHtml}</div>
            </div>
            <div class="u-hm-matrix-wrap">
              <div class="u-hm-months">${hmMonthsHtml}</div>
              <div class="u-hm-body">
                <div class="u-hm-dows"><span>一</span><span></span><span>三</span><span></span><span>五</span><span></span><span>日</span></div>
                <div class="u-hm-grid" id="hmGrid">${hmCellsHtml}</div>
              </div>
            </div>
            <div class="hm-detail-bar" id="hmDetailBar">
              <div style="display:flex;align-items:center;gap:6px;min-width:0">
                <span id="hmDetailDate">${selHmObj.key} ${selHmObj.isToday ? '(今日)' : selHmObj.dowLabel}</span>
                ${
                  selHmObj.tokens > 0
                    ? `<span id="hmDetailSrc" class="hm-src-tag ${selHmObj.source === 'history' ? 'history' : 'measured'}">${selHmObj.source === 'history' ? '历史同步' : '实测'}</span>`
                    : `<span id="hmDetailSrc" class="hm-src-tag" hidden></span>`
                }
              </div>
              <span id="hmDetailStats" style="color:var(--muted)">${selHmObj.turns} 轮 · ${formatCompact(selHmObj.tokens)} tok${selHmObj.cny > 0 ? ` · ≈${formatCny(selHmObj.cny)}` : ''}</span>
              <span class="hm-legend">
                少<span class="hm-swatch"></span><span class="hm-swatch lv-1"></span><span class="hm-swatch lv-2"></span><span class="hm-swatch lv-3"></span><span class="hm-swatch lv-4"></span>多
              </span>
            </div>
          </div>

          <div class="u-bento-card">
            <div class="panel-head" style="margin-bottom:10px">
              <span class="panel-title">模型分布环形图</span>
              <button class="u-link-btn" id="jumpModelsBtn" type="button">全部模型与价值 →</button>
            </div>
            <div class="u-donut-box">
              ${buildDonutSvg(a.modelList, a.rangeTokens, 104, 12)}
              <div class="u-mini-models">${miniModelsHtml}</div>
            </div>
          </div>
        </div>
      `;
    } else if (usageSubView === 'models') {
      const totalModelTok = Math.max(1, a.modelList.reduce((s, m) => s + m.tokens, 0));
      const topModel = a.modelList[0]?.name || '--';
      const fastestModel =
        [...a.modelList].filter((m) => m.avgTps && m.avgTps > 0).sort((x, y) => y.avgTps - x.avgTps)[0] || null;
      const avgCostPerTurn = a.rangeTurns > 0 ? a.totalApiCny / a.rangeTurns : 0;

      const lbRowsHtml =
        a.modelList.length > 0
          ? a.modelList
              .slice(0, 10)
              .map((m, idx) => {
                const pct = Math.max(1, Math.round((m.tokens / totalModelTok) * 100));
                const speedMeta = m.avgTps
                  ? `实测 ${m.avgTps.toFixed(1)} tok/s${m.avgTtft ? ` · 首字 ${m.avgTtft.toFixed(2)}s` : ''}`
                  : m.avgTtft
                    ? `首字 ${m.avgTtft.toFixed(2)}s`
                    : '历史会话归类估算';
                const qMeta = m.quotaCost > 0 ? ` · 实扣 ${m.quotaCost} 额度` : '';
                return `
                  <div class="u-lb-row" data-donut-hover="${idx}" data-donut-name="${escapeHtml(m.name)}" data-donut-pct="${pct}%">
                    <div class="u-lb-top">
                      <span class="u-lb-left">
                        <span class="u-lb-rank">#${idx + 1}</span>
                        <i class="pdot" style="background:${m.color}"></i>
                        <span class="u-lb-name" title="${escapeHtml(m.name)}">${escapeHtml(m.name)}</span>
                      </span>
                      <span class="u-lb-cost" title="按 official API 均价 ¥${m.ratePer1M}/1M tokens 折算">≈ ${formatCny(m.cny)}</span>
                    </div>
                    <div class="u-lb-bar"><i style="width:${pct}%;background:${m.color}"></i></div>
                    <div class="u-lb-meta">
                      <span>${formatCompact(m.tokens)} tok (${pct}%) · ${m.turns} 轮${escapeHtml(qMeta)}</span>
                      <span>${speedMeta} · 基准 ¥${m.ratePer1M}/M</span>
                    </div>
                  </div>
                `;
              })
              .join('')
          : '<div style="text-align:center;padding:34px 12px;color:var(--muted)">当前时间范围内暂无模型记录</div>';

      bodyContentHtml = `
        <div class="u-models-split">
          <div class="u-bento-card u-value-summary">
            <div class="panel-title" style="align-self:flex-start">API 价值占比总览</div>
            ${buildDonutSvg(a.modelList, a.rangeTokens, 142, 15)}
            <div style="font-size:11px;color:var(--muted)">总等价参考价值 <strong style="color:var(--amber);font-size:13px">${formatCny(a.totalApiCny)}</strong></div>
            <div class="u-value-kv">
              <div class="u-value-kv-item">
                <span>主力模型</span>
                <b title="${escapeHtml(topModel)}">${escapeHtml(topModel)}</b>
              </div>
              <div class="u-value-kv-item">
                <span>最快实测</span>
                <b title="${fastestModel ? escapeHtml(fastestModel.name) : '--'}">${fastestModel ? `${fastestModel.avgTps.toFixed(1)} t/s` : '待测速'}</b>
              </div>
              <div class="u-value-kv-item">
                <span>单轮均价</span>
                <b>${formatCny(avgCostPerTurn)}</b>
              </div>
              <div class="u-value-kv-item">
                <span>覆盖模型</span>
                <b>${a.modelList.length} 款</b>
              </div>
            </div>
          </div>

          <div class="u-bento-card">
            <div class="panel-head" style="margin-bottom:9px">
              <span class="panel-title">模型用量与速率排行榜</span>
              <span style="font-size:11px;color:var(--muted)">${rangeLabels[usageRange]} · 共 ${a.modelList.length} 款</span>
            </div>
            <div class="u-lb-list">${lbRowsHtml}</div>
          </div>
        </div>
      `;
    } else {
      // Sub-View 3: Live Recent Turns Feed Table
      const recentList = Array.isArray(ledger.recent) ? [...ledger.recent] : [];
      const feedRows = recentList.map((r) => ({
        timeStr: new Date(r.ts).toLocaleTimeString('zh-CN', { hour12: false }),
        dateTag: formatDateKey(new Date(r.ts)) === a.todayKey ? '今日' : formatDateKey(new Date(r.ts)).slice(5),
        model: r.model || '豆包',
        tokens: Number(r.tokens || 0),
        chars: Number(r.chars || 0),
        tps: r.tps,
        ttft: r.ttft,
        quotaCost: Number(r.quotaCost || 0) > 0 ? Number(r.quotaCost) : null,
        liveTag: '实测',
      }));

      // Fallback enrichment from active open conversation when ledger.recent is newly initialized
      if (feedRows.length < 3 && Array.isArray(conversationSnapshot.turns)) {
        const activeM = detectCurrentModelName();
        const assistTurns = conversationSnapshot.turns
          .map((t, i) => ({ t, i }))
          .filter(({ t }) => t.role === 'assistant')
          .reverse()
          .slice(0, 12);
        for (const { t, i } of assistTurns) {
          feedRows.push({
            timeStr: `对话 #${i + 1}`,
            dateTag: '当前会话',
            model: activeM,
            tokens: t.tokens || 0,
            chars: t.chars || 0,
            tps: null,
            ttft: null,
            liveTag: '会话快照',
          });
        }
      }

      const feedModels = Array.from(new Set(feedRows.map((r) => r.model)));
      if (feedModelFilter !== 'all' && !feedModels.includes(feedModelFilter)) {
        feedModelFilter = 'all';
      }
      const filteredFeed =
        feedModelFilter === 'all' ? feedRows : feedRows.filter((r) => r.model === feedModelFilter);

      const pillsHtml = [
        `<button class="u-feed-pill ${feedModelFilter === 'all' ? 'active' : ''}" data-feed-model="all" type="button">全部 (${feedRows.length})</button>`,
        ...feedModels.slice(0, 6).map(
          (mn) =>
            `<button class="u-feed-pill ${feedModelFilter === mn ? 'active' : ''}" data-feed-model="${escapeHtml(mn)}" type="button">${escapeHtml(mn)}</button>`
        ),
      ].join('');

      const rowsHtml =
        filteredFeed.length > 0
          ? filteredFeed
              .map((r) => {
                const col = a.modelColorMap.get(r.model) || MODEL_COLOR_PALETTE[0];
                const cost = estimateApiReferenceCny(r.model, r.tokens).cny;
                const speedHtml =
                  r.tps != null
                    ? `<span class="u-speed-badge">${Number(r.tps).toFixed(1)} t/s</span>`
                    : `<span class="u-speed-badge muted">${r.liveTag}</span>`;
                const costText = r.quotaCost != null ? `-${r.quotaCost} 额度` : formatCny(cost);
                return `
                  <tr>
                    <td style="white-space:nowrap;color:var(--fg)">${escapeHtml(r.timeStr)} <span class="u-feed-date" style="font-size:10px;color:var(--muted)">${escapeHtml(r.dateTag)}</span></td>
                    <td style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span style="display:inline-flex;align-items:center;gap:5px"><i class="pdot" style="background:${col}"></i>${escapeHtml(r.model)}</span></td>
                    <td style="white-space:nowrap"><strong style="color:var(--fg)">${formatCompact(r.tokens)}</strong> tok <span class="u-feed-chars" style="color:var(--muted)">· ${formatCompact(r.chars)} 字</span></td>
                    <td class="col-ttft">${r.ttft != null ? `${Number(r.ttft).toFixed(2)}s` : '--'}</td>
                    <td style="white-space:nowrap">${speedHtml}</td>
                    <td class="col-cost" style="font-family:var(--code);color:var(--amber)">${escapeHtml(costText)}</td>
                  </tr>
                `;
              })
              .join('')
          : '<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--muted)">完成一次回复后，这里将实时记录每轮速率、首字延迟与 Token 消耗</td></tr>';

      bodyContentHtml = `
        <div class="u-bento-card">
          <div class="panel-head" style="margin-bottom:8px">
            <span class="panel-title">最近回复测速明细</span>
            <span style="font-size:11px;color:var(--muted)">保留最近 60 条本机实测明细</span>
          </div>
          <div class="u-feed-filters" id="feedFilterBar">${pillsHtml}</div>
          <div class="u-feed-wrap">
            <table class="u-feed-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>模型</th>
                  <th>输出规模</th>
                  <th class="col-ttft">首字 TTFT</th>
                  <th>流式速率</th>
                  <th class="col-cost">API 折算</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    els.modalBody.innerHTML = `
      <div class="u-topbar">
        <div class="segs" id="usageSubViewBar">
          <button class="opt ${usageSubView === 'overview' ? 'active' : ''}" data-subview="overview" type="button">◈ 总览趋势</button>
          <button class="opt ${usageSubView === 'models' ? 'active' : ''}" data-subview="models" type="button">◎ 模型与价值</button>
          <button class="opt ${usageSubView === 'feed' ? 'active' : ''}" data-subview="feed" type="button">≡ 实时明细</button>
        </div>
        <div class="u-topbar-right">
          <button class="u-scope-btn ${a.useMerged ? 'merged' : ''}" id="usageScopeBtn" type="button" title="切换是否融合豆包本机 IndexedDB 历史会话活跃统计（仅只读计数与时间戳，不读取任何标题与对话内容）">${escapeHtml(scopeBtnLabel)}</button>
          <div class="segs" id="usageRangeBar">
            ${Object.entries(rangeLabels)
              .map(([k, lbl]) => `<button class="opt ${usageRange === k ? 'active' : ''}" data-range="${k}" type="button">${lbl}</button>`)
              .join('')}
          </div>
        </div>
      </div>

      ${heroHtml}
      ${bodyContentHtml}

      <div class="usage-footer">
        <span style="font-size:11px;color:var(--muted)">仅本机只读统计，不读取或上传任何对话标题与正文</span>
        <div class="usage-actions">
          <button class="action-btn sm" id="exportCsvBtn" type="button">导出 CSV</button>
          <button class="action-btn sm" id="exportStatsBtn" type="button">导出 JSON</button>
          <button class="action-btn sm ${clearConfirmArmed ? 'danger-armed' : ''}" id="clearStatsBtn" type="button">${clearConfirmArmed ? '再次点击确认清空' : '清空本地统计'}</button>
        </div>
      </div>
    `;

    // Bind Top Control Bar events
    els.modalBody.querySelector('#usageSubViewBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-subview]');
      if (!btn) return;
      usageSubView = btn.dataset.subview || 'overview';
      hoveredBarIdx = null;
      renderUsageView();
    });

    els.modalBody.querySelector('#usageRangeBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-range]');
      if (!btn) return;
      usageRange = btn.dataset.range || '30d';
      hoveredBarIdx = null;
      clearConfirmArmed = false;
      renderUsageView();
    });

    els.modalBody.querySelector('#usageScopeBtn')?.addEventListener('click', () => {
      settings.usageScope = settings.usageScope === 'measured' ? 'merged' : 'measured';
      saveSettings();
      if (settings.usageScope === 'merged') syncDoubaoIndexedDbHistory(false);
      hoveredBarIdx = null;
      renderUsageView();
    });

    els.modalBody.querySelector('#chartVisualBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-visual]');
      if (!btn) return;
      usageVisualType = btn.dataset.visual || 'wave';
      hoveredBarIdx = null;
      renderUsageView();
    });

    els.modalBody.querySelector('#chartMetricBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-metric]');
      if (!btn) return;
      usageMetric = btn.dataset.metric || 'tokens';
      hoveredBarIdx = null;
      renderUsageView();
    });

    els.modalBody.querySelector('#jumpModelsBtn')?.addEventListener('click', () => {
      usageSubView = 'models';
      renderUsageView();
    });

    els.modalBody.querySelector('#feedFilterBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-feed-model]');
      if (!btn) return;
      feedModelFilter = btn.dataset.feedModel || 'all';
      renderUsageView();
    });

    // Interactive chart hover (in-place crosshair / bar highlight / pill text)
    const chartHost = els.modalBody.querySelector('#trendChartHost');
    const highlightPointInPlace = (idx) => {
      if (!Number.isInteger(idx) || idx < 0 || idx >= activeSeries.length) return;
      hoveredBarIdx = idx;
      const pill = els.modalBody.querySelector('#chartDetailPill');
      if (pill && activeSeries[idx]) pill.textContent = activeSeries[idx].detail;

      if (usageVisualType === 'wave') {
        const hit = chartHost?.querySelector(`.wave-hit[data-bar-idx="${idx}"]`);
        if (hit) {
          const px = hit.dataset.ptX;
          const py = hit.dataset.ptY;
          const ch = chartHost.querySelector('#waveCrosshair');
          const halo = chartHost.querySelector('#waveActiveHalo');
          const dot = chartHost.querySelector('#waveActiveDot');
          if (ch) {
            ch.setAttribute('x1', px);
            ch.setAttribute('x2', px);
          }
          if (halo) {
            halo.setAttribute('cx', px);
            halo.setAttribute('cy', py);
          }
          if (dot) {
            dot.setAttribute('cx', px);
            dot.setAttribute('cy', py);
          }
        }
      } else if (usageVisualType === 'bars') {
        chartHost?.querySelectorAll('.trend-bar-visual').forEach((el) => {
          const isHit = Number(el.dataset.barVisualIdx) === idx;
          el.classList.toggle('bar-active', isHit);
          el.classList.toggle('bar-dim', !isHit);
        });
      }
    };

    chartHost?.addEventListener('mouseover', (e) => {
      const hit = e.target.closest('[data-bar-idx]');
      if (!hit) return;
      const idx = Number(hit.dataset.barIdx);
      if (idx !== hoveredBarIdx) highlightPointInPlace(idx);
    });
    chartHost?.addEventListener('mouseleave', () => {
      hoveredBarIdx = null;
      chartHost?.querySelectorAll('.trend-bar-visual').forEach((el) => el.classList.remove('bar-dim'));
      highlightPointInPlace(defaultBarIdx);
      hoveredBarIdx = null;
    });

    // 5-Palette instant switcher on 14-week GitHub Heatmap
    const hmCard = els.modalBody.querySelector('#hmCard');
    els.modalBody.querySelector('#hmPaletteBar')?.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-palette]');
      if (!dot) return;
      const pal = dot.dataset.palette || 'emerald';
      settings.heatmapPalette = pal;
      saveSettings();
      if (hmCard) hmCard.dataset.hmPalette = pal;
      els.modalBody.querySelectorAll('#hmPaletteBar .hm-pal-dot').forEach((b) => {
        b.classList.toggle('active', b.dataset.palette === pal);
      });
    });

    // Heatmap hover & click day detail inspection
    const hmDayMap = new Map(a.heatmapDays.filter((d) => !d.isFuture).map((d) => [d.key, d]));
    const hmGrid = els.modalBody.querySelector('#hmGrid');
    const updateHmDetailBar = (d) => {
      if (!d) return;
      const dateEl = els.modalBody.querySelector('#hmDetailDate');
      const srcEl = els.modalBody.querySelector('#hmDetailSrc');
      const statsEl = els.modalBody.querySelector('#hmDetailStats');
      if (dateEl) dateEl.textContent = `${d.key} ${d.isToday ? '(今日)' : d.dowLabel}`;
      if (srcEl) {
        if (d.tokens > 0) {
          srcEl.hidden = false;
          srcEl.className = `hm-src-tag ${d.source === 'history' ? 'history' : 'measured'}`;
          srcEl.textContent = d.source === 'history' ? '历史同步' : '实测';
        } else {
          srcEl.hidden = true;
        }
      }
      if (statsEl) {
        const modelBit = d.topModel ? ` · ${d.topModel}` : '';
        statsEl.textContent = `${d.turns} 轮 · ${formatCompact(d.tokens)} tok${d.cny > 0 ? ` · ≈${formatCny(d.cny)}` : ''}${modelBit}`;
      }
    };
    hmGrid?.addEventListener('mouseover', (e) => {
      const cell = e.target.closest('[data-hm-key]');
      if (cell) updateHmDetailBar(hmDayMap.get(cell.dataset.hmKey));
    });
    hmGrid?.addEventListener('mouseleave', () => {
      updateHmDetailBar(hmDayMap.get(selectedHeatmapDay));
    });
    hmGrid?.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-hm-key]');
      if (!cell) return;
      const d = hmDayMap.get(cell.dataset.hmKey);
      if (!d) return;
      selectedHeatmapDay = d.key;
      hmGrid.querySelectorAll('[data-hm-key]').forEach((el) => {
        el.classList.toggle('hm-selected', el.dataset.hmKey === d.key);
      });
      updateHmDetailBar(d);
      // Sync selected heatmap date to Pulse Wave / Stacked Bars if date is inside visible chart range
      if (usageVisualType !== 'clock' && usageRange !== 'today') {
        const matchIdx = activeSeries.findIndex(
          (item) => item.key === d.key || (item.startKey && item.endKey && d.key >= item.startKey && d.key <= item.endKey)
        );
        if (matchIdx >= 0) highlightPointInPlace(matchIdx);
      }
    });

    // Interactive SVG Donut hover sync (arc <-> model rows)
    const donutWrap = els.modalBody.querySelector('#uDonutWrap');
    const centerValEl = els.modalBody.querySelector('#donutCenterVal');
    const centerSubEl = els.modalBody.querySelector('#donutCenterSub');
    const defaultDonutVal = formatCompact(a.rangeTokens);
    const defaultDonutSub = a.modelList.length > 0 ? `${a.modelList.length} 款模型` : 'TOKENS';
    const highlightDonutIdx = (idx, name, pctStr) => {
      donutWrap?.querySelectorAll('.donut-seg').forEach((seg) => {
        seg.classList.toggle('dim', idx != null && Number(seg.dataset.donutIdx) !== idx);
      });
      if (centerValEl && centerSubEl) {
        if (idx != null) {
          centerValEl.textContent = pctStr || defaultDonutVal;
          centerSubEl.textContent = name || defaultDonutSub;
        } else {
          centerValEl.textContent = defaultDonutVal;
          centerSubEl.textContent = defaultDonutSub;
        }
      }
    };
    donutWrap?.addEventListener('mouseover', (e) => {
      const seg = e.target.closest('.donut-seg');
      if (seg) highlightDonutIdx(Number(seg.dataset.donutIdx), seg.dataset.donutName, seg.dataset.donutPct);
    });
    donutWrap?.addEventListener('mouseleave', () => highlightDonutIdx(null));
    els.modalBody.querySelectorAll('[data-donut-hover]').forEach((row) => {
      row.addEventListener('mouseenter', () =>
        highlightDonutIdx(Number(row.dataset.donutHover), row.dataset.donutName, row.dataset.donutPct)
      );
      row.addEventListener('mouseleave', () => highlightDonutIdx(null));
    });

    // Export CSV (UTF-8 BOM for Excel)
    els.modalBody.querySelector('#exportCsvBtn')?.addEventListener('click', () => {
      const keys = Object.keys(a.effectiveDailyMap).sort();
      const lines = ['date,source,turns,tokens,chars,api_ref_cny,avg_tps,avg_ttft_s,top_model'];
      for (const k of keys) {
        const st = a.effectiveDailyMap[k];
        const topM = st.models
          ? Object.entries(st.models).sort((x, y) => (y[1]?.tokens || 0) - (x[1]?.tokens || 0))[0]?.[0] || ''
          : '';
        let dayCny = 0;
        if (st.models) {
          for (const [mn, mv] of Object.entries(st.models)) dayCny += estimateApiReferenceCny(mn, mv.tokens || 0).cny;
        }
        const avgTps = st.tpsCount > 0 ? (st.tpsSum / st.tpsCount).toFixed(1) : '';
        const avgTtft = st.ttftCount > 0 ? (st.ttftSum / st.ttftCount).toFixed(2) : '';
        const safeModel = `"${String(topM).replace(/"/g, '""')}"`;
        lines.push(`${k},${st.source},${st.turns},${st.tokens},${st.chars},${dayCny.toFixed(4)},${avgTps},${avgTtft},${safeModel}`);
      }
      triggerDownload(
        `doubao-usage-stats-${formatDateKey()}.csv`,
        `\uFEFF${lines.join('\n')}`,
        'text/csv;charset=utf-8'
      );
      showToast('已开始下载用量统计 CSV');
    });

    // Export JSON
    els.modalBody.querySelector('#exportStatsBtn')?.addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        version: VERSION,
        scope: settings.usageScope,
        ledger,
      };
      triggerDownload(
        `doubao-usage-stats-${formatDateKey()}.json`,
        JSON.stringify(payload, null, 2),
        'application/json;charset=utf-8'
      );
      showToast('已开始下载用量统计 JSON');
    });

    // 2-step Clear local measured ledger
    els.modalBody.querySelector('#clearStatsBtn')?.addEventListener('click', () => {
      if (!clearConfirmArmed) {
        clearConfirmArmed = true;
        if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
        clearConfirmTimer = setTimeout(() => {
          clearConfirmArmed = false;
          if (dashboardOpen && activeTab === 'usage') renderUsageView();
        }, 4000);
        renderUsageView();
        return;
      }
      if (clearConfirmTimer) {
        clearTimeout(clearConfirmTimer);
        clearConfirmTimer = null;
      }
      clearConfirmArmed = false;
      ledger = {
        repairRev: 4,
        daily: {},
        models: {},
        recent: [],
        totalTurns: 0,
        totalTokens: 0,
        totalChars: 0,
        tpsSum: 0,
        tpsCount: 0,
        peakTps: 0,
        ttftSum: 0,
        ttftCount: 0,
      };
      saveLedger(true);
      syncStateWithDaemon({ clearLedger: true });
      if (settings.usageScope === 'merged' && idbHistoryState.totalConvs > 0) {
        settings.usageScope = 'measured';
        saveSettings();
        showToast('已清空本机实测账本（可随时重新开启豆包历史融合）');
      } else {
        showToast('已清空本地用量统计');
      }
      renderUsageView();
    });
  }

  // --- GitHub Sync & In-App Self-Update Manager ---
  function getDaemonInfo() {
    const info = rootGlobal.__DBCV_DAEMON_INFO__;
    if (info && typeof info.url === 'string' && typeof info.token === 'string' && info.url.startsWith('http://127.0.0.1:')) {
      return info;
    }
    return null;
  }

  function loadUpdateCache() {
    try {
      const raw = localStorage.getItem(UPDATE_CACHE_KEY);
      if (!raw) return;
      const c = JSON.parse(raw);
      if (c && typeof c === 'object') {
        updateState.checkedAt = Number(c.checkedAt || 0);
        const cachedVer = c.latestVersion || VERSION;
        updateState.latestVersion = compareSemver(cachedVer, VERSION) >= 0 ? cachedVer : VERSION;
        updateState.releaseUrl = c.releaseUrl || `${GITHUB_REPO_URL}/releases/latest`;
        updateState.releaseNotes = c.releaseNotes || '';
        updateState.localCommit = c.localCommit || null;
        updateState.remoteCommit = c.remoteCommit || null;
        updateState.behindCount = Number(c.behindCount || 0);
        updateState.hasReleaseUpdate = compareSemver(updateState.latestVersion, VERSION) > 0;
        updateState.hasCommitUpdate = updateState.behindCount > 0;
        updateState.hasUpdate = updateState.hasReleaseUpdate || updateState.hasCommitUpdate;
      }
    } catch {}
  }

  function saveUpdateCache() {
    try {
      localStorage.setItem(
        UPDATE_CACHE_KEY,
        JSON.stringify({
          checkedAt: updateState.checkedAt,
          latestVersion: updateState.latestVersion,
          releaseUrl: updateState.releaseUrl,
          releaseNotes: updateState.releaseNotes,
          localCommit: updateState.localCommit,
          remoteCommit: updateState.remoteCommit,
          behindCount: updateState.behindCount,
        })
      );
    } catch {}
  }

  function syncHeaderUpdatePill() {
    if (!els.headUpdateBtn) return;
    els.headUpdateBtn.hidden = false;
    const syncIcon =
      '<svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3"/></svg>';
    if (updateState.checking) {
      els.headUpdateBtn.className = 'head-update-pill checking';
      els.headUpdateBtn.innerHTML = `${syncIcon}<span>检查中…</span>`;
      els.headUpdateBtn.title = '正在连接 GitHub 检查更新';
    } else if (updateState.hasUpdate) {
      els.headUpdateBtn.className = 'head-update-pill has-new';
      els.headUpdateBtn.textContent = updateState.hasReleaseUpdate
        ? `↑ 更新 v${updateState.latestVersion}`
        : `↑ ${updateState.behindCount} 处更新`;
      els.headUpdateBtn.title = '发现 GitHub 新版本，点击前往更新';
    } else {
      els.headUpdateBtn.className = 'head-update-pill';
      els.headUpdateBtn.innerHTML = `${syncIcon}<span>检查更新</span>`;
      els.headUpdateBtn.title = `当前 v${VERSION} · 点击检查 ${GITHUB_REPO} 更新`;
    }
  }

  function refreshUpdateCardInPlace() {
    syncHeaderUpdatePill();
    if (!dashboardOpen || activeTab !== 'settings' || !els.modalBody) return;
    const card = els.modalBody.querySelector('#dbcvUpdateCard');
    if (card) {
      card.outerHTML = buildUpdateCardHtml();
      bindUpdateCardHandlers();
    }
  }

  async function openGithubUrl(url = GITHUB_REPO_URL) {
    const daemon = getDaemonInfo();
    if (daemon) {
      try {
        const res = await fetch(`${daemon.url}/api/open-url`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-DBCV-Token': daemon.token },
          body: JSON.stringify({ url }),
        });
        if (res.ok) {
          showToast('已在默认浏览器中打开 GitHub');
          return;
        }
      } catch {}
    }
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      showToast(`请访问 ${url}`);
    }
  }

  async function checkUpdates({ silent = false } = {}) {
    if (tornDown || updateState.checking) return;
    updateState.checking = true;
    updateState.error = '';
    refreshUpdateCardInPlace();

    try {
      const daemon = getDaemonInfo();
      let handledByDaemon = false;
      if (daemon) {
        try {
          const res = await fetch(`${daemon.url}/api/check-update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-DBCV-Token': daemon.token },
            body: '{}',
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.ok) {
              handledByDaemon = true;
              updateState.mode = 'daemon';
              updateState.checkedAt = Date.now();
              updateState.latestVersion = data.latestVersion || VERSION;
              updateState.localCommit = data.localCommit || null;
              updateState.remoteCommit = data.remoteCommit || null;
              updateState.behindCount = Number(data.behindCount || 0);
              updateState.hasReleaseUpdate = Boolean(data.hasReleaseUpdate);
              updateState.hasCommitUpdate = Boolean(data.hasCommitUpdate);
              updateState.hasUpdate = Boolean(data.hasUpdate);
              updateState.releaseNotes = data.releaseNotes || '';
              updateState.releaseUrl = data.releaseUrl || `${GITHUB_REPO_URL}/releases/latest`;
              updateState.error = data.apiError && !data.gitFetchOk ? data.apiError : '';
            }
          }
        } catch {}
      }

      if (!handledByDaemon) {
        const res = await fetch(GITHUB_API_LATEST, {
          method: 'GET',
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) throw new Error(`GitHub API HTTP ${res.status}`);
        const rel = await res.json();
        const latestVer = String(rel?.tag_name || VERSION).trim().replace(/^v/i, '');
        updateState.mode = 'github-api';
        updateState.checkedAt = Date.now();
        updateState.latestVersion = latestVer;
        updateState.behindCount = 0;
        updateState.hasReleaseUpdate = compareSemver(latestVer, VERSION) > 0;
        updateState.hasCommitUpdate = false;
        updateState.hasUpdate = updateState.hasReleaseUpdate;
        updateState.releaseNotes = String(rel?.body || '').trim().slice(0, 1200);
        updateState.releaseUrl = rel?.html_url || `${GITHUB_REPO_URL}/releases/latest`;
      }

      saveUpdateCache();
      if (!silent) {
        if (updateState.hasReleaseUpdate) {
          showToast(`发现新版本 v${updateState.latestVersion}`);
        } else if (updateState.hasCommitUpdate) {
          showToast(`GitHub 远端有 ${updateState.behindCount} 个新提交可更新`);
        } else {
          showToast(`当前已是最新版本 v${VERSION}`);
        }
      }
    } catch (err) {
      updateState.error = String(err?.message || err);
      if (!silent) showToast(`检查更新失败：${updateState.error}`);
    } finally {
      updateState.checking = false;
      refreshUpdateCardInPlace();
    }
  }

  async function applyOneClickUpdate() {
    if (tornDown || updateState.applying) return;
    const daemon = getDaemonInfo();
    if (!daemon) {
      openGithubUrl(updateState.releaseUrl || `${GITHUB_REPO_URL}/releases/latest`);
      return;
    }

    updateState.applying = true;
    updateState.error = '';
    refreshUpdateCardInPlace();
    showToast('正在从 GitHub 拉取更新并热重载…');

    try {
      const res = await fetch(`${daemon.url}/api/apply-update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-DBCV-Token': daemon.token },
        body: '{}',
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      updateState.hasUpdate = false;
      updateState.hasReleaseUpdate = false;
      updateState.hasCommitUpdate = false;
      updateState.behindCount = 0;
      if (data.newVersion) updateState.latestVersion = data.newVersion;
      if (data.newCommit) updateState.localCommit = data.newCommit;
      updateState.checkedAt = Date.now();
      saveUpdateCache();
      showToast(
        data.newVersion && data.newVersion !== VERSION
          ? `已更新至 v${data.newVersion}，正在热重载看板…`
          : '已同步 GitHub 最新代码并完成热重载'
      );
    } catch (err) {
      updateState.error = String(err?.message || err);
      showToast(`更新失败：${updateState.error}`);
    } finally {
      updateState.applying = false;
      refreshUpdateCardInPlace();
    }
  }

  function buildUpdateCardHtml() {
    const daemon = getDaemonInfo();
    const isDaemon = Boolean(daemon);
    const modeLabel = isDaemon ? '桌面守护已连接 · 一键热更' : 'GitHub Releases 直连';

    let statusCls = 'ok';
    let statusText = '点击检查 GitHub 最新版本';
    if (updateState.checking) {
      statusCls = '';
      statusText = '正在连接 GitHub 检查更新…';
    } else if (updateState.applying) {
      statusCls = 'new';
      statusText = '正在从 GitHub 拉取并热重载…';
    } else if (updateState.error) {
      statusCls = 'err';
      statusText = `检查异常：${updateState.error}`;
    } else if (updateState.hasReleaseUpdate) {
      statusCls = 'new';
      statusText = `发现新版本 v${updateState.latestVersion}`;
    } else if (updateState.hasCommitUpdate) {
      statusCls = 'new';
      statusText = `远端 main 分支有 ${updateState.behindCount} 个新提交可更新`;
    } else if (updateState.checkedAt > 0) {
      statusCls = 'ok';
      statusText = `已是最新版本 (v${updateState.latestVersion || VERSION})`;
    }

    const commitPart = updateState.localCommit ? ` · commit <code>${escapeHtml(updateState.localCommit)}</code>` : '';
    const applyBtnLabel = updateState.applying
      ? '更新中…'
      : isDaemon
        ? updateState.hasUpdate
          ? '一键更新并热重载'
          : '同步 GitHub 最新代码'
        : '前往 GitHub 下载最新版';

    return `
      <section class="update-card ${updateState.hasUpdate ? 'has-update' : ''}" id="dbcvUpdateCard">
        <div class="uc-head">
          ${GITHUB_MARK_SVG}
          <span class="uc-repo" id="ucRepoLink" title="在浏览器打开 GitHub 仓库">${escapeHtml(GITHUB_REPO)}</span>
          <span class="uc-mode ${isDaemon ? 'daemon' : ''}">${modeLabel}</span>
        </div>
        <div class="uc-meta">
          <span>当前版本 <code>v${VERSION}</code>${commitPart}</span>
          <span class="uc-status ${statusCls}">${escapeHtml(statusText)}</span>
        </div>
        ${
          updateState.hasUpdate && updateState.releaseNotes
            ? `<div class="uc-notes">${escapeHtml(updateState.releaseNotes)}</div>`
            : ''
        }
        <div class="uc-actions">
          <button class="action-btn sm" id="btnCheckUpdate" type="button" ${updateState.checking || updateState.applying ? 'disabled' : ''}>${updateState.checking ? '检查中…' : '检查更新'}</button>
          <button class="action-btn sm ${updateState.hasUpdate ? 'primary' : ''}" id="btnApplyUpdate" type="button" ${updateState.checking || updateState.applying ? 'disabled' : ''}>${applyBtnLabel}</button>
          <button class="action-btn sm" id="btnOpenGithub" type="button">打开 GitHub 仓库</button>
        </div>
      </section>
    `;
  }

  function syncAutostartUiInPlace() {
    if (!dashboardOpen || activeTab !== 'settings' || !els.modalBody) return;
    const segs = els.modalBody.querySelector('#autostartSegs');
    if (!segs) return;
    segs.querySelectorAll('[data-autostart-val]').forEach((b) => {
      const val = b.dataset.autostartVal === 'true';
      b.classList.toggle('active', autostartState.loaded && autostartState.enabled === val);
      b.disabled = Boolean(autostartState.loading);
    });
  }

  async function fetchAutostartStatus() {
    const daemon = getDaemonInfo();
    if (!daemon || autostartState.loading) return;
    autostartState.loading = true;
    syncAutostartUiInPlace();
    try {
      const res = await fetch(`${daemon.url}/api/autostart`, {
        method: 'GET',
        headers: { 'X-DBCV-Token': daemon.token },
      });
      if (res.ok) {
        const data = await res.json();
        autostartState.loaded = true;
        autostartState.supported = Boolean(data?.supported);
        autostartState.enabled = Boolean(data?.enabled);
      }
    } catch {} finally {
      autostartState.loading = false;
      syncAutostartUiInPlace();
    }
  }

  async function applyAutostartSetting(nextEnabled) {
    const daemon = getDaemonInfo();
    if (!daemon || autostartState.loading) return;
    autostartState.loading = true;
    syncAutostartUiInPlace();
    try {
      const res = await fetch(`${daemon.url}/api/autostart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-DBCV-Token': daemon.token },
        body: JSON.stringify({ enabled: Boolean(nextEnabled) }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      autostartState.loaded = true;
      autostartState.supported = Boolean(data.supported);
      autostartState.enabled = Boolean(data.enabled);
      showToast(autostartState.enabled ? '已开启开机自动启动后台守护' : '已关闭开机自动启动后台守护');
    } catch (err) {
      showToast(`开机自启设置失败：${err?.message || err}`);
    } finally {
      autostartState.loading = false;
      syncAutostartUiInPlace();
    }
  }

  function bindUpdateCardHandlers() {
    els.modalBody?.querySelector('#ucRepoLink')?.addEventListener('click', () => openGithubUrl(GITHUB_REPO_URL));
    els.modalBody?.querySelector('#btnOpenGithub')?.addEventListener('click', () => openGithubUrl(GITHUB_REPO_URL));
    els.modalBody?.querySelector('#btnCheckUpdate')?.addEventListener('click', () => checkUpdates({ silent: false }));
    els.modalBody?.querySelector('#btnApplyUpdate')?.addEventListener('click', () => applyOneClickUpdate());
  }

  function renderDashboard() {
    if (!dashboardOpen || !els.modalBody) return;
    Array.from(els.tabBar.querySelectorAll('[data-tab]')).forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === activeTab);
    });

    if (activeTab === 'session') {
      renderSessionView();
    } else if (activeTab === 'usage') {
      renderUsageView();
    } else if (activeTab === 'export') {
      const turnCount = conversationSnapshot.turns.length;
      const toolTotal = Number(conversationSnapshot.totalToolCount || 0);
      const curScope = ['all', 'assistant', 'code'].includes(settings.exportScope) ? settings.exportScope : 'all';
      const storeHint = runtimeState.storeActive
        ? `已穿透全量会话${toolTotal > 0 ? ` · 含 ${toolTotal} 步工具` : ''}`
        : turnCount > 0
          ? '就绪'
          : '空会话';

      const getScopedExport = () => filterTurnsForExport(conversationSnapshot.turns, settings.exportScope || 'all');
      const formatExportSummaryHtml = (scoped) => {
        if (turnCount === 0) return '当前页面暂无可导出的对话消息';
        if (scoped.turns.length === 0) {
          return scoped.scope === 'code'
            ? `当前会话未检测到 Markdown 代码块（共 ${turnCount} 条原消息）`
            : `当前筛选范围下暂无匹配内容（共 ${turnCount} 条原消息）`;
        }
        const codeBit = scoped.scope === 'code' ? ` (${scoped.codeBlockCount} 个代码块)` : '';
        return `预计导出 <strong>${scoped.turns.length}</strong> 条消息${codeBit} · 约 <strong>${formatCompact(scoped.totalTokens)}</strong> tokens (${formatCompact(scoped.totalChars)} 字) · ${escapeHtml(getActiveModelDisplayLine())}`;
      };
      const initScoped = getScopedExport();

      els.modalBody.innerHTML = `
        <div class="panel-card" style="padding:10px 13px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="font-size:12px" id="expSummaryText">${formatExportSummaryHtml(initScoped)}</span>
          <span class="range-badge">${escapeHtml(storeHint)}</span>
        </div>
        <div class="prefs">
          <div class="form-row">
            <div>
              <div class="form-title">导出内容范围</div>
              <div class="form-desc">支持导出完整对话、仅 AI 回复或提取全部 Markdown 代码块</div>
            </div>
            <div class="segs" id="expScopePills">
              <button class="opt ${curScope === 'all' ? 'active' : ''}" data-exp-scope="all" type="button">全部消息</button>
              <button class="opt ${curScope === 'assistant' ? 'active' : ''}" data-exp-scope="assistant" type="button">仅 AI 回复</button>
              <button class="opt ${curScope === 'code' ? 'active' : ''}" data-exp-scope="code" type="button">仅代码块</button>
            </div>
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">用户称呼 / AI 称呼</div>
              <div class="form-desc">用于导出的 Markdown、HTML、JSON 与 PDF 标题标签</div>
            </div>
            <div style="display:flex;gap:8px">
              <input type="text" id="expUser" style="width:90px" value="${escapeHtml(settings.exportUserLabel)}" />
              <input type="text" id="expBot" style="width:90px" value="${escapeHtml(settings.exportAssistantLabel)}" />
            </div>
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">PDF / HTML 正文字号</div>
              <div class="form-desc">推荐 11pt，适合 A4 打印阅读</div>
            </div>
            <div class="segs" id="expFontPills">
              ${[10, 11, 12, 13, 14]
                .map((pt) => `<button class="opt ${Number(settings.exportFontPt) === pt ? 'active' : ''}" data-exp-font="${pt}" type="button">${pt} pt</button>`)
                .join('')}
            </div>
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">包含深度思考与工具执行摘要</div>
              <div class="form-desc">开启后以折叠块附带本轮思维链与工具调用步数</div>
            </div>
            <div class="segs" id="expThinkPills">
              <button class="opt ${settings.exportIncludeThinking ? 'active' : ''}" data-exp-think="1" type="button">开启</button>
              <button class="opt ${!settings.exportIncludeThinking ? 'active' : ''}" data-exp-think="0" type="button">关闭</button>
            </div>
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">包含插件排版页眉与页脚标识</div>
              <div class="form-desc">关闭后导出纯对话正文</div>
            </div>
            <div class="segs" id="expBrandPills">
              <button class="opt ${settings.exportBrandHeader ? 'active' : ''}" data-exp-brand="1" type="button">开启</button>
              <button class="opt ${!settings.exportBrandHeader ? 'active' : ''}" data-exp-brand="0" type="button">关闭</button>
            </div>
          </div>
        </div>
        <div class="btn-row">
          <button class="action-btn primary" id="copyMdBtn" type="button">复制 Markdown</button>
          <button class="action-btn" id="dlMdBtn" type="button">下载 .md 文件</button>
          <button class="action-btn" id="dlHtmlBtn" type="button">下载 .html 单文件</button>
          <button class="action-btn" id="dlJsonBtn" type="button">下载 .json 结构化</button>
          <button class="action-btn primary" id="printPdfBtn" type="button">导出 PDF (排版打印)</button>
        </div>
      `;

      const syncExportLabels = () => {
        const uEl = els.modalBody.querySelector('#expUser');
        const bEl = els.modalBody.querySelector('#expBot');
        if (uEl) settings.exportUserLabel = uEl.value.trim() || '我';
        if (bEl) settings.exportAssistantLabel = bEl.value.trim() || '豆包';
        saveSettings();
      };
      els.modalBody.querySelector('#expUser')?.addEventListener('change', syncExportLabels);
      els.modalBody.querySelector('#expBot')?.addEventListener('change', syncExportLabels);

      els.modalBody.querySelector('#expScopePills')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-exp-scope]');
        if (!btn) return;
        settings.exportScope = btn.dataset.expScope || 'all';
        els.modalBody.querySelectorAll('[data-exp-scope]').forEach((b) => b.classList.toggle('active', b === btn));
        saveSettings();
        const sumEl = els.modalBody.querySelector('#expSummaryText');
        if (sumEl) sumEl.innerHTML = formatExportSummaryHtml(getScopedExport());
      });

      els.modalBody.querySelector('#expFontPills')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-exp-font]');
        if (!btn) return;
        settings.exportFontPt = Number(btn.dataset.expFont || 11);
        els.modalBody.querySelectorAll('[data-exp-font]').forEach((b) => b.classList.toggle('active', b === btn));
        saveSettings();
      });

      els.modalBody.querySelector('#expThinkPills')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-exp-think]');
        if (!btn) return;
        settings.exportIncludeThinking = btn.dataset.expThink === '1';
        els.modalBody.querySelectorAll('[data-exp-think]').forEach((b) => b.classList.toggle('active', b === btn));
        saveSettings();
      });

      els.modalBody.querySelector('#expBrandPills')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-exp-brand]');
        if (!btn) return;
        settings.exportBrandHeader = btn.dataset.expBrand === '1';
        els.modalBody.querySelectorAll('[data-exp-brand]').forEach((b) => b.classList.toggle('active', b === btn));
        saveSettings();
      });

      const makeMeta = (scoped) => ({
        title: document.title.replace(/\s*-\s*豆包.*$/, '') || '豆包对话记录',
        modelName: getActiveModelDisplayLine(),
        userLabel: settings.exportUserLabel,
        assistantLabel: settings.exportAssistantLabel,
        fontPt: settings.exportFontPt,
        brandHeader: settings.exportBrandHeader,
        includeThinking: settings.exportIncludeThinking,
        scope: scoped.scope,
        totalTokens: scoped.totalTokens,
        totalChars: scoped.totalChars,
      });

      const guardScoped = () => {
        const scoped = getScopedExport();
        if (scoped.turns.length === 0) {
          showToast(
            scoped.scope === 'code'
              ? '当前会话未检测到可导出的 Markdown 代码块'
              : '当前筛选范围下暂无可导出的对话消息'
          );
          return null;
        }
        return scoped;
      };

      els.modalBody.querySelector('#copyMdBtn')?.addEventListener('click', async () => {
        syncExportLabels();
        const scoped = guardScoped();
        if (!scoped) return;
        const md = buildMarkdownExport(scoped.turns, makeMeta(scoped));
        try {
          await navigator.clipboard.writeText(md);
          showToast(`已复制 ${scoped.turns.length} 条消息 Markdown 到剪贴板`);
        } catch {
          showToast('剪贴板写入失败，请改用下载 .md');
        }
      });

      els.modalBody.querySelector('#dlMdBtn')?.addEventListener('click', () => {
        syncExportLabels();
        const scoped = guardScoped();
        if (!scoped) return;
        const md = buildMarkdownExport(scoped.turns, makeMeta(scoped));
        const suffix = scoped.scope === 'all' ? '' : `-${scoped.scope}`;
        triggerDownload(`doubao-chat${suffix}-${formatDateKey()}.md`, md, 'text/markdown;charset=utf-8');
        showToast('已开始下载 Markdown 文件');
      });

      els.modalBody.querySelector('#dlHtmlBtn')?.addEventListener('click', () => {
        syncExportLabels();
        const scoped = guardScoped();
        if (!scoped) return;
        const html = buildHtmlExport(scoped.turns, makeMeta(scoped));
        const suffix = scoped.scope === 'all' ? '' : `-${scoped.scope}`;
        triggerDownload(`doubao-chat${suffix}-${formatDateKey()}.html`, html, 'text/html;charset=utf-8');
        showToast('已开始下载 HTML 文件');
      });

      els.modalBody.querySelector('#dlJsonBtn')?.addEventListener('click', () => {
        syncExportLabels();
        const scoped = guardScoped();
        if (!scoped) return;
        const jsonStr = buildJsonConversationExport(scoped.turns, makeMeta(scoped));
        const suffix = scoped.scope === 'all' ? '' : `-${scoped.scope}`;
        triggerDownload(`doubao-chat${suffix}-${formatDateKey()}.json`, jsonStr, 'application/json;charset=utf-8');
        showToast('已开始下载结构化 JSON 文件');
      });

      els.modalBody.querySelector('#printPdfBtn')?.addEventListener('click', () => {
        syncExportLabels();
        const scoped = guardScoped();
        if (!scoped) return;
        const html = buildHtmlExport(scoped.turns, makeMeta(scoped));
        openPrintPdf(html);
        showToast('已打开排版打印窗口（目标选“另存为 PDF”）');
      });
    } else if (activeTab === 'settings') {
      const segGroup = (key, options, currentVal) => `
        <div class="segs" data-setting-group="${key}">
          ${options
            .map(
              ([val, lbl]) =>
                `<button class="opt ${String(currentVal) === String(val) ? 'active' : ''}" data-setting-key="${key}" data-setting-val="${val}" type="button">${lbl}</button>`
            )
            .join('')}
        </div>`;

      const autoWinHint = runtimeState.activeModel?.windowSize
        ? `当前识别 ${formatCompact(runtimeState.activeModel.windowSize)}`
        : '自动匹配当前模型窗口';

      els.modalBody.innerHTML = `
        ${buildUpdateCardHtml()}
        <div class="prefs">
          <div class="form-row">
            <div>
              <div class="form-title">胶囊挂载位置</div>
              <div class="form-desc">默认内嵌在对话框底栏空位，右上角模式自动避让标题栏按钮并记住拖拽位置</div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              ${segGroup('dockMode', [['toolbar', '底栏内嵌'], ['composer', '框上方'], ['topbar', '右上角拖拽']], settings.dockMode)}
              ${
                settings.dockMode === 'topbar' && settings.topbarPos
                  ? '<button class="ctx-detail-btn" id="resetTopbarPosBtn" type="button" title="恢复右上角自动避让位置">重置位置</button>'
                  : ''
              }
            </div>
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">官方额度展示方式</div>
              <div class="form-desc">参考 Magpie，一键切换显示各窗口剩余比例或已用比例</div>
            </div>
            ${segGroup('quotaDisplayMode', [['left', '显示剩余'], ['used', '显示已用']], settings.quotaDisplayMode)}
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">上下文窗口上限</div>
              <div class="form-desc">${escapeHtml(autoWinHint)}，达到 90% 时提示建议新开对话</div>
            </div>
            ${segGroup('contextBudget', [['auto', '自动'], [64000, '64K'], [128000, '128K'], [256000, '256K'], [300000, '300K']], settings.contextBudget)}
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">空闲时速度显示策略</div>
              <div class="form-desc">生成完 12 秒后恢复为“就绪”，避免不用时一直挂着旧速率</div>
            </div>
            ${segGroup('idleSpeedMode', [['autohide', '切回就绪'], ['keep', '保留上轮']], settings.idleSpeedMode)}
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">速率显示单位</div>
              <div class="form-desc">按估算 Token/秒 或 中文字符/秒 显示</div>
            </div>
            ${segGroup('speedUnit', [['tok', 'tok/s'], ['char', '字/s']], settings.speedUnit)}
          </div>
          ${
            getDaemonInfo()
              ? `<div class="form-row" id="autostartFormRow">
                  <div>
                    <div class="form-title">开机自动启动后台静默守护</div>
                    <div class="form-desc">登录 Windows 时自动静默挂载豆包看板（无需管理员权限）</div>
                  </div>
                  <div class="segs" id="autostartSegs">
                    <button class="opt ${autostartState.loaded && autostartState.enabled ? 'active' : ''}" data-autostart-val="true" type="button" ${autostartState.loading ? 'disabled' : ''}>开启</button>
                    <button class="opt ${autostartState.loaded && !autostartState.enabled ? 'active' : ''}" data-autostart-val="false" type="button" ${autostartState.loading ? 'disabled' : ''}>关闭</button>
                  </div>
                </div>`
              : ''
          }
          <div class="form-row">
            <div>
              <div class="form-title">启动时自动检查 GitHub 更新</div>
              <div class="form-desc">每 4 小时静默检查一次 ${GITHUB_REPO} 新版本</div>
            </div>
            ${segGroup('autoCheckUpdate', [['true', '开启'], ['false', '关闭']], String(settings.autoCheckUpdate !== false))}
          </div>
          <div class="form-row">
            <div>
              <div class="form-title">界面主题</div>
              <div class="form-desc">采用 Magpie 低饱和雾面配色，默认自动跟随豆包深浅模式</div>
            </div>
            ${segGroup('theme', [['auto', '跟随豆包'], ['dark', '深色'], ['light', '浅色']], settings.theme)}
          </div>
        </div>
      `;

      bindUpdateCardHandlers();

      if (getDaemonInfo()) {
        els.modalBody.querySelector('#autostartSegs')?.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-autostart-val]');
          if (!btn || btn.disabled) return;
          applyAutostartSetting(btn.dataset.autostartVal === 'true');
        });
        fetchAutostartStatus();
      }

      els.modalBody.querySelector('#resetTopbarPosBtn')?.addEventListener('click', () => {
        customTopbarPos = null;
        settings.topbarPos = null;
        saveSettings();
        renderCapsuleOnly();
        renderDashboard();
        showToast('已重置右上角自动避让位置');
      });

      els.modalBody.querySelectorAll('[data-setting-group]').forEach((group) => {
        group.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-setting-val]');
          if (!btn) return;
          const key = btn.dataset.settingKey;
          const rawVal = btn.dataset.settingVal;
          if (key === 'contextBudget') {
            settings.contextBudget = rawVal === 'auto' ? 'auto' : Number(rawVal);
            settings.contextBudgetUserSet = true;
          } else if (key === 'autoCheckUpdate') {
            settings.autoCheckUpdate = rawVal === 'true';
          } else {
            settings[key] = rawVal;
          }
          if (key === 'dockMode') settings.dockModeUserSet = true;
          if (key === 'theme') themeDetectCache.at = 0;
          if (key === 'quotaDisplayMode' && runtimeState.rawQuota) {
            runtimeState.quotaView = computeQuotaView(runtimeState.rawQuota, {
              mode: settings.quotaDisplayMode,
            });
          }
          saveSettings();
          group.querySelectorAll('[data-setting-val]').forEach((b) => {
            b.classList.toggle('active', b === btn);
          });
          if (key === 'idleSpeedMode' && settings.idleSpeedMode === 'autohide' && speedState.phase === 'settled') {
            scheduleAutoHideIfNeeded();
          }
          renderCapsuleOnly();
          showToast('设置已保存');
        });
      });
    }
  }

  function renderAll() {
    renderCapsuleOnly();
    if (!dashboardOpen) return;
    if (activeTab === 'session') {
      patchOrUpdateSessionTab();
    } else if (activeTab === 'usage') {
      const sig = `${ledger.totalTurns}:${ledger.totalTokens}:${ledger.totalChars}:${idbHistoryState.totalConvs}:${settings.usageScope}:${settings.heatmapPalette}:${usageSubView}:${usageVisualType}:${usageRange}:${usageMetric}`;
      if (sig !== lastModalUsageSig) {
        const prevScroll = els.modalBody ? els.modalBody.scrollTop : 0;
        renderUsageView();
        if (els.modalBody) els.modalBody.scrollTop = prevScroll;
      }
    }
  }

  function setupListeners() {
    addTrackedListener(window, '__dbcv_daemon_ready__', () => {
      if (!tornDown) {
        refreshUpdateCardInPlace();
        syncStateWithDaemon();
      }
    });

    addTrackedListener(window, '__dbcv_rpc_res__', (e) => {
      const detail = e?.detail || {};
      const cb = rpcPending.get(detail.reqId);
      if (cb) {
        rpcPending.delete(detail.reqId);
        cb(detail);
      }
    });

    addTrackedListener(window, '__dbcv_meta__', (e) => {
      const detail = e?.detail || {};
      if (detail.kind === 'quota' && detail.sanitized) {
        if (applyQuotaData(detail.sanitized)) renderAll();
      } else if (detail.kind === 'catalog' && Array.isArray(detail.catalog)) {
        runtimeState.catalog = detail.catalog;
      }
    });

    addTrackedListener(window, '__dbcv_sse__', (e) => {
      const detail = e?.detail || {};
      const isAsyncPoll = Boolean(detail.isAsyncPoll);
      // Isolate idle launcher/home views from background account-wide /chat/async/chunk_stream sync frames
      if (
        isAsyncPoll &&
        !/\/chat\/[^/?#]+/.test(String(location.pathname || '')) &&
        !isDoubaoGeneratingDom() &&
        conversationSnapshot.turns.length === 0
      ) {
        return;
      }
      if (detail.msgId) speedState.streamMsgId = String(detail.msgId);
      if (isAsyncPoll) speedState.isAsyncPoll = true;

      if (detail.type === 'start') {
        speedState.sseActive = true;
        if (speedState.phase !== 'streaming') {
          enterWaitingState(detail.ts || performance.now());
        }
      } else if (detail.type === 'handoff') {
        speedState.sseActive = true;
        speedState.sseHandoffUntil = performance.now() + 12000;
      } else if (detail.type === 'first-token') {
        speedState.sseActive = true;
        if (speedState.phase !== 'streaming') {
          enterStreamingState(detail.ts || performance.now(), detail.reqStart || 0);
        }
      } else if (detail.type === 'delta') {
        speedState.sseActive = true;
        recordStreamDelta(detail.text || '', detail.ts || performance.now(), detail.kind || 'answer');
      } else if (detail.type === 'tool-activity') {
        speedState.sseActive = true;
        const nowTs = detail.ts || performance.now();
        if (speedState.phase === 'idle' || speedState.phase === 'settled') {
          enterWaitingState(detail.reqStart || nowTs);
        }
        if (speedState.phase === 'waiting') {
          enterStreamingState(nowTs, detail.reqStart || 0);
        }
        speedState.lastDeltaMs = nowTs;
        if (!speedState.isPausedForTool) {
          speedState.isPausedForTool = true;
          renderCapsuleOnly();
        }
        resetSettleIdleTimer();
      } else if (detail.type === 'reply-end' || detail.type === 'end' || detail.type === 'error') {
        // In Doubao Work/Slides/Agent mode, sub-steps emit reply-end or reconnect async polls while stop button stays active
        const nowPerf = performance.now();
        const activeGenDom = isDoubaoGeneratingDom();
        const underTenMin = nowPerf - (speedState.streamStartMs || speedState.waitStartMs || nowPerf) < 600000;
        if (activeGenDom && underTenMin && (isAsyncPoll || detail.type === 'reply-end' || speedState.phase === 'streaming')) {
          speedState.sseActive = false;
          speedState.sseHandoffUntil = nowPerf + 15000;
          if (speedState.phase === 'streaming') {
            speedState.isPausedForTool = true;
            startFastPollIfNeeded();
            resetSettleIdleTimer();
            renderCapsuleOnly();
          }
          return;
        }
        if (
          detail.type === 'end' &&
          nowPerf < (speedState.sseHandoffUntil || 0) &&
          speedState.streamChars === 0
        ) {
          return;
        }
        settleStream(detail.ts || nowPerf);
      }
    });

    addTrackedListener(
      window,
      'keydown',
      (e) => {
        if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
        const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
        const ed = targetEl?.closest?.(
          'textarea, [contenteditable="true"], [contenteditable="plaintext-only"], .ProseMirror, [data-testid="chat_input_input"]'
        );
        if (!ed || isExcludedElement(ed)) return;
        const val = (ed.value || ed.innerText || '').trim();
        const hasAttachment = Boolean(
          document.querySelector('[data-testid="chat_input"] [data-testid*="file"], [data-testid="chat_input"] img')
        );
        if ((val.length > 0 || hasAttachment) && speedState.phase !== 'streaming') {
          enterWaitingState(performance.now());
        }
      },
      true
    );

    addTrackedListener(
      window,
      'pointerdown',
      (e) => {
        const targetEl = e.target && e.target.nodeType === 3 ? e.target.parentElement : e.target;
        if (!targetEl || isExcludedElement(targetEl)) return;

        const regenBtn = targetEl.closest?.('[data-testid="message_action_regenerate"]');
        if (regenBtn && !isExcludedElement(regenBtn)) {
          if (speedState.phase !== 'streaming') {
            enterWaitingState(performance.now());
          }
          return;
        }

        const sendBtn = targetEl.closest?.(
          '[data-testid="chat_input_send_button"], button[aria-label*="发送"], [role="button"][aria-label*="发送"]'
        );
        if (sendBtn && !isExcludedElement(sendBtn)) {
          if (sendBtn.disabled || sendBtn.getAttribute('aria-disabled') === 'true') return;
          if (speedState.phase !== 'streaming') {
            enterWaitingState(performance.now());
          }
        }
      },
      true
    );

    domObserver = new MutationObserver((mutations) => {
      if (hostEl && mutations.every((m) => m.target === hostEl || hostEl.contains(m.target))) {
        return;
      }
      scheduleScan();
    });
    const observeRoot = document.documentElement || document.body;
    if (observeRoot) {
      domObserver.observe(observeRoot, { childList: true, subtree: true, characterData: true });
    }

    addTrackedListener(
      window,
      'click',
      () => {
        if (tornDown) return;
        setTimeout(() => {
          if (!tornDown) schedulePositionCapsule();
        }, 60);
      },
      true
    );

    addTrackedListener(window, 'resize', () => {
      hideQuickPop();
      schedulePositionCapsule();
    });
    addTrackedListener(window, 'focus', () => {
      if (!tornDown) syncStateWithDaemon();
    });
    addTrackedListener(document, 'visibilitychange', () => {
      if (!tornDown && !document.hidden) syncStateWithDaemon();
    });
    addTrackedInterval(schedulePositionCapsule, 900);
    addTrackedInterval(refreshConversationAndCheckGrowth, 1200);
    addTrackedInterval(() => {
      if (!tornDown) syncStateWithDaemon();
    }, 25000);
    // Lightweight in-memory model/effort/full-conversation sync (zero network calls)
    addTrackedInterval(() => {
      if (!tornDown) syncRuntimeMeta({ includeQuota: false, includeConversation: true });
    }, 2500);

    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      const msgHandler = (msg, _sender, sendResponse) => {
        if (!msg) return;
        if (msg.type === 'DBCV_GET_SNAPSHOT') {
          const budget = getEffectiveContextBudget();
          const used = conversationSnapshot.totalTokens || 0;
          const sp = getSpeedDisplay();
          const qWin = runtimeState.quotaView?.capsuleWindow || null;
          sendResponse({
            turns: conversationSnapshot.turns.length,
            contextTokens: used,
            contextBudget: budget,
            contextPct: Math.min(100, Math.round((used / budget) * 100)),
            lastSpeedText: sp.visible ? sp.text : '就绪',
            modelLine: getActiveModelDisplayLine(),
            quotaSummary: qWin
              ? `${qWin.title} · ${settings.quotaDisplayMode === 'used' ? '已用 ' + qWin.usedPct : '剩余 ' + qWin.leftPct}%`
              : null,
            today: ledger.daily?.[formatDateKey()] || { turns: 0, tokens: 0, chars: 0 },
          });
          return true;
        }
        if (msg.type === 'DBCV_OPEN_DASHBOARD') {
          openDashboard(msg.tab || 'session');
          sendResponse({ ok: true });
          return true;
        }
        if (msg.type === 'DBCV_OPEN_EXPORT') {
          openDashboard('export');
          sendResponse({ ok: true });
          return true;
        }
      };
      chrome.runtime.onMessage.addListener(msgHandler);
      trackedListeners.push({
        target: { removeEventListener: (_t, h) => chrome.runtime?.onMessage?.removeListener?.(h) },
        type: 'message',
        handler: msgHandler,
      });
    }
  }

  rootGlobal.__DBCV_TEARDOWN__ = () => {
    tornDown = true;
    clearSpeedTimers();
    hideQuickPop();
    if (scanTimer) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    if (clearConfirmTimer) {
      clearTimeout(clearConfirmTimer);
      clearConfirmTimer = null;
    }
    if (initQuotaTimer) {
      clearTimeout(initQuotaTimer);
      initQuotaTimer = null;
    }
    if (postTurnQuotaTimer) {
      clearTimeout(postTurnQuotaTimer);
      postTurnQuotaTimer = null;
    }
    if (initUpdateTimer) {
      clearTimeout(initUpdateTimer);
      initUpdateTimer = null;
    }
    if (initHealTimer) {
      clearTimeout(initHealTimer);
      initHealTimer = null;
    }
    if (posRafId != null) {
      cancelAnimationFrame(posRafId);
      posRafId = null;
    }
    for (const cb of rpcPending.values()) {
      try {
        cb(null);
      } catch {}
    }
    rpcPending.clear();
    for (const id of trackedIntervals) clearInterval(id);
    trackedIntervals.clear();
    if (resizeObserver) {
      try {
        resizeObserver.disconnect();
      } catch {}
      resizeObserver = null;
      observedComposerBox = null;
    }
    if (domObserver) {
      try {
        domObserver.disconnect();
      } catch {}
      domObserver = null;
    }
    for (const { target, type, handler, options } of trackedListeners) {
      try {
        target.removeEventListener(type, handler, options);
      } catch {}
    }
    trackedListeners.length = 0;
    try {
      document.getElementById(ROOT_ID)?.remove();
    } catch {}
    rootGlobal.__DBCV_CONTENT_ACTIVE__ = false;
  };

  loadPersistentState().then(() => {
    if (tornDown) return;
    loadUpdateCache();
    routeSettledAt = performance.now() + 3200;
    domConversationSnapshot = extractConversation();
    conversationSnapshot = domConversationSnapshot;
    ensureMounted();
    syncHeaderUpdatePill();
    setupListeners();
    renderAll();
    if (isDoubaoGeneratingDom()) {
      refreshConversationAndCheckGrowth();
    }
    // Initial read-only sync of active model, full store conversation & official Doubao quota after hydration
    initQuotaTimer = setTimeout(() => {
      initQuotaTimer = null;
      if (!tornDown) syncRuntimeMeta({ includeQuota: true, includeConversation: true });
    }, 1000);
    // Sync daemon state first, then run one-time self-healing ledger calibration (repairRev 4) against store ground truth
    syncStateWithDaemon().finally(() => {
      if (!tornDown && Number(ledger.repairRev || 0) < 4) {
        initHealTimer = setTimeout(() => {
          initHealTimer = null;
          if (!tornDown) healLedgerWithStoreIfNeeded();
        }, 1250);
      }
    });
    // Throttled background GitHub update check (every 4 hours)
    if (
      settings.autoCheckUpdate !== false &&
      (!updateState.checkedAt ||
        Date.now() - updateState.checkedAt > 4 * 3600 * 1000 ||
        compareSemver(VERSION, updateState.latestVersion) > 0)
    ) {
      initUpdateTimer = setTimeout(() => {
        initUpdateTimer = null;
        if (!tornDown) checkUpdates({ silent: true });
      }, 3500);
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
