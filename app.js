(() => {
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

  // Mobile detached nav toggle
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

  // Feature category filter tabs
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
})();
