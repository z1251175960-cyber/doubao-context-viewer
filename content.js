((rootGlobal) => {
  const VERSION = '1.5.0';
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
    autoCheckUpdate: true,
    theme: 'auto',
    exportUserLabel: '我',
    exportAssistantLabel: '豆包',
    exportFontPt: 11,
    exportBrandHeader: true,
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

  const WAFFLE_PART_ORDER = ['user', 'assistant', 'thinking', 'media'];
  const WAFFLE_PART_LABELS = {
    user: '用户提问',
    assistant: '助手回复',
    thinking: '思考推理',
    media: '代码·附件',
  };
  const WAFFLE_PART_NOTES = {
    user: '你发出的提问与指令',
    assistant: '模型输出的正文回答',
    thinking: '深度思考 / 思维链与执行步骤',
    media: '代码块、工具输出与图片文件附件',
  };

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
          if (!unlimited && spanSec && resetsAtIso && measuredPct !== undefined) {
            const startMs =
              typeof item.start_time === 'number' && item.start_time > 0
                ? item.start_time
                : resetMs - spanSec * 1000;
            const totalSpanMs = resetMs - startMs;
            if (totalSpanMs > 0 && nowMs >= startMs && nowMs <= resetMs) {
              const elapsedPct = ((nowMs - startMs) / totalSpanMs) * 100;
              pacePct = Math.round(usedPct - elapsedPct);
              if (Math.abs(pacePct) >= 3) {
                paceText = pacePct > 0 ? `偏快 +${pacePct}%` : `宽裕 ${pacePct}%`;
              } else {
                paceText = '节奏均衡';
              }
            }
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

    turns.forEach((turn, idx) => {
      const roleTitle = turn.role === 'user' ? userLabel : assistantLabel;
      lines.push(`### ${idx + 1}. ${roleTitle}`);
      lines.push('');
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

    const turnsHtml = turns
      .map((turn, idx) => {
        const isUser = turn.role === 'user';
        const roleName = isUser ? userLabel : assistantLabel;
        const body = escapeHtml(String(turn.text || '').trim()).replace(/\n/g, '<br/>');
        return `
        <article class="turn ${isUser ? 'user' : 'assistant'}">
          <div class="turn-head">
            <span class="badge">${idx + 1}. ${escapeHtml(roleName)}</span>
            <span class="meta">${turn.chars || String(turn.text || '').length} 字 · ~${formatCompact(turn.tokens || estimateTokens(turn.text).tokens)} tok</span>
          </div>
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

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = {
        VERSION,
        GITHUB_REPO,
        DEFAULT_SETTINGS,
        compareSemver,
        estimateTokens,
        formatCompact,
        formatDateKey,
        cleanMessageText,
        sanitizeUsageData,
        computeQuotaView,
        allocateWaffleCells,
        computeHeadroomTurns,
        buildMarkdownExport,
        buildHtmlExport,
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
    daily: {},
    models: {},
    totalTurns: 0,
    totalTokens: 0,
    totalChars: 0,
    tpsSum: 0,
    tpsCount: 0,
    peakTps: 0,
    ttftSum: 0,
    ttftCount: 0,
  };

  let currentRoute = `${location.pathname}${location.search}`;
  let conversationSnapshot = {
    turns: [],
    totalChars: 0,
    totalTokens: 0,
    parts: { user: 0, assistant: 0, thinking: 0, media: 0 },
    cumulativeSeries: [],
  };
  let routeSettledAt = performance.now() + 3200;
  let consecutiveIdleGrowth = 0;
  let tornDown = false;

  // Magpie runtime metadata (read-only from main-world-hook.js v4)
  let runtimeState = {
    activeModel: null,
    catalog: null,
    rawQuota: null,
    quotaView: null,
    quotaLastFetchedMs: 0,
    quotaLoading: false,
    quotaSupported: null,
    runtimeAvailable: false,
  };

  // 4-phase state machine: 'idle' | 'waiting' | 'streaming' | 'settled'
  let speedState = {
    phase: 'idle',
    waitStartMs: 0,
    waitElapsedSec: 0,
    streamStartMs: 0,
    lastDeltaMs: 0,
    activeStreamMs: 0,
    chunkCount: 0,
    isPausedForTool: false,
    ttftSec: null,
    streamChars: 0,
    streamTokens: 0,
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
  let ctxShowAll = false;
  let usageRange = '7d';
  let usageChartMode = 'daily';
  let usageMetric = 'tokens';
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
        }
      } catch {}
    }
    if (needsSave) saveSettings();
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
    if (hasChromeStorage()) {
      try {
        chrome.storage.local.set({ [SETTINGS_KEY]: settings });
      } catch {}
    }
  }

  function saveLedger() {
    try {
      localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
    } catch {}
    if (hasChromeStorage()) {
      try {
        chrome.storage.local.set({ [LEDGER_KEY]: ledger });
      } catch {}
    }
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

  async function syncRuntimeMeta({ includeQuota = false, force = false } = {}) {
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
      const res = await callMainRpc('read-runtime', { includeQuota }, includeQuota ? 6500 : 2200);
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
      return 128000;
    }
    return Math.max(4000, Number(settings.contextBudget) || 128000);
  }

  function detectCurrentModelName() {
    if (runtimeState.activeModel?.name) {
      return runtimeState.activeModel.name.slice(0, 32);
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
          return cleaned.slice(0, 32);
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

  function recordSettledTurn(turnTokens, turnChars, meta = {}) {
    if (turnTokens <= 0 && turnChars <= 0) return;
    const now = new Date();
    const key = formatDateKey(now);
    const hourKey = String(now.getHours());
    const modelName = String(meta.model || '豆包').trim() || '豆包';

    if (!ledger.daily) ledger.daily = {};
    if (!ledger.models) ledger.models = {};

    const entry = ledger.daily[key] || { turns: 0, tokens: 0, chars: 0 };
    entry.turns = (entry.turns || 0) + 1;
    entry.tokens = (entry.tokens || 0) + turnTokens;
    entry.chars = (entry.chars || 0) + turnChars;

    if (!entry.hourly) entry.hourly = {};
    entry.hourly[hourKey] = (entry.hourly[hourKey] || 0) + turnTokens;

    if (!entry.models) entry.models = {};
    const dm = entry.models[modelName] || { turns: 0, tokens: 0, chars: 0, tpsSum: 0, tpsCount: 0 };
    dm.turns = (dm.turns || 0) + 1;
    dm.tokens = (dm.tokens || 0) + turnTokens;
    dm.chars = (dm.chars || 0) + turnChars;

    const tpsVal = Number(meta.tps);
    if (Number.isFinite(tpsVal) && tpsVal > 0 && tpsVal < 2000) {
      entry.tpsSum = (entry.tpsSum || 0) + tpsVal;
      entry.tpsCount = (entry.tpsCount || 0) + 1;
      entry.peakTps = Math.max(entry.peakTps || 0, tpsVal);
      dm.tpsSum = (dm.tpsSum || 0) + tpsVal;
      dm.tpsCount = (dm.tpsCount || 0) + 1;
      ledger.tpsSum = (ledger.tpsSum || 0) + tpsVal;
      ledger.tpsCount = (ledger.tpsCount || 0) + 1;
      ledger.peakTps = Math.max(ledger.peakTps || 0, tpsVal);
    }
    entry.models[modelName] = dm;

    const ttftVal = Number(meta.ttftSec);
    if (Number.isFinite(ttftVal) && ttftVal > 0 && ttftVal < 120) {
      entry.ttftSum = (entry.ttftSum || 0) + ttftVal;
      entry.ttftCount = (entry.ttftCount || 0) + 1;
      ledger.ttftSum = (ledger.ttftSum || 0) + ttftVal;
      ledger.ttftCount = (ledger.ttftCount || 0) + 1;
    }

    ledger.daily[key] = entry;
    ledger.totalTurns = (ledger.totalTurns || 0) + 1;
    ledger.totalTokens = (ledger.totalTokens || 0) + turnTokens;
    ledger.totalChars = (ledger.totalChars || 0) + turnChars;

    const lm = ledger.models[modelName] || { turns: 0, tokens: 0, chars: 0, tpsSum: 0, tpsCount: 0 };
    lm.turns = (lm.turns || 0) + 1;
    lm.tokens = (lm.tokens || 0) + turnTokens;
    lm.chars = (lm.chars || 0) + turnChars;
    if (Number.isFinite(tpsVal) && tpsVal > 0 && tpsVal < 2000) {
      lm.tpsSum = (lm.tpsSum || 0) + tpsVal;
      lm.tpsCount = (lm.tpsCount || 0) + 1;
    }
    ledger.models[modelName] = lm;
    saveLedger();
  }

  function detectThemeIsDark() {
    if (settings.theme === 'dark') return true;
    if (settings.theme === 'light') return false;
    try {
      const attrTheme =
        document.documentElement.getAttribute('data-theme') ||
        document.body?.getAttribute('data-theme') ||
        '';
      if (/dark/i.test(attrTheme)) return true;
      if (/light/i.test(attrTheme)) return false;
      const bg = getComputedStyle(document.body || document.documentElement).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        const lum = 0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3]);
        return lum < 128;
      }
    } catch {}
    return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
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
    const parts = { user: 0, assistant: 0, thinking: 0, media: 0 };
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
    return { turns, totalChars, totalTokens, parts, cumulativeSeries };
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
    speedState.sseActive = false;
    speedState.sseHandoffUntil = 0;
    speedState.sawBreakBtn = false;
    speedState.activeStreamMs = 0;
    speedState.chunkCount = 0;
    speedState.isPausedForTool = false;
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
    speedState.chunkCount = 0;
    speedState.isPausedForTool = false;
    speedState.ttftSec = null;
    speedState.streamChars = 0;
    speedState.streamTokens = 0;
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

  function enterStreamingState(firstTokenMs = performance.now()) {
    if (waitTimer) {
      clearInterval(waitTimer);
      waitTimer = null;
    }
    if (fastSettleTimer) {
      clearTimeout(fastSettleTimer);
      fastSettleTimer = null;
    }
    const baseWait = speedState.waitStartMs > 0 ? speedState.waitStartMs : firstTokenMs;
    speedState.phase = 'streaming';
    speedState.ttftSec = Math.max(0.05, (firstTokenMs - baseWait) / 1000);
    speedState.streamStartMs = firstTokenMs;
    speedState.lastDeltaMs = firstTokenMs;
    speedState.activeStreamMs = 0;
    speedState.chunkCount = 0;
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
    if (speedState.chunkCount >= 1) {
      const gap = Math.max(0, nowMs - speedState.lastDeltaMs);
      speedState.activeStreamMs += Math.min(gap, 1500);
    }
    speedState.chunkCount += 1;
    speedState.isPausedForTool = false;

    const est = estimateTokens(deltaText);
    speedState.streamChars += est.chars;
    speedState.streamTokens += est.tokens;
    if (kind === 'thinking') speedState.streamThinkingTokens += est.tokens;
    else speedState.streamAnswerTokens += est.tokens;
    speedState.lastDeltaMs = nowMs;

    if (speedState.chunkCount >= 2 || nowMs - speedState.streamStartMs >= 350) {
      const activeSec = Math.max(0.35, speedState.activeStreamMs / 1000);
      const instantTps = Math.min(180, speedState.streamTokens / activeSec);
      const instantCps = Math.min(300, speedState.streamChars / activeSec);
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
    speedState.sseActive = false;
    speedState.sseHandoffUntil = 0;
    speedState.sawBreakBtn = false;
    speedState.isPausedForTool = false;

    const lastAssist = getLastAssistantSnapshot(conversationSnapshot);
    const finalChars = Math.max(speedState.streamChars, lastAssist.lastChars);
    const finalTokens = Math.max(speedState.streamTokens, lastAssist.lastTokens);
    const rawElapsedMs =
      speedState.activeStreamMs > 0
        ? speedState.activeStreamMs
        : endMs - (speedState.streamStartMs || endMs);
    const activeSec = Math.max(0.35, rawElapsedMs / 1000);
    const validRate = speedState.chunkCount >= 2 || activeSec >= 0.35;

    const fallbackTps = Math.min(180, finalTokens / activeSec);
    const fallbackCps = Math.min(300, finalChars / activeSec);
    speedState.phase = 'settled';
    speedState.settledTps = speedState.emaTps ?? (validRate ? fallbackTps : null);
    speedState.settledCps = speedState.emaCps ?? (validRate ? fallbackCps : null);

    const sig = `${currentRoute}:${conversationSnapshot.turns.length}:${finalChars}`;
    if (
      sig !== speedState.recordedTurnSignature &&
      finalTokens > 0 &&
      conversationSnapshot.turns.length > 0 &&
      lastAssist.count > 0
    ) {
      speedState.recordedTurnSignature = sig;
      recordSettledTurn(finalTokens, finalChars, {
        tps: validRate ? speedState.settledTps : null,
        ttftSec: speedState.ttftSec,
        model: detectCurrentModelName(),
      });
      if (postTurnQuotaTimer) clearTimeout(postTurnQuotaTimer);
      postTurnQuotaTimer = setTimeout(() => {
        postTurnQuotaTimer = null;
        if (!tornDown) syncRuntimeMeta({ includeQuota: true, force: true });
      }, 1500);
    }

    scheduleAutoHideIfNeeded();
    renderAll();
  }

  function resetSettleIdleTimer() {
    if (settleIdleTimer) clearTimeout(settleIdleTimer);
    settleIdleTimer = setTimeout(() => {
      if (tornDown || speedState.phase !== 'streaming') return;
      if (
        !speedState.sseActive &&
        isDoubaoGeneratingDom() &&
        performance.now() - speedState.streamStartMs < 120000
      ) {
        resetSettleIdleTimer();
        return;
      }
      if (!speedState.sseActive) {
        settleStream(performance.now());
      } else if (performance.now() - speedState.lastDeltaMs > 2500) {
        settleStream(performance.now());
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
    const prevSnapshot = conversationSnapshot;
    const prevLast = getLastAssistantSnapshot(prevSnapshot);

    if (nextRoute !== currentRoute) {
      currentRoute = nextRoute;
      conversationSnapshot = extractConversation();
      const currLast = getLastAssistantSnapshot(conversationSnapshot);
      const genDom = isDoubaoGeneratingDom();
      const recentWait =
        (speedState.phase === 'waiting' || speedState.phase === 'streaming') &&
        performance.now() - (speedState.waitStartMs || speedState.streamStartMs) < 10000 &&
        conversationSnapshot.turns.length <= 3;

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
            sampleAssistantTailText(conversationSnapshot, currLast.lastChars),
            performance.now()
          );
        }
        renderAll();
        return;
      }

      routeSettledAt = performance.now() + 1500;
      enterIdleState();
      renderAll();
      return;
    }

    conversationSnapshot = extractConversation();
    const currLast = getLastAssistantSnapshot(conversationSnapshot);

    if (!speedState.sseActive) {
      const genDom = isDoubaoGeneratingDom();
      const deltaChars =
        currLast.count > prevLast.count
          ? currLast.lastChars
          : Math.max(0, currLast.lastChars - prevLast.lastChars);

      if (speedState.phase === 'idle' || speedState.phase === 'settled') {
        if (genDom) {
          consecutiveIdleGrowth = 0;
          enterWaitingState(performance.now(), prevSnapshot);
          if (deltaChars > 0) {
            recordStreamDelta(
              sampleAssistantTailText(conversationSnapshot, deltaChars),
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
              enterWaitingState(performance.now(), prevSnapshot);
              recordStreamDelta(
                sampleAssistantTailText(conversationSnapshot, deltaChars),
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
            sampleAssistantTailText(conversationSnapshot, growChars),
            performance.now()
          );
        } else if (speedState.sawBreakBtn && !genDom && performance.now() - speedState.waitStartMs > 450) {
          enterIdleState();
        }
      } else if (speedState.phase === 'streaming') {
        if (genDom) speedState.sawBreakBtn = true;
        if (deltaChars > 0) {
          recordStreamDelta(
            sampleAssistantTailText(conversationSnapshot, deltaChars),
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
        width: min(760px, 95vw);
        max-height: min(730px, 91vh);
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
        gap: 8px;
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
        border: 1px solid color-mix(in srgb, var(--green) 42%, transparent);
        background: var(--green-soft);
        color: var(--green);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        white-space: nowrap;
      }
      .head-update-pill:hover { filter: brightness(1.08); }
      .modal-head .grow { flex: 1; }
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
      .ctx-waffle > i.k-user { --k: var(--k-user); cursor: pointer; }
      .ctx-waffle > i.k-assistant { --k: var(--k-assistant); cursor: pointer; }
      .ctx-waffle > i.k-thinking { --k: var(--k-thinking); cursor: pointer; }
      .ctx-waffle > i.k-media { --k: var(--k-media); cursor: pointer; }
      .ctx-waffle > i.free { --k: var(--k-free); }
      .ctx-waffle[data-f] > i { opacity: 0.18; }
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

      i.pdot {
        display: inline-block;
        flex: none;
        width: 8px;
        height: 8px;
        border-radius: 2.5px;
        background: var(--k, var(--k-free));
      }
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

      /* Magpie 5-Column Unified Ledger KPI Strip (.led-strip) */
      .usage-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
      }
      .range-badge {
        font-size: 11px;
        color: var(--muted);
        padding: 3px 9px;
        border-radius: 999px;
        background: var(--card);
        border: 1px solid var(--line);
      }
      .led-strip {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 12px;
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 640px) {
        .led-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .led-strip .blk { min-width: 0; padding: 9px 12px; }
      .led-strip .blk + .blk { border-left: 1px solid var(--line-2); }
      .led-strip .k { display: block; font-size: 11px; color: var(--muted); }
      .led-strip .v {
        display: block;
        margin-top: 2px;
        font-size: 18px;
        font-weight: 650;
        letter-spacing: -0.02em;
        line-height: 1.2;
        color: var(--fg);
      }
      .led-strip .v.good { color: var(--green); }
      .led-strip .sub {
        display: block;
        margin-top: 3px;
        font-size: 10.5px;
        color: var(--muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .panel-card {
        background: var(--card);
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 12px 14px;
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
      }
      .detail-pill {
        font-size: 11px;
        color: var(--accent);
        background: var(--accent-soft);
        padding: 1px 8px;
        border-radius: 999px;
        font-variant-numeric: tabular-nums;
      }
      .trend-svg { width: 100%; height: 124px; display: block; overflow: visible; }
      .trend-bar { cursor: pointer; }
      .trend-bar-visual.bar-active {
        stroke: var(--fg);
        stroke-width: 1.4;
        filter: brightness(1.12);
      }
      .trend-bar-visual.bar-active-zero {
        stroke: var(--muted);
        stroke-width: 1;
        stroke-opacity: 0.45;
      }

      .analytics-split {
        display: grid;
        grid-template-columns: 1.28fr 1fr;
        gap: 12px;
      }
      @media (max-width: 620px) { .analytics-split { grid-template-columns: 1fr; } }
      .hm-legend { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; color: var(--muted); }
      .hm-swatch { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
      .hm-week-head {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 4px;
        margin-bottom: 4px;
        text-align: center;
        font-size: 10px;
        color: var(--muted);
      }
      .hm-grid-cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
      .hm-sq {
        aspect-ratio: 1 / 1;
        min-height: 20px;
        max-height: 24px;
        border-radius: 5px;
        border: 1px solid var(--line-2);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        color: var(--muted);
        cursor: pointer;
        font-variant-numeric: tabular-nums;
        transition: transform 0.1s ease, border-color 0.1s ease;
      }
      .hm-sq:hover { transform: scale(1.06); border-color: var(--accent); }
      .hm-sq.hm-today { box-shadow: inset 0 0 0 1.5px var(--accent); font-weight: 700; }
      .hm-sq.hm-selected { outline: 2px solid var(--fg); outline-offset: -1px; }
      .hm-sq.hm-future { background: transparent; border-style: dashed; opacity: 0.3; pointer-events: none; }
      .hm-0 { background: var(--k-free); }
      .hm-1 { background: color-mix(in srgb, var(--green) 26%, transparent); color: var(--fg); }
      .hm-2 { background: color-mix(in srgb, var(--green) 50%, transparent); color: var(--fg); }
      .hm-3 { background: color-mix(in srgb, var(--c2) 66%, transparent); color: #fff; }
      .hm-4 { background: color-mix(in srgb, var(--c1) 82%, transparent); color: #fff; }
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
        font-variant-numeric: tabular-nums;
      }

      .model-list { display: flex; flex-direction: column; gap: 10px; }
      .model-row-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11.5px;
        margin-bottom: 4px;
        gap: 6px;
      }
      .model-name {
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .model-meta { color: var(--muted); font-size: 11px; white-space: nowrap; font-variant-numeric: tabular-nums; }
      .model-track { height: 6px; border-radius: 3px; background: var(--k-free); overflow: hidden; }
      .model-fill { height: 100%; border-radius: 3px; transition: width 0.25s ease; }

      .usage-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
      }
      .usage-actions { display: flex; align-items: center; gap: 8px; }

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
                <button class="head-update-pill" id="headUpdateBtn" hidden type="button">↑ 发现新版本</button>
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
        const rightMeta = [w.resetInText, w.paceText].filter(Boolean).join(' · ');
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
            <span class="k">当前会话上下文</span>
            <span class="v">${formatCompact(used)} / ${formatCompact(budget)} (${pct}%)</span>
          </div>
          <div class="qp-bar"><i style="width:${Math.max(used > 0 ? 2 : 0, pct)}%;background:${getContextTierColor(pct)}"></i></div>
          <div class="qp-sub">
            <span>${escapeHtml(sp.text)}</span>
            <span>${escapeHtml(headroomStr)}</span>
          </div>
        </div>
      </div>
      <div class="qp-foot">点击胶囊打开完整看板</div>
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
      if (e.key === 'Escape' && dashboardOpen) closeDashboard();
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
      activeTab = 'settings';
      renderDashboard();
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
    if (!runtimeState.quotaLastFetchedMs || Date.now() - runtimeState.quotaLastFetchedMs > 45000) {
      syncRuntimeMeta({ includeQuota: true });
    } else {
      syncRuntimeMeta({ includeQuota: false });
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
    if (cir.width < 420 || cir.height < 60) return { fits: false };

    const midY = cir.top + cir.height * 0.45;
    const items = Array.from(container.querySelectorAll('button, [role="button"]'))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(
        ({ el, r }) =>
          !isExcludedElement(el) &&
          r.width > 0 &&
          r.height > 0 &&
          r.top >= midY &&
          r.bottom <= cir.bottom + 6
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

    if (!bestGap || bestGap.width < 126) return { fits: false };
    return {
      fits: true,
      leftBound: bestGap.left + 8,
      rightBound: bestGap.right - 8,
      maxWidth: bestGap.width - 16,
      centerY: rowCenterY,
    };
  }

  function applyCapsuleTexts(sp, used, budget, pct, tier = 'full') {
    if (!els.speedText || !els.ctxText || !els.capsule) return;
    const isCompact = tier === 'compact' || tier === 'ultra' || tier === 'micro';
    const unitShort = settings.speedUnit === 'char' ? '字/s' : 't/s';

    let speedLabel = sp.text;
    if (isCompact) {
      if (sp.compactText) {
        speedLabel = sp.compactText;
      } else if (speedState.phase === 'waiting') {
        speedLabel = `首字 ${speedState.waitElapsedSec.toFixed(1)}s`;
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
          speedLabel = `${numStr} ${unitShort}`;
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
      ctxLabel = `${formatCompact(used)}`;
    } else if (tier === 'ultra') {
      ctxLabel = `${formatCompact(used)}/${formatCompact(budget)}`;
    } else if (tier === 'compact') {
      ctxLabel = `${formatCompact(used)}`;
    } else {
      ctxLabel = `${formatCompact(used)} / ${formatCompact(budget)} (${pct}%)`;
    }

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
    els.capsule.classList.remove('inline-toolbar', 'tier-compact', 'tier-ultra');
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

  function positionCapsule(metaInput = null) {
    if (!els.capsule) return;
    const meta = metaInput || buildCapsuleMeta();

    if (settings.dockMode === 'topbar') {
      clearInlineToolbarMode(meta);
      ensureResizeObserver(null);
      if (customTopbarPos) {
        els.capsule.style.left = `${customTopbarPos.left}px`;
        els.capsule.style.top = `${customTopbarPos.top}px`;
        els.capsule.style.right = 'auto';
        els.capsule.style.bottom = 'auto';
      } else {
        els.capsule.style.top = '12px';
        els.capsule.style.right = '96px';
        els.capsule.style.left = 'auto';
        els.capsule.style.bottom = 'auto';
      }
      applyPopupYield(els.capsule.getBoundingClientRect());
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
        const tryTiers = slot.maxWidth >= 290 ? ['full', 'compact', 'ultra', 'micro'] : ['compact', 'ultra', 'micro'];
        for (const tier of tryTiers) {
          els.capsule.classList.toggle('tier-compact', tier === 'compact');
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
      const capW = els.capsule.offsetWidth || 230;
      const capH = els.capsule.offsetHeight || 30;
      const left = Math.round(Math.max(12, Math.min(window.innerWidth - capW - 12, rect.right - capW)));
      let top = Math.max(12, Math.round(rect.top - capH - 8));

      const toBottomBtn = document.querySelector('[data-testid="to-bottom-button"]');
      if (toBottomBtn && !isExcludedElement(toBottomBtn) && isElementVisible(toBottomBtn)) {
        const br = toBottomBtn.getBoundingClientRect();
        const hOverlap = !(left + capW < br.left - 4 || left > br.right + 4);
        const vOverlap = !(top + capH < br.top - 4 || top > br.bottom + 4);
        if (hOverlap && vOverlap) {
          top = Math.max(12, Math.min(top, Math.round(br.top - capH - 6)));
        }
      }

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
      if (speedState.isPausedForTool) {
        return {
          visible: true,
          dotClass: 'waiting',
          text: '思考/执行中',
          compactText: '执行中',
          title: '模型正在思考或调用工具，完成后继续测速',
        };
      }
      const rate = settings.speedUnit === 'char' ? speedState.emaCps : speedState.emaTps;
      const numStr =
        rate != null && Number.isFinite(rate) ? `${rate >= 100 ? rate.toFixed(0) : rate.toFixed(1)}` : null;
      const ttftStr = speedState.ttftSec != null ? ` · 首字 ${speedState.ttftSec.toFixed(1)}s` : '';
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

  function buildSparklineSvg(series, budget) {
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
    return `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <path class="area" d="${area}"></path>
        <polyline class="line" points="${pts.join(' ')}"></polyline>
      </svg>
    `;
  }

  function getFilteredTurns() {
    const turns = conversationSnapshot.turns || [];
    if (ctxFilterTab === 'all') return turns.map((t, idx) => ({ t, idx }));
    if (ctxFilterTab === 'user') {
      return turns.map((t, idx) => ({ t, idx })).filter(({ t }) => t.role === 'user');
    }
    if (ctxFilterTab === 'assistant') {
      return turns.map((t, idx) => ({ t, idx })).filter(({ t }) => t.role === 'assistant');
    }
    if (ctxFilterTab === 'thinking') {
      return turns
        .map((t, idx) => ({ t, idx }))
        .filter(({ t }) => (t.thinkingTokens || 0) > 0 || (t.mediaTokens || 0) > 0);
    }
    return turns.map((t, idx) => ({ t, idx }));
  }

  function buildContextRowsHtml() {
    const filtered = getFilteredTurns();
    if (!filtered.length) {
      return '<div style="text-align:center;padding:18px 8px;color:var(--muted);font-size:11.5px">当前筛选下暂无对话消息，发送一条消息即可开始实时统计。</div>';
    }
    const maxTok = Math.max(1, ...filtered.map(({ t }) => t.tokens || 0));
    const limit = ctxShowAll ? filtered.length : Math.min(filtered.length, 8);
    const rowsHtml = filtered
      .slice(0, limit)
      .map(({ t, idx }) => {
        const part = t.dominantPart || (t.role === 'user' ? 'user' : 'assistant');
        const roleName = t.role === 'user' ? settings.exportUserLabel : settings.exportAssistantLabel;
        const preview = escapeHtml(t.text.replace(/\s+/g, ' ').slice(0, 96));
        const pctW = Math.max(3, Math.round((t.tokens / maxTok) * 100));
        const tag =
          t.thinkingTokens > 0
            ? `思考 ${formatCompact(t.thinkingTokens)}`
            : t.mediaTokens > 0
              ? `代码/附件`
              : t.role === 'user'
                ? '提问'
                : '回答';
        return `
          <div class="ctx-row" data-turn-idx="${idx}" data-part="${part}" title="点击定位到豆包原对话中的第 ${idx + 1} 条消息">
            <i class="pdot k-${part}"></i>
            <span class="ctx-row-name">
              <b>#${idx + 1} ${escapeHtml(roleName)}</b>
              <span>${preview}</span>
            </span>
            <code class="ctx-tag">${escapeHtml(tag)}</code>
            <span class="ctx-mini"><i class="k-${part}" style="width:${pctW}%"></i></span>
            <span class="ctx-v">${formatCompact(t.tokens)}</span>
          </div>
        `;
      })
      .join('');

    const moreBtn =
      filtered.length > 8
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
        if (!kind || kind === 'free') return;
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
        if (!leg || leg.dataset.leg === 'free') return;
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
    rowsEl.querySelectorAll('.ctx-row').forEach((row) => {
      row.addEventListener('click', () => {
        const idx = Number(row.dataset.turnIdx);
        const targetTurn = conversationSnapshot.turns[idx];
        if (targetTurn?.el) {
          closeDashboard();
          targetTurn.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const prevOutline = targetTurn.el.style.outline;
          targetTurn.el.style.outline = '2px solid #a5b4fc';
          setTimeout(() => {
            targetTurn.el.style.outline = prevOutline;
          }, 1800);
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
      statePill.className = `ctx-state ${isLive ? 'live' : runtimeState.activeModel ? 'synced' : ''}`;
      statePill.innerHTML = `<i></i><span>${isLive ? '实时生成' : runtimeState.activeModel ? '已同步模型' : '估算'}</span>`;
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
      subRight.textContent = `首字延迟 ${ttft} · 字符 ${formatCompact(conversationSnapshot.totalChars)}${thinkNote}`;
    }

    const turnSig = `${conversationSnapshot.turns.length}:${conversationSnapshot.totalChars}:${budget}:${settings.exportUserLabel}:${settings.exportAssistantLabel}`;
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
          sparkHost.innerHTML = buildSparklineSvg(conversationSnapshot.cumulativeSeries, budget);
          if (sparkSub) sparkSub.textContent = `${conversationSnapshot.turns.length} 条增长轨迹`;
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

    lastModalTurnSig = `${conversationSnapshot.turns.length}:${conversationSnapshot.totalChars}:${budget}:${settings.exportUserLabel}:${settings.exportAssistantLabel}`;
    lastModalQuotaSig = `${runtimeState.quotaLastFetchedMs}:${runtimeState.quotaLoading}:${runtimeState.quotaSupported}:${settings.quotaDisplayMode}:${getActiveModelDisplayLine()}`;

    const hasSeries = conversationSnapshot.cumulativeSeries.length >= 2;

    els.modalBody.innerHTML = `
      <section class="mag-quota-card" id="magQuotaCard">
        ${buildQuotaCardInnerHtml()}
      </section>

      <section class="ctx-card" id="magCtxCard">
        <div class="ctx-head">
          <span class="ctx-title">上下文窗口</span>
          <span class="grow"></span>
          <code class="ctx-model" id="ctxModelBadge">${escapeHtml(getActiveModelDisplayLine())}</code>
          <span class="ctx-state ${isLive ? 'live' : runtimeState.activeModel ? 'synced' : ''}" id="ctxStatePill">
            <i></i><span>${isLive ? '实时生成' : runtimeState.activeModel ? '已同步模型' : '估算'}</span>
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
            <div class="ctx-sub" id="ctxSubRight">首字延迟 ${ttft} · 字符 ${formatCompact(conversationSnapshot.totalChars)}</div>
          </div>
        </div>

        <div class="ctx-waffle" id="ctxWaffle" role="img" aria-label="上下文构成 200 格分布图"></div>
        <div class="ctx-legend" id="ctxLegend"></div>

        <div class="ctx-session" id="ctxSparkRow" ${hasSeries ? '' : 'hidden'}>
          <span class="ctx-k">本会话增长</span>
          <span class="ctx-spark" id="ctxSparkHost">${hasSeries ? buildSparklineSvg(conversationSnapshot.cumulativeSeries, budget) : ''}</span>
          <span class="ctx-sub" id="ctxSparkSub">${conversationSnapshot.turns.length} 条增长轨迹</span>
        </div>

        <div class="ctx-contents">
          <div class="ctx-contents-head">
            <span class="ctx-k">消息构成明细</span>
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

  // --- Tab 2: Magpie Unified Usage Ledger ---
  function computeUsageAnalytics(rangeKey) {
    const now = new Date();
    const todayKey = formatDateKey(now);
    const todayStat = ledger.daily?.[todayKey] || { turns: 0, tokens: 0, chars: 0 };
    const dailyMap = ledger.daily || {};

    let rangeDaysCount = 7;
    if (rangeKey === 'today') rangeDaysCount = 1;
    else if (rangeKey === '30d') rangeDaysCount = 30;
    else if (rangeKey === 'all') {
      const keys = Object.keys(dailyMap).sort();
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
          hourlyTotals[h] += Number(st.hourly[String(h)] || 0);
        }
      }
      if (st.models) {
        for (const [mName, mv] of Object.entries(st.models)) {
          const acc = modelTotals[mName] || { turns: 0, tokens: 0, chars: 0, tpsSum: 0, tpsCount: 0 };
          acc.turns += Number(mv.turns || 0);
          acc.tokens += Number(mv.tokens || 0);
          acc.chars += Number(mv.chars || 0);
          acc.tpsSum += Number(mv.tpsSum || 0);
          acc.tpsCount += Number(mv.tpsCount || 0);
          modelTotals[mName] = acc;
        }
      }
    };

    if (rangeKey === 'all') {
      const allKeys = Object.keys(dailyMap);
      for (const k of allKeys) addDailyStat(k, dailyMap[k]);
      if (allKeys.length === 0 && (ledger.totalTokens || ledger.totalTurns)) {
        rangeTokens = ledger.totalTokens || 0;
        rangeChars = ledger.totalChars || 0;
        rangeTurns = ledger.totalTurns || 0;
      }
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
        if (dailyMap[k]) addDailyStat(k, dailyMap[k]);
      }
    }

    const trendLen = rangeKey === '30d' || rangeKey === 'all' ? 30 : 7;
    const dailySeries = [];
    for (let i = trendLen - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const k = formatDateKey(d);
      const st = dailyMap[k] || { turns: 0, tokens: 0, chars: 0 };
      const idxFromStart = trendLen - 1 - i;
      const showLabel =
        trendLen <= 10 || idxFromStart === trendLen - 1 || idxFromStart === 0 || idxFromStart % 5 === 0;
      dailySeries.push({
        key: k,
        label: showLabel ? k.slice(5) : '',
        tokens: Number(st.tokens || 0),
        turns: Number(st.turns || 0),
        chars: Number(st.chars || 0),
        detail: `${k} · ${st.turns || 0} 轮 · ${formatCompact(st.tokens || 0)} tok · ${formatCompact(st.chars || 0)} 字`,
      });
    }

    const hourlySeries = hourlyTotals.map((tok, h) => {
      const hStr = String(h).padStart(2, '0');
      return {
        key: hStr,
        label: h % 3 === 0 ? hStr : '',
        tokens: tok,
        turns: tok > 0 ? 1 : 0,
        detail: `${hStr}:00-${hStr}:59 · ${formatCompact(tok)} tok`,
      };
    });

    const todayDow = (now.getDay() + 6) % 7;
    const startOffset = 28 + todayDow;
    const heatmapDays = [];
    for (let i = 0; i < 35; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - startOffset + i);
      const k = formatDateKey(d);
      const st = dailyMap[k] || { turns: 0, tokens: 0, chars: 0 };
      heatmapDays.push({
        key: k,
        dayNum: d.getDate(),
        isToday: k === todayKey,
        isFuture: i > startOffset,
        tokens: Number(st.tokens || 0),
        turns: Number(st.turns || 0),
        chars: Number(st.chars || 0),
      });
    }

    let streak = 0;
    for (let i = 0; i < 60; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const st = dailyMap[formatDateKey(d)];
      if (st && (st.turns > 0 || st.tokens > 0)) {
        streak += 1;
      } else if (i === 0) {
        continue;
      } else {
        break;
      }
    }

    const modelList = Object.entries(modelTotals)
      .map(([name, m]) => {
        const gModel = ledger.models?.[name];
        const mTpsSum = m.tpsCount > 0 ? m.tpsSum : gModel?.tpsSum || 0;
        const mTpsCnt = m.tpsCount > 0 ? m.tpsCount : gModel?.tpsCount || 0;
        return {
          name,
          turns: m.turns,
          tokens: m.tokens,
          chars: m.chars,
          avgTps: mTpsCnt > 0 ? mTpsSum / mTpsCnt : null,
        };
      })
      .filter((m) => m.tokens > 0 || m.turns > 0)
      .sort((a, b) => b.tokens - a.tokens);

    const accountedTok = modelList.reduce((sum, m) => sum + m.tokens, 0);
    const unaccountedTok = Math.max(0, rangeTokens - accountedTok);
    if (unaccountedTok > 0) {
      const accountedTurns = modelList.reduce((sum, m) => sum + m.turns, 0);
      modelList.push({
        name: modelList.length > 0 ? '历史对话记录' : detectCurrentModelName(),
        tokens: unaccountedTok,
        turns: Math.max(0, rangeTurns - accountedTurns),
        avgTps: null,
      });
    }

    return {
      todayKey,
      todayStat,
      rangeDaysCount,
      rangeTokens,
      rangeChars,
      rangeTurns,
      avgTps: tpsCount > 0 ? tpsSum / tpsCount : speedState.settledTps,
      peakTps: peakTps || speedState.settledTps || 0,
      avgTtft: ttftCount > 0 ? ttftSum / ttftCount : speedState.ttftSec,
      activeDays,
      streak,
      peakDayTokens,
      peakDayLabel: peakDayTokens > 0 ? peakDayKey.slice(5) : '--',
      dailySeries,
      hourlySeries,
      heatmapDays,
      modelList: modelList.slice(0, 6),
    };
  }

  function buildUsageTrendSvg(series, mode, metric, selectedIdx) {
    const W = 640;
    const H = 124;
    const padL = 36;
    const padR = 12;
    const padT = 13;
    const padB = 18;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const getVal = (s) => (metric === 'turns' && mode === 'daily' ? s.turns || 0 : s.tokens || 0);
    const maxVal = Math.max(metric === 'turns' && mode === 'daily' ? 5 : 100, ...series.map(getVal));
    const gridLevels = [0, 0.5, 1]
      .map((r) => {
        const y = (padT + plotH * (1 - r)).toFixed(1);
        const lbl = r === 0 ? '0' : formatCompact(Math.round(maxVal * r));
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--line-2)" stroke-dasharray="3 3" />
          <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="9.5" fill="var(--muted)">${lbl}</text>
        `;
      })
      .join('');

    const count = Math.max(1, series.length);
    const slotW = plotW / count;
    const barW =
      mode === 'hourly'
        ? Math.max(8, Math.min(16, slotW - 5))
        : Math.max(7, Math.min(32, slotW * 0.56));

    const sortedPos = series
      .map((s, idx) => ({ idx, val: getVal(s) }))
      .filter((x) => x.val > 0)
      .sort((a, b) => b.val - a.val)
      .map((x) => x.idx);
    const labeledSet = new Set(count <= 8 ? sortedPos : sortedPos.slice(0, 3));

    const pts = [];
    const barsHtml = series
      .map((item, idx) => {
        const val = getVal(item);
        const cx = padL + slotW * (idx + 0.5);
        const h = val > 0 ? Math.max(5, (val / maxVal) * plotH) : 2;
        const x = (cx - barW / 2).toFixed(1);
        const y = (padT + plotH - h).toFixed(1);
        pts.push([cx.toFixed(1), Number(y).toFixed(1)]);
        const isActive = selectedIdx === idx;
        const activeClass = isActive ? (val > 0 ? ' bar-active' : ' bar-active-zero') : '';
        const fill = val > 0 ? (metric === 'turns' && mode === 'daily' ? 'var(--c3)' : 'var(--c1)') : 'var(--k-free)';
        const valText =
          val > 0 && labeledSet.has(idx)
            ? `<text x="${cx.toFixed(1)}" y="${Math.max(10, Number(y) - 4).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)" pointer-events="none">${formatCompact(val)}</text>`
            : '';
        const labelHtml = item.label
          ? `<text x="${cx.toFixed(1)}" y="${H - 3}" text-anchor="middle" font-size="9" fill="${isActive ? 'var(--fg)' : 'var(--muted)'}">${escapeHtml(item.label)}</text>`
          : '';

        return `
          <g>
            <rect x="${(padL + slotW * idx).toFixed(1)}" y="${padT}" width="${slotW.toFixed(1)}" height="${plotH + 4}" fill="transparent" class="trend-bar" data-bar-idx="${idx}" />
            <rect x="${x}" y="${y}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="${count > 20 ? 3 : 4}" fill="${fill}" fill-opacity="${val > 0 ? '0.86' : '1'}" class="trend-bar-visual${activeClass}" data-bar-visual-idx="${idx}" data-bar-pos="${val > 0 ? '1' : '0'}" pointer-events="none" />
            ${valText}
            ${labelHtml}
          </g>
        `;
      })
      .join('');

    let lineHtml = '';
    if (mode === 'daily' && pts.length > 1) {
      const polyPts = pts.map(([px, py]) => `${px},${py}`).join(' ');
      lineHtml = `<polyline points="${polyPts}" fill="none" stroke="var(--c2)" stroke-opacity="0.52" stroke-width="1.4" stroke-linejoin="round" pointer-events="none" />`;
    }

    return `<svg class="trend-svg" viewBox="0 0 ${W} ${H}">${gridLevels}${lineHtml}${barsHtml}</svg>`;
  }

  function renderUsageView() {
    lastModalUsageSig = `${ledger.totalTurns}:${ledger.totalTokens}:${ledger.totalChars}`;
    const a = computeUsageAnalytics(usageRange);
    const rangeLabels = { today: '今日', '7d': '近 7 天', '30d': '近 30 天', all: '全部' };

    const avgTokPerTurn = a.rangeTurns > 0 ? Math.round(a.rangeTokens / a.rangeTurns) : 0;
    const avgTurnsPerActiveDay =
      a.activeDays > 0 ? (a.rangeTurns / a.activeDays).toFixed(1).replace(/\.0$/, '') : '0';
    const speedValStr =
      a.avgTps != null && Number.isFinite(a.avgTps) && a.avgTps > 0 ? `${a.avgTps.toFixed(1)} t/s` : '待测速';
    const peakTpsStr = a.peakTps > 0 ? `${a.peakTps.toFixed(1)} t/s` : '--';
    const avgTtftStr = a.avgTtft != null && Number.isFinite(a.avgTtft) ? `${a.avgTtft.toFixed(2)}s` : '--';

    const series = usageChartMode === 'hourly' ? a.hourlySeries : a.dailySeries;
    let defaultBarIdx = series.length - 1;
    if (usageChartMode === 'hourly') {
      const curH = new Date().getHours();
      let maxHIdx = curH;
      let maxHTok = -1;
      series.forEach((s, idx) => {
        if (s.tokens > maxHTok) {
          maxHTok = s.tokens;
          maxHIdx = idx;
        }
      });
      defaultBarIdx = maxHTok > 0 ? maxHIdx : curH;
    } else {
      for (let i = series.length - 1; i >= 0; i--) {
        if ((series[i].tokens || 0) > 0 || (series[i].turns || 0) > 0) {
          defaultBarIdx = i;
          break;
        }
      }
    }
    const activeBarIdx =
      hoveredBarIdx != null && hoveredBarIdx >= 0 && hoveredBarIdx < series.length ? hoveredBarIdx : defaultBarIdx;
    const activeDetail = series[activeBarIdx]?.detail || '';
    const hasHourlyData = a.hourlySeries.some((s) => s.tokens > 0);
    const hourlyHint =
      usageChartMode === 'hourly' && !hasHourlyData && a.rangeTokens > 0 ? '时段分布自下次回复起记录 · ' : '';

    if (!selectedHeatmapDay || !a.heatmapDays.some((d) => d.key === selectedHeatmapDay && !d.isFuture)) {
      selectedHeatmapDay = a.todayKey;
    }
    const maxHmTok = Math.max(1000, ...a.heatmapDays.map((d) => d.tokens || 0));
    const hmHtml = a.heatmapDays
      .map((d) => {
        if (d.isFuture) return `<div class="hm-sq hm-future"></div>`;
        const ratio = (d.tokens || 0) / maxHmTok;
        const level = d.tokens <= 0 ? 0 : ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1;
        const cls = ['hm-sq', `hm-${level}`, d.isToday ? 'hm-today' : '', d.key === selectedHeatmapDay ? 'hm-selected' : '']
          .filter(Boolean)
          .join(' ');
        return `<div class="${cls}" data-hm-key="${d.key}" title="${d.key}: ${d.turns} 轮 · ${formatCompact(d.tokens)} tok">${d.dayNum}</div>`;
      })
      .join('');
    const selHmObj =
      a.heatmapDays.find((d) => d.key === selectedHeatmapDay) ||
      a.heatmapDays.find((d) => d.isToday) || { key: a.todayKey, turns: 0, tokens: 0, chars: 0, isToday: true };

    const modelPalette = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
    const totalModelTok = Math.max(1, a.modelList.reduce((s, m) => s + m.tokens, 0));
    const modelsHtml =
      a.modelList.length > 0
        ? a.modelList
            .map((m, idx) => {
              const sharePct = Math.max(2, Math.round((m.tokens / totalModelTok) * 100));
              const col = modelPalette[idx % modelPalette.length];
              const tpsNote = m.avgTps ? ` · ${m.avgTps.toFixed(1)} t/s` : '';
              return `
                <div class="model-item">
                  <div class="model-row-top">
                    <span class="model-name" title="${escapeHtml(m.name)}">
                      <i class="pdot" style="background:${col}"></i>
                      <span>${escapeHtml(m.name)}</span>
                    </span>
                    <span class="model-meta">${formatCompact(m.tokens)} (${Math.round((m.tokens / totalModelTok) * 100)}%)${m.turns ? ` · ${m.turns}轮` : ''}${tpsNote}</span>
                  </div>
                  <div class="model-track"><div class="model-fill" style="width:${sharePct}%;background:${col}"></div></div>
                </div>
              `;
            })
            .join('')
        : '<div style="text-align:center;padding:24px 8px;color:var(--muted);font-size:11.5px">完成回复后，这里将按模型汇总 Token 占比与平均速度</div>';

    els.modalBody.innerHTML = `
      <div class="usage-toolbar">
        <div class="segs" id="usageRangeBar">
          ${Object.entries(rangeLabels)
            .map(([k, lbl]) => `<button class="opt ${usageRange === k ? 'active' : ''}" data-range="${k}" type="button">${lbl}</button>`)
            .join('')}
        </div>
        <span class="range-badge">本机账本 · ${rangeLabels[usageRange]}</span>
      </div>

      <div class="led-strip">
        <div class="blk">
          <span class="k">估算 Token</span>
          <span class="v">${formatCompact(a.rangeTokens)}</span>
          <span class="sub">${formatCompact(a.rangeChars)} 字 · 均 ${avgTokPerTurn}/轮</span>
        </div>
        <div class="blk">
          <span class="k">回复轮次</span>
          <span class="v">${a.rangeTurns}</span>
          <span class="sub">活跃均 ${avgTurnsPerActiveDay}/天 · 今日 ${a.todayStat.turns || 0}</span>
        </div>
        <div class="blk">
          <span class="k">平均速率</span>
          <span class="v good">${speedValStr}</span>
          <span class="sub">峰值 ${peakTpsStr}</span>
        </div>
        <div class="blk">
          <span class="k">首字延迟</span>
          <span class="v">${avgTtftStr}</span>
          <span class="sub">平均 TTFT</span>
        </div>
        <div class="blk">
          <span class="k">活跃天数</span>
          <span class="v">${a.activeDays} 天</span>
          <span class="sub">连续 ${a.streak} 天 · 峰 ${formatCompact(a.peakDayTokens)}</span>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <div class="panel-title">
            <span>${usageChartMode === 'daily' ? `近 ${a.dailySeries.length} 天用量趋势` : `${rangeLabels[usageRange]} 24 小时分布`}</span>
            <span class="detail-pill" id="chartDetailPill">${hourlyHint}${escapeHtml(activeDetail)}</span>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            ${
              usageChartMode === 'daily'
                ? `<div class="segs" id="chartMetricBar">
                    <button class="opt ${usageMetric === 'tokens' ? 'active' : ''}" data-metric="tokens" type="button">Token</button>
                    <button class="opt ${usageMetric === 'turns' ? 'active' : ''}" data-metric="turns" type="button">轮次</button>
                  </div>`
                : ''
            }
            <div class="segs" id="chartModeBar">
              <button class="opt ${usageChartMode === 'daily' ? 'active' : ''}" data-chart="daily" type="button">每日</button>
              <button class="opt ${usageChartMode === 'hourly' ? 'active' : ''}" data-chart="hourly" type="button">时段</button>
            </div>
          </div>
        </div>
        <div id="trendChartHost">${buildUsageTrendSvg(series, usageChartMode, usageMetric, activeBarIdx)}</div>
      </div>

      <div class="analytics-split">
        <div class="panel-card">
          <div class="panel-head" style="margin-bottom:8px">
            <span class="panel-title">近 5 周活跃热力图</span>
            <span class="hm-legend">
              少
              <span class="hm-swatch hm-0"></span>
              <span class="hm-swatch hm-1"></span>
              <span class="hm-swatch hm-2"></span>
              <span class="hm-swatch hm-3"></span>
              <span class="hm-swatch hm-4"></span>
              多
            </span>
          </div>
          <div class="hm-week-head"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
          <div class="hm-grid-cal" id="hmGrid">${hmHtml}</div>
          <div class="hm-detail-bar" id="hmDetailBar">
            <span id="hmDetailDate">${selHmObj.key}${selHmObj.isToday ? ' (今日)' : ''}</span>
            <span id="hmDetailStats" style="color:var(--muted)">${selHmObj.turns} 轮 · ${formatCompact(selHmObj.tokens)} tok · ${formatCompact(selHmObj.chars)} 字</span>
          </div>
        </div>

        <div class="panel-card">
          <div class="panel-head" style="margin-bottom:10px">
            <span class="panel-title">模型分布与速率</span>
            <span style="font-size:11px;color:var(--muted)">按 Token 占比</span>
          </div>
          <div class="model-list">${modelsHtml}</div>
        </div>
      </div>

      <div class="usage-footer">
        <span style="font-size:11px;color:var(--muted)">所有统计仅保存在本机存储，不上传任何对话内容</span>
        <div class="usage-actions">
          <button class="action-btn sm" id="exportStatsBtn" type="button">导出统计 JSON</button>
          <button class="action-btn sm ${clearConfirmArmed ? 'danger-armed' : ''}" id="clearStatsBtn" type="button">${clearConfirmArmed ? '再次点击确认清空' : '清空本地统计'}</button>
        </div>
      </div>
    `;

    els.modalBody.querySelector('#usageRangeBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-range]');
      if (!btn) return;
      usageRange = btn.dataset.range || '7d';
      hoveredBarIdx = null;
      clearConfirmArmed = false;
      renderUsageView();
    });

    els.modalBody.querySelector('#chartModeBar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-chart]');
      if (!btn) return;
      usageChartMode = btn.dataset.chart || 'daily';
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

    const chartHost = els.modalBody.querySelector('#trendChartHost');
    const highlightBarInPlace = (idx) => {
      if (!Number.isInteger(idx) || idx < 0 || idx >= series.length) return;
      hoveredBarIdx = idx;
      chartHost?.querySelectorAll('.trend-bar-visual').forEach((el) => {
        const isHit = Number(el.dataset.barVisualIdx) === idx;
        const isPos = el.dataset.barPos === '1';
        el.classList.toggle('bar-active', isHit && isPos);
        el.classList.toggle('bar-active-zero', isHit && !isPos);
      });
      const pill = els.modalBody.querySelector('#chartDetailPill');
      if (pill && series[idx]) {
        pill.textContent = `${hourlyHint}${series[idx].detail}`;
      }
    };
    chartHost?.addEventListener('mouseover', (e) => {
      const bar = e.target.closest('[data-bar-idx]');
      if (!bar) return;
      const idx = Number(bar.dataset.barIdx);
      if (idx !== hoveredBarIdx) highlightBarInPlace(idx);
    });
    chartHost?.addEventListener('mouseleave', () => {
      hoveredBarIdx = null;
      highlightBarInPlace(defaultBarIdx);
      hoveredBarIdx = null;
    });
    chartHost?.addEventListener('click', (e) => {
      const bar = e.target.closest('[data-bar-idx]');
      if (bar) highlightBarInPlace(Number(bar.dataset.barIdx));
    });

    const hmDayMap = new Map(a.heatmapDays.filter((d) => !d.isFuture).map((d) => [d.key, d]));
    const hmGrid = els.modalBody.querySelector('#hmGrid');
    hmGrid?.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-hm-key]');
      if (!cell) return;
      const d = hmDayMap.get(cell.dataset.hmKey);
      if (!d) return;
      selectedHeatmapDay = d.key;
      hmGrid.querySelectorAll('[data-hm-key]').forEach((el) => {
        el.classList.toggle('hm-selected', el.dataset.hmKey === d.key);
      });
      const dateEl = els.modalBody.querySelector('#hmDetailDate');
      const statsEl = els.modalBody.querySelector('#hmDetailStats');
      if (dateEl) dateEl.textContent = `${d.key}${d.isToday ? ' (今日)' : ''}`;
      if (statsEl) statsEl.textContent = `${d.turns} 轮 · ${formatCompact(d.tokens)} tok · ${formatCompact(d.chars)} 字`;
    });

    els.modalBody.querySelector('#exportStatsBtn')?.addEventListener('click', () => {
      const payload = { exportedAt: new Date().toISOString(), version: VERSION, ledger };
      triggerDownload(
        `doubao-usage-stats-${formatDateKey()}.json`,
        JSON.stringify(payload, null, 2),
        'application/json;charset=utf-8'
      );
      showToast('已开始下载用量统计 JSON');
    });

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
        daily: {},
        models: {},
        totalTurns: 0,
        totalTokens: 0,
        totalChars: 0,
        tpsSum: 0,
        tpsCount: 0,
        peakTps: 0,
        ttftSum: 0,
        ttftCount: 0,
      };
      saveLedger();
      showToast('已清空本地用量统计');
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
        updateState.latestVersion = c.latestVersion || VERSION;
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
    if (updateState.hasUpdate) {
      els.headUpdateBtn.hidden = false;
      els.headUpdateBtn.textContent = updateState.hasReleaseUpdate
        ? `↑ 更新 v${updateState.latestVersion}`
        : `↑ 有 ${updateState.behindCount} 处新提交`;
    } else {
      els.headUpdateBtn.hidden = true;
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
      const summaryBanner =
        turnCount > 0
          ? `当前对话共 <strong>${turnCount}</strong> 条消息 · 约 <strong>${formatCompact(conversationSnapshot.totalTokens)}</strong> tokens · ${escapeHtml(getActiveModelDisplayLine())}`
          : '当前页面暂无可导出的对话消息';

      els.modalBody.innerHTML = `
        <div class="panel-card" style="padding:10px 13px;display:flex;justify-content:space-between;align-items:center;gap:8px">
          <span style="font-size:12px">${summaryBanner}</span>
          <span class="range-badge">${turnCount > 0 ? '就绪' : '空会话'}</span>
        </div>
        <div class="prefs">
          <div class="form-row">
            <div>
              <div class="form-title">用户称呼 / AI 称呼</div>
              <div class="form-desc">用于导出的 Markdown、HTML 与 PDF 标题标签</div>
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

      els.modalBody.querySelector('#expFontPills')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-exp-font]');
        if (!btn) return;
        settings.exportFontPt = Number(btn.dataset.expFont || 11);
        els.modalBody.querySelectorAll('[data-exp-font]').forEach((b) => b.classList.toggle('active', b === btn));
        saveSettings();
      });

      els.modalBody.querySelector('#expBrandPills')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-exp-brand]');
        if (!btn) return;
        settings.exportBrandHeader = btn.dataset.expBrand === '1';
        els.modalBody.querySelectorAll('[data-exp-brand]').forEach((b) => b.classList.toggle('active', b === btn));
        saveSettings();
      });

      const makeMeta = () => ({
        title: document.title.replace(/\s*-\s*豆包.*$/, '') || '豆包对话记录',
        modelName: getActiveModelDisplayLine(),
        userLabel: settings.exportUserLabel,
        assistantLabel: settings.exportAssistantLabel,
        fontPt: settings.exportFontPt,
        brandHeader: settings.exportBrandHeader,
        totalTokens: conversationSnapshot.totalTokens,
        totalChars: conversationSnapshot.totalChars,
      });

      const guardTurns = () => {
        if (conversationSnapshot.turns.length === 0) {
          showToast('当前页面暂无可导出的对话消息');
          return false;
        }
        return true;
      };

      els.modalBody.querySelector('#copyMdBtn')?.addEventListener('click', async () => {
        syncExportLabels();
        if (!guardTurns()) return;
        const md = buildMarkdownExport(conversationSnapshot.turns, makeMeta());
        try {
          await navigator.clipboard.writeText(md);
          showToast('已复制 Markdown 到剪贴板');
        } catch {
          showToast('剪贴板写入失败，请改用下载 .md');
        }
      });

      els.modalBody.querySelector('#dlMdBtn')?.addEventListener('click', () => {
        syncExportLabels();
        if (!guardTurns()) return;
        const md = buildMarkdownExport(conversationSnapshot.turns, makeMeta());
        triggerDownload(`doubao-chat-${formatDateKey()}.md`, md, 'text/markdown;charset=utf-8');
        showToast('已开始下载 Markdown 文件');
      });

      els.modalBody.querySelector('#dlHtmlBtn')?.addEventListener('click', () => {
        syncExportLabels();
        if (!guardTurns()) return;
        const html = buildHtmlExport(conversationSnapshot.turns, makeMeta());
        triggerDownload(`doubao-chat-${formatDateKey()}.html`, html, 'text/html;charset=utf-8');
        showToast('已开始下载 HTML 文件');
      });

      els.modalBody.querySelector('#printPdfBtn')?.addEventListener('click', () => {
        syncExportLabels();
        if (!guardTurns()) return;
        const html = buildHtmlExport(conversationSnapshot.turns, makeMeta());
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
              <div class="form-desc">默认内嵌在对话框底栏空位，窄窗自动上移，或改为右上角拖拽</div>
            </div>
            ${segGroup('dockMode', [['toolbar', '底栏内嵌'], ['composer', '框上方'], ['topbar', '右上角拖拽']], settings.dockMode)}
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
      const sig = `${ledger.totalTurns}:${ledger.totalTokens}:${ledger.totalChars}`;
      if (sig !== lastModalUsageSig) {
        const prevScroll = els.modalBody ? els.modalBody.scrollTop : 0;
        renderUsageView();
        if (els.modalBody) els.modalBody.scrollTop = prevScroll;
      }
    }
  }

  function setupListeners() {
    addTrackedListener(window, '__dbcv_daemon_ready__', () => {
      if (!tornDown) refreshUpdateCardInPlace();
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
      if (detail.type === 'start') {
        speedState.sseActive = true;
        if (speedState.phase !== 'streaming') {
          enterWaitingState(detail.ts || performance.now());
        }
      } else if (detail.type === 'handoff') {
        speedState.sseActive = true;
        speedState.sseHandoffUntil = performance.now() + 8000;
      } else if (detail.type === 'first-token') {
        speedState.sseActive = true;
        if (speedState.phase !== 'streaming') {
          enterStreamingState(detail.ts || performance.now());
        }
      } else if (detail.type === 'delta') {
        speedState.sseActive = true;
        recordStreamDelta(detail.text || '', detail.ts || performance.now(), detail.kind || 'answer');
      } else if (detail.type === 'reply-end') {
        settleStream(detail.ts || performance.now());
      } else if (detail.type === 'end' || detail.type === 'error') {
        if (
          detail.type === 'end' &&
          performance.now() < (speedState.sseHandoffUntil || 0) &&
          speedState.streamChars === 0
        ) {
          return;
        }
        settleStream(detail.ts || performance.now());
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
    addTrackedInterval(schedulePositionCapsule, 900);
    addTrackedInterval(refreshConversationAndCheckGrowth, 1200);
    // Lightweight in-memory model/effort sync (zero network calls)
    addTrackedInterval(() => {
      if (!tornDown) syncRuntimeMeta({ includeQuota: false });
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
    conversationSnapshot = extractConversation();
    ensureMounted();
    syncHeaderUpdatePill();
    setupListeners();
    renderAll();
    if (isDoubaoGeneratingDom()) {
      refreshConversationAndCheckGrowth();
    }
    // Initial read-only sync of active model & official Doubao quota after hydration
    initQuotaTimer = setTimeout(() => {
      initQuotaTimer = null;
      if (!tornDown) syncRuntimeMeta({ includeQuota: true });
    }, 1200);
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
