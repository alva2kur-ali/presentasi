/**
 * =====================================================================
 * FRONTEND: WORD TO VISUAL PPT AI (GitHub Pages)
 * File: app.js (v3.2.1 - Mode Otomatis / Custom Header + Sinkron Log)
 * =====================================================================
 */

const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbyIwB9muiheFfSbH4ZvjT_wpGMkvwZ5TRd9hKgwBX4Fj7BrgwwgEP1y24vRKVkAj86m/exec';

const THEMES = {
  tactical_dark: {
    name: 'Tactical Dark',
    bg: '111915',
    card: '1B2821',
    headerBg: '0B100E',
    title: 'F5C451',
    text: 'F1F5F2',
    accent: '2F5D46',
    cssBg: '#111915',
    cssCard: '#1b2821',
    cssHeaderBg: '#0b100e',
    cssTitle: '#f5c451',
    cssText: '#f1f5f2',
    cssAccent: '#2f5d46'
  },
  corporate_blue: {
    name: 'Corporate Blue',
    bg: 'F8FAFC',
    card: 'FFFFFF',
    headerBg: '0F172A',
    title: '0F172A',
    text: '334155',
    accent: '1D4ED8',
    cssBg: '#f8fafc',
    cssCard: '#ffffff',
    cssHeaderBg: '#0f172a',
    cssTitle: '#0f172a',
    cssText: '#334155',
    cssAccent: '#1d4ed8'
  },
  modern_slate: {
    name: 'Modern Slate',
    bg: '0F172A',
    card: '1E293B',
    headerBg: '090D16',
    title: '38BDF8',
    text: 'E2E8F0',
    accent: '6366F1',
    cssBg: '#0f172a',
    cssCard: '#1e293b',
    cssHeaderBg: '#090d16',
    cssTitle: '#38bdf8',
    cssText: '#e2e8f0',
    cssAccent: '#6366f1'
  },
  warm_business: {
    name: 'Warm Business',
    bg: 'FFFBF5',
    card: 'FFF3E4',
    headerBg: '431407',
    title: '7C2D12',
    text: '431407',
    accent: 'EA580C',
    cssBg: '#fffbf5',
    cssCard: '#fff3e4',
    cssHeaderBg: '#431407',
    cssTitle: '#7c2d12',
    cssText: '#431407',
    cssAccent: '#ea580c'
  }
};

let currentDeck = null;
let customLogoDataUrl = '';

const el = (id) => document.getElementById(id);

function fmtText(str) {
  const s = String(str || '').trim();
  if (!s) return '';
  return el('forceUpperCase')?.checked ? s.toLocaleUpperCase('id-ID') : s;
}

async function parseJsonSafe(res) {
  const raw = await res.text();
  try {
    return JSON.parse(raw);
  } catch (_) {
    const snippet = raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280);
    throw new Error(`Respons server bukan JSON valid (HTTP ${res.status}): ${snippet || 'kosong'}`);
  }
}

async function postGas(payload, timeoutMs = 90000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(DEFAULT_GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
      redirect: 'follow'
    });
    return await parseJsonSafe(res);
  } catch (err) {
    if (err && err.name === 'AbortError') {
      throw new Error('Request ke Apps Script timeout (90 detik). Coba kurangi jumlah slide atau aktifkan cache.');
    }
    throw new Error('Failed to fetch ke Apps Script: cek akses deployment (Anyone), URL /exec, atau koneksi/adblock.');
  } finally {
    clearTimeout(timer);
  }
}

function getTemplateConfig() {
  const mode = el('templateMode')?.value || 'auto';
  const isCustom = mode === 'custom';
  return {
    mode,
    isCustom,
    header: {
      locked: isCustom && (el('lockHeaderAllSlides')?.checked ?? true),
      text: fmtText(el('customHeaderText')?.value || ''),
      tag: fmtText(el('customHeaderTag')?.value || 'HALAMAN'),
      logoDataUrl: isCustom ? customLogoDataUrl : ''
    }
  };
}

