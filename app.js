(() => {
  const REPO = 'decantarasgame-eng/decantaras-cafe-releases';
  const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;
  const SITE_URL = 'https://decantarascafe.com.br';

  // ---------------------------------------------------------
  // 1. TRAVA PARA PC (DESKTOP) vs MOBILE / TABLET
  //    Dica para testes do criador no PC: adicione ?preview=mobile na URL
  // ---------------------------------------------------------
  function detectDevice() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') === 'mobile') {
      document.body.classList.remove('is-desktop');
      return;
    }

    const ua = navigator.userAgent || '';
    const isMobileOrTabletUA = /Android|iPhone|iPad|iPod|Mobile|Tablet|Silk|Kindle/i.test(ua)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS

    const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
    const isWideScreen = window.innerWidth >= 1025;

    const isDesktop = !isMobileOrTabletUA && hasFinePointer && isWideScreen;
    document.body.classList.toggle('is-desktop', isDesktop);
  }

  function setupDesktopQR() {
    const qrImg = document.getElementById('desktop-qr');
    const qrUrl = document.getElementById('desktop-qr-url');
    if (!qrImg) return;

    const targetUrl = window.location.hostname.includes('decantarascafe')
      ? SITE_URL
      : window.location.href.split('?')[0];

    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=6&data=${encodeURIComponent(targetUrl)}`;
    if (qrUrl) {
      qrUrl.textContent = targetUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    }
  }

  // ---------------------------------------------------------
  // 2. PLACEHOLDERS AUTOMÁTICOS PARA IMAGENS AINDA NÃO GERADAS
  // ---------------------------------------------------------
  function setupArtPlaceholders() {
    document.querySelectorAll('img.js-art').forEach((img) => {
      const key = img.dataset.placeholder;
      const overlay = key ? document.querySelector(`.placeholder-overlay[data-for="${key}"]`) : null;

      const showPlaceholder = () => {
        img.classList.add('is-missing');
        if (overlay) overlay.classList.add('is-visible');
      };

      const hidePlaceholder = () => {
        img.classList.remove('is-missing');
        if (overlay) overlay.classList.remove('is-visible');
      };

      img.addEventListener('error', showPlaceholder);
      img.addEventListener('load', () => {
        if (img.naturalWidth > 0) hidePlaceholder();
        else showPlaceholder();
      });

      if (img.complete) {
        if (img.naturalWidth === 0) showPlaceholder();
        else hidePlaceholder();
      }
    });
  }

  // ---------------------------------------------------------
  // 3. BUSCA AUTOMÁTICA DO ÚLTIMO APK NO GITHUB RELEASES
  // ---------------------------------------------------------
  function formatMB(bytes) {
    if (!bytes) return '';
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }

  function formatDateBR(iso) {
    if (!iso) return 'Última build Alpha';
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return 'Última build Alpha';
    }
  }

  function applyReleaseData(data) {
    const apkAsset = (data.assets || []).find((a) => /\.apk$/i.test(a.name));
    const downloadUrl = apkAsset ? apkAsset.browser_download_url : (data.html_url || FALLBACK_URL);
    const version = data.tag_name || 'Alpha';
    const sizeText = apkAsset ? formatMB(apkAsset.size) : '';
    const dateText = formatDateBR(data.published_at);

    const heroVersion = document.getElementById('hero-version');
    const apkBtn = document.getElementById('apk-download-btn');
    const apkBtn2 = document.getElementById('apk-download-btn-secondary');
    const apkMeta = document.getElementById('apk-meta');
    const releaseTag = document.getElementById('release-tag');
    const releaseDate = document.getElementById('release-date');
    const releaseName = document.getElementById('release-name');
    const releaseNotes = document.getElementById('release-notes');

    if (heroVersion) heroVersion.textContent = version;
    if (apkBtn) apkBtn.href = downloadUrl;
    if (apkBtn2) apkBtn2.href = downloadUrl;
    if (apkMeta) {
      apkMeta.textContent = [version, sizeText, 'Download direto'].filter(Boolean).join(' • ');
    }
    if (releaseTag) releaseTag.textContent = version;
    if (releaseDate) releaseDate.textContent = `Publicado em ${dateText}`;
    if (releaseName && data.name) releaseName.textContent = data.name;
    if (releaseNotes && data.body && data.body.trim()) {
      releaseNotes.textContent = data.body.trim();
    }
  }

  async function loadLatestRelease() {
    const cacheKey = 'decantaras_latest_release_v1';
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.ts < 10 * 60 * 1000) {
          applyReleaseData(parsed.data);
          return;
        }
      }

      const res = await fetch(API_URL, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
      applyReleaseData(data);
    } catch {
      const apkMeta = document.getElementById('apk-meta');
      if (apkMeta) apkMeta.textContent = 'Toque para baixar a versão mais recente';
    }
  }

  // ---------------------------------------------------------
  // 4. LIGHTBOX DA GALERIA
  // ---------------------------------------------------------
  function setupLightbox() {
    const lightbox = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    const lbClose = document.getElementById('lightbox-close');
    if (!lightbox || !lbImg) return;

    document.querySelectorAll('.gallery-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const innerImg = btn.querySelector('img.js-art');
        if (innerImg && innerImg.classList.contains('is-missing')) return;

        lbImg.src = btn.dataset.lightboxSrc || '';
        lbImg.alt = btn.dataset.lightboxCaption || '';
        if (lbCap) lbCap.textContent = btn.dataset.lightboxCaption || '';
        lightbox.hidden = false;
      });
    });

    const close = () => {
      lightbox.hidden = true;
      lbImg.src = '';
    };

    if (lbClose) lbClose.addEventListener('click', close);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) close();
    });
  }

  // Inicialização
  detectDevice();
  window.addEventListener('resize', detectDevice);
  setupDesktopQR();
  setupArtPlaceholders();
  loadLatestRelease();
  setupLightbox();
})();
