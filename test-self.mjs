import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// 1. Validate manifest.json, package.json, and referenced files
const manifestPath = path.join(__dirname, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.version, '2.2.0');
assert.ok(manifest.name.includes('豆包'));
assert.ok(manifest.homepage_url.includes('z1251175960-cyber/doubao-context-viewer'));

const pkgPath = path.join(__dirname, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
assert.equal(pkg.version, '2.2.0');

const fileRefs = new Set([
  manifest.action?.default_popup,
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
  ...(manifest.content_scripts || []).flatMap((cs) => cs.js || []),
]);
for (const rel of fileRefs) {
  assert.ok(rel, 'Manifest file ref should be non-empty');
  const full = path.join(__dirname, rel);
  assert.ok(fs.existsSync(full), `Referenced file missing: ${rel}`);
}

// 2. Validate PNG magic headers for generated icons
for (const size of [16, 48, 128]) {
  const pngPath = path.join(__dirname, 'assets', `icon${size}.png`);
  const buf = fs.readFileSync(pngPath);
  assert.ok(buf.length > 100, `Icon too small: icon${size}.png`);
  assert.deepEqual(Array.from(buf.subarray(0, 8)), [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  assert.equal(width, size);
  assert.equal(height, size);
}

// 3. Test real content.js pure helpers (semver, tokenizer, cleaner, Magpie quota/waffle/headroom, exporters)
const helpers = require('./content.js');
assert.equal(helpers.VERSION, '2.2.0');
assert.equal(helpers.GITHUB_REPO, 'z1251175960-cyber/doubao-context-viewer');
assert.equal(helpers.DEFAULT_SETTINGS.contextBudget, 'auto');
assert.equal(helpers.DEFAULT_SETTINGS.quotaDisplayMode, 'left');
assert.equal(helpers.DEFAULT_SETTINGS.heatmapPalette, 'emerald');
assert.equal(helpers.DEFAULT_SETTINGS.usageScope, 'merged');
assert.equal(helpers.DEFAULT_SETTINGS.autoCheckUpdate, true);
assert.equal(helpers.DEFAULT_SETTINGS.exportIncludeThinking, false);
assert.equal(helpers.DEFAULT_SETTINGS.exportScope, 'all');

// 3a. Test compareSemver
assert.equal(helpers.compareSemver('1.5.0', '1.4.0'), 1);
assert.equal(helpers.compareSemver('v1.5.1', '1.5.0'), 1);
assert.equal(helpers.compareSemver('1.5.0', 'v1.5.0'), 0);
assert.equal(helpers.compareSemver('1.4.9', '1.5.0'), -1);
assert.equal(helpers.compareSemver('2.0.0', '1.99.99'), 1);

const zh = helpers.estimateTokens('今天天气真不错，帮我写一个快速排序算法。');
assert.ok(zh.chars > 15 && zh.tokens >= 10 && zh.tokens <= 22, `Unexpected zh tokens: ${JSON.stringify(zh)}`);

const en = helpers.estimateTokens('function quickSort(arr) { return arr.length <= 1 ? arr : arr; }');
assert.ok(en.tokens >= 12 && en.tokens <= 30, `Unexpected en tokens: ${JSON.stringify(en)}`);

const empty = helpers.estimateTokens('');
assert.deepEqual(empty, { chars: 0, tokens: 0 });

// 3b. Test cleanMessageText strips action bar and elapsed timer
assert.equal(helpers.cleanMessageText(null), '');
{
  let removed = 0;
  let remainingText = '正文第一段\n12s\n复制 分享 重新生成\n正文第二段';
  const mockEl = {
    cloneNode() {
      const cloned = {
        innerText: remainingText,
        querySelectorAll(selector) {
          assert.ok(selector.includes('message_action_bar'));
          assert.ok(selector.includes('preamble-elapsed-timer'));
          return [
            { remove() { removed++; remainingText = remainingText.replace('\n12s', ''); cloned.innerText = remainingText; } },
            { remove() { removed++; remainingText = remainingText.replace('\n复制 分享 重新生成', ''); cloned.innerText = remainingText; } },
          ];
        },
      };
      return cloned;
    },
  };
  const cleaned = helpers.cleanMessageText(mockEl);
  assert.equal(removed, 2);
  assert.equal(cleaned, '正文第一段\n正文第二段');
}

// 3c. Test sanitizeUsageData strips sensitive identifiers (grant_id, uid, unknown fields)
{
  const rawSummary = {
    uid: 'SECRET_UID_12345',
    current_subscription: {
      subscription_id: 'SECRET_SUB_ID',
      end_time: 1798635016163,
      display: { short_name: '免费体验', product_name: '个人订阅', secret_note: 'drop' },
    },
    member_info: { hasActiveSubscription: true, hasEnterpriseSubscription: false },
    window_limit_section: {
      usage_exhausted: false,
      window_limit_groups: [
        {
          feature_group: 'general',
          feature_group_name: '',
          window_limits: [
            { window_type: 2, used_percent: 0, used_amount: '0', total_amount: '2,100' },
          ],
        },
      ],
    },
    incentive_quota_section: {
      usage_exhausted: false,
      window_limit_groups: [
        {
          feature_group: 'doubao_activity_reward_quota',
          feature_group_name: '活动赠送额度',
          window_limits: [
            {
              window_type: 3,
              used_percent: 59,
              used_amount: '2,489',
              total_amount: '4,200',
              end_time: 1796819876938,
            },
          ],
        },
      ],
    },
  };
  const rawReset = {
    queried_at: '2026-12-09T06:05:18.212Z',
    cards: {
      status: 'ok',
      data: {
        hide_entry: false,
        cards: [
          { grant_id: 'SECRET_GRANT_1', status: 3, card_key: 'pc_quota_reset_card', source_display_text: '活动赠送' },
          { grant_id: 'SECRET_GRANT_2', status: 4, card_key: 'quota_reset_card', source_display_text: '活动赠送' },
        ],
      },
    },
    balance: {
      status: 'ok',
      data: { available_count: 0, has_available_card: false, hide_entry: false },
    },
  };
  const sanitized = helpers.sanitizeUsageData(rawSummary, rawReset);
  const serialized = JSON.stringify(sanitized);
  assert.ok(!serialized.includes('SECRET_UID_12345'), 'UID must be stripped');
  assert.ok(!serialized.includes('SECRET_SUB_ID'), 'subscription_id must be stripped');
  assert.ok(!serialized.includes('SECRET_GRANT_1'), 'grant_id must be stripped');
  assert.equal(sanitized.reset_cards.cards.data.usedCardsCount, 1);
  assert.equal(sanitized.reset_cards.cards.data.expiredCardsCount, 1);

  const qView = helpers.computeQuotaView(sanitized, { nowMs: 1796796318000 });
  assert.equal(qView.planName, '免费体验');
  assert.equal(qView.productName, '个人订阅');
  assert.equal(qView.windows.length, 2);
  assert.equal(qView.windows[0].title, '活动赠送额度');
  assert.equal(qView.windows[0].priorityTag, '当前优先扣减');
  assert.equal(qView.windows[0].usedPct, 59);
  assert.equal(qView.windows[0].leftPct, 41);
  assert.equal(qView.windows[0].displayUsed, '2,489 / 4,200');
  assert.equal(qView.windows[0].displayLeft, '1,711 / 4,200');
  assert.ok(qView.windows[0].resetInText.includes('到期'));
  assert.equal(qView.capsuleWindow.title, '活动赠送额度');
  assert.equal(qView.windows[1].title, '个人套餐 · 近7天');
  assert.equal(qView.windows[1].priorityTag, '主套餐');
  assert.equal(qView.resets.availableCount, 0);
  assert.equal(qView.resets.usedHistoryCount, 1);
  assert.equal(qView.resets.expiredHistoryCount, 1);
}

// 3d. Test 5-hour window Magpie Pace math
{
  const nowMs = Date.UTC(2026, 11, 9, 10, 0, 0);
  const endMs = nowMs + 2.5 * 3600 * 1000;
  const q5h = helpers.computeQuotaView(
    {
      member_info: { hasActiveSubscription: true },
      window_limit_section: {
        usage_exhausted: false,
        window_limit_groups: [
          {
            feature_group: 'general',
            window_limits: [{ window_type: 1, used_percent: 72, end_time: endMs }],
          },
        ],
      },
    },
    { nowMs }
  );
  assert.equal(q5h.windows[0].pacePct, 22);
  assert.equal(q5h.windows[0].paceText, '偏快 +22%');
}

// 3e. Test allocateWaffleCells
{
  const emptyCells = helpers.allocateWaffleCells({ user: 0, assistant: 0, thinking: 0, media: 0 }, 300000, 200);
  assert.equal(emptyCells.length, 200);
  assert.ok(emptyCells.every((c) => c === null));

  const smallCells = helpers.allocateWaffleCells({ user: 200, assistant: 1200, thinking: 300, media: 100 }, 300000, 200);
  assert.equal(smallCells.length, 200);
  assert.ok(smallCells.includes('user'));
  assert.ok(smallCells.includes('assistant'));
  assert.ok(smallCells.includes('thinking'));
  assert.ok(smallCells.includes('media'));

  const halfCells = helpers.allocateWaffleCells({ user: 50000, assistant: 100000, thinking: 0, media: 0 }, 300000, 200);
  assert.equal(halfCells.filter((c) => c === 'user').length, 33);
  assert.equal(halfCells.filter((c) => c === 'assistant').length, 67);

  // 5-part waffle grid with official system prompt tokens
  const sysCells = helpers.allocateWaffleCells(
    { system: 4084, user: 300, assistant: 10000, thinking: 15373, media: 167116 },
    300000,
    200
  );
  assert.equal(sysCells.length, 200);
  assert.ok(sysCells.includes('system'), 'System prompt tokens must allocate k-system cells');
  assert.ok(sysCells.filter((c) => c === 'media').length >= 100);
}

// 3e-2. Test v1.9.0 calibrateOfficialContext & fnv1aHex
{
  // Tool-heavy Work-mode conversation matching real Doubao context_window_usage
  const calTool = helpers.calibrateOfficialContext(
    { user: 120, assistant: 2800, thinking: 9400, code: 600 },
    { systemPrompt: 4084, messages: 25673, skills: 0, tools: 167116, totalWindowSize: 300000 },
    {}
  );
  assert.ok(calTool);
  assert.equal(calTool.totalTokens, 196873);
  assert.equal(calTool.officialWindowSize, 300000);
  assert.equal(calTool.parts.system, 4084);
  assert.equal(
    calTool.parts.system + calTool.parts.user + calTool.parts.assistant + calTool.parts.thinking + calTool.parts.media,
    196873
  );
  assert.ok(calTool.parts.media >= 167116);

  // Code-only chat (tools === 0) must still preserve media share from markdown code blocks & exact integer sum
  const calCode = helpers.calibrateOfficialContext(
    { user: 500, assistant: 1500, thinking: 0, code: 1000 },
    { systemPrompt: 2000, messages: 6000, skills: 500, tools: 0, totalWindowSize: 128000 },
    { user: 120, assistant: 0, thinking: 0, media: 85 }
  );
  assert.equal(calCode.parts.system, 2500);
  assert.equal(calCode.parts.media, 2000 + 85);
  assert.equal(calCode.totalTokens, 2500 + 6000 + 120 + 85);
  assert.equal(
    calCode.parts.system + calCode.parts.user + calCode.parts.assistant + calCode.parts.thinking + calCode.parts.media,
    calCode.totalTokens
  );

  // Zero-usage officialCtx must return null so store fallback handles it cleanly
  assert.equal(
    helpers.calibrateOfficialContext({ user: 10 }, { systemPrompt: 0, messages: 0, skills: 0, tools: 0 }),
    null
  );

  // Deterministic 8-char FNV-1a hex hash
  assert.equal(helpers.fnv1aHex('conv_12345').length, 8);
  assert.equal(helpers.fnv1aHex('conv_12345'), helpers.fnv1aHex('conv_12345'));
  assert.notEqual(helpers.fnv1aHex('conv_12345'), helpers.fnv1aHex('conv_12346'));
}

// 3e-3. Test v2.0.0 detectContextCompactions & repairLedgerAnomalies
{
  const comps = helpers.detectContextCompactions([
    { idx: 1, tokens: 119109 },
    { idx: 3, tokens: 206135 },
    { idx: 5, tokens: 60467 },
    { idx: 7, tokens: 110626 },
  ]);
  assert.equal(comps.length, 1);
  assert.equal(comps[0].seriesIdx, 2);
  assert.equal(comps[0].beforeTokens, 206135);
  assert.equal(comps[0].afterTokens, 60467);
  assert.equal(comps[0].savedTokens, 206135 - 60467);

  // Simulate corrupted v1.9 ledger with 161 phantom async-poll turns, 118.55s TTFT, and sticky 180 peakTps
  const baseTs = Date.UTC(2026, 11, 9, 14, 0, 0);
  const corrupted = {
    daily: {
      '2026-12-09': {
        turns: 161,
        tokens: 34831,
        chars: 61065,
        tpsSum: 2998,
        tpsCount: 37,
        peakTps: 180,
        ttftSum: 1577,
        ttftCount: 139,
        hourly: { '16': 5303, '22': 1699 },
        hourlyTurns: { '16': 32, '22': 13 },
        models: {
          'DeepSeek V4.1 Flash': { turns: 142, tokens: 28834, chars: 50641, tpsSum: 2485, tpsCount: 28, ttftSum: 1524, ttftCount: 127 },
        },
      },
    },
    recent: [
      { ts: baseTs + 11000, model: 'DeepSeek V4.1 Flash', tokens: 239, chars: 416, tps: null, ttft: 118.55 },
      { ts: baseTs + 7000, model: 'DeepSeek V4.1 Flash', tokens: 240, chars: 416, tps: null, ttft: 0.3 },
      { ts: baseTs + 1000, model: 'DeepSeek V4.1 Flash', tokens: 238, chars: 413, tps: 49.4, ttft: 0.29 },
      { ts: baseTs - 90000, model: 'DeepSeek V4.1 Flash', tokens: 918, chars: 1575, tps: 62.5, ttft: 0.75 },
    ],
    totalTurns: 161,
    totalTokens: 34831,
    peakTps: 180,
  };
  const storeGt = {
    '2026-12-09': {
      turns: 36,
      tokens: 38262,
      chars: 37043,
      quotaCost: 0,
      ttftSum: 86.4,
      ttftCount: 36,
      hourly: { '16': 6082, '22': 688 },
      hourlyTurns: { '16': 7, '22': 1 },
      models: {
        'DeepSeek V4.1 Flash': { turns: 31, tokens: 32765, chars: 31273, quotaCost: 0, ttftSum: 69.5, ttftCount: 29 },
        '豆包默认模型': { turns: 5, tokens: 5497, chars: 5770, quotaCost: 0, ttftSum: 16.9, ttftCount: 5 },
      },
    },
  };
  const repaired = helpers.repairLedgerAnomalies(corrupted, storeGt);
  assert.equal(repaired.repairRev, 4);
  assert.equal(repaired.totalTurns, 36);
  assert.equal(repaired.daily['2026-12-09'].turns, 36);
  assert.equal(repaired.recent.length, 2, '3 rapid phantom entries within 10s must collapse into 1');
  assert.ok(repaired.recent.every((r) => r.ttft == null || r.ttft <= 30), '118.55s TTFT outlier must be scrubbed');
  assert.equal(repaired.peakTps, 62.5, 'Sticky 180 clamp peak must be replaced by real peak 62.5');
  assert.ok(repaired.ttftSum / repaired.ttftCount < 5, 'Corrupted 11.35s avg TTFT must heal to real ~2.4s');
}

// 3f. Test computeHeadroomTurns
{
  assert.equal(helpers.computeHeadroomTurns([{ tokens: 500 }], 299500), null);
  const hr = helpers.computeHeadroomTurns(
    [{ tokens: 500 }, { tokens: 1500 }, { tokens: 3000 }, { tokens: 4000 }],
    10000
  );
  assert.equal(hr, 10);
}

// 3g. Test v1.7.0 model resolution, unknown ID preservation, API reference cost, monotone wave spline & donut geometry
{
  assert.equal(helpers.resolveDoubaoModelName('person-deepseek-v4-1-flash-261017'), 'DeepSeek V4.1 Flash');
  assert.equal(helpers.resolveDoubaoModelName('person-kimi-k3-1-pro-261111'), 'Kimi K3.1 Pro');
  assert.equal(helpers.resolveDoubaoModelName('person-mimo-v2-6-flash'), 'MiMo V2.6 Flash');
  assert.equal(helpers.resolveDoubaoModelName('person-qwen4-max'), 'Qwen 4 Max');
  assert.equal(helpers.resolveDoubaoModelName('3'), '豆包 · 专家');
  assert.equal(helpers.resolveDoubaoModelName('0'), '豆包 · 快速');
  assert.equal(helpers.resolveDoubaoModelName('seed-lite-7b'), '豆包 2.1 Lite');
  assert.equal(
    helpers.resolveDoubaoModelName('3', [{ key: '3', name: '专家' }]),
    '豆包 · 专家'
  );
  assert.equal(
    helpers.resolveDoubaoModelName('3', [{ key: '3', name: '目录自定义名' }]),
    '目录自定义名'
  );
  assert.equal(helpers.resolveDoubaoModelName('999'), '未知模型 (999)');
  assert.equal(helpers.resolveDoubaoModelName(''), '豆包默认模型');

  const dsCost = helpers.estimateApiReferenceCny('DeepSeek V4.1 Flash', 1000000);
  assert.equal(dsCost.ratePer1M, 2.5);
  assert.equal(dsCost.cny, 2.5);
  const qwenCost = helpers.estimateApiReferenceCny('Qwen 4 Max', 500000);
  assert.equal(qwenCost.ratePer1M, 12.0);
  assert.equal(qwenCost.cny, 6.0);
  assert.equal(helpers.estimateApiReferenceCny('DeepSeek V4.1 Flash', 0).cny, 0);
  assert.equal(helpers.formatCny(0), '¥0.00');
  assert.equal(helpers.formatCny(0.002), '¥<0.01');
  assert.equal(helpers.formatCny(1.234), '¥1.23');

  // Monotone cubic Hermite clamping check: zero baseline followed by sharp spike must NEVER dip below baselineY
  const wave = helpers.buildSmoothWavePaths([0, 0, 0, 12000], 640, 156, { l: 38, r: 14, t: 16, b: 22 });
  assert.ok(wave.linePath.startsWith('M') && wave.linePath.includes('C'));
  assert.ok(wave.areaPath.endsWith('Z'));
  const yCoords = Array.from(wave.linePath.matchAll(/,(-?\d+(?:\.\d+)?)/g)).map((m) => Number(m[1]));
  assert.ok(yCoords.length >= 4);
  for (const y of yCoords) {
    assert.ok(y <= wave.baselineY + 0.01, `Bezier control/point Y=${y} overshot baselineY=${wave.baselineY}`);
    assert.ok(y >= 16 - 0.01, `Bezier control/point Y=${y} overshot top pad=16`);
  }

  // Donut segments sum to 100% and return valid stroke-dasharray / stroke-dashoffset
  const donut = helpers.computeDonutSegments(
    [
      { name: 'DeepSeek V4.1 Flash', value: 6200, color: '#818cf8' },
      { name: 'Qwen 4 Max', value: 2800, color: '#38bdf8' },
      { name: '豆包 专家', value: 1000, color: '#34d399' },
    ],
    42
  );
  assert.equal(donut.total, 10000);
  assert.equal(donut.segments.length, 3);
  assert.equal(
    donut.segments.reduce((s, seg) => s + seg.pct, 0),
    100
  );
  assert.ok(donut.segments[0].dashArray.includes(' '));
  assert.equal(donut.segments[0].dashOffset, 0);
}

// 3h. Test Markdown and HTML export (v1.8.0 & optional thinking/tool details)
const sampleTurns = [
  { role: 'user', text: '请介绍一下你自己', chars: 8, tokens: 6 },
  {
    role: 'assistant',
    text: '你好！我是豆包。\n\n我可以帮你写代码、查资料和总结文档。',
    thinkingText: '先用一句问候开场，再概述三项核心能力。',
    toolCount: 12,
    chars: 29,
    tokens: 20,
  },
];

const md = helpers.buildMarkdownExport(sampleTurns, {
  title: '测试对话',
  modelName: 'DeepSeek V4.1 Flash · 最高 · 300K',
  userLabel: '我',
  assistantLabel: '豆包',
  totalTokens: 26,
  totalChars: 37,
  brandHeader: true,
  includeThinking: false,
});
assert.ok(md.includes('# 测试对话'));
assert.ok(md.includes('DeepSeek V4.1 Flash · 最高 · 300K'));
assert.ok(md.includes('Doubao Context Viewer v2.2.0'));
assert.ok(!md.includes('<details>'), 'Thinking/tool block must be omitted when includeThinking is false');

const mdWithThinking = helpers.buildMarkdownExport(sampleTurns, {
  title: '测试对话',
  modelName: 'DeepSeek V4.1 Flash · 最高 · 300K',
  userLabel: '我',
  assistantLabel: '豆包',
  totalTokens: 26,
  totalChars: 37,
  brandHeader: true,
  includeThinking: true,
});
assert.ok(mdWithThinking.includes('<details><summary>深度思考与工具执行 (12 步工具/文件上下文)</summary>'));
assert.ok(mdWithThinking.includes('先用一句问候开场，再概述三项核心能力。'));

const html = helpers.buildHtmlExport(sampleTurns, {
  title: '测试<XSS>对话',
  modelName: 'DeepSeek V4.1 Flash',
  userLabel: '我',
  assistantLabel: '豆包',
  fontPt: 12,
  totalTokens: 26,
  includeThinking: false,
});
assert.ok(html.includes('测试&lt;XSS&gt;对话'));
assert.ok(html.includes('Generated by Doubao Context Viewer v2.2.0'));
assert.ok(!html.includes('class="think-box"'), 'HTML thinking box must be omitted when includeThinking is false');

const htmlWithThinking = helpers.buildHtmlExport(
  [
    {
      role: 'assistant',
      text: '已分析完成。',
      thinkingText: '排查<script>边界',
      toolCount: 12,
      chars: 6,
      tokens: 4,
    },
  ],
  {
    title: '工具对话',
    includeThinking: true,
    totalTokens: 4,
  }
);
assert.ok(htmlWithThinking.includes('class="think-box"'));
assert.ok(htmlWithThinking.includes('(12 步工具/文件上下文)'));
assert.ok(htmlWithThinking.includes('排查&lt;script&gt;边界'), 'Thinking HTML must escape angle brackets');

// 3i. Test v2.1.0 resolveFloatingCapsuleCoords, expiry daily quota allowance/pace, scoped export & JSON export
{
  // Horizontal left-shift when to-bottom-button overlaps on wide split-pane composer
  const posLeft = helpers.resolveFloatingCapsuleCoords(
    { left: 296, right: 802, top: 663, width: 506, height: 100 },
    305,
    29,
    1536,
    { left: 750, right: 790, top: 620, bottom: 656, width: 40, height: 36 }
  );
  assert.equal(posLeft.left, 750 - 305 - 8);
  assert.equal(posLeft.top, 663 - 29 - 8, 'Must stay docked at y=626 instead of jumping upward');

  // Non-overlapping to-bottom-button leaves capsule cleanly right-aligned at y=626
  const posNoOverlap = helpers.resolveFloatingCapsuleCoords(
    { left: 200, right: 800, top: 663, width: 600, height: 100 },
    260,
    29,
    1536,
    { left: 450, right: 490, top: 620, bottom: 656, width: 40, height: 36 }
  );
  assert.equal(posNoOverlap.left, 540);
  assert.equal(posNoOverlap.top, 626);

  // Vertical fallback only when composer is too narrow for horizontal dodge
  const posNarrow = helpers.resolveFloatingCapsuleCoords(
    { left: 20, right: 380, top: 480, width: 360, height: 80 },
    260,
    29,
    400,
    { left: 180, right: 216, top: 438, bottom: 474, width: 36, height: 36 }
  );
  assert.equal(posNarrow.top, 438 - 29 - 6);

  // Expiry-pool dailyAllowance & generalized start_time..end_time pace
  const nowMs = Date.UTC(2026, 11, 10, 0, 0, 0);
  const qv = helpers.computeQuotaView(
    {
      incentive_quota_section: {
        usage_exhausted: false,
        window_limit_groups: [
          {
            feature_group: 'general',
            feature_group_name: '活动赠送额度',
            window_limits: [
              {
                window_type: 3,
                used_percent: 54,
                used_amount: '5400',
                total_amount: '10000',
                start_time: nowMs - 5 * 86400000,
                end_time: nowMs + 5 * 86400000,
              },
            ],
          },
        ],
      },
    },
    { nowMs }
  );
  assert.equal(qv.windows.length, 1);
  assert.equal(qv.windows[0].dailyAllowance, 920);
  assert.equal(qv.windows[0].dailyAllowanceText, '日均可用 920/天');
  assert.equal(qv.windows[0].pacePct, 4);
  assert.equal(qv.windows[0].paceText, '偏快 +4%');

  // filterTurnsForExport ('all', 'assistant', 'code') & buildJsonConversationExport privacy/schema
  const richTurns = [
    {
      role: 'user',
      domId: 'secret_msg_id_001',
      text: '帮我写一个快速排序和一个防抖函数',
      chars: 16,
      tokens: 12,
    },
    {
      role: 'assistant',
      domId: 'secret_msg_id_002',
      text: '好的，代码如下：\n```js\nfunction quickSort(a) { return a; }\n```\n以及防抖：\n```ts\nconst debounce = (fn: Function) => fn;\n```',
      thinkingText: '给出简洁示例。',
      toolCount: 2,
      officialModel: 'DeepSeek V4.1 Flash',
      officialQuota: { free: false, cost: 1.5, label: '-1.5 额度' },
    },
  ];
  const allExp = helpers.filterTurnsForExport(richTurns, 'all');
  assert.equal(allExp.turns.length, 2);
  assert.equal(allExp.codeBlockCount, 2);

  const assistExp = helpers.filterTurnsForExport(richTurns, 'assistant');
  assert.equal(assistExp.turns.length, 1);
  assert.equal(assistExp.turns[0].role, 'assistant');

  const codeExp = helpers.filterTurnsForExport(richTurns, 'code');
  assert.equal(codeExp.turns.length, 1);
  assert.equal(codeExp.codeBlockCount, 2);
  assert.ok(codeExp.turns[0].text.includes('function quickSort'));
  assert.ok(codeExp.turns[0].text.includes('const debounce'));
  assert.ok(!codeExp.turns[0].text.includes('好的，代码如下'));

  const jsonText = helpers.buildJsonConversationExport(assistExp.turns, {
    title: '算法归档',
    modelName: 'DeepSeek V4.1 Flash',
    scope: 'assistant',
    includeThinking: true,
  });
  assert.ok(!jsonText.includes('secret_msg_id'), 'JSON export must never leak domId or internal message IDs');
  const parsedJson = JSON.parse(jsonText);
  assert.equal(parsedJson.schema, 'doubao-context-viewer.conversation.v1');
  assert.equal(parsedJson.generator, 'Doubao Context Viewer v2.2.0');
  assert.equal(parsedJson.scope, 'assistant');
  assert.equal(parsedJson.messageCount, 1);
  assert.equal(parsedJson.messages[0].thinkingText, '给出简洁示例。');
  assert.equal(parsedJson.messages[0].model, 'DeepSeek V4.1 Flash');
  assert.equal(parsedJson.messages[0].quota, '-1.5 额度');
  assert.equal(parsedJson.messages[0].toolCount, 2);
}

// 3j. Test v2.2.0 resolveTopbarCapsuleCoords & repairRev 4 peakTps backfill + legacy 180 scrub + sub-turn collapse
{
  // Auto-dock 10px left of Doubao's "更多" button (x=1392) and detect title overlap (leftTitleRight=1108)
  const autoFull = helpers.resolveTopbarCapsuleCoords(1536, 779, 352, 29, null, 1392, 1108);
  assert.equal(autoFull.left + 352, 1382, 'Must leave 10px gap left of header action buttons');
  assert.equal(autoFull.needsCompact, true, '352px capsule reaches x=1030 < 1108+10 so compact tier must trigger');

  const autoCompact = helpers.resolveTopbarCapsuleCoords(1536, 779, 240, 29, null, 1392, 1108);
  assert.equal(autoCompact.left, 1142);
  assert.equal(autoCompact.needsCompact, false, '240px compact capsule fits cleanly in 1118..1382 slot');

  // Persisted rightOffset drag position clamps cleanly inside viewport
  const saved = helpers.resolveTopbarCapsuleCoords(1536, 779, 260, 29, { rightOffset: 180, top: 24 }, 1392, 1108);
  assert.equal(saved.isCustom, true);
  assert.equal(saved.left, 1536 - 180 - 260);
  assert.equal(saved.top, 24);

  // Narrow window (<520px) ignores desktop savedPos and auto-docks safely inside viewport
  const narrow = helpers.resolveTopbarCapsuleCoords(400, 600, 230, 29, { rightOffset: 900, top: 24 }, 360, null);
  assert.equal(narrow.isCustom, false);
  assert.ok(narrow.left >= 10 && narrow.left + 230 <= 390);

  // repairRev 4 heals missed in-place peakTps (120.8), scrubs legacy 180 on 902-tok row, and collapses <=30 tok sub-turns
  const t0 = new Date(2026, 11, 11, 10, 58, 0).getTime();
  const t1 = new Date(2026, 11, 11, 11, 19, 0).getTime();
  const t2 = new Date(2026, 11, 11, 11, 27, 0).getTime();
  const t3 = new Date(2026, 11, 11, 11, 29, 0).getTime();
  const tOld = new Date(2026, 11, 9, 18, 2, 0).getTime();
  const rev3Ledger = {
    repairRev: 3,
    daily: {
      '2026-12-09': {
        turns: 37,
        tokens: 40096,
        chars: 41709,
        tpsSum: 793.6,
        tpsCount: 11,
        peakTps: 106,
        ttftSum: 184,
        ttftCount: 34,
        models: { 'DeepSeek V4.1 Flash': { turns: 33, tokens: 35149, chars: 35903, tpsSum: 793.6, tpsCount: 11, ttftSum: 119, ttftCount: 31 } },
      },
      '2026-12-11': {
        turns: 4,
        tokens: 1666,
        chars: 3241,
        tpsSum: 53.6,
        tpsCount: 1,
        peakTps: 53.6,
        ttftSum: 18.5,
        ttftCount: 4,
        models: { 'DeepSeek V4.1 Flash': { turns: 4, tokens: 1666, chars: 3241, tpsSum: 53.6, tpsCount: 1, ttftSum: 18.5, ttftCount: 4 } },
      },
    },
    recent: [
      { ts: t3, h: 'sub2', model: 'DeepSeek V4.1 Flash', tokens: 7, chars: 17, tps: null, ttft: 0.92 },
      { ts: t2, h: 'sub1', model: 'DeepSeek V4.1 Flash', tokens: 23, chars: 41, tps: 10.3, ttft: 16.39 },
      { ts: t1, h: 'm2', model: 'DeepSeek V4.1 Flash', tokens: 606, chars: 1033, tps: 53.6, ttft: 0.33 },
      { ts: t0, h: 'm1', model: 'DeepSeek V4.1 Flash', tokens: 1030, chars: 2150, tps: 120.8, ttft: 0.85 },
      { ts: tOld, model: 'DeepSeek V4.1 Flash', tokens: 902, chars: 1500, tps: 180, ttft: 1.07 },
    ],
  };
  const healed4 = helpers.repairLedgerAnomalies(rev3Ledger, {
    '2026-12-09': { turns: 10, tokens: 6437, chars: 7000 },
    '2026-12-11': { turns: 2 },
  });
  assert.equal(healed4.repairRev, 4);
  assert.equal(healed4.daily['2026-12-09'].turns, 37, 'Already-healed prevRev>=3 historical day must NEVER be truncated by partial RAM store');
  assert.equal(healed4.daily['2026-12-09'].tokens, 40096);
  assert.equal(healed4.peakTps, 120.8, 'Global peakTps must heal from 106 to real 120.8');
  assert.equal(healed4.daily['2026-12-11'].peakTps, 120.8, 'Day peakTps must heal from 53.6 to 120.8');
  assert.equal(healed4.daily['2026-12-11'].tpsCount, 3, 'Day tpsCount must backfill all 3 valid speed turns');
  assert.equal(healed4.daily['2026-12-11'].turns, 3, 'Collapsed 7-tok + 23-tok sub-turn pair must reduce turns 4 -> 3');
  const oldRow = healed4.recent.find((r) => r.tokens === 902);
  assert.equal(oldRow?.tps, null, 'Legacy 180 clamp outlier on 902-tok row must be scrubbed');
}

console.log('ALL SELF TESTS PASSED (v2.2.0 manifest/package, semver, fnv1aHex, icons, tokenizer, cleanMessageText, Magpie quota/pace/dailyAllowance/waffle-5part/headroom, capsule/topbar dodge, official context calibration, compaction detection, repairRev 4 healing, Bento analytics/wave/donut/cost/unknown-id, scoped Markdown/HTML/JSON export + thinking/tool details)');