function syncCustomPanel() {
  const isCustom = el('templateMode')?.value === 'custom';
  el('customHeaderPanel')?.classList.toggle('hidden', !isCustom);
  if (currentDeck) {
    renderSlidesPreview(currentDeck, el('themeSelect').value);
  }
}

el('templateMode')?.addEventListener('change', syncCustomPanel);
el('themeSelect')?.addEventListener('change', () => {
  if (currentDeck) renderSlidesPreview(currentDeck, el('themeSelect').value);
});
el('forceUpperCase')?.addEventListener('change', () => {
  if (currentDeck) renderSlidesPreview(currentDeck, el('themeSelect').value);
});
el('lockHeaderAllSlides')?.addEventListener('change', () => {
  if (currentDeck) renderSlidesPreview(currentDeck, el('themeSelect').value);
});
el('customHeaderText')?.addEventListener('input', () => {
  if (currentDeck) renderSlidesPreview(currentDeck, el('themeSelect').value);
});
el('customHeaderTag')?.addEventListener('input', () => {
  if (currentDeck) renderSlidesPreview(currentDeck, el('themeSelect').value);
});

el('customLogoFile')?.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const maxDim = 160;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      c.width = Math.max(1, Math.round((img.width || 120) * scale));
      c.height = Math.max(1, Math.round((img.height || 120) * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      customLogoDataUrl = c.toDataURL('image/png');
      if (el('logoStatus')) el('logoStatus').textContent = 'Logo siap: ' + file.name;
      if (currentDeck) renderSlidesPreview(currentDeck, el('themeSelect').value);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

el('btnClearLogo')?.addEventListener('click', () => {
  customLogoDataUrl = '';
  if (el('customLogoFile')) el('customLogoFile').value = '';
  if (el('logoStatus')) el('logoStatus').textContent = 'Belum ada logo custom';
  if (currentDeck) renderSlidesPreview(currentDeck, el('themeSelect').value);
});

el('btnCheckModels')?.addEventListener('click', async () => {
  showError('');
  setStatus('Mengecek model aktif...', 'loading');
  try {
    const res = await fetch(DEFAULT_GAS_URL + '?action=list_models');
    const json = await parseJsonSafe(res);
    if (!json.ok) throw new Error(json.error || 'Gagal mengecek model.');
    const models = Array.isArray(json.models) ? json.models : [];
    const preferred = models.find((m) => /flash/i.test(m)) || models[0] || 'aktif';
    const badge = el('modelBadge');
    if (badge) {
      badge.classList.remove('hidden');
      badge.textContent = 'Model: ' + preferred;
    }
    setStatus('Model aktif terdeteksi (' + (json.count || models.length) + ')', 'ok');
  } catch (err) {
    setStatus('Gagal cek model', 'error');
    showError(err.message);
  }
});

el('docxFile')?.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  showError('');
  setStatus('Membaca file Word...', 'loading');
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    el('sourceText').value = result.value.trim();
    setStatus('File Word berhasil dibaca', 'ok');
  } catch (err) {
    setStatus('Gagal membaca Word', 'error');
    showError('Gagal membaca file .docx: ' + err.message);
  }
});

function buildThemedArtworkPng(slide, themeId, index) {
  const p = THEMES[themeId] || THEMES.tactical_dark;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 960, 540);
  grad.addColorStop(0, p.cssBg);
  grad.addColorStop(1, p.cssCard);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 540);

  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = p.cssAccent;
  if (index % 3 === 0) {
    ctx.beginPath(); ctx.arc(780, 120, 220, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(170, 460, 180, 0, Math.PI * 2); ctx.fill();
  } else if (index % 3 === 1) {
    ctx.fillRect(560, 50, 340, 440);
    ctx.fillStyle = p.cssTitle;
    ctx.fillRect(60, 390, 320, 90);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 540); ctx.lineTo(540, 0); ctx.lineTo(960, 0); ctx.lineTo(420, 540);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = p.cssTitle;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 864, 444);
  ctx.globalAlpha = 1;

  ctx.fillStyle = p.cssTitle;
  ctx.fillRect(92, 130, 10, 280);

  const label = fmtText(slide.image_keyword || slide.title || `SLIDE ${index + 1}`);
  ctx.fillStyle = p.cssTitle;
  ctx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
  wrapCanvasText(ctx, label, 132, 210, 720, 54);

  ctx.fillStyle = p.cssText;
  ctx.globalAlpha = 0.85;
  ctx.font = '600 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`TEMA: ${p.name.toUpperCase()}  •  SLIDE ${index + 1}`, 132, 378);

  return canvas.toDataURL('image/png');
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}

