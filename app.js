(() => {
  const STORAGE_KEY = 'sivcine_community_uploads_v1';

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
  function loadSavedUploads() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveUploads(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function buildSocialMeta(platform, rawHandle) {
    const clean = String(rawHandle || '').replace(/^@+/, '').replace(/[^a-zA-Z0-9._]/g, '');
    if (!clean) return null;
    if (platform === 'tiktok') {
      return { text: `TikTok @${clean}`, href: `https://www.tiktok.com/@${clean}` };
    }
    if (platform === 'x') {
      return { text: `X @${clean}`, href: `https://x.com/${clean}` };
    }
    if (platform === 'threads') {
      return { text: `Threads @${clean}`, href: `https://www.threads.net/@${clean}` };
    }
    return { text: `IG @${clean}`, href: `https://instagram.com/${clean}` };
  }

  function createGalleryCard(item, allowDelete, onDeleteDone) {
    const card = document.createElement('article');
    card.className = 'gallery-card';
    card.setAttribute('data-user-upload', '1');

    const img = document.createElement('img');
    img.src = item.dataUrl;
    img.alt = `${item.handle} dengan ${item.device}`;
    img.width = 960;
    img.height = 1200;

    const meta = document.createElement('div');
    meta.className = 'gallery-card-meta';

    const h3 = document.createElement('h3');
    h3.textContent = item.handle;

    const devP = document.createElement('p');
    devP.textContent = item.caption ? `${item.device} - ${item.caption}` : item.device;

    const lutSpan = document.createElement('span');
    lutSpan.className = 'gallery-lut';
    lutSpan.textContent = item.lut;

    meta.appendChild(h3);
    meta.appendChild(devP);
    meta.appendChild(lutSpan);

    const socialInfo = buildSocialMeta(item.socialPlatform || 'ig', item.socialHandle);
    if (socialInfo) {
      const a = document.createElement('a');
      a.className = 'gallery-social-link';
      a.href = socialInfo.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = socialInfo.text;
      meta.appendChild(a);
    }

    if (allowDelete) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'gallery-delete-btn';
      delBtn.textContent = 'Hapus dari pratinjau';
      delBtn.addEventListener('click', () => {
        const next = loadSavedUploads().filter((u) => u.id !== item.id);
        saveUploads(next);
        if (onDeleteDone) onDeleteDone();
      });
      meta.appendChild(delBtn);
    }

    card.appendChild(img);
    card.appendChild(meta);
    return card;
  }

  // Render compact showcase on Beranda (max 3 total cards)
  const homeGrid = document.getElementById('home-community-grid');
  if (homeGrid) {
    homeGrid.querySelectorAll('[data-user-upload="1"]').forEach((el) => el.remove());
    const uploads = loadSavedUploads().slice(0, 2);
    uploads.forEach((item) => {
      const card = createGalleryCard(item, false, null);
      homeGrid.insertBefore(card, homeGrid.firstChild);
    });
  }

  // Upload Foto & full Etalase Galeri (upload.html)
  const uploadForm = document.getElementById('upload-form');
  const photoInput = document.getElementById('photo-input');
  const dropzone = document.getElementById('dropzone');
  const dropPlaceholder = document.getElementById('dropzone-placeholder');
  const metaLabel = document.getElementById('upload-meta-label');
  const statusEl = document.getElementById('upload-status');
  const galleryGrid = document.getElementById('community-gallery-grid');

  if (uploadForm && photoInput && dropzone && galleryGrid) {
    let pendingDataUrl = null;
    let previewImg = null;

    function downscaleImageToDataUrl(file, callback) {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 960;
          let w = img.naturalWidth;
          let h = img.naturalHeight;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            callback(reader.result, img.naturalWidth, img.naturalHeight);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          callback(canvas.toDataURL('image/jpeg', 0.84), img.naturalWidth, img.naturalHeight);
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
      downscaleImageToDataUrl(file, (dataUrl, origW, origH) => {
        pendingDataUrl = dataUrl;
        if (!previewImg) {
          previewImg = document.createElement('img');
          previewImg.className = 'upload-preview-img';
          previewImg.alt = 'Pratinjau foto yang akan diunggah';
          dropzone.insertBefore(previewImg, dropPlaceholder);
        }
        previewImg.src = dataUrl;
        previewImg.hidden = false;
        if (dropPlaceholder) dropPlaceholder.hidden = true;
        if (metaLabel) metaLabel.textContent = `${file.name} (${origW}x${origH})`;
        if (statusEl) statusEl.textContent = `Foto siap: ${origW}x${origH}`;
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

    function renderSavedUploads() {
      galleryGrid.querySelectorAll('[data-user-upload="1"]').forEach((el) => el.remove());
      const list = loadSavedUploads();
      list.forEach((item) => {
        const card = createGalleryCard(item, true, renderSavedUploads);
        galleryGrid.insertBefore(card, galleryGrid.firstChild);
      });
    }

    renderSavedUploads();

    uploadForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const handleInput = document.getElementById('creator-handle');
      const socialPlatInput = document.getElementById('social-platform');
      const socialHandleInput = document.getElementById('social-handle');
      const deviceInput = document.getElementById('upload-device');
      const lutSelect = document.getElementById('upload-lut');
      const captionInput = document.getElementById('upload-caption');

      const handle = handleInput ? handleInput.value.trim() : '';
      const socialPlatform = socialPlatInput ? socialPlatInput.value : 'ig';
      const socialHandle = socialHandleInput ? socialHandleInput.value.trim() : '';
      const device = deviceInput ? deviceInput.value.trim() : '';
      const lut = lutSelect ? lutSelect.value : 'SIVCINE Custom';
      const caption = captionInput ? captionInput.value.trim() : '';

      if (!pendingDataUrl) {
        if (statusEl) statusEl.textContent = 'Pilih foto terlebih dahulu.';
        return;
      }
      if (!handle || !device || !socialHandle) {
        if (statusEl) statusEl.textContent = 'Isi nama kreator, akun sosmed, dan tipe HP.';
        return;
      }

      const list = loadSavedUploads();
      list.unshift({
        id: Date.now().toString(36),
        handle,
        socialPlatform,
        socialHandle,
        device,
        lut,
        caption,
        dataUrl: pendingDataUrl
      });

      if (!saveUploads(list.slice(0, 12))) {
        if (statusEl) statusEl.textContent = 'Memori browser penuh. Hapus sebagian foto pratinjau.';
        return;
      }

      renderSavedUploads();
      pendingDataUrl = null;
      uploadForm.reset();
      if (previewImg) {
        previewImg.hidden = true;
        previewImg.removeAttribute('src');
      }
      if (dropPlaceholder) dropPlaceholder.hidden = false;
      if (statusEl) statusEl.textContent = 'Foto & akun sosmed ditampilkan di Etalase Komunitas.';
    });
  }
})();
