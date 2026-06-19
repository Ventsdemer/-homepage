/**
 * files.js — Enhanced file sharing module
 * Features: upload progress, preview, share link, rename,
 *           permanent vs temporary files, configurable expiration
 */
const files = (() => {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const btnUpload = document.getElementById('btnUpload');
  const fileList = document.getElementById('fileList');
  const filesCount = document.getElementById('filesCount');
  const uploadStatus = document.getElementById('uploadStatus');
  const previewCard = document.getElementById('previewCard');
  const progressWrap = document.getElementById('progressWrap');
  const progressFill = document.getElementById('progressFill');
  const progressPercent = document.getElementById('progressPercent');
  const progressSpeed = document.getElementById('progressSpeed');

  // Upload options
  const uploadOptionsBar = document.getElementById('uploadOptionsBar');
  const btnTypePermanent = document.getElementById('btnTypePermanent');
  const btnTypeTemporary = document.getElementById('btnTypeTemporary');
  const expireRow = document.getElementById('expireRow');
  const expireSelect = document.getElementById('expireSelect');
  const expireCustom = document.getElementById('expireCustom');

  let pendingFiles = [];     // Queue of files to upload
  let fileEntries = [];
  let uploadStart = 0;
  let currentXHR = null;       // For cancel upload
  let downloadCtrl = null;     // For cancel download
  let uploadingIndex = -1;     // Which file in queue is uploading
  let countdownTimer = null;   // For refreshing time-remaining displays

  function t(key) {
    const el = document.querySelector(`[data-i18n="${key}"]`);
    if (el) return el.textContent || key;
    // Fallback: direct lookup from i18n module
    if (typeof i18n !== 'undefined' && i18n.translations) {
      const dict = i18n.translations[i18n.getLang()];
      if (dict && dict[key]) return dict[key];
    }
    return key;
  }

  function fmtSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function fmtSpeed(bytesPerSec) {
    if (bytesPerSec < 1024) return bytesPerSec.toFixed(0) + ' B/s';
    if (bytesPerSec < 1024 * 1024) return (bytesPerSec / 1024).toFixed(0) + ' KB/s';
    return (bytesPerSec / (1024 * 1024)).toFixed(1) + ' MB/s';
  }

  /* ---- Remaining time for temporary files ---- */
  function fmtRemaining(expiresAt) {
    if (!expiresAt) return null;
    const now = new Date();
    const expires = new Date(expiresAt);
    const diffMs = expires - now;

    if (diffMs <= 0) return { text: t('files.expired'), expired: true };

    const diffMin = Math.floor(diffMs / 60000);
    const diffHrs = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMin < 60) {
      return { text: `${t('files.remain')} ${diffMin} ${t('files.minute')}`, expired: false };
    } else if (diffHrs < 24) {
      return { text: `${t('files.remain')} ${diffHrs} ${t('files.hourUnit')}`, expired: false };
    } else {
      return { text: `${t('files.remain')} ${diffDays} ${t('files.dayUnit')}`, expired: false };
    }
  }

  /* ---- Upload options helpers ---- */
  function getUploadFileType() {
    if (!btnTypePermanent) return 'permanent';
    return btnTypePermanent.classList.contains('active') ? 'permanent' : 'temporary';
  }

  function getUploadExpireHours() {
    if (!expireSelect) return 24;
    if (expireSelect.value === 'custom') {
      const val = parseFloat(expireCustom.value);
      if (isNaN(val) || val <= 0) return 24;
      return Math.min(val, 720);
    }
    return parseInt(expireSelect.value, 10);
  }

  /* ---- Toast notification ---- */
  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 400);
    }, 2000);
  }

  /* ---- Icon for file type ---- */
  function fileIcon(file) {
    if (file.type && file.type.startsWith('image/')) return 'fa-file-image';
    if (file.type === 'application/pdf') return 'fa-file-pdf';
    if (/zip|rar|gzip/.test(file.type)) return 'fa-file-zipper';
    if (file.type && file.type.startsWith('video/')) return 'fa-file-video';
    if (file.type && file.type.startsWith('audio/')) return 'fa-file-audio';
    if (file.type && file.type.startsWith('text/')) return 'fa-file-lines';
    return 'fa-file';
  }

  /* ---- Show preview queue ---- */
  function showPreview(files) {
    pendingFiles = [...files];
    renderPreviewQueue();
  }

  function removeFromQueue(index) {
    pendingFiles.splice(index, 1);
    if (pendingFiles.length === 0) {
      hidePreview();
    } else {
      renderPreviewQueue();
    }
    fileInput.value = '';
  }

  function renderPreviewQueue() {
    previewCard.style.display = 'block';
    const fileType = getUploadFileType();
    const typeLabel = fileType === 'temporary'
      ? `${t('files.temporary')} · ${getExpireLabel()}`
      : t('files.permanent');

    let html = `<div class="preview-header">
      <span>${pendingFiles.length} 个文件, ${fmtSize(pendingFiles.reduce((s, f) => s + f.size, 0))}</span>
      <button class="btn-upload-cancel" id="btnClearAll">✕ 清空</button>
    </div>
    <div class="preview-batch-mode">${typeLabel}</div>`;

    pendingFiles.forEach((file, i) => {
      html += `<div class="preview-item">
        <i class="fa-solid ${fileIcon(file)} preview-item-icon"></i>
        <span class="preview-item-name">${escHtml(file.name)}</span>
        <span class="preview-item-size">${fmtSize(file.size)}</span>
        <button class="btn-remove-item" data-index="${i}">✕</button>
      </div>`;
    });

    html += `<div class="preview-footer">
      <button class="btn-upload-confirm" id="btnUploadAll"><i class="fa-solid fa-cloud-arrow-up"></i> 上传全部</button>
    </div>`;

    previewCard.innerHTML = html;

    // Wire clear all
    document.getElementById('btnClearAll').addEventListener('click', hidePreview);

    // Wire remove buttons
    previewCard.querySelectorAll('.btn-remove-item').forEach(btn => {
      btn.addEventListener('click', () => removeFromQueue(parseInt(btn.dataset.index)));
    });

    // Wire upload all
    document.getElementById('btnUploadAll').addEventListener('click', uploadQueue);
  }

  function getExpireLabel() {
    if (!expireSelect) return '24h';
    if (expireSelect.value === 'custom') {
      const val = parseFloat(expireCustom.value);
      return (isNaN(val) || val <= 0) ? '24h' : val + 'h';
    }
    const v = parseInt(expireSelect.value, 10);
    if (v >= 168) return '7 天';
    if (v >= 72) return '3 天';
    if (v >= 24) return (v / 24) + ' 天';
    return v + ' 小时';
  }

  function hidePreview() {
    pendingFiles = [];
    previewCard.style.display = 'none';
    previewCard.innerHTML = '';
    fileInput.value = '';
  }

  /* ---- Upload queue ---- */
  function uploadQueue() {
    if (pendingFiles.length === 0) return;
    uploadingIndex = 0;
    uploadNext();
  }

  function uploadNext() {
    if (uploadingIndex >= pendingFiles.length) {
      hidePreview();
      fetchList();
      showStatus('✓ 全部上传完成', false);
      return;
    }
    uploadFile(pendingFiles[uploadingIndex]);
  }

  /* ---- Upload single file with progress ---- */
  function uploadFile(file) {
    showStatus(t('files.uploading'), false);

    const formData = new FormData();
    formData.append('file', file);
    // Include file type & expiration
    formData.append('fileType', getUploadFileType());
    formData.append('expireHours', String(getUploadExpireHours()));

    currentXHR = new XMLHttpRequest();
    currentXHR.open('POST', '/api/files');

    uploadStart = Date.now();
    currentXHR.upload.addEventListener('progress', e => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        progressFill.style.width = pct + '%';
        progressPercent.textContent = pct + '%';

        const elapsed = (Date.now() - uploadStart) / 1000;
        const speed = e.loaded / elapsed;
        progressSpeed.textContent = fmtSpeed(speed);
      }
    });

    currentXHR.addEventListener('load', () => {
      const status = currentXHR.status;
      const responseText = currentXHR.responseText;
      cleanupUpload();
      if (status === 201) {
        uploadingIndex++;
        uploadNext();
      } else {
        try {
          const err = JSON.parse(responseText);
          showStatus(err.error || t('files.uploadFail'), true);
        } catch (_) {
          showStatus(t('files.uploadFail'), true);
        }
        uploadingIndex++;
        uploadNext();
      }
    });

    currentXHR.addEventListener('error', () => {
      cleanupUpload();
      uploadingIndex++;
      uploadNext();
    });

    currentXHR.addEventListener('abort', () => {
      cleanupUpload();
      hidePreview(); // Abort = clear whole queue
      showStatus('上传已取消', false);
    });

    progressWrap.style.display = 'block';
    progressFill.style.width = '0%';
    progressPercent.textContent = '0%';
    progressSpeed.textContent = '';
    dropzone.classList.add('uploading');
    if (previewCard) previewCard.style.opacity = '0.4';
    currentXHR.send(formData);
  }

  /* ---- Fetch list ---- */
  async function fetchList() {
    try {
      const res = await fetch('/api/files');
      if (!res.ok) throw new Error('Failed');
      fileEntries = await res.json();
      renderList();
    } catch (_) {
      showStatus(t('files.networkError'), true);
    }
  }

  function cleanupUpload() {
    progressWrap.style.display = 'none';
    dropzone.classList.remove('uploading');
    if (previewCard) previewCard.style.opacity = '1';
    currentXHR = null;
  }

  /* ---- Download (with cancel support) ---- */
  async function downloadFile(id, name) {
    const downloadWrap = document.getElementById('downloadProgressWrap');
    const downloadFill = document.getElementById('downloadProgressFill');
    const downloadPct = document.getElementById('downloadProgressPercent');
    const downloadSpeed = document.getElementById('downloadProgressSpeed');
    const btnCancelDownload = document.getElementById('btnCancelDownload');

    downloadCtrl = new AbortController();
    const startTime = Date.now();

    downloadWrap.style.display = 'block';
    downloadFill.style.width = '0%';
    downloadPct.textContent = '0%';
    downloadSpeed.textContent = '';

    function cancelDownload() {
      if (downloadCtrl) { downloadCtrl.abort(); downloadCtrl = null; }
      downloadWrap.style.display = 'none';
    }

    btnCancelDownload.onclick = cancelDownload;

    try {
      const res = await fetch(`/api/files/${id}`, { signal: downloadCtrl.signal });
      if (!res.ok) throw new Error('Download failed');

      const total = parseInt(res.headers.get('Content-Length') || '0', 10);
      const reader = res.body.getReader();
      const chunks = [];
      let loaded = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.length;

        if (total > 0) {
          const pct = Math.round((loaded / total) * 100);
          downloadFill.style.width = pct + '%';
          downloadPct.textContent = pct + '%';
          const elapsed = (Date.now() - startTime) / 1000;
          downloadSpeed.textContent = fmtSpeed(loaded / elapsed);
        } else {
          downloadPct.textContent = fmtSize(loaded);
        }
      }

      const blob = new Blob(chunks);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err.name === 'AbortError') {
        /* intentionally cancelled */
      } else {
        toast(t('files.networkError'));
      }
    } finally {
      downloadWrap.style.display = 'none';
      downloadCtrl = null;
    }
  }

  /* ---- Share link ---- */
  function shareFile(id) {
    const url = `${location.origin}/api/files/${id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => toast(t('files.copied')));
    } else {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      toast(t('files.copied'));
    }
  }

  /* ---- Delete ---- */
  async function deleteFile(id) {
    try {
      const res = await fetch(`/api/files/${id}`, { method: 'DELETE' });
      if (!res.ok && res.status !== 404) throw new Error('Delete failed');
      toast(t('files.deleted'));
      await fetchList();
    } catch (_) {
      showStatus(t('files.networkError'), true);
    }
  }

  /* ---- Rename ---- */
  async function renameFile(id, newName) {
    try {
      const res = await fetch(`/api/files/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originalName: newName }),
      });
      if (!res.ok) throw new Error('Rename failed');
      await fetchList();
    } catch (_) {
      showStatus(t('files.networkError'), true);
    }
  }

  function startRename(id, el) {
    const oldName = el.textContent;
    const input = document.createElement('input');
    input.value = oldName;
    input.className = 'file-item-name editing';
    input.style.width = Math.max(el.offsetWidth, 120) + 'px';
    el.replaceWith(input);
    input.focus();
    input.select();

    const finish = async () => {
      const newName = input.value.trim();
      if (newName && newName !== oldName) {
        input.replaceWith(el);
        el.textContent = '...';
        await renameFile(id, newName);
      } else {
        input.replaceWith(el);
      }
    };

    input.addEventListener('blur', finish);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { input.blur(); }
      if (e.key === 'Escape') { input.value = oldName; input.blur(); }
    });
  }

  /* ---- Batch operations ---- */
  function getSelected() {
    return Array.from(document.querySelectorAll('.file-checkbox:checked')).map(cb => cb.dataset.id);
  }

  function updateBatchBar() {
    const selected = getSelected();
    const bar = document.getElementById('batchBar');
    const count = document.getElementById('batchCount');
    if (!bar) return;
    if (selected.length === 0) {
      bar.style.display = 'none';
    } else {
      bar.style.display = 'flex';
      count.textContent = selected.length;
    }
  }

  /* ---- Render list ---- */
  function renderList() {
    if (!fileList) return;
    fileList.innerHTML = '';

    if (filesCount) {
      filesCount.textContent = fileEntries.length > 0 ? `(${fileEntries.length})` : '';
    }

    if (fileEntries.length === 0) {
      fileList.innerHTML = `<p class="file-list-empty">${t('files.empty')}</p>`;
      return;
    }

    fileEntries.forEach(entry => {
      const item = document.createElement('div');
      item.className = 'file-item';
      item.id = 'fi-' + entry.id;

      // Icon: image thumb for images
      const isImage = entry.mimeType && entry.mimeType.startsWith('image/');
      const iconHtml = isImage
        ? `<img src="/api/files/${entry.id}" alt="">`
        : `<i class="fa-solid fa-file"></i>`;

      // Type badge + remaining time
      const isTemp = entry.type === 'temporary';
      const remaining = isTemp ? fmtRemaining(entry.expiresAt) : null;
      const badgeClass = isTemp
        ? (remaining && remaining.expired ? 'file-badge-expired' : 'file-badge-temp')
        : 'file-badge-perm';
      const badgeText = isTemp
        ? (remaining ? remaining.text : '...')
        : `<i class="fa-solid fa-infinity"></i> ${t('files.permanent')}`;

      item.innerHTML = `
        <input type="checkbox" class="file-checkbox" data-id="${entry.id}">
        <div class="file-item-icon">${iconHtml}</div>
        <div class="file-item-info">
          <span class="file-item-name" data-action="rename" data-id="${entry.id}" title="${escAttr(entry.originalName)}">${escHtml(entry.originalName)}</span>
          <span class="file-item-meta">
            ${fmtSize(entry.size)} · ${fmtDate(entry.uploadedAt)}
            <span class="file-type-badge ${badgeClass}">${badgeText}</span>
          </span>
        </div>
        <div class="file-item-actions">
          <button class="btn-file" title="${t('files.share')}" data-action="share" data-id="${entry.id}">
            <i class="fa-solid fa-link"></i>
          </button>
          <button class="btn-file" title="${t('files.rename')}" data-action="rename" data-id="${entry.id}">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="btn-file" title="${t('files.download')}" data-action="download" data-id="${entry.id}" data-name="${escAttr(entry.originalName)}">
            <i class="fa-solid fa-download"></i>
          </button>
          <button class="btn-file btn-file-del" title="${t('files.delete')}" data-action="delete" data-id="${entry.id}">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      `;

      fileList.appendChild(item);
    });

    // Checkbox change → update batch bar
    fileList.querySelectorAll('.file-checkbox').forEach(cb => {
      cb.addEventListener('change', updateBatchBar);
    });

    // Attach listeners
    fileList.querySelectorAll('[data-action="download"]').forEach(btn => {
      btn.addEventListener('click', () => downloadFile(btn.dataset.id, btn.dataset.name));
    });
    fileList.querySelectorAll('[data-action="share"]').forEach(btn => {
      btn.addEventListener('click', () => shareFile(btn.dataset.id));
    });
    fileList.querySelectorAll('[data-action="delete"]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm(t('files.delete') + '?')) deleteFile(btn.dataset.id);
      });
    });
    fileList.querySelectorAll('[data-action="rename"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fi = btn.closest('.file-item');
        const nameEl = fi.querySelector('.file-item-name');
        if (nameEl) startRename(btn.dataset.id, nameEl);
      });
    });
  }

  /* ---- Periodic countdown refresh for temporary files ---- */
  function refreshCountdowns() {
    fileEntries.forEach(entry => {
      if (entry.type !== 'temporary' || !entry.expiresAt) return;
      const item = document.getElementById('fi-' + entry.id);
      if (!item) return;
      const badge = item.querySelector('.file-type-badge');
      if (!badge) return;

      const remaining = fmtRemaining(entry.expiresAt);
      if (remaining) {
        badge.textContent = remaining.text;
        if (remaining.expired) {
          badge.className = 'file-type-badge file-badge-expired';
        }
      }
    });
  }

  function startCountdownTimer() {
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = setInterval(refreshCountdowns, 30 * 1000); // every 30s
  }

  /* ---- Escape helpers ---- */
  function escHtml(s) {
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }
  function escAttr(s) { return s.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

  /* ---- Status message ---- */
  function showStatus(msg, isError) {
    if (!uploadStatus) return;
    uploadStatus.textContent = msg;
    uploadStatus.className = 'dropzone-status' + (isError ? ' status-error' : '');
    if (!isError) {
      setTimeout(() => {
        uploadStatus.textContent = '';
        uploadStatus.className = 'dropzone-status';
      }, 4000);
    }
  }

  /* ---- Drag & drop ---- */
  function initDragDrop() {
    if (!dropzone) return;

    ['dragenter', 'dragover'].forEach(evt => {
      dropzone.addEventListener(evt, e => {
        e.preventDefault();
        dropzone.classList.add('dropzone-active');
      });
    });

    ['dragleave', 'drop'].forEach(evt => {
      dropzone.addEventListener(evt, e => {
        e.preventDefault();
        dropzone.classList.remove('dropzone-active');
      });
    });

    dropzone.addEventListener('drop', e => {
      const fs = e.dataTransfer.files;
      if (fs.length > 0) { showPreview(Array.from(fs)); }
    });
  }

  /* ---- Init ---- */
  function init() {
    // Only init if we're on the files page (has dropzone)
    if (!dropzone) return;

    // Language toggle
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
      langToggle.addEventListener('click', () => i18n.toggle());
    }

    if (btnUpload && fileInput) {
      btnUpload.addEventListener('click', () => fileInput.click());
    }

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
          showPreview(Array.from(fileInput.files));
        }
      });
    }

    // Upload options — type toggle
    if (btnTypePermanent && btnTypeTemporary && expireRow) {
      btnTypePermanent.addEventListener('click', () => {
        btnTypePermanent.classList.add('active');
        btnTypeTemporary.classList.remove('active');
        expireRow.style.display = 'none';
      });
      btnTypeTemporary.addEventListener('click', () => {
        btnTypeTemporary.classList.add('active');
        btnTypePermanent.classList.remove('active');
        expireRow.style.display = 'flex';
      });
    }

    // Expire select → show/hide custom input
    if (expireSelect && expireCustom) {
      expireSelect.addEventListener('change', () => {
        expireCustom.style.display = expireSelect.value === 'custom' ? 'inline-block' : 'none';
      });
    }

    // Cancel upload button
    const btnCancel = document.getElementById('btnCancelProgress');
    if (btnCancel) {
      btnCancel.addEventListener('click', () => {
        if (currentXHR) { currentXHR.abort(); }
      });
    }

    // Batch actions
    const btnBatchDL = document.getElementById('btnBatchDownload');
    const btnBatchDel = document.getElementById('btnBatchDelete');
    const btnBatchCancel = document.getElementById('btnBatchCancel');
    if (btnBatchDL) {
      btnBatchDL.addEventListener('click', () => {
        getSelected().forEach(id => {
          const entry = fileEntries.find(e => e.id === id);
          if (entry) downloadFile(id, entry.originalName);
        });
      });
    }
    if (btnBatchDel) {
      btnBatchDel.addEventListener('click', () => {
        const ids = getSelected();
        if (ids.length && confirm(`删除 ${ids.length} 个文件?`)) {
          Promise.allSettled(ids.map(id => fetch(`/api/files/${id}`, { method: 'DELETE' })))
            .then(() => {
              document.querySelectorAll('.file-checkbox').forEach(cb => cb.checked = false);
              updateBatchBar();
              fetchList();
            });
        }
      });
    }
    if (btnBatchCancel) {
      btnBatchCancel.addEventListener('click', () => {
        document.querySelectorAll('.file-checkbox').forEach(cb => cb.checked = false);
        updateBatchBar();
      });
    }

    initDragDrop();
    fetchList();
    startCountdownTimer();
  }

  return { init, fetchList };
})();

// Auto-init on files page (only if dropzone exists)
(function autoInit() {
  const dz = document.getElementById('dropzone');
  if (!dz) return; // Not on files page, skip

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (typeof i18n !== 'undefined') i18n.init();
      files.init();
    });
  } else {
    if (typeof i18n !== 'undefined' && !i18n._inited) { i18n.init(); i18n._inited = true; }
    files.init();
  }
})();