async function resolveSlidePng(slide, themeId, index) {
  const includeImages = el('includeImages')?.checked !== false;
  if (!includeImages) return null;

  const src = slide.image_url || '';
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(src)) return src;

  if (src && !/^data:image\/svg\+xml/i.test(src)) {
    const loaded = await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = img.naturalWidth || 960;
          c.height = img.naturalHeight || 540;
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/png'));
        } catch (_) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    if (loaded) return loaded;
  }

  return buildThemedArtworkPng(slide, themeId, index);
}

el('btnGenerate')?.addEventListener('click', async () => {
  const text = el('sourceText')?.value.trim() || '';
  const title = el('titleInput')?.value.trim() || '';
  const theme = el('themeSelect')?.value || 'tactical_dark';
  const slideCount = Math.max(3, Math.min(20, parseInt(el('slideCount')?.value, 10) || 8));
  const language = el('languageSelect')?.value || 'Bahasa Indonesia';
  const includeImages = Boolean(el('includeImages')?.checked);
  const forceRefresh = Boolean(el('forceRefresh')?.checked);
  const tpl = getTemplateConfig();

  showError('');
  el('exportLinks')?.classList.add('hidden');

  if (!text) {
    showError('Upload file .docx atau tempel teks dokumen terlebih dahulu.');
    return;
  }

  setLoading(true);
  setStatus('AI sedang menyusun slide...', 'loading');

  try {
    const json = await postGas({
      action: 'generate_slides_json',
      text,
      title,
      theme,
      slideCount,
      language,
      includeImages: false,
      forceRefresh,
      templateConfig: {
        mode: tpl.mode,
        header: {
          locked: tpl.header.locked,
          text: tpl.header.text,
          tag: tpl.header.tag
        }
      }
    });

    if (!json.ok) {
      throw new Error(json.error || 'Gagal membuat slide dari AI.');
    }

    currentDeck = json.data;
    if (includeImages && Array.isArray(currentDeck.slides)) {
      currentDeck.slides.forEach((s, i) => {
        s.image_url = buildThemedArtworkPng(s, theme, i);
      });
    }

    if (json.modelUsed) {
      const badge = el('modelBadge');
      if (badge) {
        badge.classList.remove('hidden');
        badge.textContent = 'Model: ' + json.modelUsed;
      }
    }

    renderSlidesPreview(currentDeck, theme);
    if (el('btnExportPptx')) el('btnExportPptx').disabled = false;
    if (el('btnExportGoogleSlides')) el('btnExportGoogleSlides').disabled = !DEFAULT_GAS_URL;
    setStatus('Slide siap di-export (' + currentDeck.slides.length + ' slide)', 'ok');
  } catch (err) {
    setStatus('Terjadi error', 'error');
    showError(err.message);
  } finally {
    setLoading(false);
  }
});

