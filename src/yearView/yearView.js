import { fetchCalendarMonth } from '../api/mediaApi.js';

const WEEK_LABELS = ['日', '一', '二', '三', '四', '五', '六'];
const MONTH_ZH = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月',
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function dateKey(y, m1, d) {
  return `${y}-${pad2(m1)}-${pad2(d)}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

/**
 * Annual 12-Month Overview (年视图)
 * Natively wired to calendarDesk.jumpTo(year, month0Based, day) for instant single-step navigation.
 */
export function createYearView({ toggleBtn, getCalendarYear, onJumpToDate }) {
  const state = { open: false, year: new Date().getFullYear(), renderSeq: 0 };

  const overlay = el('div', '');
  overlay.id = 'ytm-year-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '全年日历总览');

  const header = el('div', 'ytm-year-header');
  const titleWrap = el('div', 'ytm-year-title-wrap');
  const yearTitle = el('h2', 'ytm-year-title', String(state.year));
  const sub = el('span', 'ytm-year-sub', '全年记忆总览');
  titleWrap.appendChild(yearTitle);
  titleWrap.appendChild(sub);

  const navGroup = el('div', 'ytm-nav-group');
  const prevYearBtn = el('button', 'ytm-keycap', '‹');
  prevYearBtn.type = 'button';
  prevYearBtn.setAttribute('aria-label', '上一年');
  const todayYearBtn = el('button', 'ytm-keycap', '今年');
  todayYearBtn.type = 'button';
  const nextYearBtn = el('button', 'ytm-keycap', '›');
  nextYearBtn.type = 'button';
  nextYearBtn.setAttribute('aria-label', '下一年');
  const closeBtn = el('button', 'ytm-year-close', '返回月历');
  closeBtn.type = 'button';

  navGroup.append(prevYearBtn, todayYearBtn, nextYearBtn, closeBtn);
  header.append(titleWrap, navGroup);

  const scroll = el('div', 'ytm-year-scroll');
  const grid = el('div', 'ytm-year-grid');
  scroll.appendChild(grid);

  const hint = el(
    'p',
    'ytm-year-hint',
    '点击月份标题可跳到该月；点击任意日期，可回到当天的照片、视频与留言。'
  );

  overlay.append(header, scroll, hint);
  document.body.appendChild(overlay);

  function renderLoading() {
    grid.innerHTML = '';
    grid.appendChild(el('div', 'ytm-month-loading', '正在铺开一整年的记忆…'));
  }

  function buildMonthCard(y, m1, days) {
    const card = el('section', 'ytm-month-card');

    const head = el('div', 'ytm-month-head');
    const nameBtn = el('button', 'ytm-month-name', MONTH_ZH[m1 - 1]);
    nameBtn.type = 'button';
    nameBtn.dataset.month = String(m1);
    nameBtn.title = `跳到 ${y} 年 ${m1} 月`;

    const count = Object.values(days).filter((r) => r && (r.cover || r.message)).length;
    const countLabel = el('span', 'ytm-month-count', count ? `${count} 天有记录` : '');
    head.append(nameBtn, countLabel);
    card.appendChild(head);

    const weekRow = el('div', 'ytm-week-row');
    WEEK_LABELS.forEach((w) => weekRow.appendChild(el('span', '', w)));
    card.appendChild(weekRow);

    const daysGrid = el('div', 'ytm-days-grid');
    const firstWeekday = new Date(y, m1 - 1, 1).getDay();
    const daysInMonth = new Date(y, m1, 0).getDate();

    for (let b = 0; b < firstWeekday; b++) {
      daysGrid.appendChild(el('span', 'ytm-cell ytm-cell--blank'));
    }

    const now = new Date();
    const todayKey = dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());

    for (let d = 1; d <= daysInMonth; d++) {
      const key = dateKey(y, m1, d);
      const record = days[key] || null;
      const cover = record && record.cover;
      const message = record && record.message;

      const cell = el('button', 'ytm-cell');
      cell.type = 'button';
      cell.dataset.dateKey = key;
      if (key === todayKey) cell.classList.add('is-today');
      cell.title = message ? `${key} · ${String(message).slice(0, 80)}` : key;

      if (cover && (cover.url || cover.posterUrl || cover.thumbUrl)) {
        cell.classList.add('has-media');
        const thumbSrc = cover.posterUrl || cover.thumbUrl || cover.url;
        if (cover.type === 'video') cell.classList.add('is-video');

        const img = document.createElement('img');
        img.src = thumbSrc;
        img.alt = cover.name || key;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.dataset.ext = cover.ext || '.jpg';
        cell.appendChild(img);

        if (cover.type === 'video') {
          const badge = el('span', 'ytm-video-badge', '▶');
          badge.setAttribute('aria-hidden', 'true');
          cell.appendChild(badge);
        }
      }

      if (message) cell.appendChild(el('span', 'ytm-msg-dot'));
      cell.appendChild(el('span', 'ytm-cell-num', String(d)));
      daysGrid.appendChild(cell);
    }

    card.appendChild(daysGrid);
    return card;
  }

  function renderYear() {
    const seq = ++state.renderSeq;
    renderLoading();

    const y = state.year;
    const tasks = [];
    for (let m = 1; m <= 12; m++) {
      tasks.push(fetchCalendarMonth(y, m).then((res) => (res && res.days) || {}));
    }

    Promise.all(tasks).then((monthsDays) => {
      if (seq !== state.renderSeq || !state.open) return;
      grid.innerHTML = '';
      const frag = document.createDocumentFragment();
      for (let i = 0; i < 12; i++) {
        frag.appendChild(buildMonthCard(y, i + 1, monthsDays[i]));
      }
      grid.appendChild(frag);
    });
  }

  function changeYear(y) {
    state.year = y;
    yearTitle.textContent = String(y);
    renderYear();
  }

  function setOpen(open) {
    state.open = open;
    overlay.classList.toggle('is-open', open);
    toggleBtn.classList.toggle('is-active', open);
    toggleBtn.setAttribute('aria-pressed', String(open));
    document.body.classList.toggle('ytm-year-open', open);
    const label = toggleBtn.querySelector('.ytm-toggle-label');
    if (label) label.textContent = open ? '返回月历' : '年视图';

    if (open) {
      state.year = getCalendarYear();
      yearTitle.textContent = String(state.year);
      renderYear();
    }
  }

  toggleBtn.addEventListener('click', () => setOpen(!state.open));
  closeBtn.addEventListener('click', () => setOpen(false));
  prevYearBtn.addEventListener('click', () => changeYear(state.year - 1));
  nextYearBtn.addEventListener('click', () => changeYear(state.year + 1));
  todayYearBtn.addEventListener('click', () => changeYear(new Date().getFullYear()));

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay || e.target === scroll) setOpen(false);
  });

  grid.addEventListener('click', (e) => {
    const monthBtn = e.target.closest('.ytm-month-name[data-month]');
    if (monthBtn && grid.contains(monthBtn)) {
      setOpen(false);
      onJumpToDate(state.year, parseInt(monthBtn.dataset.month, 10) - 1, null);
      return;
    }
    const cell = e.target.closest('.ytm-cell[data-date-key]');
    if (cell && grid.contains(cell)) {
      const [yStr, mStr, dStr] = cell.dataset.dateKey.split('-');
      setOpen(false);
      onJumpToDate(parseInt(yStr, 10), parseInt(mStr, 10) - 1, parseInt(dStr, 10));
    }
  });

  grid.addEventListener(
    'error',
    (e) => {
      const img = e.target;
      if (!img || img.tagName !== 'IMG' || !grid.contains(img)) return;
      const cell = img.parentElement;
      if (!cell || cell.classList.contains('is-unsupported')) return;
      cell.classList.add('is-unsupported');
      img.remove();
      const ext = (img.dataset.ext || 'PHOTO').replace(/^\./, '').toUpperCase() || 'PHOTO';
      cell.insertBefore(el('span', 'ytm-file-tag', ext), cell.firstChild);
    },
    true
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (state.open && e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    },
    true
  );

  return { setOpen, isOpen: () => state.open };
}
