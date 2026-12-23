/**
 * =====================================================================
 * FRONTEND: WORD TO VISUAL PPT AI (GitHub Pages)
 * File: app.js (Tanpa Input URL + Ilustrasi Canvas PNG Sesuai Tema)
 * =====================================================================
 */

const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycby45jSnuJ7Yv1qxu433C47LR5mWb6wAY1_7wwdW4OezW5kKiHP3ErjlS6wjKG2aYQhI/exec';

const THEMES = {
  tactical_dark: {
    name: 'Tactical Dark',
    bg: '111915',
    card: '1B2821',
    title: 'F5C451',
    text: 'F1F5F2',
    accent: '2F5D46',
    cssBg: '#111915',
    cssCard: '#1b2821',
    cssTitle: '#f5c451',
    cssText: '#f1f5f2',
    cssAccent: '#2f5d46'
  },
  corporate_blue: {
    name: 'Corporate Blue',
    bg: 'F8FAFC',
    card: 'FFFFFF',
    title: '0F172A',
    text: '334155',
    accent: '1D4ED8',
    cssBg: '#f8fafc',
    cssCard: '#ffffff',
    cssTitle: '#0f172a',
    cssText: '#334155',
    cssAccent: '#1d4ed8'
  },
  modern_slate: {
    name: 'Modern Slate',
    bg: '0F172A',
    card: '1E293B',
    title: '38BDF8',
    text: 'E2E8F0',
    accent: '6366F1',
    cssBg: '#0f172a',
    cssCard: '#1e293b',
    cssTitle: '#38bdf8',
    cssText: '#e2e8f0',
    cssAccent: '#6366f1'
  },
  warm_business: {
    name: 'Warm Business',
    bg: 'FFFBF5',
    card: 'FFF3E4',
    title: '7C2D12',
    text: '431407',
    accent: 'EA580C',
    cssBg: '#fffbf5',
    cssCard: '#fff3e4',
    cssTitle: '#7c2d12',
    cssText: '#431407',
    cssAccent: '#ea580c'
  }
};

let currentDeck = null;

const el = (id) => document.getElementById(id);

function fmtText(str) {
  const s = String(str || '').trim();
  if (!s) return '';
  return el('forceUpperCase')?.checked ? s.toLocaleUpperCase('id-ID') : s;
}

// Ekstrak teks dari file .docx menggunakan mammoth.js
el('docxFile').addEventListener('change', async (e) => {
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

// Buat ilustrasi PNG HD berbasis Canvas sesuai tema (bebas error di preview & PPTX)
function buildThemedArtworkPng(slide, themeId, index) {
  const p = THEMES[themeId] || THEMES.tactical_dark;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');

  // Latar gradasi tema
  const grad = ctx.createLinearGradient(0, 0, 960, 540);
  grad.addColorStop(0, p.cssBg);
  grad.addColorStop(1, p.cssCard);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 540);

  // Ornamen geometris bervariasi per slide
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

  // Bingkai kartu elegan
  ctx.strokeStyle = p.cssTitle;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 864, 444);
  ctx.globalAlpha = 1;

  // Garis aksen kiri
  ctx.fillStyle = p.cssTitle;
  ctx.fillRect(92, 130, 10, 280);

  // Label topik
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

// Konversi sumber gambar apa pun ke PNG Base64 aman (dengan fallback artwork tema)
async function resolveSlidePng(slide, themeId, index) {
  const includeImages = el('includeImages')?.checked !== false;
  if (!includeImages) return null;

  const src = slide.image_url || '';
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(src)) {
    return src;
  }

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

// Generate JSON slide via Apps Script + Gemini AI
el('btnGenerate').addEventListener('click', async () => {
  const text = el('sourceText').value.trim();
  const theme = el('themeSelect').value;
  const slideCount = parseInt(el('slideCount').value, 10) || 8;
  const includeImages = el('includeImages').checked;

  showError('');
  el('exportLinks').classList.add('hidden');

  if (!text) {
    showError('Upload file .docx atau tempel teks dokumen terlebih dahulu.');
    return;
  }

  setLoading(true);
  setStatus('AI sedang menyusun slide...', 'loading');

  try {
    const res = await fetch(DEFAULT_GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'generate_slides_json',
        text,
        theme,
        slideCount,
        includeImages: false, // Artwork HD dibuat lokal agar cepat & bebas timeout
        language: 'Bahasa Indonesia'
      })
    });

    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || 'Gagal membuat slide dari AI.');
    }

    currentDeck = json.data;
    if (includeImages && Array.isArray(currentDeck.slides)) {
      currentDeck.slides.forEach((s, i) => {
        s.image_url = buildThemedArtworkPng(s, theme, i);
      });
    }

    renderSlidesPreview(currentDeck, theme);
    el('btnExportPptx').disabled = false;
    el('btnExportGoogleSlides').disabled = !DEFAULT_GAS_URL;
    setStatus('Slide siap di-export (' + currentDeck.slides.length + ' slide)', 'ok');
  } catch (err) {
    setStatus('Terjadi error', 'error');
    showError(err.message);
  } finally {
    setLoading(false);
  }
});

