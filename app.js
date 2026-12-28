'use strict';

const el = id => document.getElementById(id);
const LANG_KEY = 'sa-hijri-date.language';
const STATE_KEY = 'sa-hijri-date.state';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let undoHandler = null;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

let state = loadState();

function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return base;
    return {
      activeTab: ['inputs', 'report'].includes(saved.activeTab) ? saved.activeTab : 'converter',
      selectedDay: Number.isInteger(saved.selectedDay) ? saved.selectedDay : base.selectedDay,
      startIso: typeof saved.startIso === 'string' && parseIsoDateToUtcDay(saved.startIso) !== null ? saved.startIso : base.startIso,
      endIso: typeof saved.endIso === 'string' && parseIsoDateToUtcDay(saved.endIso) !== null ? saved.endIso : base.endIso,
      monthlyWageStr: typeof saved.monthlyWageStr === 'string' ? saved.monthlyWageStr : base.monthlyWageStr,
      reason: saved.reason === 'resignation' ? 'resignation' : 'termination',
      hijriYearDays: [354.37, 354, 355].includes(Number(saved.hijriYearDays)) ? Number(saved.hijriYearDays) : HIJRI_AVG_DAYS,
      gregYearDays: [365.25, 365].includes(Number(saved.gregYearDays)) ? Number(saved.gregYearDays) : GREG_AVG_DAYS,
      inclusiveEnd: Boolean(saved.inclusiveEnd)
    };
  } catch {
    return base;
  }
}

function saveState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {}
}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function t(key, vars) {
  const code = currentLang();
  const dict = messages[code] || messages.en;
  let str = dict[key] ?? messages.en[key] ?? '';
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

function hideToast() {
  clearTimeout(toastTimer);
  undoHandler = null;
  if (toastUndo) toastUndo.hidden = true;
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, onUndo = null, durationMs = 2400) {
  if (!toast) return;
  clearTimeout(toastTimer);
  if (toastText) toastText.textContent = String(message ?? '');
  undoHandler = typeof onUndo === 'function' ? onUndo : null;
  if (toastUndo) toastUndo.hidden = !undoHandler;
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, onUndo ? 4500 : durationMs);
}

if (toastUndo) {
  toastUndo.onclick = () => {
    const fn = undoHandler;
    hideToast();
    if (fn) fn();
  };
}

async function copyText(text, okKey, failKey = 'shareFailed') {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t(okKey));
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? t(okKey) : t(failKey));
    return ok;
  } catch {
    showToast(t(failKey));
    return false;
  }
}

// Initialize language selector inside Help dialog (R127)
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const code of APP_LANGS) {
  if (messages[code]) language.add(new Option(messages[code].name, code));
}

function populateHijriSelectors(hy, hm, hd) {
  const lang = currentLang();
  const monthNames = lang === 'ar' ? HIJRI_MONTHS_AR : HIJRI_MONTHS_EN;

  const monthSel = el('hijriMonth');
  monthSel.replaceChildren();
  for (let m = 1; m <= 12; m++) {
    const opt = new Option(`${m} · ${monthNames[m - 1]}`, String(m));
    monthSel.add(opt);
  }
  monthSel.value = String(hm);

  const len = hijriMonthLength(hy, hm);
  const daySel = el('hijriDay');
  daySel.replaceChildren();
  for (let d = 1; d <= len; d++) {
    daySel.add(new Option(String(d), String(d)));
  }
  daySel.value = String(Math.min(hd, len));
}

function renderLawBanner() {
  const banner = el('lawReviewBanner');
  const txt = el('lawReviewText');
  if (!banner || !txt) return;
  const due = isLawReviewDue(new Date());
  banner.hidden = !due;
  if (due) {
    txt.textContent = t('lawReviewWarn', { taxYear: LAW_META.taxYear, reviewDue: LAW_META.reviewDue });
  }
}

function renderConverter() {
  const lang = currentLang();
  const g = utcDayToGregorian(state.selectedDay);
  const h = utcDayToHijri(state.selectedDay);

  const gMonths = lang === 'ar' ? GREG_MONTHS_AR : GREG_MONTHS_EN;
  const hMonths = lang === 'ar' ? HIJRI_MONTHS_AR : HIJRI_MONTHS_EN;
  const weekdays = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;

  el('gregInput').value = g.iso;
  el('gregWeekday').textContent = weekdays[g.weekday];
  el('gregFormatted').textContent = lang === 'ar'
    ? `${g.day} ${gMonths[g.month - 1]} ${g.year} م`
    : `${g.day} ${gMonths[g.month - 1]} ${g.year} CE`;

  el('hijriYear').value = String(h.year);
  populateHijriSelectors(h.year, h.month, h.day);
  el('hijriNumeric').textContent = lang === 'ar' ? `${h.iso} هـ` : `${h.iso} AH`;
  el('hijriFormatted').textContent = lang === 'ar'
    ? `${h.day} ${hMonths[h.month - 1]} ${h.year} هـ`
    : `${h.day} ${hMonths[h.month - 1]} ${h.year} AH`;
  el('hijriMonthMeta').textContent = t('monthDaysFmt', { days: h.monthLength, yrDays: h.yearLength });
  el('hijriSourceBadge').textContent = h.source === 'umalqura' ? t('sourceUmq') : t('sourceTabular');
}