el('btnExportPptx')?.addEventListener('click', async () => {
  if (!currentDeck) return;
  const themeId = el('themeSelect')?.value || 'tactical_dark';
  const palette = THEMES[themeId] || THEMES.tactical_dark;
  const tpl = getTemplateConfig();
  const hasLockedHeader = tpl.header.locked;
  const topOffset = hasLockedHeader ? 0.62 : 0.14;

  setStatus('Membuat file .PPTX...', 'loading');
  el('btnExportPptx').disabled = true;

  try {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    pptx.title = fmtText(currentDeck.deck_title || 'PRESENTASI AI');

    for (let idx = 0; idx < currentDeck.slides.length; idx++) {
      const s = currentDeck.slides[idx];
      const slide = pptx.addSlide();
      slide.background = { color: palette.bg };

      if (hasLockedHeader) {
        slide.addShape(pptx.ShapeType.rect, {
          x: 0, y: 0, w: 10, h: 0.48, fill: { color: palette.headerBg }
        });
        slide.addShape(pptx.ShapeType.rect, {
          x: 0, y: 0.48, w: 10, h: 0.04, fill: { color: palette.title }
        });

        let textX = 0.35;
        if (tpl.header.logoDataUrl) {
          slide.addImage({
            data: tpl.header.logoDataUrl,
            x: 0.25, y: 0.08, w: 0.32, h: 0.32
          });
          textX = 0.68;
        }

        slide.addText(tpl.header.text, {
          x: textX, y: 0.11, w: 7.4, h: 0.26,
          fontSize: 10, bold: true, color: palette.title, fontFace: 'Arial'
        });

        const rightLabel = [tpl.header.tag, `SLIDE ${idx + 1}`].filter(Boolean).join(' • ');
        slide.addText(rightLabel, {
          x: 7.8, y: 0.11, w: 1.95, h: 0.26,
          fontSize: 9, bold: true, color: 'F1F5F2', align: 'right', fontFace: 'Arial'
        });
      } else {
        slide.addShape(pptx.ShapeType.rect, {
          x: 0, y: 0, w: 10, h: 0.14, fill: { color: palette.accent }
        });
      }

      const title = fmtText(s.title || currentDeck.deck_title || '');
      const subtitle = fmtText(s.subtitle || '');
      const bullets = Array.isArray(s.bullets) ? s.bullets.map(fmtText).filter(Boolean) : [];

      if (idx === 0 || s.layout === 'cover') {
        slide.addText(title, {
          x: 0.7, y: topOffset + 1.1, w: 8.6, h: 1.35,
          fontSize: 34, bold: true, color: palette.title, fontFace: 'Arial'
        });
        if (subtitle) {
          slide.addText(subtitle, {
            x: 0.7, y: topOffset + 2.55, w: 7.8, h: 0.9,
            fontSize: 18, color: palette.text, fontFace: 'Arial'
          });
        }
      } else if (s.layout === 'big-number' && s.metric_value) {
        slide.addText(title, {
          x: 0.6, y: topOffset + 0.1, w: 8.8, h: 0.65,
          fontSize: 24, bold: true, color: palette.title
        });
        slide.addText(fmtText(s.metric_value), {
          x: 0.6, y: topOffset + 1.15, w: 4.0, h: 1.4,
          fontSize: 54, bold: true, color: palette.accent
        });
        slide.addText(fmtText(s.metric_label || ''), {
          x: 0.6, y: topOffset + 2.6, w: 4.0, h: 0.85,
          fontSize: 15, color: palette.text
        });
        if (bullets.length) {
          slide.addText(
            bullets.map((b) => ({ text: b, options: { bullet: true } })),
            { x: 4.9, y: topOffset + 1.05, w: 4.5, h: 3.1, fontSize: 15, color: palette.text, valign: 'top' }
          );
        }
      } else if (s.layout === 'quote') {
        slide.addText('“' + (title || subtitle) + '”', {
          x: 1.0, y: topOffset + 1.1, w: 8.0, h: 1.9,
          fontSize: 26, italic: true, bold: true, color: palette.title, align: 'center'
        });
        if (subtitle) {
          slide.addText(subtitle, {
            x: 1.0, y: topOffset + 3.1, w: 8.0, h: 0.6,
            fontSize: 15, color: palette.text, align: 'center'
          });
        }
      } else if (s.layout === 'two-column' && bullets.length >= 2) {
        slide.addText(title, {
          x: 0.6, y: topOffset + 0.1, w: 8.8, h: 0.65,
          fontSize: 24, bold: true, color: palette.title
        });
        const mid = Math.ceil(bullets.length / 2);
        const left = bullets.slice(0, mid);
        const right = bullets.slice(mid);
        const cardY = topOffset + 0.9;
        const cardH = Math.max(2.6, 4.75 - cardY);
        slide.addShape(pptx.ShapeType.rect, { x: 0.6, y: cardY, w: 4.25, h: cardH, fill: { color: palette.card } });
        slide.addShape(pptx.ShapeType.rect, { x: 5.15, y: cardY, w: 4.25, h: cardH, fill: { color: palette.card } });
        slide.addText(left.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })), {
          x: 0.85, y: cardY + 0.22, w: 3.75, h: cardH - 0.4, fontSize: 15, color: palette.text, valign: 'top'
        });
        slide.addText(right.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })), {
          x: 5.4, y: cardY + 0.22, w: 3.75, h: cardH - 0.4, fontSize: 15, color: palette.text, valign: 'top'
        });
      } else {
        slide.addText(title, {
          x: 0.6, y: topOffset + 0.1, w: 8.8, h: 0.65,
          fontSize: 24, bold: true, color: palette.title
        });

        const pngData = await resolveSlidePng(s, themeId, idx);
        const hasImg = Boolean(pngData);
        const imgOnLeft = hasImg && idx % 2 === 1;
        const textX = imgOnLeft ? 4.35 : 0.6;
        const textW = hasImg ? 5.05 : 8.8;

        if (bullets.length > 0) {
          slide.addText(
            bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
            {
              x: textX, y: topOffset + 0.95, w: textW, h: 3.4,
              fontSize: 16, color: palette.text, valign: 'top', lineSpacing: 26
            }
          );
        }

        if (hasImg) {
          slide.addImage({
            data: pngData,
            x: imgOnLeft ? 0.6 : 6.05,
            y: topOffset + 1.0,
            w: 3.35,
            h: 2.55
          });
        }
      }

      if (s.speaker_notes) {
        slide.addNotes(s.speaker_notes);
      }
    }

    const safeName = (currentDeck.deck_title || 'presentasi_ai')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .substring(0, 40);
    await pptx.writeFile({ fileName: safeName + '.pptx' });
    setStatus('File .PPTX berhasil diunduh!', 'ok');
  } catch (err) {
    setStatus('Gagal export PPTX', 'error');
    showError('Export PPTX gagal: ' + err.message);
  } finally {
    el('btnExportPptx').disabled = false;
  }
});

