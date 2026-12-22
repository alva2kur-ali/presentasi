/**
 * =====================================================================
 * FRONTEND: WORD TO VISUAL PPT AI (GitHub Pages)
 * File: app.js (Fixed: Preview Image + PNG Conversion for PptxGenJS)
 * =====================================================================
 */

const THEMES = {
  tactical_dark: {
    name: 'Tactical Dark',
    bg: '111915',
    card: '1B2821',
    title: 'F5C451',
    text: 'F1F5F2',
    accent: '2F5D46',
    cssBg: '#111915',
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
    cssTitle: '#7c2d12',
    cssText: '#431407',
    cssAccent: '#ea580c'
  }
};

let currentDeck = null;

const el = (id) => document.getElementById(id);

// Muat URL Apps Script yang tersimpan
el('gasUrl').value = localStorage.getItem('word2ppt_gas_url') || '';
el('gasUrl').addEventListener('change', (e) => {
  localStorage.setItem('word2ppt_gas_url', e.target.value.trim());
});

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

// Generate JSON slide via Apps Script + Gemini AI
el('btnGenerate').addEventListener('click', async () => {
  const gasUrl = el('gasUrl').value.trim();
  const text = el('sourceText').value.trim();
  const theme = el('themeSelect').value;
  const slideCount = parseInt(el('slideCount').value, 10) || 8;
  const includeImages = el('includeImages').checked;

  showError('');
  el('exportLinks').classList.add('hidden');

  if (!gasUrl) {
    showError('Masukkan URL Web App Google Apps Script terlebih dahulu.');
    return;
  }
  if (!text) {
    showError('Upload file .docx atau tempel teks dokumen terlebih dahulu.');
    return;
  }

  localStorage.setItem('word2ppt_gas_url', gasUrl);
  setLoading(true);
  setStatus('AI sedang menyusun slide...', 'loading');

  try {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'generate_slides_json',
        text,
        theme,
        slideCount,
        includeImages,
        language: 'Bahasa Indonesia'
      })
    });

    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || 'Gagal membuat slide dari AI.');
    }

    currentDeck = json.data;
    renderSlidesPreview(currentDeck, theme);
    el('btnExportPptx').disabled = false;
    el('btnExportGoogleSlides').disabled = false;
    setStatus('Slide siap di-export (' + currentDeck.slides.length + ' slide)', 'ok');
  } catch (err) {
    setStatus('Terjadi error', 'error');
    showError(err.message);
  } finally {
    setLoading(false);
  }
});

// Helper: Konversi SVG / Data URI / URL gambar ke PNG Base64 agar aman di PptxGenJS
async function toPngDataUrl(src) {
  if (!src) return null;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(src)) {
    return src;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 450;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/png'));
      } catch (_) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Download .PPTX langsung di browser menggunakan PptxGenJS
