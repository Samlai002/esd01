/**
 * 錦綉花園物業管理處 — 環境服務部 (ESD) 月份歸檔導覽模組
 * 使用方式：
 * 1. 日後新增月份報告時，只需在 ESD_REPORTS 陣列新增對應物件（例如 2027-01）。
 * 2. 各月 HTML 範本可透過 <body data-report-month="2026-12"> 或網址 ?month=YYYY-MM 識別目前月份。
 * 3. 支援同資料夾歸檔檔名（如 report-2026-12.html）及目前主檔 fallback，並於本機 file:// 預覽時提供安全提示。
 */
(function (global) {
  'use strict';

  const ESD_REPORTS = [
    {
      key: '2026-11',
      file: 'report-2026-11.html',
      zh: '2026年11月',
      en: 'Nov 2026'
    },
    {
      key: '2026-12',
      file: 'report-2026-12.html',
      zh: '2026年12月',
      en: 'Dec 2026'
    }
  ];

  const NAV_I18N = {
    zh: {
      archiveLabel: '月份歸檔',
      prev: '◀ 上一個月',
      next: '下一個月 ▶',
      selectAria: '選擇報告月份',
      currentBadge: '目前月份',
      missingNotice: (label, file) =>
        `尚未找到「${label}」歸檔檔案（${file}）。請先建立該月份 HTML 範本，或沿用目前頁面預覽。`
    },
    en: {
      archiveLabel: 'Archive',
      prev: '◀ Prev Month',
      next: 'Next Month ▶',
      selectAria: 'Select report month',
      currentBadge: 'Current',
      missingNotice: (label, file) =>
        `Archive file for "${label}" (${file}) was not found. Please add the monthly HTML template or stay on the current view.`
    }
  };

  function getLang() {
    const htmlLang = (document.documentElement.lang || '').toLowerCase();
    return global.__ESD_LANG__ || (htmlLang.startsWith('en') ? 'en' : 'zh');
  }

  function detectActiveKey() {
    try {
      const params = new URLSearchParams(global.location.search);
      const qMonth = params.get('month');
      if (qMonth && ESD_REPORTS.some((r) => r.key === qMonth)) {
        return qMonth;
      }
    } catch (_) {
      // 忽略網址解析例外
    }

    const bodyAttr = document.body && document.body.getAttribute('data-report-month');
    if (bodyAttr && ESD_REPORTS.some((r) => r.key === bodyAttr)) {
      return bodyAttr;
    }

    const path = (global.location.pathname || '').toLowerCase();
    const matched = ESD_REPORTS.find((r) => path.includes(r.key));
    return matched ? matched.key : '2026-12';
  }

  function showNotice(message) {
    let banner = document.getElementById('esd-nav-notice');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'esd-nav-notice';
      banner.className =
        'no-print bg-amber-100 text-amber-950 border-b border-amber-300 px-4 py-2 text-xs flex items-center justify-between gap-3';
      const host = document.getElementById('esd-month-nav-bar');
      if (host && host.parentNode) {
        host.parentNode.insertBefore(banner, host.nextSibling);
      }
    }
    banner.innerHTML = `
      <span class="font-medium">${message}</span>
      <button type="button" class="px-2 py-0.5 rounded bg-amber-900/10 hover:bg-amber-900/20 font-semibold cursor-pointer" onclick="this.parentElement.remove()">✕</button>
    `;
  }

  function navigateToReport(target, currentKey) {
    if (!target || target.key === currentKey) return;

    const lang = getLang();
    const t = NAV_I18N[lang] || NAV_I18N.zh;
    const label = lang === 'en' ? target.en : target.zh;

    const isFileProtocol = global.location.protocol === 'file:';
    const currentFile = (global.location.pathname.split('/').pop() || '').toLowerCase();

    if (isFileProtocol) {
      try {
        const nextUrl = new URL(target.file, global.location.href);
        if (currentFile === target.file.toLowerCase()) {
          return;
        }
        global.location.href = nextUrl.toString();
        return;
      } catch (_) {
        showNotice(t.missingNotice(label, target.file));
        return;
      }
    }

    fetch(target.file, { method: 'HEAD' })
      .then((res) => {
        if (res.ok) {
          global.location.href = target.file;
        } else {
          const url = new URL(global.location.href);
          url.searchParams.set('month', target.key);
          showNotice(t.missingNotice(label, target.file));
          global.history.replaceState({}, '', url.toString());
        }
      })
      .catch(() => {
        showNotice(t.missingNotice(label, target.file));
      });
  }

  function renderMonthNav(containerId) {
    const container = document.getElementById(containerId || 'esd-month-nav-bar');
    if (!container) return;

    const lang = getLang();
    const t = NAV_I18N[lang] || NAV_I18N.zh;
    const activeKey = detectActiveKey();
    const activeIndex = Math.max(
      0,
      ESD_REPORTS.findIndex((r) => r.key === activeKey)
    );
    const prevReport = activeIndex > 0 ? ESD_REPORTS[activeIndex - 1] : null;
    const nextReport =
      activeIndex < ESD_REPORTS.length - 1 ? ESD_REPORTS[activeIndex + 1] : null;

    container.className =
      'no-print bg-[#211c17] text-[#f5efe4] border-b border-[#463c32]';

    container.innerHTML = `
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#e6d7be]">
          <span class="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
          <span>${t.archiveLabel}</span>
          <span class="px-2 py-0.5 rounded-full text-[11px] bg-amber-500/20 text-amber-200 border border-amber-400/30">
            ${t.currentBadge}: ${lang === 'en' ? ESD_REPORTS[activeIndex].en : ESD_REPORTS[activeIndex].zh}
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            id="esd-prev-month-btn"
            type="button"
            ${prevReport ? '' : 'disabled'}
            class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              prevReport
                ? 'bg-[#352d25] text-[#fff8eb] border-[#5b4e40] hover:bg-amber-700 hover:border-amber-600 cursor-pointer'
                : 'bg-[#2a241e] text-[#7c7062] border-[#3a322a] cursor-not-allowed'
            }"
          >
            ${t.prev}
          </button>

          <select
            id="esd-month-select"
            aria-label="${t.selectAria}"
            class="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#fdfaf3] text-[#2c2620] border border-[#d8cbb5] focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
          >
            ${ESD_REPORTS.map(
              (r) =>
                `<option value="${r.key}" ${r.key === ESD_REPORTS[activeIndex].key ? 'selected' : ''}>${
                  lang === 'en' ? `${r.en} (${r.key})` : `${r.zh} (${r.key})`
                }</option>`
            ).join('')}
          </select>

          <button
            id="esd-next-month-btn"
            type="button"
            ${nextReport ? '' : 'disabled'}
            class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
              nextReport
                ? 'bg-[#352d25] text-[#fff8eb] border-[#5b4e40] hover:bg-amber-700 hover:border-amber-600 cursor-pointer'
                : 'bg-[#2a241e] text-[#7c7062] border-[#3a322a] cursor-not-allowed'
            }"
          >
            ${t.next}
          </button>
        </div>
      </div>
    `;

    const prevBtn = document.getElementById('esd-prev-month-btn');
    const nextBtn = document.getElementById('esd-next-month-btn');
    const selectEl = document.getElementById('esd-month-select');

    if (prevBtn && prevReport) {
      prevBtn.addEventListener('click', () => navigateToReport(prevReport, activeKey));
    }
    if (nextBtn && nextReport) {
      nextBtn.addEventListener('click', () => navigateToReport(nextReport, activeKey));
    }
    if (selectEl) {
      selectEl.addEventListener('change', (e) => {
        const chosen = ESD_REPORTS.find((r) => r.key === e.target.value);
        navigateToReport(chosen, activeKey);
      });
    }
  }

  global.ESDNav = {
    reports: ESD_REPORTS,
    render: renderMonthNav,
    setLanguage: function (lang) {
      global.__ESD_LANG__ = lang === 'en' ? 'en' : 'zh';
      renderMonthNav('esd-month-nav-bar');
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => renderMonthNav('esd-month-nav-bar'));
  } else {
    renderMonthNav('esd-month-nav-bar');
  }
})(window);