// Download .PPTX langsung di browser menggunakan PptxGenJS
el('btnExportPptx').addEventListener('click', async () => {
  if (!currentDeck) return;
  const themeId = el('themeSelect').value;
  const palette = THEMES[themeId] || THEMES.tactical_dark;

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

      // Garis aksen atas
      slide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 0, w: 10, h: 0.14, fill: { color: palette.accent }
      });

      const title = fmtText(s.title || currentDeck.deck_title || '');
      const subtitle = fmtText(s.subtitle || '');
      const bullets = Array.isArray(s.bullets) ? s.bullets.map(fmtText).filter(Boolean) : [];

      if (idx === 0 || s.layout === 'cover') {
        slide.addText(title, {
          x: 0.7, y: 1.75, w: 8.6, h: 1.4,
          fontSize: 34, bold: true, color: palette.title, fontFace: 'Arial'
        });
        if (subtitle) {
          slide.addText(subtitle, {
            x: 0.7, y: 3.25, w: 7.8, h: 0.9,
            fontSize: 18, color: palette.text, fontFace: 'Arial'
          });
        }
      } else if (s.layout === 'big-number' && s.metric_value) {
        slide.addText(title, {
          x: 0.6, y: 0.45, w: 8.8, h: 0.7,
          fontSize: 24, bold: true, color: palette.title
        });
        slide.addText(fmtText(s.metric_value), {
          x: 0.6, y: 1.65, w: 4.0, h: 1.5,
          fontSize: 56, bold: true, color: palette.accent
        });
        slide.addText(fmtText(s.metric_label || ''), {
          x: 0.6, y: 3.2, w: 4.0, h: 0.9,
          fontSize: 15, color: palette.text
        });
        if (bullets.length) {
          slide.addText(
            bullets.map((b) => ({ text: b, options: { bullet: true } })),
            { x: 4.9, y: 1.55, w: 4.5, h: 3.4, fontSize: 15, color: palette.text, valign: 'top' }
          );
        }
      } else if (s.layout === 'quote') {
        slide.addText('“' + (title || subtitle) + '”', {
          x: 1.0, y: 1.75, w: 8.0, h: 2.0,
          fontSize: 26, italic: true, bold: true, color: palette.title, align: 'center'
        });
        if (subtitle) {
          slide.addText(subtitle, {
            x: 1.0, y: 3.85, w: 8.0, h: 0.6,
            fontSize: 15, color: palette.text, align: 'center'
          });
        }
      } else if (s.layout === 'two-column' && bullets.length >= 2) {
        slide.addText(title, {
          x: 0.6, y: 0.4, w: 8.8, h: 0.7,
          fontSize: 24, bold: true, color: palette.title
        });
        const mid = Math.ceil(bullets.length / 2);
        const left = bullets.slice(0, mid);
        const right = bullets.slice(mid);
        slide.addShape(pptx.ShapeType.rect, { x: 0.6, y: 1.3, w: 4.25, h: 3.6, fill: { color: palette.card } });
        slide.addShape(pptx.ShapeType.rect, { x: 5.15, y: 1.3, w: 4.25, h: 3.6, fill: { color: palette.card } });
        slide.addText(left.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })), {
          x: 0.85, y: 1.55, w: 3.75, h: 3.1, fontSize: 15, color: palette.text, valign: 'top'
        });
        slide.addText(right.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })), {
          x: 5.4, y: 1.55, w: 3.75, h: 3.1, fontSize: 15, color: palette.text, valign: 'top'
        });
      } else {
        slide.addText(title, {
          x: 0.6, y: 0.4, w: 8.8, h: 0.7,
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
              x: textX, y: 1.35, w: textW, h: 3.6,
              fontSize: 16, color: palette.text, valign: 'top', lineSpacing: 26
            }
          );
        }

        if (hasImg) {
          slide.addImage({
            data: pngData,
            x: imgOnLeft ? 0.6 : 6.05,
            y: 1.4,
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

// Export ke Google Slides lewat Apps Script
el('btnExportGoogleSlides').addEventListener('click', async () => {
  if (!currentDeck) return;
  const theme = el('themeSelect').value;

  setStatus('Membuat Google Slides...', 'loading');
  el('btnExportGoogleSlides').disabled = true;

  try {
    const res = await fetch(DEFAULT_GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'create_google_slides',
        deck: currentDeck,
        theme
      })
    });
    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || 'Gagal membuat Google Slides.');
    }

    const box = el('exportLinks');
    box.classList.remove('hidden');
    box.innerHTML = `
      <div class="font-semibold text-emerald-300">Google Slides berhasil dibuat!</div>
      <div><a href="${json.data.slidesUrl}" target="_blank" class="underline text-[#f5c451]">Buka di Google Slides</a></div>
      <div><a href="${json.data.pptxExportUrl}" target="_blank" class="underline text-sky-300">Download .PPTX dari Google Drive</a></div>
    `;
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
  const container = el('slidesContainer');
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

    card.innerHTML = `
      <div style="height:5px;background:${palette.cssAccent}"></div>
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
  btn.disabled = isLoading;
  btn.textContent = isLoading ? 'Memproses...' : 'Buat Presentasi dengan AI';
}

function setStatus(msg, type) {
  const badge = el('statusBadge');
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