el('btnExportPptx').addEventListener('click', async () => {
  if (!currentDeck) return;
  const themeId = el('themeSelect').value;
  const palette = THEMES[themeId] || THEMES.tactical_dark;

  setStatus('Menyiapkan gambar & membuat .PPTX...', 'loading');
  el('btnExportPptx').disabled = true;

  try {
    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_16x9';
    pptx.title = currentDeck.deck_title || 'Presentasi AI';

    for (let idx = 0; idx < currentDeck.slides.length; idx++) {
      const s = currentDeck.slides[idx];
      const slide = pptx.addSlide();
      slide.background = { color: palette.bg };

      // Garis aksen atas
      slide.addShape(pptx.ShapeType.rect, {
        x: 0, y: 0, w: 10, h: 0.12, fill: { color: palette.accent }
      });

      if (idx === 0 || s.layout === 'cover') {
        slide.addText(s.title || currentDeck.deck_title || '', {
          x: 0.7, y: 1.8, w: 8.6, h: 1.4,
          fontSize: 34, bold: true, color: palette.title, fontFace: 'Arial'
        });
        if (s.subtitle) {
          slide.addText(s.subtitle, {
            x: 0.7, y: 3.3, w: 7.5, h: 0.8,
            fontSize: 18, color: palette.text, fontFace: 'Arial'
          });
        }
      } else if (s.layout === 'big-number' && s.metric_value) {
        slide.addText(s.title || '', {
          x: 0.6, y: 0.45, w: 8.8, h: 0.7,
          fontSize: 24, bold: true, color: palette.title
        });
        slide.addText(String(s.metric_value), {
          x: 0.6, y: 1.7, w: 4.0, h: 1.6,
          fontSize: 60, bold: true, color: palette.accent
        });
        slide.addText(String(s.metric_label || ''), {
          x: 0.6, y: 3.3, w: 4.0, h: 0.9,
          fontSize: 16, color: palette.text
        });
        if (Array.isArray(s.bullets) && s.bullets.length) {
          slide.addText(
            s.bullets.map((b) => ({ text: b, options: { bullet: true } })),
            { x: 4.9, y: 1.6, w: 4.5, h: 3.3, fontSize: 15, color: palette.text, valign: 'top' }
          );
        }
      } else if (s.layout === 'quote') {
        slide.addText('“' + (s.title || s.subtitle || '') + '”', {
          x: 1.0, y: 1.8, w: 8.0, h: 2.0,
          fontSize: 26, italic: true, bold: true, color: palette.title, align: 'center'
        });
        if (s.subtitle) {
          slide.addText(s.subtitle, {
            x: 1.0, y: 3.9, w: 8.0, h: 0.6,
            fontSize: 15, color: palette.text, align: 'center'
          });
        }
      } else {
        slide.addText(s.title || '', {
          x: 0.6, y: 0.4, w: 8.8, h: 0.7,
          fontSize: 24, bold: true, color: palette.title
        });

        // Konversi gambar ke PNG base64 jika ada
        const pngData = s.image_url ? await toPngDataUrl(s.image_url) : null;
        const hasImg = Boolean(pngData);
        const textWidth = hasImg ? 5.2 : 8.8;
        const bullets = Array.isArray(s.bullets) ? s.bullets : [];

        if (bullets.length > 0) {
          slide.addText(
            bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
            {
              x: 0.6, y: 1.35, w: textWidth, h: 3.6,
              fontSize: 16, color: palette.text, valign: 'top', lineSpacing: 26
            }
          );
        }

        if (hasImg) {
          slide.addImage({
            data: pngData,
            x: 6.1, y: 1.4, w: 3.3, h: 2.7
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
  const gasUrl = el('gasUrl').value.trim();
  const theme = el('themeSelect').value;

  setStatus('Membuat Google Slides...', 'loading');
  el('btnExportGoogleSlides').disabled = true;

  try {
    const res = await fetch(gasUrl, {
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

    const bulletsHtml = Array.isArray(s.bullets) && s.bullets.length
      ? '<ul class="list-disc pl-5 space-y-1 text-sm">' + s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('') + '</ul>'
      : '';

    const imgHtml = s.image_url
      ? `<img src="${s.image_url}" alt="${escapeHtml(s.image_keyword || 'visual')}" class="w-full sm:w-44 h-28 object-cover rounded-lg border border-white/10 shrink-0" />`
      : '';

    card.innerHTML = `
      <div style="height:5px;background:${palette.cssAccent}"></div>
      <div class="p-4 space-y-2">
        <div class="flex items-center justify-between text-[11px] opacity-70">
          <span>Slide ${i + 1} · ${escapeHtml(s.layout || 'bullets')}</span>
          <span>${escapeHtml(s.image_keyword || '')}</span>
        </div>
        <h3 class="text-lg font-bold" style="color:${palette.cssTitle}">${escapeHtml(s.title || '')}</h3>
        ${s.subtitle ? `<p class="text-sm opacity-90">${escapeHtml(s.subtitle)}</p>` : ''}
        <div class="flex flex-col sm:flex-row gap-4 items-start pt-1">
          <div class="flex-1">
            ${s.layout === 'big-number' && s.metric_value ? `<div class="text-3xl font-extrabold mb-1" style="color:${palette.cssAccent}">${escapeHtml(s.metric_value)}</div>` : ''}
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
