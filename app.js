(() => {
  const STORAGE_KEY = 'sivcine_community_uploads_v1';
  const FB_STORAGE_KEY = 'sivcine_community_feedback_v1';

  // Anti-inspect & image drag deterrence (preserves input/textarea copy-paste)
  document.addEventListener('contextmenu', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
      e.preventDefault();
    }
  });

  document.addEventListener('dragstart', (e) => {
    if (e.target && e.target.tagName === 'IMG') {
      e.preventDefault();
    }
  });

  document.addEventListener('keydown', (e) => {
    const k = String(e.key || '').toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    if (
      k === 'F12' ||
      (ctrlOrMeta && e.shiftKey && (k === 'I' || k === 'J' || k === 'C')) ||
      (ctrlOrMeta && (k === 'U' || k === 'S')) ||
      (e.metaKey && e.altKey && (k === 'I' || k === 'J' || k === 'C' || k === 'U'))
    ) {
      e.preventDefault();
    }
  });

  let shieldEl = null;
  function updateInspectShield() {
    const isDesktop = window.matchMedia && window.matchMedia('(pointer: fine)').matches && window.screen.width >= 900;
    if (!isDesktop) return;
    const widthGap = window.outerWidth - window.innerWidth > 160;
    const heightGap = window.outerHeight - window.innerHeight > 180;
    const detected = widthGap || heightGap;
    const mainEl = document.querySelector('main');
    if (detected) {
      if (!shieldEl) {
        shieldEl = document.createElement('div');
        shieldEl.className = 'inspect-shield';
        const msg = document.createElement('p');
        msg.textContent = 'Inspect Element dinonaktifkan untuk halaman SIVCINE.';
        shieldEl.appendChild(msg);
        document.body.appendChild(shieldEl);
      }
      shieldEl.hidden = false;
      if (mainEl) mainEl.classList.add('is-shielded');
    } else {
      if (shieldEl) shieldEl.hidden = true;
      if (mainEl) mainEl.classList.remove('is-shielded');
    }
  }
  window.addEventListener('resize', updateInspectShield);
  setInterval(updateInspectShield, 1200);
  updateInspectShield();

  // Interactive LUT preview on Beranda
  const lutPresets = {
    fuji: { label: 'Fuji Eterna', filter: 'contrast(1.04) saturate(1.06)' },
    sony: { label: 'Sony S-Cinetone', filter: 'contrast(1.06) saturate(1.02) brightness(1.02)' },
    leica: { label: 'Leica Urban', filter: 'contrast(1.18) saturate(1.12) brightness(0.97)' },
    kodak: { label: 'Kodak 2383', filter: 'contrast(1.12) saturate(1.14) sepia(0.14)' },
    mono: { label: 'Leica Mono', filter: 'grayscale(1) contrast(1.22)' }
  };

  const sampleImg = document.getElementById('vf-sample-photo');
  const lutLabel = document.getElementById('vf-lut-label');
  const chips = document.querySelectorAll('.lut-chip');

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.getAttribute('data-lut');
      const preset = lutPresets[key];
      if (!preset || !sampleImg || !lutLabel) return;
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
      sampleImg.style.filter = preset.filter;
      lutLabel.textContent = preset.label;
    });
  });

  // Floating navbar mobile toggle
  const menuBtn = document.getElementById('btn-menu-toggle');
  const mobilePanel = document.getElementById('mobile-nav-panel');
  if (menuBtn && mobilePanel) {
    menuBtn.addEventListener('click', () => {
      const open = menuBtn.getAttribute('aria-expanded') === 'true';
      menuBtn.setAttribute('aria-expanded', String(!open));
      mobilePanel.hidden = open;
    });
    mobilePanel.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuBtn.setAttribute('aria-expanded', 'false');
        mobilePanel.hidden = true;
      });
    });
  }

  // Feature category filter tabs (fitur.html)
  const tabs = document.querySelectorAll('.filter-tab');
  const featureCards = document.querySelectorAll('.feature-card');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = tab.getAttribute('data-cat');
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
      featureCards.forEach((card) => {
        const cardCat = card.getAttribute('data-cat');
        card.hidden = !(cat === 'all' || cardCat === cat);
      });
    });
  });

  // Device calibration workbench (unduh.html)
  function detectGpuRenderer() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) return 'WebGL tidak aktif';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (!ext) return 'GPU OpenGL ES';
      const raw = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      return raw ? String(raw).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 42) : 'GPU OpenGL ES';
    } catch {
      return 'GPU OpenGL ES';
    }
  }

  function detectOs() {
    const ua = navigator.userAgent || '';
    if (/Android/i.test(ua)) return 'Android';
    if (/iPhone|iPad/i.test(ua)) return 'iOS (APK khusus Android)';
    if (/Windows/i.test(ua)) return 'Windows Desktop';
    if (/Mac/i.test(ua)) return 'macOS Desktop';
    return 'Linux / Lainnya';
  }

  const osEl = document.getElementById('tel-os');
  if (osEl) {
    const osText = detectOs();
    const gpuText = detectGpuRenderer();
    const screenText = `${window.screen.width}x${window.screen.height} (${window.devicePixelRatio || 1}x)`;
    const ramText = navigator.deviceMemory ? `${navigator.deviceMemory} GB` : 'Standar';

    const setEl = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setEl('tel-os', osText);
    setEl('tel-screen', screenText);
    setEl('tel-gpu', gpuText);
    setEl('tel-ram', ramText);

    const btnCal = document.getElementById('btn-calibrate');
    const iris = document.getElementById('iris-svg');
    const brandSelect = document.getElementById('device-brand');
    const modelInput = document.getElementById('device-model');

    if (btnCal) {
      btnCal.addEventListener('click', () => {
        const brand = brandSelect ? brandSelect.value : 'xiaomi';
        const customModel = modelInput && modelInput.value.trim() ? modelInput.value.trim() : null;
        const isFlagshipGpu = /Adreno \(TM\) (7|8)|Mali-G7|Immortalis|Xclipse/i.test(gpuText);

        const tier = isFlagshipGpu ? '4K 60 NATIVE / GPU-SR READY' : '4K 60 GPU-SR & LIVE PHOTO READY';
        const targetName = customModel || (brand === 'xiaomi' ? 'Xiaomi / Redmi / Poco' : brand.toUpperCase());

        let detail = `Profil ${targetName} siap menjalankan 3-Pass Optical Bokeh, 16 Sensor LUT, Live Photo + Galeri Studio, Pro Manual, dan RAW DNG.`;
        if (brand === 'xiaomi') {
          detail += ' Deteksi lensa auxiliary 0.6x HyperOS aktif otomatis di dalam aplikasi.';
        }

        setEl('cal-tier', tier);
        setEl('cal-title', `Kalibrasi selesai untuk ${targetName}`);
        setEl('cal-desc', detail);
        if (iris) {
          iris.classList.remove('calibrated');
          void iris.offsetWidth;
          iris.classList.add('calibrated');
        }
      });
    }
  }

  // Shared community gallery helpers
  function loadLocalList(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveLocalList(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function safeText(val, maxLen) {
    return String(val || '')
      .replace(/[\u0000-\u001F\u007F<>]/g, ' ')
      .trim()
      .slice(0, maxLen);
  }

  function isSafeImageUrl(url) {
    const u = String(url || '').trim();
    if (!u) return false;
    if (u.startsWith('https://res.cloudinary.com/')) return true;
    if (u.startsWith('samples/')) return true;
    return /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(u);
  }

  function buildSocialMeta(platform, rawHandle) {
    const clean = String(rawHandle || '').replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '').slice(0, 36);
    if (!clean) return null;
    if (platform === 'tiktok') return { text: `TikTok @${clean}`, href: `https://www.tiktok.com/@${clean}` };
    if (platform === 'x') return { text: `X @${clean}`, href: `https://x.com/${clean}` };
    if (platform === 'threads') return { text: `Threads @${clean}`, href: `https://www.threads.net/@${clean}` };
    return { text: `IG @${clean}`, href: `https://instagram.com/${clean}` };
  }

  function createGalleryCard(item, allowDelete, onDeleteDone) {
    if (!item || typeof item !== 'object') return null;
    const rawImgSrc = item.image_url || item.dataUrl;
    if (!isSafeImageUrl(rawImgSrc)) return null;

    const card = document.createElement('article');
    card.className = 'gallery-card';
    card.setAttribute('data-user-upload', '1');

    const img = document.createElement('img');
    img.src = rawImgSrc;
    const creator = safeText(item.creator_name || item.handle || 'Kreator', 40);
    const device = safeText(item.device_model || item.device || '', 64);
    const lut = safeText(item.lut_name || item.lut || 'SIVCINE', 64);
    const caption = safeText(item.caption || '', 140);
    const sPlat = String(item.social_platform || item.socialPlatform || 'ig');
    const sHandle = safeText(item.social_handle || item.socialHandle || '', 48);

    img.alt = `${creator} dengan ${device}`;
    img.width = 960;
    img.height = 1200;

    const meta = document.createElement('div');
    meta.className = 'gallery-card-meta';

    const h3 = document.createElement('h3');
    h3.textContent = creator;

    const devP = document.createElement('p');
    devP.textContent = caption ? `${device} - ${caption}` : device;

    const lutSpan = document.createElement('span');
    lutSpan.className = 'gallery-lut';
    lutSpan.textContent = lut;

    meta.appendChild(h3);
    meta.appendChild(devP);
    meta.appendChild(lutSpan);

    const socialInfo = buildSocialMeta(sPlat, sHandle);
    if (socialInfo) {
      const a = document.createElement('a');
      a.className = 'gallery-social-link';
      a.href = socialInfo.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = socialInfo.text;
      meta.appendChild(a);
    }

    if (allowDelete && item.isLocalOnly) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'gallery-delete-btn';
      delBtn.textContent = 'Hapus dari pratinjau';
      delBtn.addEventListener('click', () => {
        const next = loadLocalList(STORAGE_KEY).filter((u) => u.id !== item.id);
        saveLocalList(STORAGE_KEY, next);
        if (onDeleteDone) onDeleteDone();
      });
      meta.appendChild(delBtn);
    }

    card.appendChild(img);
    card.appendChild(meta);
    return card;
  }

  async function fetchServerGallery() {
    try {
      const res = await fetch('/api/gallery');
      if (!res.ok) return { configured: false, items: [] };
      return await res.json();
    } catch {
      return { configured: false, items: [] };
    }
  }

  function formatKb(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${Math.round(bytes / 1024)} KB`;
  }

  // Render compact showcase on Beranda (max 3 total cards)
  const homeGrid = document.getElementById('home-community-grid');
  if (homeGrid) {
    (async () => {
      const srv = await fetchServerGallery();
      const combined = srv.configured && srv.items.length > 0
        ? srv.items
        : loadLocalList(STORAGE_KEY);
      homeGrid.querySelectorAll('[data-user-upload="1"]').forEach((el) => el.remove());
      combined.slice(0, 2).reverse().forEach((item) => {
        const card = createGalleryCard(item, false, null);
        if (card) homeGrid.insertBefore(card, homeGrid.firstChild);
      });
    })();
  }

  // Upload Foto & Etalase Galeri (upload.html)
  const uploadForm = document.getElementById('upload-form');
  const photoInput = document.getElementById('photo-input');
  const dropzone = document.getElementById('dropzone');
  const dropPlaceholder = document.getElementById('dropzone-placeholder');
  const metaLabel = document.getElementById('upload-meta-label');
  const statusEl = document.getElementById('upload-status');
  const galleryGrid = document.getElementById('community-gallery-grid');

  if (uploadForm && photoInput && dropzone && galleryGrid) {
    let pendingUploadPayload = null;
    let previewImg = null;

    // Visually-lossless WebP encoder: max 2048px edge, q=0.92 high-quality resampling
    function compressVisuallyLossless(file, callback) {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxEdge = 2048;
          let w = img.naturalWidth;
          let h = img.naturalHeight;
          if (w > maxEdge || h > maxEdge) {
            if (w >= h) {
              h = Math.round((h * maxEdge) / w);
              w = maxEdge;
            } else {
              w = Math.round((w * maxEdge) / h);
              h = maxEdge;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            callback(String(reader.result || ''), img.naturalWidth, img.naturalHeight);
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          let outUrl = canvas.toDataURL('image/webp', 0.92);
          if (!outUrl.startsWith('data:image/webp')) {
            outUrl = canvas.toDataURL('image/jpeg', 0.93);
          }
          callback(outUrl, w, h);
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    }

    function handleSelectedFile(file) {
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        if (statusEl) statusEl.textContent = 'Format harus JPG, PNG, atau WebP.';
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        if (statusEl) statusEl.textContent = 'Ukuran foto melebihi batas 15 MB.';
        return;
      }
      if (statusEl) statusEl.textContent = 'Mengompresi WebP visually-lossless…';
      compressVisuallyLossless(file, (dataUrl, outW, outH) => {
        const outBytes = Math.round((dataUrl.length * 3) / 4);
        pendingUploadPayload = { dataUrl, width: outW, height: outH };
        if (!previewImg) {
          previewImg = document.createElement('img');
          previewImg.className = 'upload-preview-img';
          previewImg.alt = 'Pratinjau foto yang akan diunggah';
          dropzone.insertBefore(previewImg, dropPlaceholder);
        }
        previewImg.src = dataUrl;
        previewImg.hidden = false;
        if (dropPlaceholder) dropPlaceholder.hidden = true;
        const sizeLabel = `${formatKb(file.size)} -> ${formatKb(outBytes)} WebP (${outW}x${outH})`;
        if (metaLabel) metaLabel.textContent = sizeLabel;
        if (statusEl) statusEl.textContent = `Siap unggah: ${sizeLabel}`;
      });
    }

    photoInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      handleSelectedFile(file);
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      handleSelectedFile(file);
    });

    async function refreshGalleryGrid() {
      galleryGrid.querySelectorAll('[data-user-upload="1"]').forEach((el) => el.remove());
      const srv = await fetchServerGallery();
      const serverItems = srv.items || [];
      const localItems = loadLocalList(STORAGE_KEY).map((i) => ({ ...i, isLocalOnly: true }));
      const combined = [...serverItems, ...localItems];
      combined.reverse().forEach((item) => {
        const card = createGalleryCard(item, Boolean(item.isLocalOnly), refreshGalleryGrid);
        if (card) galleryGrid.insertBefore(card, galleryGrid.firstChild);
      });
    }

    refreshGalleryGrid();

    uploadForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const handleInput = document.getElementById('creator-handle');
      const socialPlatInput = document.getElementById('social-platform');
      const socialHandleInput = document.getElementById('social-handle');
      const deviceInput = document.getElementById('upload-device');
      const lutSelect = document.getElementById('upload-lut');
      const captionInput = document.getElementById('upload-caption');
      const trapInput = document.getElementById('upload-hp-trap');
      const submitBtn = document.getElementById('btn-submit-photo');

      const creatorName = handleInput ? handleInput.value.trim() : '';
      const socialPlatform = socialPlatInput ? socialPlatInput.value : 'ig';
      const socialHandle = socialHandleInput ? socialHandleInput.value.trim() : '';
      const deviceModel = deviceInput ? deviceInput.value.trim() : '';
      const lutName = lutSelect ? lutSelect.value : 'SIVCINE Custom';
      const caption = captionInput ? captionInput.value.trim() : '';
      const trapVal = trapInput ? trapInput.value : '';

      if (!pendingUploadPayload) {
        if (statusEl) statusEl.textContent = 'Pilih foto terlebih dahulu.';
        return;
      }
      if (!creatorName || !deviceModel || !socialHandle) {
        if (statusEl) statusEl.textContent = 'Isi nama kreator, akun sosmed, dan tipe HP.';
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (statusEl) statusEl.textContent = 'Mengirim ke Kurator AI & Database…';

      let savedToServer = false;
      try {
        const resp = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creatorName,
            socialPlatform,
            socialHandle,
            deviceModel,
            lutName,
            caption,
            width: pendingUploadPayload.width,
            height: pendingUploadPayload.height,
            imageDataUrl: pendingUploadPayload.dataUrl,
            website_hp_trap: trapVal
          })
        });
        const data = await resp.json();
        if (resp.ok && data.ok) {
          savedToServer = true;
          if (statusEl) statusEl.textContent = `Lolos AI & tersimpan: ${data.reason || 'Tayang di galeri!'}`;
        } else if (data.status === 'rejected') {
          if (statusEl) statusEl.textContent = `Ditolak Kurator AI: ${data.reason}`;
          if (submitBtn) submitBtn.disabled = false;
          return;
        }
      } catch {
        // Fallback to browser preview if DATABASE_URL env isn't wired yet
      }

      if (!savedToServer) {
        const list = loadLocalList(STORAGE_KEY);
        list.unshift({
          id: Date.now().toString(36),
          creator_name: creatorName,
          social_platform: socialPlatform,
          social_handle: socialHandle,
          device_model: deviceModel,
          lut_name: lutName,
          caption,
          dataUrl: pendingUploadPayload.dataUrl,
          isLocalOnly: true
        });
        saveLocalList(STORAGE_KEY, list.slice(0, 8));
        if (statusEl) statusEl.textContent = 'Tersimpan di pratinjau browser (DATABASE_URL belum dipasang di Vercel).';
      }

      await refreshGalleryGrid();
      pendingUploadPayload = null;
      uploadForm.reset();
      if (previewImg) {
        previewImg.hidden = true;
        previewImg.removeAttribute('src');
      }
      if (dropPlaceholder) dropPlaceholder.hidden = false;
      if (submitBtn) submitBtn.disabled = false;
    });
  }

  // Community Feedback & Feature Request form (upload.html)
  const fbForm = document.getElementById('feedback-form');
  const fbListEl = document.getElementById('feedback-list');
  const fbStatusEl = document.getElementById('feedback-status');

  if (fbForm && fbListEl) {
    const catLabels = {
      fitur: 'Request Fitur Kamera',
      lut: 'Request LUT Warna Baru',
      saran: 'Saran UI / Galeri',
      bug: 'Laporan Bug Perangkat'
    };

    function createFeedbackCard(item) {
      const card = document.createElement('article');
      card.className = 'feedback-card';
      card.setAttribute('data-fb-card', '1');

      const h3 = document.createElement('h3');
      const cleanName = safeText(item.sender_name, 40);
      const cleanHandle = safeText(item.social_handle, 48);
      const cleanDev = safeText(item.device_model, 64);
      const handleSuffix = cleanHandle ? ` (${cleanHandle})` : '';
      const deviceSuffix = cleanDev ? ` | ${cleanDev}` : '';
      h3.textContent = `${cleanName}${handleSuffix}${deviceSuffix}`;

      const msgP = document.createElement('p');
      msgP.textContent = safeText(item.message, 400);

      const tag = document.createElement('span');
      tag.className = 'feature-tag';
      tag.textContent = catLabels[item.category] || 'Masukan Komunitas';

      card.appendChild(h3);
      card.appendChild(msgP);
      card.appendChild(tag);
      return card;
    }

    async function refreshFeedbackList() {
      let items = [];
      try {
        const res = await fetch('/api/feedback');
        if (res.ok) {
          const data = await res.json();
          if (data.configured) items = data.items || [];
        }
      } catch {
        // Fallback below
      }
      if (items.length === 0) {
        items = loadLocalList(FB_STORAGE_KEY);
      }
      fbListEl.querySelectorAll('[data-fb-card="1"]').forEach((el) => el.remove());
      items.slice(0, 6).reverse().forEach((item) => {
        fbListEl.insertBefore(createFeedbackCard(item), fbListEl.firstChild);
      });
    }

    refreshFeedbackList();

    fbForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('fb-name');
      const socialInput = document.getElementById('fb-social');
      const catSelect = document.getElementById('fb-category');
      const devInput = document.getElementById('fb-device');
      const msgInput = document.getElementById('fb-message');
      const trapInput = document.getElementById('fb-hp-trap');
      const btn = document.getElementById('btn-submit-feedback');

      const senderName = nameInput ? nameInput.value.trim() : '';
      const socialHandle = socialInput ? socialInput.value.trim() : '';
      const category = catSelect ? catSelect.value : 'saran';
      const deviceModel = devInput ? devInput.value.trim() : '';
      const message = msgInput ? msgInput.value.trim() : '';
      const trap = trapInput ? trapInput.value : '';

      if (!senderName || message.length < 4) {
        if (fbStatusEl) fbStatusEl.textContent = 'Isi nama dan masukan minimal 4 karakter.';
        return;
      }

      if (btn) btn.disabled = true;
      if (fbStatusEl) fbStatusEl.textContent = 'Mengirim masukan…';

      let posted = false;
      try {
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderName,
            socialHandle,
            category,
            deviceModel,
            message,
            website_hp_trap: trap
          })
        });
        if (res.ok) {
          posted = true;
          if (fbStatusEl) fbStatusEl.textContent = 'Terima kasih! Masukan tersimpan ke database.';
        }
      } catch {
        // Local fallback below
      }

      if (!posted) {
        const local = loadLocalList(FB_STORAGE_KEY);
        local.unshift({ sender_name: senderName, social_handle: socialHandle, category, device_model: deviceModel, message });
        saveLocalList(FB_STORAGE_KEY, local.slice(0, 10));
        if (fbStatusEl) fbStatusEl.textContent = 'Masukan tercatat di pratinjau lokal (pasang DATABASE_URL di Vercel untuk simpan permanen).';
      }

      await refreshFeedbackList();
      fbForm.reset();
      if (btn) btn.disabled = false;
    });
  }
})();