el('btnExportGoogleSlides')?.addEventListener('click', async () => {
  if (!currentDeck) return;
  const theme = el('themeSelect')?.value || 'tactical_dark';
  const tpl = getTemplateConfig();

  setStatus('Membuat Google Slides...', 'loading');
  el('btnExportGoogleSlides').disabled = true;

  try {
    const json = await postGas({
      action: 'create_google_slides',
      deck: currentDeck,
      theme,
      templateConfig: {
        mode: tpl.mode,
        header: {
          locked: tpl.header.locked,
          text: tpl.header.text,
          tag: tpl.header.tag,
          logoDataUrl: tpl.header.logoDataUrl
        }
      }
    });

    if (!json.ok) {
      throw new Error(json.error || 'Gagal membuat Google Slides.');
    }

    const box = el('exportLinks');
    if (box) {
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="font-semibold text-emerald-300">Google Slides berhasil dibuat &amp; dicatat ke Log_Slide!</div>
        <div><a href="${escapeHtml(json.data.slidesUrl)}" target="_blank" class="underline text-[#f5c451]">Buka di Google Slides</a></div>
        <div><a href="${escapeHtml(json.data.pptxExportUrl)}" target="_blank" class="underline text-sky-300">Download .PPTX dari Google Drive</a></div>
      `;
    }
    setStatus('Google Slides siap!', 'ok');
  } catch (err) {
    setStatus('Gagal membuat Google Slides', 'error');
    showError(err.message);
  } finally {
    el('btnExportGoogleSlides').disabled = false;
  }
});

function renderSlidesPreview(deck, themeId) {
  const palette = THEMES[themeId] || THEMES.tactical_dark;
  const tpl = getTemplateConfig();
  const container = el('slidesContainer');
  if (!container) return;
  container.innerHTML = '';

  deck.slides.forEach((s, i) => {
    const card = document.createElement('div');
    card.className = 'rounded-xl overflow-hidden border shadow-md';
    card.style.backgroundColor = palette.cssBg;
    card.style.borderColor = palette.cssAccent;
    card.style.color = palette.cssText;

    const bullets = Array.isArray(s.bullets) ? s.bullets.map(fmtText).filter(Boolean) : [];
    const bulletsHtml = bullets.length
      ? '<ul class="list-disc pl-5 space-y-1 text-sm">' + bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('') + '</ul>'
      : '';

    const imgSrc = s.image_url || (el('includeImages')?.checked ? buildThemedArtworkPng(s, themeId, i) : '');
    const imgHtml = imgSrc
      ? `<img src="${imgSrc}" alt="${escapeHtml(s.image_keyword || 'visual')}" class="w-full sm:w-48 h-28 object-cover rounded-lg border border-white/15 shrink-0" />`
      : '';

    const headerBarHtml = tpl.header.locked
      ? `
        <div class="px-4 py-2 flex items-center justify-between gap-2 border-b" style="background:${palette.cssHeaderBg};border-color:${palette.cssTitle}55">
          <div class="flex items-center gap-2 min-w-0">
            ${tpl.header.logoDataUrl ? `<img src="${tpl.header.logoDataUrl}" alt="logo" class="w-5 h-5 object-contain shrink-0" />` : ''}
            <span class="text-[11px] font-bold tracking-wide truncate" style="color:${palette.cssTitle}">${escapeHtml(tpl.header.text)}</span>
          </div>
          <span class="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-white/10 text-white shrink-0">
            ${escapeHtml([tpl.header.tag, `SLIDE ${i + 1}`].filter(Boolean).join(' • '))}
          </span>
        </div>
      `
      : `<div style="height:5px;background:${palette.cssAccent}"></div>`;

    card.innerHTML = `
      ${headerBarHtml}
      <div class="p-4 space-y-2">
        <div class="flex items-center justify-between text-[11px] opacity-70">
          <span>Slide ${i + 1} · ${escapeHtml(s.layout || 'bullets')}</span>
          <span>${escapeHtml(fmtText(s.image_keyword || ''))}</span>
        </div>
        <h3 class="text-lg font-bold" style="color:${palette.cssTitle}">${escapeHtml(fmtText(s.title || ''))}</h3>
        ${s.subtitle ? `<p class="text-sm opacity-90">${escapeHtml(fmtText(s.subtitle))}</p>` : ''}
        <div class="flex flex-col sm:flex-row gap-4 items-start pt-1">
          <div class="flex-1">
            ${s.layout === 'big-number' && s.metric_value ? `<div class="text-3xl font-extrabold mb-1" style="color:${palette.cssAccent}">${escapeHtml(fmtText(s.metric_value))}</div>` : ''}
            ${bulletsHtml}
          </div>
          ${imgHtml}
        </div>
        ${s.speaker_notes ? `<p class="text-[11px] opacity-60 pt-2 border-t border-white/10"><b>Catatan:</b> ${escapeHtml(s.speaker_notes)}</p>` : ''}
      </div>
    `;
    container.appendChild(card);
  });
}

function setLoading(isLoading) {
  const btn = el('btnGenerate');
  if (!btn) return;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? 'Memproses...' : 'Buat Presentasi dengan AI';
}

function setStatus(msg, type) {
  const badge = el('statusBadge');
  if (!badge) return;
  badge.textContent = msg;
  badge.className = 'px-3 py-1.5 rounded-full text-xs border ';
  if (type === 'loading') {
    badge.className += 'bg-amber-950 border-amber-500/40 text-amber-200';
  } else if (type === 'error') {
    badge.className += 'bg-red-950 border-red-500/40 text-red-200';
  } else {
    badge.className += 'bg-emerald-950 border-emerald-500/40 text-emerald-200';
  }
}

function showError(msg) {
  const box = el('logBox');
  if (!box) return;
  if (!msg) {
    box.classList.add('hidden');
    box.textContent = '';
  } else {
    box.classList.remove('hidden');
    box.textContent = msg;
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

syncCustomPanel();
