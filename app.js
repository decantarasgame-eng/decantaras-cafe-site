(() => {
  const REPO = 'decantarasgame-eng/decantaras-cafe-releases';
  const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_URL = `https://github.com/${REPO}/releases/latest`;
  const INVITES_API_URL = 'https://decantaras-cafe-api.onrender.com/v1/alpha/invites';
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

  // ---------------------------------------------------------
  // 5. CÓDIGOS DE CONVITE ALPHA (AO VIVO DO SERVIDOR)
  // ---------------------------------------------------------
  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function copyToClipboard(text, btn) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      const original = btn.textContent;
      btn.textContent = '✓ Copiado!';
      btn.classList.add('is-copied');
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('is-copied');
      }, 2000);
    } catch {
      window.prompt('Copie o código abaixo:', text);
    }
  }

  function renderInvites(data) {
    const listEl = document.getElementById('invites-list');
    const counterEl = document.getElementById('invites-counter');
    if (!listEl) return;

    const invites = Array.isArray(data.invites) ? data.invites : [];
    const total = typeof data.total === 'number' ? data.total : invites.length;
    const available = typeof data.available === 'number'
      ? data.available
      : invites.filter((i) => !i.used).length;

    if (counterEl) {
      counterEl.textContent = available > 0
        ? `${available} de ${total} disponíveis`
        : `Todos os ${total} convites foram resgatados`;
    }

    if (invites.length === 0) {
      listEl.innerHTML = '<div class="invites-error">Nenhum código de convite cadastrado no momento.</div>';
      return;
    }

    // Mostra disponíveis primeiro, depois os já resgatados
    const sorted = [...invites].sort((a, b) => Number(Boolean(a.used)) - Number(Boolean(b.used)));

    listEl.innerHTML = sorted.map((item) => {
      const code = escapeHtml(item.code);
      if (item.used) {
        const who = item.claimedByName ? escapeHtml(item.claimedByName) : 'Jogador Alpha';
        return `
          <div class="invite-row invite-row--used">
            <div class="invite-row__info">
              <span class="invite-code">${code}</span>
              <span class="invite-status">Resgatado por <strong>${who}</strong></span>
            </div>
            <span class="invite-used-pill">Usado</span>
          </div>
        `;
      }

      return `
        <div class="invite-row">
          <div class="invite-row__info">
            <span class="invite-code">${code}</span>
            <span class="invite-status">● Disponível para cadastro</span>
          </div>
          <button type="button" class="btn-copy-code" data-code="${code}">Copiar</button>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('.btn-copy-code').forEach((btn) => {
      btn.addEventListener('click', () => copyToClipboard(btn.dataset.code, btn));
    });
  }

  async function loadAlphaInvites() {
    const listEl = document.getElementById('invites-list');
    const counterEl = document.getElementById('invites-counter');
    if (!listEl) return;

    listEl.innerHTML = `
      <div class="invites-loading">
        <span class="spinner" aria-hidden="true"></span>
        <span>Conectando ao servidor para buscar os códigos disponíveis...</span>
      </div>
    `;
    if (counterEl) counterEl.textContent = 'Consultando servidor...';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(INVITES_API_URL, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      renderInvites(data);
    } catch {
      if (counterEl) counterEl.textContent = 'Servidor acordando...';
      listEl.innerHTML = `
        <div class="invites-error">
          Não foi possível carregar os convites agora (o servidor pode estar iniciando). Toque em <strong>Atualizar</strong> em alguns segundos.
        </div>
      `;
    }
  }

  // Inicialização
  detectDevice();
  window.addEventListener('resize', detectDevice);
  setupDesktopQR();
  setupArtPlaceholders();
  loadLatestRelease();
  setupLightbox();
  loadAlphaInvites();

  const refreshBtn = document.getElementById('invites-refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadAlphaInvites);
  }
})();