function syncContractInputs() {
  el('startDate').value = state.startIso;
  el('endDate').value = state.endIso;
  el('monthlyWage').value = state.monthlyWageStr;
  el('eosbReason').value = state.reason;
  el('hijriDiv').value = String(state.hijriYearDays);
  el('gregDiv').value = String(state.gregYearDays);
  el('inclusiveEnd').checked = state.inclusiveEnd;
}

function renderContractSubNotes() {
  const lang = currentLang();
  const hMonths = lang === 'ar' ? HIJRI_MONTHS_AR : HIJRI_MONTHS_EN;
  const sDay = parseIsoDateToUtcDay(state.startIso);
  const eDay = parseIsoDateToUtcDay(state.endIso);

  if (sDay !== null) {
    const sh = utcDayToHijri(sDay);
    el('startHijriNote').textContent = `${sh.day} ${hMonths[sh.month - 1]} ${sh.year} (${sh.iso})`;
  } else {
    el('startHijriNote').textContent = '';
  }

  if (eDay !== null) {
    const eh = utcDayToHijri(eDay);
    el('endHijriNote').textContent = `${eh.day} ${hMonths[eh.month - 1]} ${eh.year} (${eh.iso})`;
  } else {
    el('endHijriNote').textContent = '';
  }
}

function renderComparison() {
  renderContractSubNotes();

  el('stmtMeta').textContent = t('stmtMeta', {
    taxYear: LAW_META.taxYear,
    hDays: state.hijriYearDays,
    gDays: state.gregYearDays
  });
  el('colHijriHead').textContent = t('colHijri', { days: state.hijriYearDays });
  el('colGregHead').textContent = t('colGreg', { days: state.gregYearDays });

  const monthlyHalalas = parseSarToHalalas(state.monthlyWageStr);
  const cmp = computeContractComparison({
    startIso: state.startIso,
    endIso: state.endIso,
    monthlyHalalas: monthlyHalalas ?? 0,
    reason: state.reason,
    hijriYearDays: state.hijriYearDays,
    gregYearDays: state.gregYearDays,
    inclusiveEnd: state.inclusiveEnd
  });

  const errEl = el('rangeError');
  const bodyEl = el('stmtBody');
  const mobileDelta = el('mobileLiveDelta');
  if (!cmp.valid) {
    errEl.textContent = t(cmp.errorKey);
    errEl.hidden = false;
    bodyEl.hidden = true;
    if (mobileDelta) mobileDelta.textContent = '—';
    return;
  }

  errEl.hidden = true;
  bodyEl.hidden = false;

  const lang = currentLang();
  const ahSuffix = lang === 'ar' ? 'هـ' : 'AH';
  const deltaText = formatHalalas(cmp.eosbDiffHalalas, true);
  el('outDays').textContent = t('daysUnit', { days: cmp.elapsedDays.toLocaleString('en-US') });
  el('outYearGap').textContent = t('yearGapNote', { gap: cmp.yearGap.toFixed(3) });
  el('outEosbDelta').textContent = deltaText;
  if (mobileDelta) mobileDelta.textContent = t('mobileDeltaFmt', { days: cmp.elapsedDays.toLocaleString('en-US'), delta: deltaText });
  el('outSpanDates').textContent = `${cmp.startHijri.iso} → ${cmp.endHijri.iso} ${ahSuffix}`;

  const cliffEl = el('cliffNotice');
  if (cmp.hasCliff) {
    cliffEl.textContent = t('cliffAlert', {
      hTier: t(cmp.hijriTier.key),
      gTier: t(cmp.gregTier.key)
    });
    cliffEl.hidden = false;
  } else {
    cliffEl.hidden = true;
  }

  el('outHijriYears').textContent = t('yearsFmt', { yrs: cmp.hijriYears.toFixed(3) });
  el('outGregYears').textContent = t('yearsFmt', { yrs: cmp.gregYears.toFixed(3) });
  el('outHijriTier').textContent = t(cmp.hijriTier.key);
  el('outGregTier').textContent = t(cmp.gregTier.key);
  el('outHijriEosb').textContent = formatHalalas(cmp.hijriEosbHalalas);
  el('outGregEosb').textContent = formatHalalas(cmp.gregEosbHalalas);
  el('outHijriDaily').textContent = formatHalalas(cmp.dailyHijriHalalas);
  el('outGregDaily').textContent = formatHalalas(cmp.dailyGregHalalas);
  el('outHijriAnnual').textContent = formatHalalas(cmp.annualHijriOnGregHalalas);
  el('outGregAnnual').textContent = formatHalalas(cmp.annualBaseHalalas);

  const msBody = el('milestoneBody');
  msBody.replaceChildren();
  for (const ms of cmp.milestones) {
    const tr = document.createElement('tr');
    const c1 = document.createElement('td');
    c1.textContent = t('msYrFmt', { n: ms.years });
    const c2 = document.createElement('td');
    c2.dir = 'ltr';
    c2.className = 'tabular';
    c2.textContent = `${ms.hijriAsGregIso} (${ms.hijriTargetIso})`;
    const c3 = document.createElement('td');
    c3.dir = 'ltr';
    c3.className = 'tabular';
    c3.textContent = ms.gregTargetIso;
    const c4 = document.createElement('td');
    c4.dir = 'ltr';
    c4.className = 'num tabular';
    c4.textContent = t('msDaysEarlier', { d: ms.daysEarlier });
    tr.append(c1, c2, c3, c4);
    msBody.append(tr);
  }
}

