import 'aos/dist/aos.css';
import 'swiper/css';
import 'swiper/css/effect-cards';
import './styles/main.css';
import './yearView/yearView.css';

import AOS from 'aos';
import Typed from 'typed.js';

import { createBokehBackground } from './three/bokehBackground.js';
import { createCalendarDesk } from './calendar/calendarDesk.js';
import { createEngineShowcase } from './fx/engineShowcase.js';
import { createNeuralLinks } from './fx/neuralLinks.js';
import { createYearView } from './yearView/yearView.js';
import { createSetupModal } from './setup/setupModal.js';
import { fetchDayMedia, saveDayMessage, setDayCover } from './api/mediaApi.js';

// ============================================================================
// 1. Initialize AOS
// ============================================================================
AOS.init({
  duration: 520,
  easing: 'ease-out-cubic',
  once: false,
});

// ============================================================================
// 2. Always-On Juicy Three.js 3D Blurred Particle Bokeh Background
// ============================================================================
const bokehBg = createBokehBackground(document.getElementById('three-bg'));

// ============================================================================
// 3. Minimal 2-Element Right Pop-Out Window: (1) Enlarged Photo/Video + (2) 1-Line Message Board
// ============================================================================
const stageViewportEl = document.getElementById('stage-viewport');
const drawerEl = document.getElementById('fx-drawer');
const photoPanelEl = document.getElementById('photo-panel');
const photoFrameEl = document.getElementById('photo-frame');
const photoMediaLayerEl = document.getElementById('photo-media-layer');
const photoDateStampEl = document.getElementById('photo-date-stamp');
const messageBarEl = document.getElementById('message-bar');
const messageInputEl = document.getElementById('message-input');
const mobileCloseBtn = document.getElementById('mobile-close-drawer');

const neuralLinks = createNeuralLinks(document.getElementById('neural-links-canvas'));

const MESSAGE_STORAGE_KEY = 'time_machine_messages_v2';

