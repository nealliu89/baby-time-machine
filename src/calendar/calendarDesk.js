import gsap from 'gsap';
import { getEngineForDay } from '../data/engines.js';
import { fetchCalendarMonth } from '../api/mediaApi.js';

const MONTH_NAMES = [
  { en: 'JANUARY', short: 'JAN', zh: '一月' },
  { en: 'FEBRUARY', short: 'FEB', zh: '二月' },
  { en: 'MARCH', short: 'MAR', zh: '三月' },
  { en: 'APRIL', short: 'APR', zh: '四月' },
  { en: 'MAY', short: 'MAY', zh: '五月' },
  { en: 'JUNE', short: 'JUN', zh: '六月' },
  { en: 'JULY', short: 'JUL', zh: '七月' },
  { en: 'AUGUST', short: 'AUG', zh: '八月' },
  { en: 'SEPTEMBER', short: 'SEP', zh: '九月' },
  { en: 'OCTOBER', short: 'OCT', zh: '十月' },
  { en: 'NOVEMBER', short: 'NOV', zh: '十一月' },
  { en: 'DECEMBER', short: 'DEC', zh: '十二月' },
];

function escapeAttr(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

/**
 * Interactive 3D Tabletop Calendar Desk Controller
 * - Idle state: Scaled-down sculptural 3D tabletop calendar WITH tabletop tilt angle (on desktop pointer devices)
 * - Hover / Engaged / Touch device state: Smoothly glides forward, scales to 1.0, and flattens to ZERO tilt (0° / 0°)
 * - Idempotent thumbnail rendering (uses fast server posterUrl/thumbUrl first with graceful fallback)
 * - Supports instant direct jumpTo(year, month0Based, dayNumber) for Year View navigation
 */
export function createCalendarDesk({
  hoverZoneEl,
  chassisEl,
  castShadowEl,
  gridEl,
  yearLabelEl,
  monthLabelEl,
  prevBtn,
  nextBtn,
  todayBtn,
  onSelectDate,
  onHoverDate,
  onEngageChange,
}) {
  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();
  let selectedDay = null;
  let isHovered = false;
  let isDrawerOpen = false;
  let currentlyEngaged = false;

  let monthDaysMap = {};
  let loadToken = 0;

  const isTouchOnly = () => window.matchMedia('(hover: none), (max-width: 900px)').matches;
  const IDLE_POSE = { scale: 0.74, rotateX: 16, rotateY: -7, y: 12, z: -85 };
  const FLAT_ZOOM_POSE = { scale: 1.0, rotateX: 0, rotateY: 0, y: 0, z: 0 };

  function applyDeskEngagement(engaged, instant = false) {
    const forceFlat = isTouchOnly();
    const targetEngaged = forceFlat ? true : engaged;
    if (!instant && targetEngaged === currentlyEngaged) return;
    currentlyEngaged = targetEngaged;

    const pose = targetEngaged ? FLAT_ZOOM_POSE : IDLE_POSE;

    if (instant) {
      gsap.set(chassisEl, pose);
      if (castShadowEl) gsap.set(castShadowEl, { scale: targetEngaged ? 1.02 : 0.76, opacity: targetEngaged ? 0.85 : 0.65, y: targetEngaged ? 4 : 0 });
    } else {
      gsap.to(chassisEl, {
        ...pose,
        duration: 0.72,
        ease: 'power3.out',
        overwrite: 'auto',
      });
      if (castShadowEl) {
        gsap.to(castShadowEl, {
          scale: targetEngaged ? 1.02 : 0.76,
          opacity: targetEngaged ? 0.85 : 0.65,
          y: targetEngaged ? 4 : 0,
          duration: 0.72,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    }

    if (typeof onEngageChange === 'function') {
      onEngageChange(targetEngaged);
    }
  }

  applyDeskEngagement(isTouchOnly(), true);

  window.addEventListener('resize', () => {
    if (isTouchOnly() && !currentlyEngaged) {
      applyDeskEngagement(true, true);
    }
  });

  hoverZoneEl.addEventListener('pointerenter', () => {
    isHovered = true;
    applyDeskEngagement(true);
  });

  hoverZoneEl.addEventListener('pointerleave', () => {
    isHovered = false;
    if (!isDrawerOpen) {
      applyDeskEngagement(false);
    }
  });

  function getDateKey(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  /**
   * Idempotent fast thumbnail renderer (avoids reloading/flickering & prefers lightweight thumbs).
   */
  function renderCoverIntoSlot(slotEl, dayRecord) {
    if (!slotEl) return;
    const cover = dayRecord?.cover;
    if (!cover) {
      if (slotEl.dataset.coverKey) {
        slotEl.innerHTML = '';
        slotEl.dataset.coverKey = '';
      }
      return;
    }

    const thumb = cover.posterUrl || cover.thumbUrl || (cover.type === 'photo' ? cover.url : '');
    const key = `${cover.file}|${thumb || cover.url}|${cover.type}`;
    if (slotEl.dataset.coverKey === key) return;
    slotEl.dataset.coverKey = key;

    const alt = escapeAttr(cover.name);
    if (thumb) {
      slotEl.innerHTML =
        `<img src="${thumb}" alt="${alt}" loading="lazy" decoding="async" />` +
        (cover.type === 'video' ? `<span class="cell-video-badge" aria-hidden="true">▶</span>` : '');
      const img = slotEl.querySelector('img');
      if (img) {
        img.addEventListener(
          'error',
          () => {
            if (cover.type === 'photo' && thumb !== cover.url) {
              slotEl.dataset.coverKey = '';
              renderCoverIntoSlot(slotEl, { ...dayRecord, cover: { ...cover, posterUrl: '', thumbUrl: '' } });
            }
          },
          { once: true }
        );
      }
    } else if (cover.type === 'video') {
      slotEl.innerHTML = `
        <video src="${cover.url}#t=0.1" muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;display:block;"></video>
        <span class="cell-video-badge" aria-hidden="true">▶</span>
      `;
    } else {
      slotEl.innerHTML = `<img src="${cover.url}" alt="${alt}" loading="lazy" decoding="async" />`;
    }
  }

  async function syncMonthFromBackend(year, month0Based) {
    const token = ++loadToken;
    const res = await fetchCalendarMonth(year, month0Based + 1);
    if (token !== loadToken) return;
    monthDaysMap = res.days || {};

    const slots = gridEl.querySelectorAll('.cell-photo-card[data-photo-slot]');
    slots.forEach((slotEl) => {
      const dateKey = slotEl.dataset.photoSlot;
      renderCoverIntoSlot(slotEl, monthDaysMap[dateKey]);
    });
  }

  function renderMonth({ animateEntrance = true } = {}) {
    const monthMeta = MONTH_NAMES[viewMonth];
    yearLabelEl.textContent = String(viewYear);
    monthLabelEl.textContent = `${monthMeta.en} · ${monthMeta.zh}`;

    const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const rows = firstDayWeekday + daysInMonth <= 35 ? 5 : 6;
    const totalCells = rows * 7;
    gridEl.dataset.rows = String(rows);

    const frag = document.createDocumentFragment();

    for (let i = 0; i < totalCells; i++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'date-cell';

      if (i < firstDayWeekday) {
        const d = daysInPrevMonth - firstDayWeekday + 1 + i;
        cell.classList.add('is-outside');
        cell.disabled = true;
        cell.innerHTML = `<div class="cell-top"><span class="date-num">${String(d).padStart(2, '0')}</span></div>`;
      } else if (i >= firstDayWeekday + daysInMonth) {
        const d = i - (firstDayWeekday + daysInMonth) + 1;
        cell.classList.add('is-outside');
        cell.disabled = true;
        cell.innerHTML = `<div class="cell-top"><span class="date-num">${String(d).padStart(2, '0')}</span></div>`;
      } else {
        const day = i - firstDayWeekday + 1;
        const { engine } = getEngineForDay(day);
        const dateKey = getDateKey(viewYear, viewMonth, day);

        cell.dataset.day = String(day);
        cell.dataset.dateKey = dateKey;
        cell.dataset.engine = engine.id;
        cell.style.setProperty('--cell-accent', engine.accent);
        cell.style.setProperty('--cell-accent-soft', engine.accentSoft);
        cell.style.setProperty('--cell-accent-glow', engine.accentGlow);
        cell.setAttribute('aria-label', `${viewYear}年${viewMonth + 1}月${day}日`);

        if (
          viewYear === now.getFullYear() &&
          viewMonth === now.getMonth() &&
          day === now.getDate()
        ) {
          cell.classList.add('is-today');
        }

        if (selectedDay === day) {
          cell.classList.add('is-selected');
        }

        cell.innerHTML = `
          <div class="cell-top">
            <span class="date-num">${String(day).padStart(2, '0')}</span>
            <span class="cell-engine-dot" aria-hidden="true"></span>
          </div>
          <div class="cell-photo-card" data-photo-slot="${dateKey}"></div>
        `;

        const slotEl = cell.querySelector('.cell-photo-card');
        if (monthDaysMap[dateKey]) {
          renderCoverIntoSlot(slotEl, monthDaysMap[dateKey]);
        }

        cell.addEventListener('pointerenter', () => {
          if (typeof onHoverDate === 'function') {
            onHoverDate({ engine, day, dateKey });
          }
        });

        cell.addEventListener('click', (e) => {
          e.stopPropagation();
          selectDay(day, cell);
        });
      }

      frag.appendChild(cell);
    }

    gridEl.innerHTML = '';
    gridEl.appendChild(frag);

    if (animateEntrance) {
      const activeCells = gridEl.querySelectorAll('.date-cell:not(.is-outside)');
      gsap.fromTo(
        activeCells,
        { opacity: 0, y: 10, scale: 0.94 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.36,
          stagger: 0.01,
          ease: 'back.out(1.3)',
        }
      );
    }

    syncMonthFromBackend(viewYear, viewMonth);
  }

  function selectDay(day, cellEl = null) {
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    selectedDay = Math.min(Math.max(1, day), daysInMonth);

    const targetCell =
      cellEl || gridEl.querySelector(`.date-cell[data-day="${selectedDay}"]`);

    gridEl.querySelectorAll('.date-cell.is-selected').forEach((el) => {
      el.classList.remove('is-selected');
    });
    if (targetCell) {
      targetCell.classList.add('is-selected');
      gsap.fromTo(
        targetCell,
        { scale: 0.93 },
        { scale: 1, duration: 0.36, ease: 'elastic.out(1.1, 0.5)' }
      );
    }

    const monthMeta = MONTH_NAMES[viewMonth];
    const mapping = getEngineForDay(selectedDay);
    const dateKey = getDateKey(viewYear, viewMonth, selectedDay);

    onSelectDate({
      year: viewYear,
      monthIndex: viewMonth,
      monthShort: monthMeta.short,
      day: selectedDay,
      dateKey,
      dayRecord: monthDaysMap[dateKey] || null,
      ...mapping,
      cellEl: targetCell,
      originRect: targetCell ? targetCell.getBoundingClientRect() : null,
    });
  }

  /**
   * Direct instant jump from Year View (zero intermediate month clicks!).
   */
  function jumpTo(year, month0Based, day = null) {
    const changedMonth = viewYear !== year || viewMonth !== month0Based;
    viewYear = year;
    viewMonth = month0Based;
    if (changedMonth) {
      monthDaysMap = {};
      selectedDay = day;
      renderMonth({ animateEntrance: true });
    }
    if (day != null) {
      applyDeskEngagement(true);
      selectDay(day);
    }
  }

  function updateDayRecord(dateKey, record) {
    monthDaysMap[dateKey] = record;
    const slotEl = gridEl.querySelector(`.cell-photo-card[data-photo-slot="${dateKey}"]`);
    renderCoverIntoSlot(slotEl, record);
  }

  function clearSelection() {
    selectedDay = null;
    gridEl.querySelectorAll('.date-cell.is-selected').forEach((el) => {
      el.classList.remove('is-selected');
    });
  }

  function setDrawerOpen(open) {
    isDrawerOpen = open;
    if (open) {
      applyDeskEngagement(true);
    } else if (!isHovered) {
      applyDeskEngagement(false);
    }
  }

  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    monthDaysMap = {};
    renderMonth({ animateEntrance: true });
    if (isDrawerOpen) selectDay(1);
  });

  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    monthDaysMap = {};
    renderMonth({ animateEntrance: true });
    if (isDrawerOpen) selectDay(1);
  });

  todayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth();
    monthDaysMap = {};
    renderMonth({ animateEntrance: true });
    selectDay(now.getDate());
  });

  renderMonth({ animateEntrance: true });

  return {
    selectDay,
    jumpTo,
    clearSelection,
    setDrawerOpen,
    updateDayRecord,
    getViewYear: () => viewYear,
    getViewMonth: () => viewMonth,
    reloadMonth() {
      syncMonthFromBackend(viewYear, viewMonth);
    },
    getActiveCells() {
      return Array.from(gridEl.querySelectorAll('.date-cell:not(.is-outside)'));
    },
  };
}
