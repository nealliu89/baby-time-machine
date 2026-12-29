import {
  getMediaConfig,
  pickNativeFolder,
  triggerDailyUpdate,
  updateMediaConfig,
} from '../api/mediaApi.js';

/**
 * First-Run & Folder Connection Setup Modal
 * - Appears automatically on first launch when no baby photo folder is connected yet
 * - Calls native macOS Finder / Windows FolderBrowser via POST /api/pick-folder
 * - Configures optional birthDate filter & 00:00 daily auto-update toggle
 */
export function createSetupModal({
  toggleBtn,
  statusDotEl,
  backdropEl,
  closeBtn,
  folderInputEl,
  pickFolderBtn,
  birthInputEl,
  dailyToggleEl,
  statusBoxEl,
  runDailyBtn,
  saveBtn,
  onConnected,
}) {
  let open = false;

  function setStatus(text, tone = 'info') {
    statusBoxEl.textContent = text;
    statusBoxEl.dataset.tone = tone;
  }

  function updateDot(connected) {
    if (statusDotEl) {
      statusDotEl.classList.toggle('is-connected', Boolean(connected));
    }
  }

  async function refreshConfigState({ autoOpenIfEmpty = false } = {}) {
    try {
      const cfg = await getMediaConfig();
      folderInputEl.value = cfg.mediaDir || '';
      birthInputEl.value = cfg.birthDate || '';
      dailyToggleEl.checked = cfg.dailyAutoUpdate !== false;
      updateDot(cfg.exists);

      if (cfg.exists) {
        setStatus(
          `已连接照片文件夹（共索引 ${cfg.totalFiles || 0} 个照片/视频）· 每晚 00:00 自动精选${dailyToggleEl.checked ? '已开启' : '已暂停'}`,
          'ok'
        );
      } else if (cfg.mediaDir) {
        setStatus(`目录不存在或暂时未挂载：${cfg.mediaDir}，请重新选择文件夹。`, 'warn');
        if (autoOpenIfEmpty) setOpen(true);
      } else {
        setStatus('尚未连接宝宝照片文件夹，点击上方「选择文件夹」即可一键接入！', 'info');
        if (autoOpenIfEmpty) setOpen(true);
      }
      return cfg;
    } catch {
      updateDot(false);
      setStatus('本地媒体服务暂未响应，请确认 Time Machine 后台服务已启动。', 'warn');
      return null;
    }
  }

  function setOpen(next) {
    open = next;
    backdropEl.classList.toggle('is-open', open);
    backdropEl.setAttribute('aria-hidden', String(!open));
    if (open) {
      refreshConfigState({ autoOpenIfEmpty: false });
    }
  }

  toggleBtn.addEventListener('click', () => setOpen(!open));
  closeBtn.addEventListener('click', () => setOpen(false));
  backdropEl.addEventListener('click', (e) => {
    if (e.target === backdropEl) setOpen(false);
  });

  document.addEventListener('keydown', (e) => {
    if (open && e.key === 'Escape') {
      e.stopPropagation();
      setOpen(false);
    }
  });

  pickFolderBtn.addEventListener('click', async () => {
    pickFolderBtn.disabled = true;
    setStatus('正在打开系统文件夹选择窗口，请在弹出的系统窗口中选择宝宝照片文件夹…', 'info');
    try {
      const res = await pickNativeFolder();
      if (res.cancelled) {
        setStatus('已取消选择文件夹，你也可以直接粘贴文件夹绝对路径。', 'info');
      } else if (res.mediaDir) {
        folderInputEl.value = res.mediaDir;
        updateDot(res.exists);
        setStatus(
          `连接成功！已扫描到 ${res.totalFiles || 0} 个照片/视频，正在为你铺开时光日历…`,
          'ok'
        );
        if (typeof onConnected === 'function') onConnected(res);
      }
    } catch (err) {
      setStatus(`系统选框暂不可用（${err.message}），请直接粘贴照片文件夹路径后点击「保存并连接」。`, 'warn');
    } finally {
      pickFolderBtn.disabled = false;
    }
  });

  saveBtn.addEventListener('click', async () => {
    const mediaDir = folderInputEl.value.trim();
    const birthDate = birthInputEl.value.trim();
    const dailyAutoUpdate = dailyToggleEl.checked;

    saveBtn.disabled = true;
    setStatus('正在保存配置并扫描本地照片与视频…', 'info');
    try {
      const res = await updateMediaConfig({ mediaDir, birthDate, dailyAutoUpdate });
      updateDot(res.exists);
      if (res.exists) {
        setStatus(`已连接：${res.mediaDir}（共 ${res.totalFiles || 0} 个照片/视频）`, 'ok');
        if (typeof onConnected === 'function') onConnected(res);
        window.setTimeout(() => setOpen(false), 650);
      } else {
        setStatus('设置已保存，但当前目录尚未找到或为空，请检查路径是否正确。', 'warn');
      }
    } catch (err) {
      setStatus(`保存失败：${err.message}`, 'warn');
    } finally {
      saveBtn.disabled = false;
    }
  });

  runDailyBtn.addEventListener('click', async () => {
    runDailyBtn.disabled = true;
    setStatus('正在执行增量扫描与今日精选更新（自动挑选清晰照片并生成温柔宝宝语气留言）…', 'info');
    try {
      const res = await triggerDailyUpdate();
      setStatus(res.summary || '今日精选更新已完成！', 'ok');
      if (typeof onConnected === 'function') onConnected(res);
    } catch (err) {
      setStatus(`执行精选更新时遇到问题：${err.message}`, 'warn');
    } finally {
      runDailyBtn.disabled = false;
    }
  });

  // Check on boot: gently show first-run setup modal if no folder is connected yet
  refreshConfigState({ autoOpenIfEmpty: true });

  return { setOpen, refreshConfigState };
}