function loadLocalMessages() {
  try {
    return JSON.parse(localStorage.getItem(MESSAGE_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveLocalMessage(dateKey, text) {
  try {
    const all = loadLocalMessages();
    if (text.trim()) all[dateKey] = text;
    else delete all[dateKey];
    localStorage.setItem(MESSAGE_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

let placeholderTyped = null;
function stopPlaceholderTyping() {
  if (placeholderTyped) {
    placeholderTyped.destroy();
    placeholderTyped = null;
  }
}

function startPlaceholderTyping(dateKey) {
  stopPlaceholderTyping();
  if (messageInputEl.value) return;
  placeholderTyped = new Typed(messageInputEl, {
    strings: [
      `写下一句关于 ${dateKey} 的时光留言…`,
      '记录今天的心情、宝宝的小表情或一个小瞬间 ✦',
    ],
    typeSpeed: 38,
    backSpeed: 20,
    backDelay: 2800,
    attr: 'placeholder',
    bindInputFocusEvents: true,
    loop: true,
  });
}

function armVideoAutoplay(video) {
  if (!video || video.dataset.autoplayBound === '1') return;
  video.dataset.autoplayBound = '1';
  video.muted = true;
  const tryPlay = () => {
    if (!video.isConnected || video.ended) return;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  };
  video.addEventListener('loadeddata', tryPlay);
  video.addEventListener('canplay', tryPlay, { once: true });
  tryPlay();
}

let drawerOpen = false;
let currentDateKey = null;
let activeDayRecord = null;
let activeItemIndex = 0;
let saveMsgTimer = 0;

const fxController = createEngineShowcase({
  stageEl: document.getElementById('fx-stage'),
  globalFxEl: document.getElementById('global-fx-layer'),
  bokehBg,
  getCalendarCells: () => calendarDesk.getActiveCells(),
});

/**
 * Idempotent media renderer: avoids recreating <video>/<img> when the same item is already mounted.
 */
function renderPhotoContent(dayRecord, dateKey) {
  activeDayRecord = dayRecord || { dateKey, cover: null, items: [], message: '' };
  const items = activeDayRecord.items || [];
  const stampText = dateKey.replace(/-/g, ' · ');
  photoDateStampEl.textContent =
    items.length > 1 ? `${stampText}  (${activeItemIndex + 1}/${items.length})` : stampText;

  if (items.length === 0) {
    photoMediaLayerEl.classList.remove('has-media');
    if (photoMediaLayerEl.dataset.renderKey !== 'empty') {
      photoMediaLayerEl.innerHTML = '';
      photoMediaLayerEl.dataset.renderKey = 'empty';
    }
    return;
  }

  activeItemIndex = Math.min(Math.max(0, activeItemIndex), items.length - 1);
  const current = items[activeItemIndex];
  const isCurrentCover = Boolean(activeDayRecord.cover && activeDayRecord.cover.file === current.file);
  const photoCount = items.filter((it) => it.type === 'photo').length;
  const renderSig = `${dateKey}|${current.file}|${items.length}|${activeItemIndex}`;

  if (photoMediaLayerEl.dataset.renderKey === renderSig) {
    const existingCoverBtn = photoMediaLayerEl.querySelector('.media-cover-btn');
    if (existingCoverBtn) {
      existingCoverBtn.classList.toggle('is-cover', isCurrentCover);
      existingCoverBtn.textContent = isCurrentCover ? '★ 日历封面' : '☆ 设为封面';
    }
    return;
  }

  photoMediaLayerEl.dataset.renderKey = renderSig;
  photoMediaLayerEl.classList.add('has-media');
  photoMediaLayerEl.innerHTML = `
    ${
      current.type === 'video'
        ? `<video src="${current.url}" controls playsinline autoplay muted loop></video>`
        : `<img src="${current.url}" alt="${current.name}" />`
    }
    ${
      items.length > 1
        ? `<button type="button" class="media-nav-btn prev" aria-label="上一张">‹</button>
           <button type="button" class="media-nav-btn next" aria-label="下一张">›</button>`
        : ''
    }
    ${
      photoCount > 1 && current.type === 'photo'
        ? `<button type="button" class="media-cover-btn ${isCurrentCover ? 'is-cover' : ''}" title="设为日历封面">
             ${isCurrentCover ? '★ 日历封面' : '☆ 设为封面'}
           </button>`
        : ''
    }
  `;

  const videoEl = photoMediaLayerEl.querySelector('video');
  if (videoEl) armVideoAutoplay(videoEl);

  const prevBtn = photoMediaLayerEl.querySelector('.media-nav-btn.prev');
  const nextBtn = photoMediaLayerEl.querySelector('.media-nav-btn.next');
  const coverBtn = photoMediaLayerEl.querySelector('.media-cover-btn');

  if (prevBtn) {
    prevBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      activeItemIndex = (activeItemIndex - 1 + items.length) % items.length;
      renderPhotoContent(activeDayRecord, dateKey);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      activeItemIndex = (activeItemIndex + 1) % items.length;
      renderPhotoContent(activeDayRecord, dateKey);
    });
  }

  if (coverBtn) {
    coverBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        const res = await setDayCover(dateKey, current.file);
        if (res?.day) {
          activeDayRecord = res.day;
          calendarDesk.updateDayRecord(dateKey, res.day);
          renderPhotoContent(activeDayRecord, dateKey);
        }
      } catch (err) {
        console.warn('Set cover failed:', err);
      }
    });
  }
}

function triggerDrawerAOS() {
  [photoFrameEl, messageBarEl].forEach((el) => el.classList.remove('aos-animate'));
  window.setTimeout(() => {
    [photoFrameEl, messageBarEl].forEach((el) => el.classList.add('aos-animate'));
  }, 40);
}

function openDrawer() {
  if (!drawerOpen) {
    drawerOpen = true;
    drawerEl.classList.add('is-open');
    drawerEl.setAttribute('aria-hidden', 'false');
    stageViewportEl.classList.add('drawer-open');
    calendarDesk.setDrawerOpen(true);
  }
}

function closeDrawer() {
  if (!drawerOpen) return;
  drawerOpen = false;
  currentDateKey = null;
  activeDayRecord = null;
  activeItemIndex = 0;
  drawerEl.classList.remove('is-open');
  drawerEl.setAttribute('aria-hidden', 'true');
  stageViewportEl.classList.remove('drawer-open');
  photoMediaLayerEl.innerHTML = '';
  photoMediaLayerEl.dataset.renderKey = '';
  photoMediaLayerEl.classList.remove('has-media');
  calendarDesk.clearSelection();
  calendarDesk.setDrawerOpen(false);
  neuralLinks.disconnect();
  fxController.stop();
  stopPlaceholderTyping();
  bokehBg.pulse('#C8F526', 0.8);
}

messageInputEl.addEventListener('input', () => {
  if (!currentDateKey) return;
  const dateKey = currentDateKey;
  const value = messageInputEl.value;
  if (value) stopPlaceholderTyping();
  saveLocalMessage(dateKey, value);

  window.clearTimeout(saveMsgTimer);
  saveMsgTimer = window.setTimeout(() => {
    saveDayMessage(dateKey, value).catch(() => {});
  }, 350);
});

const calendarDesk = createCalendarDesk({
  hoverZoneEl: document.getElementById('desk-hover-zone'),
  chassisEl: document.getElementById('desk-chassis'),
  castShadowEl: document.getElementById('desk-cast-shadow'),
  gridEl: document.getElementById('calendar-grid'),
  yearLabelEl: document.getElementById('year-label'),
  monthLabelEl: document.getElementById('month-label'),
  prevBtn: document.getElementById('prev-month-btn'),
  nextBtn: document.getElementById('next-month-btn'),
  todayBtn: document.getElementById('today-btn'),
  onEngageChange(engaged) {
    bokehBg.setEnergy(engaged ? 1 : 0);
    bokehBg.pulse(engaged ? '#FF3E9D' : '#B4F429', engaged ? 0.72 : 0.42);
  },
  onHoverDate({ engine }) {
    bokehBg.pulse(engine.accent, 0.36);
  },
  async onSelectDate(selection) {
    const { engine, dateKey, dayRecord, cellEl } = selection;
    currentDateKey = dateKey;
    activeItemIndex = 0;

    openDrawer();

    if (cellEl && photoPanelEl) {
      neuralLinks.connect(cellEl, photoPanelEl);
    }

    document.documentElement.style.setProperty('--active-accent', engine.accent);
    document.documentElement.style.setProperty('--active-accent-soft', engine.accentSoft);
    document.documentElement.style.setProperty('--active-accent-glow', engine.accentGlow);

    renderPhotoContent(dayRecord, dateKey);
    triggerDrawerAOS();

    const localMsgs = loadLocalMessages();
    messageInputEl.value = dayRecord?.message || localMsgs[dateKey] || '';
    stopPlaceholderTyping();
    if (!messageInputEl.value) startPlaceholderTyping(dateKey);

    window.requestAnimationFrame(() => {
      if (photoMediaLayerEl.classList.contains('has-media')) {
        fxController.burstOnly(selection);
      } else {
        fxController.play(selection);
      }
    });

    const fresh = await fetchDayMedia(dateKey);
    if (currentDateKey !== dateKey) return;

    if (fresh.cover && fresh.items?.length > 0) {
      const coverIdx = fresh.items.findIndex((it) => it.file === fresh.cover.file);
      activeItemIndex = coverIdx >= 0 ? coverIdx : 0;
    }

    renderPhotoContent(fresh, dateKey);
    calendarDesk.updateDayRecord(dateKey, fresh);

    if (photoMediaLayerEl.classList.contains('has-media')) {
      fxController.stop();
    }

    if (fresh.message && document.activeElement !== messageInputEl) {
      messageInputEl.value = fresh.message;
      stopPlaceholderTyping();
    }
  },
});

// ============================================================================
// 4. Native Annual Overview (年视图) & First-Run Folder Setup Modal
// ============================================================================
createYearView({
  toggleBtn: document.getElementById('ytm-year-toggle'),
  getCalendarYear: () => calendarDesk.getViewYear(),
  onJumpToDate(year, month0Based, day) {
    calendarDesk.jumpTo(year, month0Based, day);
  },
});

createSetupModal({
  toggleBtn: document.getElementById('tm-setup-toggle'),
  statusDotEl: document.getElementById('tm-setup-dot'),
  backdropEl: document.getElementById('tm-setup-backdrop'),
  closeBtn: document.getElementById('tm-setup-close'),
  folderInputEl: document.getElementById('tm-folder-input'),
  pickFolderBtn: document.getElementById('tm-pick-folder-btn'),
  birthInputEl: document.getElementById('tm-birth-input'),
  dailyToggleEl: document.getElementById('tm-daily-toggle'),
  statusBoxEl: document.getElementById('tm-status-box'),
  runDailyBtn: document.getElementById('tm-run-daily-btn'),
  saveBtn: document.getElementById('tm-save-config-btn'),
  onConnected() {
    calendarDesk.reloadMonth();
  },
});

if (mobileCloseBtn) {
  mobileCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeDrawer();
  });
}

drawerEl.addEventListener('click', (e) => {
  e.stopPropagation();
});

stageViewportEl.addEventListener('click', (e) => {
  if (!drawerOpen) return;
  if (!e.target.closest('.desk-chassis') && !e.target.closest('.fx-drawer')) {
    closeDrawer();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawerOpen) {
    closeDrawer();
  }
});
