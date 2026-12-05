// =========================================================================
// Smart Farming Bangladesh - Hardware Performance & Graphics Manager
// Tuned for Intel Core i5-7300U / 8GB RAM / Intel HD Graphics 620
// =========================================================================
(function (global) {
  const STORAGE_KEY = 'smartfarm_gfx_quality';
  const LANG_KEY = 'smartfarm_lang';

  const PROFILES = {
    low: {
      labelBn: 'লো (দ্রুত গতি — Intel HD 620 ব্যাটারি)',
      labelEn: 'Low (Performance)',
      pixelRatio: 1.0,
      shadows: false,
      shadowMapSize: 512,
      cropMultiplier: 0.4,
      rainCount: 150,
      sprayCount: 35,
      antialias: false
    },
    medium: {
      labelBn: 'মিডিয়াম (সুষম মান ও গতি)',
      labelEn: 'Medium (Balanced)',
      pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
      shadows: true,
      shadowMapSize: 1024,
      cropMultiplier: 0.72,
      rainCount: 320,
      sprayCount: 70,
      antialias: true
    },
    high: {
      labelBn: 'হাই (সর্বোচ্চ ভিজ্যুয়াল মান)',
      labelEn: 'High (Maximum)',
      pixelRatio: Math.min(window.devicePixelRatio || 1, 2.0),
      shadows: true,
      shadowMapSize: 2048,
      cropMultiplier: 1.0,
      rainCount: 540,
      sprayCount: 120,
      antialias: true
    }
  };

  let reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let currentQuality = localStorage.getItem(STORAGE_KEY) || (reducedMotion ? 'low' : 'medium');
  if (!PROFILES[currentQuality]) currentQuality = 'medium';

  let currentLang = localStorage.getItem(LANG_KEY) || 'bn';
  let modalPaused = false;
  let tabPaused = document.visibilityState === 'hidden';
  const qualityListeners = new Set();
  const pauseListeners = new Set();

  function supportsWebGL() {
    try {
      const testCanvas = document.createElement('canvas');
      return !!(
        window.WebGLRenderingContext &&
        (testCanvas.getContext('webgl2') ||
          testCanvas.getContext('webgl') ||
          testCanvas.getContext('experimental-webgl'))
      );
    } catch (_) {
      return false;
    }
  }

  function notifyPause() {
    const paused = modalPaused || tabPaused;
    pauseListeners.forEach((fn) => {
      try {
        fn(paused);
      } catch (_) {}
    });
  }

  document.addEventListener('visibilitychange', () => {
    tabPaused = document.visibilityState === 'hidden';
    notifyPause();
  });

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.addEventListener) {
      mq.addEventListener('change', (e) => {
        reducedMotion = e.matches;
      });
    }
  }

  global.SmartFarmPerf = {
    getQuality: () => currentQuality,
    getProfile: () => PROFILES[currentQuality] || PROFILES.medium,
    getAllProfiles: () => PROFILES,
    isReducedMotion: () => reducedMotion,
    isPaused: () => modalPaused || tabPaused,
    supportsWebGL,
    getLang: () => currentLang,
    setLang(lang) {
      currentLang = lang === 'en' ? 'en' : 'bn';
      localStorage.setItem(LANG_KEY, currentLang);
      return currentLang;
    },
    setQuality(level) {
      if (!PROFILES[level]) return;
      currentQuality = level;
      localStorage.setItem(STORAGE_KEY, level);
      qualityListeners.forEach((fn) => {
        try {
          fn(level, PROFILES[level]);
        } catch (_) {}
      });
    },
    setModalPaused(flag) {
      modalPaused = !!flag;
      notifyPause();
    },
    onQualityChange(fn) {
      qualityListeners.add(fn);
      return () => qualityListeners.delete(fn);
    },
    onPauseChange(fn) {
      pauseListeners.add(fn);
      return () => pauseListeners.delete(fn);
    }
  };
})(window);
