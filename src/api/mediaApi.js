/**
 * Frontend Client for Time Machine Local Media Backend (/api/*)
 */

const API_BASE = '/api';

async function requestJson(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `API ${res.status}: ${path}`);
  }
  return data;
}

export async function fetchHealth() {
  try {
    return await requestJson('/health');
  } catch {
    return { ok: false, mediaDir: '', mediaDirExists: false, totalFiles: 0, totalDaysWithMedia: 0 };
  }
}

export async function fetchCalendarMonth(year, month1Based) {
  try {
    return await requestJson(`/calendar?year=${year}&month=${month1Based}`);
  } catch {
    return { year, month: month1Based, mediaDirExists: false, days: {} };
  }
}

export async function fetchDayMedia(dateKey) {
  try {
    return await requestJson(`/days/${encodeURIComponent(dateKey)}`);
  } catch {
    return { dateKey, cover: null, items: [], message: '', picked: false };
  }
}

export async function setDayCover(dateKey, file) {
  return requestJson(`/days/${encodeURIComponent(dateKey)}/cover`, {
    method: 'PUT',
    body: JSON.stringify({ file }),
  });
}

export async function saveDayMessage(dateKey, message) {
  return requestJson(`/days/${encodeURIComponent(dateKey)}/message`, {
    method: 'PUT',
    body: JSON.stringify({ message }),
  });
}

export async function getMediaConfig() {
  return requestJson('/config');
}

export async function updateMediaConfig(payload) {
  return requestJson('/config', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function pickNativeFolder() {
  return requestJson('/pick-folder', { method: 'POST' });
}

export async function rescanMediaFolder() {
  return requestJson('/rescan', { method: 'POST' });
}

export async function triggerDailyUpdate() {
  return requestJson('/daily-run', { method: 'POST' });
}