function applyTab(tab) {
  state.activeTab = ['inputs', 'report'].includes(tab) ? tab : 'converter';
  const isConv = state.activeTab === 'converter';
  const isInputs = state.activeTab === 'inputs';
  const isReport = state.activeTab === 'report';
  el('tabConverter').setAttribute('aria-selected', String(isConv));
  el('tabInputs').setAttribute('aria-selected', String(isInputs));
  el('tabReport').setAttribute('aria-selected', String(isReport));
  el('panelConverter').classList.toggle('is-active', isConv);
  el('panelContract').classList.toggle('is-active', isInputs);
  el('panelComparison').classList.toggle('is-active', isReport);
}

function renderAll() {
  renderLawBanner();
  renderConverter();
  renderComparison();
  applyTab(state.activeTab);
}

function translate() {
  const code = currentLang();
  const dict = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = dict.auto;
  language.value = choice || 'auto';

  for (const id of ['language', 'help', 'close']) {
    el(id)?.setAttribute('aria-label', dict[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (dict[key] !== undefined) node.textContent = dict[key];
  }
  for (const node of document.querySelectorAll('[data-text-html]')) {
    const key = node.dataset.textHtml;
    if (dict[key] !== undefined) node.innerHTML = dict[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', dict.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'sa-hijri-date', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderAll();
}

// Language switching inside Help
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Help dialog & Share (R053: personal tool inside Help top)
el('help').onclick = () => dialog.showModal();
el('shareBtn').onclick = async () => {
  const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const title = t('appTitle');
  const text = t('shareSummary');
  const full = url ? `${text} ${url}` : text;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(url ? { title, text, url } : { title, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyText(full, 'shareCopied', 'shareFailed');
};

// Tabs
el('tabConverter').onclick = () => { applyTab('converter'); saveState(); };
el('tabInputs').onclick = () => { applyTab('inputs'); saveState(); };
el('tabReport').onclick = () => { applyTab('report'); saveState(); };
el('goReportBtn').onclick = () => { applyTab('report'); saveState(); };

// Converter interactions
el('todayBtn').onclick = () => {
  const now = new Date();
  state.selectedDay = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000);
  saveState();
  renderConverter();
};

el('gregInput').oninput = () => {
  const d = parseIsoDateToUtcDay(el('gregInput').value);
  if (d === null) return;
  state.selectedDay = d;
  saveState();
  renderConverter();
};

function syncFromHijriInputs() {
  const hy = Number(el('hijriYear').value);
  const hm = Number(el('hijriMonth').value);
  const maxD = hijriMonthLength(hy, hm);
  const hd = Math.min(Number(el('hijriDay').value) || 1, maxD);
  const res = hijriToUtcDay(hy, hm, hd);
  if (!res) return;
  state.selectedDay = res.day;
  saveState();
  renderConverter();
}

el('hijriYear').oninput = syncFromHijriInputs;
el('hijriMonth').onchange = syncFromHijriInputs;
el('hijriDay').onchange = syncFromHijriInputs;

for (const btnId of ['presetRamadanBtn', 'presetEidBtn', 'presetMuharramBtn', 'presetSwitchBtn']) {
  const btn = el(btnId);
  btn.onclick = () => {
    const [hy, hm, hd] = btn.dataset.hijri.split('-').map(Number);
    const res = hijriToUtcDay(hy, hm, hd);
    if (!res) return;
    state.selectedDay = res.day;
    saveState();
    renderConverter();
  };
}

el('copyDateBtn').onclick = () => {
  const g = utcDayToGregorian(state.selectedDay);
  const h = utcDayToHijri(state.selectedDay);
  const text = `${g.iso} CE / ${h.iso} AH (${el('hijriFormatted').textContent})`;
  copyText(text, 'copiedDualDate');
};

// Contract & EOSB interactions
el('startDate').oninput = () => {
  state.startIso = el('startDate').value;
  saveState();
  renderComparison();
};
el('endDate').oninput = () => {
  state.endIso = el('endDate').value;
  saveState();
  renderComparison();
};
el('monthlyWage').oninput = () => {
  state.monthlyWageStr = el('monthlyWage').value;
  saveState();
  renderComparison();
};
el('eosbReason').onchange = () => {
  state.reason = el('eosbReason').value === 'resignation' ? 'resignation' : 'termination';
  saveState();
  renderComparison();
};
el('hijriDiv').onchange = () => {
  state.hijriYearDays = Number(el('hijriDiv').value) || HIJRI_AVG_DAYS;
  saveState();
  renderComparison();
};
el('gregDiv').onchange = () => {
  state.gregYearDays = Number(el('gregDiv').value) || GREG_AVG_DAYS;
  saveState();
  renderComparison();
};
el('inclusiveEnd').onchange = () => {
  state.inclusiveEnd = el('inclusiveEnd').checked;
  saveState();
  renderComparison();
};

function applyScenario(type) {
  if (type === '5yr') {
    state.startIso = '2021-01-01';
    state.endIso = '2026-01-01';
    state.monthlyWageStr = '12000';
    state.reason = 'termination';
  } else if (type === 'cliff') {
    // 1,780 days: ~4.873 Gregorian yrs (< 5 -> 33.3%) vs ~5.023 Hijri yrs (>= 5 -> 66.7%)
    state.startIso = '2021-02-12';
    state.endIso = '2025-12-28';
    state.monthlyWageStr = '15000';
    state.reason = 'resignation';
  } else if (type === '2yr') {
    state.startIso = '2024-01-01';
    state.endIso = '2025-12-31';
    state.monthlyWageStr = '8000';
    state.reason = 'resignation';
  }
  syncContractInputs();
  saveState();
  renderComparison();
}

el('scn5YrBtn').onclick = () => applyScenario('5yr');
el('scnCliffBtn').onclick = () => applyScenario('cliff');
el('scn2YrBtn').onclick = () => applyScenario('2yr');
el('loadSampleBtn').onclick = () => applyScenario('cliff');

el('resetBtn').onclick = () => {
  const prev = { ...state };
  const fresh = defaultState();
  fresh.activeTab = state.activeTab;
  state = fresh;
  syncContractInputs();
  saveState();
  renderAll();
  showToast(t('resetDone'), () => {
    state = prev;
    syncContractInputs();
    saveState();
    renderAll();
    showToast(t('undoDone'));
  });
};

el('printBtn').onclick = () => window.print();

el('copySummaryBtn').onclick = () => {
  const monthlyHalalas = parseSarToHalalas(state.monthlyWageStr) ?? 0;
  const cmp = computeContractComparison({
    startIso: state.startIso,
    endIso: state.endIso,
    monthlyHalalas,
    reason: state.reason,
    hijriYearDays: state.hijriYearDays,
    gregYearDays: state.gregYearDays,
    inclusiveEnd: state.inclusiveEnd
  });
  if (!cmp.valid) {
    showToast(t(cmp.errorKey));
    return;
  }
  const text = [
    t('stmtTitle'),
    t('summaryHeaderFmt', {
      startG: cmp.startGreg.iso,
      startH: cmp.startHijri.iso,
      endG: cmp.endGreg.iso,
      endH: cmp.endHijri.iso,
      days: cmp.elapsedDays.toLocaleString('en-US')
    }),
    t('summaryHijriFmt', {
      hDays: cmp.hijriYearDays,
      yrs: cmp.hijriYears.toFixed(3),
      eosb: formatHalalas(cmp.hijriEosbHalalas)
    }),
    t('summaryGregFmt', {
      gDays: cmp.gregYearDays,
      yrs: cmp.gregYears.toFixed(3),
      eosb: formatHalalas(cmp.gregEosbHalalas)
    }),
    t('summaryGapFmt', { delta: formatHalalas(cmp.eosbDiffHalalas, true) }),
    t('disclaimer')
  ].join('\n');
  copyText(text, 'copiedSummary');
};

// Initial boot
syncContractInputs();
translate();
