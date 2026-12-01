/* Muda — conversión de imágenes 100 % en el navegador. Sin dependencias. */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const FORMATS = [
    { id: 'webp', label: 'WebP', mime: 'image/webp', ext: 'webp', lossy: true, alpha: true, ink: 'var(--cian)' },
    { id: 'avif', label: 'AVIF', mime: 'image/avif', ext: 'avif', lossy: true, alpha: true, ink: 'var(--magenta)' },
    { id: 'jpeg', label: 'JPG', mime: 'image/jpeg', ext: 'jpg', lossy: true, alpha: false, ink: 'var(--amarillo)' },
    { id: 'png', label: 'PNG', mime: 'image/png', ext: 'png', lossy: false, alpha: true, ink: 'var(--cian)' },
    { id: 'ico', label: 'ICO', mime: 'image/x-icon', ext: 'ico', lossy: false, alpha: true, ink: 'var(--magenta)' },
    { id: 'bmp', label: 'BMP', mime: 'image/bmp', ext: 'bmp', lossy: false, alpha: false, ink: 'var(--amarillo)' },
    { id: 'pdf', label: 'PDF', mime: 'application/pdf', ext: 'pdf', lossy: true, alpha: false, ink: 'var(--cian)' },
  ];
  const HINTS = {
    webp: 'WebP: la mejor opción general para web. Pesa mucho menos que JPG y PNG.',
    avif: 'AVIF: la compresión más alta. Tarda un poco más en crearse.',
    jpeg: 'JPG: compatible con todo. Las zonas transparentes se rellenan con el color de fondo.',
    png: 'PNG: sin pérdida de calidad. Ideal para capturas y logos; pesa más.',
    ico: 'ICO: crea un ícono con tamaños de 16, 32, 48, 64, 128 y 256 px. Las imágenes no cuadradas se centran.',
    bmp: 'BMP: sin compresión. Solo úsalo si un programa antiguo lo pide.',
    pdf: 'PDF: un documento por imagen, o todas unidas con «Unir en un PDF».',
  };

  const state = {
    target: 'webp',
    quality: 0.85,
    maxWidth: 0,
    bg: '#ffffff',
    items: [],
    seq: 0,
    busy: false,
    dirty: false,
  };

  // ---------- Utilidades ----------
  const fmtBytes = (n) => {
    if (n == null) return '—';
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
    return `${(n / 1048576).toFixed(n < 10485760 ? 2 : 1)} MB`;
  };
  const baseName = (name) => name.replace(/\.[^.]+$/, '') || 'imagen';
  const extOf = (file) => {
    const m = /\.([a-z0-9]+)$/i.exec(file.name || '');
    if (m) return m[1].toLowerCase().replace('jpeg', 'jpg');
    return (file.type.split('/')[1] || 'img').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  };
  const fmtById = (id) => FORMATS.find((f) => f.id === id);
  const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 3200);
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  const canvasToBlob = (canvas, mime, q) => new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('El navegador no pudo crear el archivo.'))), mime, q));

  async function canEncode(mime) {
    const c = document.createElement('canvas'); c.width = c.height = 2;
    try { const b = await canvasToBlob(c, mime, 0.8); return b.type === mime; } catch { return false; }
  }

  // ---------- Decodificación ----------
  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        const ext = extOf(file);
        if (ext === 'heic' || ext === 'heif') reject(new Error('Este navegador no abre HEIC. Ábrela en Safari o expórtala como JPG desde el teléfono.'));
        else if (ext === 'tif' || ext === 'tiff') reject(new Error('Este navegador no abre TIFF. Prueba con Safari.'));
        else reject(new Error('No se pudo abrir este archivo como imagen.'));
      };
      img.src = url;
    });
  }

  function naturalSize(img) {
    let w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) { w = 1024; h = 1024; } // SVG sin dimensiones
    return { w, h };
  }

  // ---------- Codificadores propios ----------
  function encodeBMP(canvas) {
    const { width: w, height: h } = canvas;
    const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    const rowSize = Math.ceil((w * 3) / 4) * 4;
    const size = 54 + rowSize * h;
    const buf = new ArrayBuffer(size);
    const v = new DataView(buf);
    v.setUint8(0, 0x42); v.setUint8(1, 0x4d);
    v.setUint32(2, size, true); v.setUint32(10, 54, true);
    v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true);
    v.setUint16(26, 1, true); v.setUint16(28, 24, true);
    v.setUint32(34, rowSize * h, true); v.setInt32(38, 2835, true); v.setInt32(42, 2835, true);
    const out = new Uint8Array(buf);
    for (let y = 0; y < h; y++) {
      let o = 54 + (h - 1 - y) * rowSize;
      let i = y * w * 4;
      for (let x = 0; x < w; x++, i += 4) { out[o++] = data[i + 2]; out[o++] = data[i + 1]; out[o++] = data[i]; }
    }
    return new Blob([buf], { type: 'image/bmp' });
  }

  async function encodeICO(img) {
    const { w, h } = naturalSize(img);
    const sizes = [16, 32, 48, 64, 128, 256];
    const pngs = [];
    for (const s of sizes) {
      const c = document.createElement('canvas'); c.width = c.height = s;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      const k = Math.min(s / w, s / h);
      const dw = Math.max(1, Math.round(w * k)), dh = Math.max(1, Math.round(h * k));
      ctx.drawImage(img, Math.round((s - dw) / 2), Math.round((s - dh) / 2), dw, dh);
      pngs.push(new Uint8Array(await (await canvasToBlob(c, 'image/png')).arrayBuffer()));
    }
    const head = new DataView(new ArrayBuffer(6 + 16 * sizes.length));
    head.setUint16(2, 1, true); head.setUint16(4, sizes.length, true);
    let offset = 6 + 16 * sizes.length;
    sizes.forEach((s, i) => {
      const p = 6 + i * 16;
      head.setUint8(p, s >= 256 ? 0 : s); head.setUint8(p + 1, s >= 256 ? 0 : s);
      head.setUint16(p + 4, 1, true); head.setUint16(p + 6, 32, true);
      head.setUint32(p + 8, pngs[i].length, true); head.setUint32(p + 12, offset, true);
      offset += pngs[i].length;
    });
    return new Blob([head.buffer, ...pngs], { type: 'image/x-icon' });
  }

  // PDF mínimo con imágenes JPEG incrustadas (DCTDecode). Una página por imagen.
  function buildPDF(pages) {
    const enc = new TextEncoder();
    const chunks = []; const offsets = []; let len = 0;
    const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); len += b.length; };
    const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };

    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const n = pages.length;
    const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
    pages.forEach((p, i) => {
      const pg = 3 + i * 3, im = pg + 1, ct = pg + 2;
      const W = +(p.w * 0.75).toFixed(2), H = +(p.h * 0.75).toFixed(2);
      const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
      obj(pg, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
      obj(im, () => {
        push(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
        push(p.jpeg); push('\nendstream');
      });
      obj(ct, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    });
    const total = 3 + n * 3;
    const xref = len;
    let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
    for (let i = 1; i < total; i++) x += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    push(x);
    push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  // ZIP sin compresión (las imágenes ya vienen comprimidas).
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

  async function buildZip(files) {
    const enc = new TextEncoder();
    const parts = []; const central = []; let offset = 0;
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const f of files) {
      const data = new Uint8Array(await f.blob.arrayBuffer());
      const name = enc.encode(f.name);
      const crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true);
      lh.setUint16(26, name.length, true);
      parts.push(lh.buffer, name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, offset, true);
      central.push(ch.buffer, name);
      offset += 30 + name.length + data.length;
    }
    const cdSize = central.reduce((s, b) => s + (b.byteLength ?? b.length), 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
  }

  // ---------- Conversión ----------
  function drawTo(img, opts) {
    const { w, h } = naturalSize(img);
    let tw = w, th = h;
    if (opts.maxWidth && w > opts.maxWidth) { tw = opts.maxWidth; th = Math.max(1, Math.round(h * (opts.maxWidth / w))); }
    const c = document.createElement('canvas'); c.width = tw; c.height = th;
    const ctx = c.getContext('2d');
    if (!opts.alpha) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, tw, th); }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, tw, th);
    return c;
  }

  async function convertItem(item) {
    const f = fmtById(state.target);
    const opts = { maxWidth: state.maxWidth, bg: state.bg, alpha: f.alpha };
    let blob, w, h;
    if (f.id === 'ico') {
      blob = await encodeICO(item.img); w = h = 256;
    } else {
      const canvas = drawTo(item.img, opts);
      w = canvas.width; h = canvas.height;
      if (f.id === 'bmp') blob = encodeBMP(canvas);
      else if (f.id === 'pdf') {
        const jpeg = await canvasToBlob(canvas, 'image/jpeg', state.quality);
        item.jpeg = new Uint8Array(await jpeg.arrayBuffer());
        blob = buildPDF([{ jpeg: item.jpeg, w, h }]);
      } else blob = await canvasToBlob(canvas, f.mime, f.lossy ? state.quality : undefined);
    }
    return { blob, w, h, fmt: f.id, name: `${baseName(item.file.name)}.${f.ext}` };
  }

  async function runQueue() {
    if (state.busy) { state.dirty = true; return; }
    state.busy = true;
    do {
      state.dirty = false;
      const signature = settingsKey();
      for (const item of state.items) {
        if (state.dirty) break;
        if (item.error || !item.img || item.key === signature) continue;
        item.pending = true; item.convError = null; renderItem(item);
        try {
          const out = await convertItem(item);
          if (item.outUrl) URL.revokeObjectURL(item.outUrl);
          item.out = out; item.key = signature; item.outUrl = null;
        } catch (e) {
          item.convError = e.message || 'No se pudo convertir.';
        }
        item.pending = false; renderItem(item);
        await new Promise((r) => setTimeout(r)); // ceder el hilo para no congelar la interfaz
      }
    } while (state.dirty);
    state.busy = false;
    renderSummary();
  }

  const settingsKey = () => `${state.target}|${state.quality}|${state.maxWidth}|${state.bg}`;
  let debounce;
  const scheduleRun = () => { clearTimeout(debounce); debounce = setTimeout(() => { state.dirty = true; runQueue(); }, 180); };

  async function addFiles(fileList) {
    const files = [...fileList].filter((f) => f.type.startsWith('image/') || /\.(svg|ico|bmp|avif|heic|heif|tiff?)$/i.test(f.name));
    if (!files.length) { toast('Esos archivos no son imágenes.'); return; }
    $('#tray').hidden = false;
    for (const file of files) {
      const item = { id: ++state.seq, file, img: null, url: null, error: null, out: null, key: null, pending: true };
      state.items.push(item);
      $('#sheet').appendChild(rowFor(item));
      try {
        const { img, url } = await loadImage(file);
        item.img = img; item.url = url;
      } catch (e) { item.error = e.message; item.pending = false; }
      renderItem(item);
    }
    renderSummary();
    if (files.length && window.matchMedia('(max-width: 960px)').matches) $('#tray').scrollIntoView({ behavior: 'smooth', block: 'start' });
    runQueue();
  }

  // ---------- Interfaz ----------
  const ICONS = {
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/></svg>',
    cmp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 3v18"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };
  const ARROW = '<svg class="arrow" viewBox="0 0 18 10" aria-hidden="true"><path d="M0 5h16m-4-4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

  function rowFor(item) {
    const li = document.createElement('li');
    li.className = 'item'; li.dataset.id = item.id;
    return li;
  }

  function renderItem(item) {
    const li = document.querySelector(`.item[data-id="${item.id}"]`);
    if (!li) return;
    const from = extOf(item.file).toUpperCase();
    const to = item.out ? fmtById(item.out.fmt).label : fmtById(state.target).label;
    const before = item.file.size;
    const after = item.out?.blob.size;
    let delta = '';
    if (after != null && !item.pending) {
      const pct = Math.round((1 - after / before) * 100);
      delta = pct >= 0
        ? `<div class="delta delta--down">${pct}% menos</div>`
        : `<div class="delta delta--up">${Math.abs(pct)}% más</div>`;
    }
    const err = item.error || item.convError;
    const canCmp = item.out && ['webp', 'avif', 'jpeg', 'png', 'bmp'].includes(item.out.fmt);
    const dims = item.out ? `${item.out.w} × ${item.out.h} px` : (item.img ? `${naturalSize(item.img).w} × ${naturalSize(item.img).h} px` : '');
    li.innerHTML = `
      <div class="thumb">${item.url ? `<img src="${item.url}" alt="">` : ''}</div>
      <div class="meta">
        <div class="name" title="${escapeHtml(item.file.name)}">${escapeHtml(item.file.name)}</div>
        <div class="route"><span class="tag">${escapeHtml(from)}</span>${ARROW}<span class="tag tag--to">${to}</span><span>${dims}</span></div>
        ${err ? `<div class="state-err">${escapeHtml(err)}</div>` : ''}
        ${item.pending && !err ? '<div class="progress" aria-label="Convirtiendo"></div>' : ''}
      </div>
      <div class="sizes">
        <div>${fmtBytes(before)}</div>
        ${after != null && !item.pending ? `<div class="after">${fmtBytes(after)}</div>${delta}` : ''}
      </div>
      <div class="item-actions">
        <button type="button" class="icon-btn icon-btn--main" data-act="down" aria-label="Descargar ${escapeHtml(item.out?.name || '')}" ${item.out && !item.pending ? '' : 'disabled'}>${ICONS.down}</button>
        <button type="button" class="icon-btn" data-act="cmp" aria-label="Comparar con el original" ${canCmp && !item.pending ? '' : 'disabled'}>${ICONS.cmp}</button>
        <button type="button" class="icon-btn" data-act="del" aria-label="Quitar ${escapeHtml(item.file.name)}">${ICONS.x}</button>
      </div>`;
  }

  function renderSummary() {
    const ok = state.items.filter((i) => i.out && !i.pending);
    const n = state.items.length;
    $('#trayTitle').textContent = n === 1 ? '1 imagen' : `${n} imágenes`;
    const before = ok.reduce((s, i) => s + i.file.size, 0);
    const after = ok.reduce((s, i) => s + i.out.blob.size, 0);
    let txt = '';
    if (ok.length) {
      const pct = Math.round((1 - after / before) * 100);
      txt = `${fmtBytes(before)} antes, ${fmtBytes(after)} después. ` + (pct >= 0 ? `Ahorraste ${pct} %.` : `El resultado pesa ${Math.abs(pct)} % más.`);
    }
    $('#summary').textContent = txt;
    $('#downloadAll').disabled = !ok.length || state.busy;
    $('#mergePdf').hidden = state.target !== 'pdf' || ok.length < 2;
    if (!n) $('#tray').hidden = true;
  }

  function removeItem(id) {
    const i = state.items.findIndex((x) => x.id === id);
    if (i < 0) return;
    const [item] = state.items.splice(i, 1);
    if (item.url) URL.revokeObjectURL(item.url);
    document.querySelector(`.item[data-id="${id}"]`)?.remove();
    renderSummary();
  }

  // Comparador antes/después
  const cmp = { dlg: $('#compare'), urls: [] };
  function openCompare(item) {
    cmp.urls.forEach(URL.revokeObjectURL);
    const b = URL.createObjectURL(item.out.blob);
    cmp.urls = [b];
    $('#cmpA').src = item.url; $('#cmpB').src = b;
    $('#compareTitle').textContent = item.file.name;
    $('#cmpTagA').textContent = `Original ${fmtBytes(item.file.size)}`;
    $('#cmpTagB').textContent = `${fmtById(item.out.fmt).label} ${fmtBytes(item.out.blob.size)}`;
    setPos(50);
    cmp.dlg.showModal();
  }
  function setPos(p) {
    p = Math.max(0, Math.min(100, p));
    $('#compareStage').style.setProperty('--pos', `${p}%`);
    $('#cmpRange').value = p;
  }

  // ---------- Inicio ----------
  async function init() {
    const grid = $('#formatGrid');
    const support = {};
    for (const f of FORMATS) support[f.id] = ['webp', 'avif'].includes(f.id) ? await canEncode(f.mime) : true;
    if (!support.webp) state.target = 'jpeg';
    // Las páginas de conversión fijan el formato de salida con <body data-target="...">.
    const preset = document.body.dataset.target;
    if (preset && support[preset]) state.target = preset;
    grid.innerHTML = FORMATS.map((f) => `
      <label class="fmt" style="--fmt-ink:${f.ink}" title="${support[f.id] ? HINTS[f.id] : `Tu navegador no puede crear ${f.label}`}">
        <input type="radio" name="fmt" value="${f.id}" ${f.id === state.target ? 'checked' : ''} ${support[f.id] ? '' : 'disabled'}>
        <span>${f.label}</span>
      </label>`).join('');
    syncControls();

    grid.addEventListener('change', (e) => { state.target = e.target.value; syncControls(); refreshLabels(); scheduleRun(); });
    $('#quality').addEventListener('input', (e) => { state.quality = e.target.value / 100; $('#qualityOut').textContent = e.target.value; scheduleRun(); });
    $('#maxWidth').addEventListener('input', (e) => { const v = parseInt(e.target.value, 10); state.maxWidth = v > 0 ? v : 0; scheduleRun(); });
    $('#bg').addEventListener('input', (e) => { state.bg = e.target.value; $('#bgHex').textContent = e.target.value.toUpperCase(); scheduleRun(); });

    $('#file').addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });
    const drop = $('#drop');
    let depth = 0;
    window.addEventListener('dragenter', (e) => { if (e.dataTransfer?.types.includes('Files')) { depth++; drop.classList.add('is-over'); } });
    window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) drop.classList.remove('is-over'); });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => { e.preventDefault(); depth = 0; drop.classList.remove('is-over'); if (e.dataTransfer?.files.length) addFiles(e.dataTransfer.files); });
    window.addEventListener('paste', (e) => {
      const files = [...(e.clipboardData?.items || [])].filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter(Boolean)
        .map((f, k) => (f.name && f.name !== 'image.png') ? f : new File([f], `captura-${Date.now()}-${k}.${(f.type.split('/')[1] || 'png')}`, { type: f.type }));
      if (files.length) { addFiles(files); toast(files.length === 1 ? 'Imagen pegada.' : `${files.length} imágenes pegadas.`); }
    });

    $('#sheet').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]'); if (!btn) return;
      const item = state.items.find((x) => x.id === +btn.closest('.item').dataset.id); if (!item) return;
      if (btn.dataset.act === 'down' && item.out) download(item.out.blob, item.out.name);
      if (btn.dataset.act === 'cmp' && item.out) openCompare(item);
      if (btn.dataset.act === 'del') removeItem(item.id);
    });

    $('#clearAll').addEventListener('click', () => { [...state.items].forEach((i) => removeItem(i.id)); });
    $('#downloadAll').addEventListener('click', async () => {
      const ok = state.items.filter((i) => i.out && !i.pending);
      if (!ok.length) return;
      if (ok.length === 1) { download(ok[0].out.blob, ok[0].out.name); return; }
      const btn = $('#downloadAll'); btn.disabled = true; btn.textContent = 'Preparando .zip…';
      const used = new Map();
      const files = ok.map((i) => {
        let name = i.out.name; const c = used.get(name) || 0; used.set(name, c + 1);
        if (c) name = name.replace(/(\.[^.]+)$/, ` (${c})$1`);
        return { name, blob: i.out.blob };
      });
      download(await buildZip(files), `muda-${fmtById(state.target).ext}-${ok.length}.zip`);
      btn.disabled = false; btn.textContent = 'Descargar todas (.zip)';
      toast('Descarga lista.');
    });
    $('#mergePdf').addEventListener('click', () => {
      const pages = state.items.filter((i) => i.out?.fmt === 'pdf' && i.jpeg).map((i) => ({ jpeg: i.jpeg, w: i.out.w, h: i.out.h }));
      if (pages.length) { download(buildPDF(pages), `muda-${pages.length}-paginas.pdf`); toast(`PDF de ${pages.length} páginas listo.`); }
    });

    // Comparador: arrastre con puntero y teclado vía el control deslizante
    const stage = $('#compareStage');
    const move = (e) => { const r = stage.getBoundingClientRect(); setPos(((e.clientX - r.left) / r.width) * 100); };
    stage.addEventListener('pointerdown', (e) => { stage.setPointerCapture(e.pointerId); move(e); });
    stage.addEventListener('pointermove', (e) => { if (stage.hasPointerCapture(e.pointerId)) move(e); });
    $('#cmpRange').addEventListener('input', (e) => setPos(+e.target.value));
    $('#compareClose').addEventListener('click', () => cmp.dlg.close());
    cmp.dlg.addEventListener('click', (e) => { if (e.target === cmp.dlg) cmp.dlg.close(); });

    if (new URLSearchParams(location.search).has('anuncios')) document.body.classList.add('show-ad-slots');
  }

  function syncControls() {
    const f = fmtById(state.target);
    $('#qualityField').classList.toggle('is-off', !f.lossy);
    $('#quality').disabled = !f.lossy;
    $('#bgField').classList.toggle('is-off', f.alpha);
    $('#bg').disabled = f.alpha;
    $('#maxWidth').disabled = f.id === 'ico';
    $('#maxWidth').closest('.field').classList.toggle('is-off', f.id === 'ico');
    $('#formatHint').textContent = HINTS[f.id];
  }
  function refreshLabels() { state.items.forEach(renderItem); renderSummary(); }

  init();
})();
