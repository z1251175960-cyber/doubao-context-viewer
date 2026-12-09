const LOCAL_VERSION = '1.9.0';
const GITHUB_REPO_URL = 'https://github.com/z1251175960-cyber/doubao-context-viewer';
const GITHUB_API_LATEST =
  'https://api.github.com/repos/z1251175960-cyber/doubao-context-viewer/releases/latest';

function formatCompact(n) {
  const v = Number(n || 0);
  if (v >= 1000000) return `${(v / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.round(v));
}

function compareSemver(a, b) {
  const parse = (v) =>
    String(v || '0.0.0')
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((x) => (Number.isFinite(Number(x)) ? Number(x) : 0));
  const pa = parse(a);
  const pb = parse(b);
  for (let i = 0; i < Math.max(3, pa.length, pb.length); i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function queryActiveDoubaoTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab || null;
}

async function sendTabMessage(tabId, payload) {
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tabId, payload, (res) => {
      if (chrome.runtime.lastError) {
        resolve(null);
        return;
      }
      resolve(res || null);
    });
  });
}

async function initPopup() {
  const subtitle = document.getElementById('subtitle');
  const metaBar = document.getElementById('metaBar');
  const modelVal = document.getElementById('modelVal');
  const quotaRow = document.getElementById('quotaRow');
  const quotaVal = document.getElementById('quotaVal');
  const ctxVal = document.getElementById('ctxVal');
  const speedVal = document.getElementById('speedVal');
  const todayTurns = document.getElementById('todayTurns');
  const todayTokens = document.getElementById('todayTokens');
  const statusMsg = document.getElementById('statusMsg');
  const checkUpdateBtn = document.getElementById('checkUpdateBtn');
  const openGithubBtn = document.getElementById('openGithubBtn');

  openGithubBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: GITHUB_REPO_URL });
  });

  checkUpdateBtn.addEventListener('click', async () => {
    checkUpdateBtn.disabled = true;
    statusMsg.textContent = '正在连接 GitHub 检查最新版本…';
    try {
      const res = await fetch(GITHUB_API_LATEST, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rel = await res.json();
      const latest = String(rel?.tag_name || LOCAL_VERSION).replace(/^v/i, '');
      if (compareSemver(latest, LOCAL_VERSION) > 0) {
        statusMsg.textContent = `发现新版本 v${latest}，正在打开发行页…`;
        chrome.tabs.create({ url: rel?.html_url || `${GITHUB_REPO_URL}/releases/latest` });
      } else {
        statusMsg.textContent = `当前已是最新版本 (v${LOCAL_VERSION})`;
      }
    } catch (err) {
      statusMsg.textContent = `检查更新失败: ${err?.message || err}`;
    } finally {
      checkUpdateBtn.disabled = false;
    }
  });

  try {
    const stored = await chrome.storage.local.get(['dbcv_ledger_v1']);
    const ledger = stored?.dbcv_ledger_v1 || {};
    const today = ledger.daily?.[getTodayKey()] || { turns: 0, tokens: 0 };
    todayTurns.textContent = `${today.turns || 0} 轮`;
    todayTokens.textContent = formatCompact(today.tokens || 0);
  } catch {}

  const tab = await queryActiveDoubaoTab();
  const isDoubaoUrl = Boolean(tab?.url && /^https:\/\/([^/]+\.)?doubao\.com\//i.test(tab.url));
  if (!tab || !isDoubaoUrl) {
    subtitle.textContent = '当前标签页不是 doubao.com';
    statusMsg.textContent = '请打开 doubao.com 对话页，或使用桌面端 启动豆包看板.bat。';
    document.getElementById('openDashboardBtn').disabled = true;
    document.getElementById('openExportBtn').disabled = true;
    return;
  }

  const snap = await sendTabMessage(tab.id, { type: 'DBCV_GET_SNAPSHOT' });
  if (!snap) {
    subtitle.textContent = '请刷新一下当前豆包页面激活看板';
    statusMsg.textContent = '新加载扩展后刷新一次页面即可挂接。';
  } else {
    subtitle.textContent = `已连接 (${snap.turns || 0} 条消息)`;
    const budgetSuffix = snap.contextBudget ? `/${formatCompact(snap.contextBudget)}` : '';
    ctxVal.textContent = `${formatCompact(snap.contextTokens || 0)}${budgetSuffix} (${snap.contextPct || 0}%)`;
    speedVal.textContent = snap.lastSpeedText || '就绪';
    if (snap.modelLine) {
      metaBar.hidden = false;
      modelVal.textContent = snap.modelLine;
    }
    if (snap.quotaSummary) {
      metaBar.hidden = false;
      quotaRow.hidden = false;
      quotaVal.textContent = snap.quotaSummary;
    }
    if (snap.today) {
      todayTurns.textContent = `${snap.today.turns || 0} 轮`;
      todayTokens.textContent = formatCompact(snap.today.tokens || 0);
    }
  }

  document.getElementById('openDashboardBtn').addEventListener('click', async () => {
    await sendTabMessage(tab.id, { type: 'DBCV_OPEN_DASHBOARD', tab: 'session' });
    window.close();
  });
  document.getElementById('openExportBtn').addEventListener('click', async () => {
    await sendTabMessage(tab.id, { type: 'DBCV_OPEN_EXPORT' });
    window.close();
  });
}

initPopup();
