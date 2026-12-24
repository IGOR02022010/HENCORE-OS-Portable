// -.________________________________________________________________________________.-
//
//                         Ядро веб-топа HENCORE OS Portable
//
//                    Начало разработки веб-топа начато в 01/10/2026
//                      Разработки веб-топа прекращена в ~~/~~/~~~~
//           Репозиторий: https://github.com/IGOR02022010/HENCORE-OS-Portable
//          Автор веб-топа HENCORE OS Portable: https://github.com/IGOR02022010
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
//
// -.________________________________________________________________________________.-

'use strict';
let settings = loadSettings();

function loadSettings(){
  try{
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw){
      const s = Object.assign({}, DEFAULTS, JSON.parse(raw));
      
      if (typeof s.wallpaper === 'string' && s.wallpaper.indexOf('c:') !== 0) s.wallpaper = Number(s.wallpaper) || 0;
      if (typeof s.wallpaper !== 'number' && typeof s.wallpaper !== 'string') s.wallpaper = DEFAULTS.wallpaper;
      return s;
    }
  }catch(e){  }
  return Object.assign({}, DEFAULTS);
}

function saveSettings(){
  try{ localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }catch(e){}
}
// Допустимый диапазон масштаба: 75–175%.
function normalizeInterfaceZoom(value){
  const n = Number(value);

  if (!Number.isFinite(n) || n === 0) return 100;

  return Math.min(125, Math.max(45, Math.round(n)));
}

function applyInterfaceZoom(){
  settings.interfaceZoom = normalizeInterfaceZoom(settings.interfaceZoom);

  // Масштабируем всю страницу HENCORE OS.
  document.documentElement.style.zoom = settings.interfaceZoom + '%';
}

function setInterfaceZoom(value){
  settings.interfaceZoom = normalizeInterfaceZoom(value);

  applyInterfaceZoom();
  saveSettings();

  // Обновляем ползунок и подпись, если окно настроек открыто.
  const slider = document.querySelector('#st-interface-zoom');
  const label = document.querySelector('#st-interface-zoom-value');

  if (slider) slider.value = settings.interfaceZoom;
  if (label) label.textContent = settings.interfaceZoom + '%';
}
function applySettings(){
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.style.setProperty('--accent', settings.accent);

  applyInterfaceZoom();
  applyWallpaper();
  applyBrightness();
}

const WP_DB_NAME = 'hencore_os_db';
const WP_STORE = 'wallpapers';
let wpDbPromise = null;
let customWallpapers = [];   
const customUrlCache = {};   

function openWpDb(){
  if (wpDbPromise) return wpDbPromise;
  wpDbPromise = new Promise(function(resolve, reject){
    const rq = indexedDB.open(WP_DB_NAME, 1);
    rq.onupgradeneeded = function(){ rq.result.createObjectStore(WP_STORE, { keyPath: 'id' }); };
    rq.onsuccess = function(){ resolve(rq.result); };
    rq.onerror = function(){ reject(rq.error); };
  });
  return wpDbPromise;
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function wpRequest(store, method){
  const args = Array.prototype.slice.call(arguments, 2);
  return new Promise(function(resolve, reject){
    const rq = store[method].apply(store, args);
    rq.onsuccess = function(){ resolve(rq.result); };
    rq.onerror = function(){ reject(rq.error); };
  });
}

async function loadCustomWallpapers(){
  try{
    const db = await openWpDb();
    const store = db.transaction(WP_STORE).objectStore(WP_STORE);
    const items = await wpRequest(store, 'getAll');
    customWallpapers = (items || []).sort(function(a, b){ return a.added - b.added; });
    customWallpapers.forEach(function(it){
      if (!customUrlCache[it.id] && it.blob) customUrlCache[it.id] = URL.createObjectURL(it.blob);
    });
    
    if (typeof settings.wallpaper === 'string' && !customUrlCache[settings.wallpaper.slice(2)]){
      settings.wallpaper = 0; saveSettings();
    }
  }catch(e){
    customWallpapers = [];
  }
}

async function addCustomWallpaper(file){
  if (!file || !/^image\//.test(file.type)){
    HENCORE.notify('🍑 Обои', 'Это не изображение — выберите файл PNG или JPG формат, размер файла и масштаб холста не ограничены.');
    return null;
  }
  if (customWallpapers.length >= CUSTOM_WP_MAX){
    HENCORE.notify('🍑 Обои', 'Максимум ' + CUSTOM_WP_MAX + ' пользовательских обоев — сначала удалите лишние обои.');
    return null;
  }
  const id = 'wp' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  try{
    const db = await openWpDb();
    await new Promise(function(resolve, reject){
      const tx = db.transaction(WP_STORE, 'readwrite');
      tx.objectStore(WP_STORE).put({ id: id, name: file.name, type: file.type, added: Date.now(), blob: file });
      tx.oncomplete = resolve;
      tx.onerror = function(){ reject(tx.error); };
    });
    customUrlCache[id] = URL.createObjectURL(file);
    const item = { id: id, name: file.name, added: Date.now() };
    customWallpapers.push(item);
    return item;
  }catch(e){
    HENCORE.notify('🍑 Обои', 'Не удалось сохранить изображение.');
    return null;
  }
}

async function deleteCustomWallpaper(id){
  try{
    const db = await openWpDb();
    await new Promise(function(resolve, reject){
      const tx = db.transaction(WP_STORE, 'readwrite');
      tx.objectStore(WP_STORE).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = function(){ reject(tx.error); };
    });
  }catch(e){  }
  if (customUrlCache[id]){ URL.revokeObjectURL(customUrlCache[id]); delete customUrlCache[id]; }
  customWallpapers = customWallpapers.filter(function(w){ return w.id !== id; });
  if (settings.wallpaper === 'c:' + id){
    settings.wallpaper = 0;
    saveSettings();
    applyWallpaper();
  }
  refreshWpSection();
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function applyWallpaper(){
  const w = settings.wallpaper;
  let url;
  if (typeof w === 'string' && w.indexOf('c:') === 0){
    url = customUrlCache[w.slice(2)] || WALLPAPERS[0];
  } else {
    url = WALLPAPERS[Number(w) || 0] || WALLPAPERS[0];
  }
  document.body.style.backgroundImage = 'url("' + url + '")';
}

const brightnessEl = document.createElement('div');
brightnessEl.className = 'hc-brightness';

function applyBrightness(){
  const b = Math.min(100, Math.max(20, Number(settings.brightness) || 100));
  brightnessEl.style.background = 'rgba(2,0,0,' + ((100 - b) / 95).toFixed(4) + ')';
}
const nightLightEl = document.createElement('div');
nightLightEl.className = 'hc-night-light';
nightLightEl.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2147483647;mix-blend-mode:multiply;background:rgba(255,110,0,0);';
function mountNightLight(){
  if (nightLightEl.parentNode) return;
  document.body.appendChild(nightLightEl);
  applyNightLight();
}
if (document.body) mountNightLight();
else document.addEventListener('DOMContentLoaded', mountNightLight);

function applyNightLight(){
  const n = Math.min(100, Math.max(0, Number(settings.nightLight) || 0));
  nightLightEl.style.background = 'rgba(255,115,0,' + (n / 100 * 0.97).toFixed(4) + ')';
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
let zTop = 10;
let winId = 0;
const openWins = [];

function isBuiltin(app){ return !!app.builtin; }

function openApp(app){
  const existing = openWins.find(function(w){ return w.app === app; });
  if (existing){ restoreWin(existing); return; }
  createWindow(app);
}

const WIN_SVG = {
  min: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6h7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
  max: '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="2.7" y="2.7" width="6.6" height="6.6" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
  restore: '<svg viewBox="0 0 12 12" aria-hidden="true">' +
    '<rect x="2.4" y="4.6" width="5.2" height="5" rx="0.7" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
    '<path d="M4.6 4.4V3.5c0-.44.36-.8.8-.8h3.1c.44 0 .8.36.8.8v3.1c0 .44-.36.8-.8.8h-.9" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
    '</svg>',
  close: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.2 3.2L8.8 8.8 M8.8 3.2L3.2 8.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>'
};
(function injectWindowStyles(){
  const st = document.createElement('style');
  st.textContent = [
    '.win-btns button{ color:inherit; }',
    '.win-btns button svg{ width:17px; height:17px; display:block; pointer-events:none; }',
    '.win-rz{ position:absolute; z-index:6; touch-action:none; }',
    '.win-rz-n{ top:0; left:10px; right:10px; height:6px; cursor:ns-resize; }',
    '.win-rz-s{ bottom:0; left:10px; right:10px; height:6px; cursor:ns-resize; }',
    '.win-rz-e{ right:0; top:10px; bottom:10px; width:6px; cursor:ew-resize; }',
    '.win-rz-w{ left:0; top:10px; bottom:10px; width:6px; cursor:ew-resize; }',
    '.win-rz-ne{ top:0; right:0; width:14px; height:14px; cursor:nesw-resize; }',
    '.win-rz-nw{ top:0; left:0; width:14px; height:14px; cursor:nwse-resize; }',
    '.win-rz-se{ bottom:0; right:0; width:14px; height:14px; cursor:nwse-resize; }',
    '.win-rz-sw{ bottom:0; left:0; width:14px; height:14px; cursor:nesw-resize; }',
    '.window.maximized .win-rz{ display:none; }'
  ].join('\n');
  (document.head || document.body).appendChild(st);
})();
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function createWindow(app){
  const id = 'win' + (++winId);

  const el = document.createElement('div');
  el.className = 'window';
  el.style.width  = (app.width  || 71) + '%';
  el.style.height = (app.height || 71) + '%';

  const head = document.createElement('div');
  head.className = 'win-header';
  head.innerHTML =
    '<div class="win-ic"></div>' +
    '<span class="win-title">' + escapeHtml(app.name) + '</span>' +
    '<div class="win-btns">' +
      '<button class="min" title="Свернуть"></button>' +
      '<button class="max" title="Развернуть"></button>' +
      '<button class="close" title="Закрыть"></button>' +
    '</div>';
  const ic = head.querySelector('.win-ic');
  if (isBuiltin(app)){
    ic.className = 'fb'; ic.textContent = '⚙';
  } else {
    const img = document.createElement('img');
    img.src = app.icon || '';
    img.onerror = function(){
      const fb = document.createElement('span');
      fb.className = 'fb';
      fb.textContent = app.name.charAt(0).toUpperCase();
      img.replaceWith(fb);
    };
    ic.replaceWith(img);
  }
  head.querySelector('.min').innerHTML = WIN_SVG.min;
  head.querySelector('.max').innerHTML = WIN_SVG.max;
  head.querySelector('.close').innerHTML = WIN_SVG.close;

  const body = document.createElement('div');
  body.className = 'win-body' + (isBuiltin(app) ? ' builtin' : '');
  if (isBuiltin(app)){
    buildSettingsUI(body);
  } else {
const frame = document.createElement('iframe');
frame.src = app.path;
frame.setAttribute('allow',
  'accelerometer; autoplay; camera; display-capture; encrypted-media; ' +
  'fullscreen; geolocation; gyroscope; microphone; midi; clipboard-read; ' +
  'clipboard-write; gamepad; hid; serial; usb; xr-spatial-tracking; ' +
  'screen-wake-lock; web-share; publickey-credentials-get; storage-access'
);
frame.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
body.appendChild(frame);
  }

  const rz = document.createElement('div');
  rz.className = 'win-resize';

  el.appendChild(head); el.appendChild(body); el.appendChild(rz);
  document.body.appendChild(el);

  const cw = el.offsetWidth || Math.round(innerWidth * (app.width || 71) / 100);
  const ch = el.offsetHeight || Math.round(innerHeight * (app.height || 71) / 100);
  el.style.left = Math.max(0, Math.round((innerWidth - cw) / 2)) + 'px';
  el.style.top  = Math.max(0, Math.round((innerHeight - ch) / 2)) + 'px';

  const win = { id: id, app: app, el: el, minimized: false, maximized: false, taskBtn: null };
  openWins.push(win);

  el.addEventListener('pointerdown', function(){ focusWin(win); });
  head.querySelector('.close').addEventListener('click', function(e){ e.stopPropagation(); closeWin(win); });
  head.querySelector('.min').addEventListener('click', function(e){ e.stopPropagation(); minimizeWin(win); });
  head.querySelector('.max').addEventListener('click', function(e){ e.stopPropagation(); toggleMax(win); });
  head.addEventListener('dblclick', function(e){
    if (e.target.closest('.win-btns')) return;
    toggleMax(win);
  });

  makeDraggable(win);
  makeResizable(win);

  renderTaskbar();
  focusWin(win);
}

function setMaxIcon(win){
  const b = win.el.querySelector('.max');
  if (!b) return;
  b.innerHTML = win.maximized ? WIN_SVG.restore : WIN_SVG.max;
  b.title = win.maximized ? 'Восстановить' : 'Развернуть';
}

function escapeHtml(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function updateTaskStates(){
  openWins.forEach(function(w){
    if (!w.taskBtn) return;
    w.taskBtn.classList.add('running');
    w.taskBtn.classList.toggle('active', w === activeWin && !w.minimized);
  });
}

function focusWin(win){
  win.el.style.zIndex = ++zTop;
  activeWin = win;
  updateTaskStates();
}

let activeWin = null;
function focusTopVisibleWin(){
  const topVisible = openWins
    .filter(function(w){
      return !w.minimized;
    })
    .reduce(function(top, w){
      if (!top) return w;

      const z = Number(w.el.style.zIndex) || 0;
      const topZ = Number(top.el.style.zIndex) || 0;

      return z > topZ ? w : top;
    }, null);

  if (topVisible){
    focusWin(topVisible);
  } else {
    activeWin = null;
    updateTaskStates();
  }
}
function minimizeWin(win){
  win.minimized = true;
  win.el.style.display = 'none';

  if (activeWin === win){
    focusTopVisibleWin();
  } else {
    updateTaskStates();
  }
}

function restoreWin(win){
  win.minimized = false;
  win.el.style.display = 'flex';
  focusWin(win);
}

function closeWin(win){
  const i = openWins.indexOf(win);
  if (i === -1) return;

  const wasActive = activeWin === win;

  if (openSettingsRoot && win.el.contains(openSettingsRoot)){
    openSettingsRoot = null;
  }

  win.el.remove();
  openWins.splice(i, 1);

  if (wasActive){
    focusTopVisibleWin();
  }

  renderTaskbar();
}

function toggleMax(win){
  if (win.maximized){
    win.maximized = false;
    win.el.classList.remove('maximized');
    Object.assign(win.el.style, win.saved);
  } else {
    win.maximized = true;
    win.el.classList.add('maximized');
    win.saved = {
      left: win.el.style.left, top: win.el.style.top,
      width: win.el.style.width, height: win.el.style.height
    };
    Object.assign(win.el.style, { left:'0px', top:'0px', width:'100vw', height:'calc(100vh - 48px)' });
  }
  setMaxIcon(win);
}

function makeDraggable(win){
  const header = win.el.querySelector('.win-header');
  let sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;

  header.addEventListener('pointerdown', function(e){
    if (e.target.closest('.win-btns')) return;
    if (win.maximized) return;
    dragging = true;
    win.el.classList.add('hc-dragging');
    sx = e.clientX; sy = e.clientY;
    ox = win.el.offsetLeft; oy = win.el.offsetTop;
    header.setPointerCapture(e.pointerId);
  });
  header.addEventListener('pointermove', function(e){
    if (!dragging) return;
    win.el.style.left = (ox + e.clientX - sx) + 'px';
    win.el.style.top  = Math.max(0, oy + e.clientY - sy) + 'px';
  });
  function stop(){ dragging = false; win.el.classList.remove('hc-dragging'); }
  header.addEventListener('pointerup', stop);
  header.addEventListener('pointercancel', stop);
}

const RZ_DIRS = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

function makeResizable(win){
  RZ_DIRS.forEach(function(dir){
    const h = document.createElement('div');
    h.className = 'hc-rz hc-rz-' + dir;
    win.el.appendChild(h);

    let sx = 0, sy = 0, base = null, resizing = false;

    h.addEventListener('pointerdown', function(e){
      if (win.maximized) return;
      resizing = true;
      win.el.classList.add('hc-resizing');
      sx = e.clientX; sy = e.clientY;
      const r = win.el.getBoundingClientRect();
      base = { left: r.left, top: r.top, w: r.width, h: r.height };
      h.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    h.addEventListener('pointermove', function(e){
      if (!resizing || !base) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      let left = base.left, top = base.top, w = base.w, ht = base.h;
      if (dir.indexOf('e') >= 0) w = Math.max(320, base.w + dx);
      if (dir.indexOf('s') >= 0) ht = Math.max(200, base.h + dy);
      if (dir.indexOf('w') >= 0){ w = Math.max(320, base.w - dx); left = base.left + (base.w - w); }
      if (dir.indexOf('n') >= 0){ ht = Math.max(200, base.h - dy); top = Math.max(0, base.top + (base.h - ht)); }
      win.el.style.left = left + 'px';
      win.el.style.top = top + 'px';
      win.el.style.width = w + 'px';
      win.el.style.height = ht + 'px';
    });
    function stop(){ resizing = false; base = null; win.el.classList.remove('hc-resizing'); }
    h.addEventListener('pointerup', stop);
    h.addEventListener('pointercancel', stop);
  });
}

const taskitems = document.getElementById('taskitems');

const PINNED_KEY = 'hencore_os_pinned_v1';

let pinnedApps = (function(){
  try {
    const raw = JSON.parse(localStorage.getItem(PINNED_KEY));

    // Если пользователь уже менял закреплённые приложения,
    // используем сохранённый список, даже если он пустой.
    if (Array.isArray(raw)) {
      return raw.filter(function(n){
        return typeof n === 'string';
      });
    }
  } catch(e) {}

  // При первом запуске и после сброса к заводским настройкам.
  return APPS.slice(0, 11).map(function(app){
    return app.name;
  });
})();

function savePinned(){
  try{ localStorage.setItem(PINNED_KEY, JSON.stringify(pinnedApps)); }catch(e){}
}

function isPinned(app){
  return pinnedApps.indexOf(app.name) !== -1;
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function togglePinApp(app){
  if (isPinned(app)){
    pinnedApps = pinnedApps.filter(function(n){ return n !== app.name; });
  } else {
    pinnedApps.push(app.name);
    if (pinnedApps.length > 24) pinnedApps.shift();
  }
  savePinned();
  renderTaskbar();
}

function createTaskBtn(app, win){
  const btn = document.createElement('button');
  btn.className = 'task-item' + (win ? ' running' : '');
  btn.title = app.name;
  btn.innerHTML =
    (isBuiltin(app) ? '<span class="fb">⚙</span>' : '<img src="' + (app.icon || '') + '" alt="">' );
  const img = btn.querySelector('img');
  if (img) img.onerror = function(){
    const fb = document.createElement('span');
    fb.className = 'fb';
    fb.textContent = app.name.charAt(0).toUpperCase();
    img.replaceWith(fb);
  };
  btn._app = app;
  if (win){
    btn._win = win;
    win.taskBtn = btn;
    btn.addEventListener('click', function(){
      if (win.minimized) restoreWin(win);
      else if (activeWin === win) minimizeWin(win);
      else focusWin(win);
    });
  } else {
    btn.addEventListener('click', function(){ openApp(app); });
  }
  btn.addEventListener('contextmenu', function(e){
    e.preventDefault();
    e.stopPropagation();
    showCtxMenu(e.clientX, e.clientY, [
      isPinned(app)
        ? { label: 'Открепить от панели задач', action: function(){ togglePinApp(app); } }
        : { label: 'Закрепить на панели задач', action: function(){ togglePinApp(app); } }
    ]);
  });
  return btn;
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function renderTaskbar(){
  if (!taskitems) return;
  taskitems.innerHTML = '';
  const runningNames = openWins.map(function(w){ return w.app.name; });
  openWins.forEach(function(w){
    taskitems.appendChild(createTaskBtn(w.app, w));
  });
  pinnedApps.forEach(function(name){
    if (runningNames.indexOf(name) !== -1) return;
    const app = findAppByName(name);
    if (app) taskitems.appendChild(createTaskBtn(app, null));
  });
  updateTaskStates();
}

let hcCtxMenu = null;

function showCtxMenu(x, y, items){
  hideCtxMenu();
  const m = document.createElement('div');
  m.className = 'hc-ctx-menu';
  items.forEach(function(it){
    const b = document.createElement('button');
    b.textContent = it.label;
    b.addEventListener('click', function(e){
      e.stopPropagation();
      hideCtxMenu();
      it.action();
    });
    m.appendChild(b);
  });
  document.body.appendChild(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 6)) + 'px';
  m.style.top  = Math.max(4, Math.min(y, innerHeight - r.height - 6)) + 'px';
  hcCtxMenu = m;
}

function hideCtxMenu(){
  if (hcCtxMenu){ hcCtxMenu.remove(); hcCtxMenu = null; }
}

document.addEventListener('pointerdown', function(e){
  if (hcCtxMenu && !hcCtxMenu.contains(e.target)) hideCtxMenu();
});
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape') hideCtxMenu();
});
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
(function injectTaskbarStyles(){
  const st = document.createElement('style');
  st.textContent = [
    '.task-item{position:relative}',
    '.task-item.active::after{content:"";position:absolute;left:50%;bottom:2px;width:16px;height:3px;',
      'border-radius:3px;background:var(--accent,#4cc2ff);transform:translateX(-50%)}',
    '#desktop.hc-drop{outline:0px dashed var(--accent,#4cc2ff);outline-offset:-6px}'
  ].join('\n');
  (document.head || document.body).appendChild(st);
})();

const clockEl = document.getElementById('clock');
function tick(){
  const d = new Date();
  const pad = function(n){ return String(n).padStart(2, '0'); };
  clockEl.innerHTML = pad(d.getHours()) + ':' + pad(d.getMinutes()) + '<br>' +
    pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
}
setInterval(tick, 1000);
tick();


(function initCalendar(){
  if (!clockEl) return;

  const MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь',
                  'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
  const WEEK = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];

  const calPop = document.createElement('div');
  calPop.className = 'hc-pop hc-cal-pop';
  document.body.appendChild(calPop);

  let view = null; 

  function renderCalendar(){
    const now = new Date();
    if (!view) view = { y: now.getFullYear(), m: now.getMonth() };

    const startIdx = (new Date(view.y, view.m, 1).getDay() + 6) % 7;          
    const daysIn   = new Date(view.y, view.m + 1, 0).getDate();
    const prevDays = new Date(view.y, view.m, 0).getDate();

    let cells = '';
    for (let i = startIdx - 1; i >= 0; i--)
      cells += '<span class="hc-cal-day other">' + (prevDays - i) + '</span>';
    for (let d = 1; d <= daysIn; d++){
      const today = (d === now.getDate() && view.m === now.getMonth() && view.y === now.getFullYear());
      cells += '<span class="hc-cal-day' + (today ? ' today' : '') + '">' + d + '</span>';
    }
    const rest = (7 - (startIdx + daysIn) % 7) % 7;
    for (let d = 1; d <= rest; d++)
      cells += '<span class="hc-cal-day other">' + d + '</span>';

    calPop.innerHTML =
      '<div class="hc-pop-title hc-cal-head">' +
        '<button class="hc-cal-nav" data-dir="-1">\u2039</button>' +
        '<span>' + MONTHS[view.m] + ' ' + view.y + '</span>' +
        '<button class="hc-cal-nav" data-dir="1">\u203A</button>' +
      '</div>' +
      '<div class="hc-cal-week">' + WEEK.map(function(w){ return '<span>' + w + '</span>'; }).join('') + '</div>' +
      '<div class="hc-cal-grid">' + cells + '</div>';

    calPop.querySelectorAll('.hc-cal-nav').forEach(function(b){
      b.addEventListener('click', function(e){
        e.stopPropagation();
        view.m += Number(b.dataset.dir);
        if (view.m < 0){ view.m = 11; view.y--; }
        if (view.m > 11){ view.m = 0; view.y++; }
        renderCalendar();
      });
    });
  }

  function placeCalendar(){
    const r = clockEl.getBoundingClientRect();
    const bar = document.querySelector('.taskbar');
    const barH = bar ? bar.offsetHeight : 48;
    calPop.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px';
    calPop.style.bottom = (barH + 10) + 'px';
  }

  clockEl.addEventListener('click', function(e){
    e.stopPropagation();
    const wasOpen = calPop.classList.contains('open');
    closeAllPops();
    if (!wasOpen){
      view = null;           
      renderCalendar();
      placeCalendar();
      calPop.classList.add('open');
    }
  });

  window.addEventListener('resize', function(){
    if (calPop.classList.contains('open')) placeCalendar();
  });
})();

const TRAY_SVG = {
  sun: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  bat: '<svg viewBox="0 0 24 24" width="19" height="19"><rect x="2" y="7.5" width="17" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="20.5" y="10.5" width="2.5" height="3" rx="0.8" fill="currentColor"/><rect id="hc-bat-fill" x="4" y="9.5" width="13" height="5" rx="0.6" fill="currentColor"/><path id="hc-bat-bolt" d="M11.2 9.2 9 12.6h2.2l-.4 2.6 2.6-3.6h-2.3z" fill="#fbbf24" style="display:none"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg>'
};

function iconBtn(svg, title){
  const b = document.createElement('button');
  b.className = 'hc-tray-btn';
  b.title = title;
  b.innerHTML = svg;
  return b;
}

function makePopover(titleText){
  const pop = document.createElement('div');
  pop.className = 'hc-pop';
  pop.innerHTML = '<div class="hc-pop-title">' + titleText + '</div>';
  return pop;
}

const tray = document.createElement('div');
tray.className = 'hc-tray';
tray.id = 'hc-tray';

let trayBriSlider = null, trayBriVal = null;
let trayNlSlider = null, trayNlVal = null;
let trayNlBtn = null;
let trayBatBtn = null, trayBatFill = null, trayBatBolt = null, trayBatInfo = null;
let trayBellBtn = null, trayBellBadge = null, notifList = null, notifCount = null;
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function initTray(){
   
  const briWrap = document.createElement('div');
  briWrap.className = 'hc-tray-item';
  const briBtn = iconBtn(TRAY_SVG.sun, 'Яркость');
  const briPop = makePopover('Яркость экрана 🔆');
  briPop.innerHTML +=
    '<div class="hc-pop-row"><input type="range" class="hc-slider hc-bri-slider" min="20" max="100" value="' + settings.brightness + '">' +
    '<span class="hc-pop-val">100%</span></div>';
  briWrap.appendChild(briBtn); briWrap.appendChild(briPop);
  trayBriSlider = briPop.querySelector('input');
  trayBriVal = briPop.querySelector('.hc-pop-val');
  trayBriSlider.addEventListener('input', function(){ setBrightness(Number(this.value), this); });
  bindTrayToggle(briBtn, briPop);
  tray.appendChild(briWrap);

  const nlWrap = document.createElement('div');
  nlWrap.className = 'hc-tray-item';
  const nlBtn = iconBtn(TRAY_SVG.moon, 'Ночной свет');
  const nlPop = makePopover('Ночной свет 🌙');
  nlPop.innerHTML +=
    '<div class="hc-pop-row"><input type="range" class="hc-slider hc-nl-slider" min="0" max="100" value="' + Math.round(Number(settings.nightLight) || 0) + '">' +
    '<span class="hc-pop-val">0%</span></div>';
  nlWrap.appendChild(nlBtn); nlWrap.appendChild(nlPop);
  trayNlBtn = nlBtn;
  trayNlSlider = nlPop.querySelector('input');
  trayNlVal = nlPop.querySelector('.hc-pop-val');
  trayNlSlider.addEventListener('input', function(){ setNightLight(Number(this.value), this); });
  bindTrayToggle(nlBtn, nlPop);
  tray.appendChild(nlWrap);

  const batWrap = document.createElement('div');
  batWrap.className ='hc-tray-item';
  const batBtn =  iconBtn(TRAY_SVG.bat, 'Батарея');
  const batPop = makePopover('Батарея ⚡');
  batPop.id = 'hc-battery-pop';
  batPop.innerHTML += '<div class="hc-pop-text">Данные недоступны</div>';
  batWrap.appendChild(batBtn); batWrap.appendChild(batPop);
  trayBatBtn = batBtn;
  trayBatFill = batBtn.querySelector('#hc-bat-fill');
  trayBatBolt = batBtn.querySelector('#hc-bat-bolt');
  trayBatInfo = batPop.querySelector('.hc-pop-text');
  bindTrayToggle(batBtn, batPop);
  tray.appendChild(batWrap);
  initBattery();

  const bellWrap = document.createElement('div');
  bellWrap.className = 'hc-tray-item hc-bell-wrap';
  const bellBtn = iconBtn(TRAY_SVG.bell, 'Уведомления');
  const badge = document.createElement('span');
  badge.className = 'hc-badge';
  badge.style.display = 'none';
  bellBtn.appendChild(badge);
  const bellPop = document.createElement('div');
  bellPop.className = 'hc-pop hc-notif-pop';
  bellPop.innerHTML =
    '<div class="hc-pop-title hc-notif-head"><span>Уведомления 💬 <span class="hc-notif-count"></span></span>' +
    '<button class="hc-clear">Очистить</button></div>' +
    '<div class="hc-notif-list"><div class="hc-notif-empty">Пока пусто 🍑</div></div>';
  bellWrap.appendChild(bellBtn); bellWrap.appendChild(bellPop);
  trayBellBtn = bellBtn;
  trayBellBadge = badge;
  notifList = bellPop.querySelector('.hc-notif-list');
  notifCount = bellPop.querySelector('.hc-notif-count');
  bellPop.querySelector('.hc-clear').addEventListener('click', function(e){
    e.stopPropagation();
    notifications.length = 0;
    unreadCount = 0;
    updateBellBadge();
    renderNotifications();
  });
  bindTrayToggle(bellBtn, bellPop);
  tray.appendChild(bellWrap);

  const fps = document.createElement('span');
  fps.className = 'hc-fps';
  fps.id = 'hc-fps';
  fps.title = 'Кадров в секунду';
  fps.textContent = '– fps';
  tray.appendChild(fps);

  if (clockEl && clockEl.parentNode) clockEl.parentNode.insertBefore(tray, clockEl);
}

function bindTrayToggle(btn, pop){
  btn.addEventListener('click', function(e){
    e.stopPropagation();
    const wasOpen = pop.classList.contains('open');
    closeAllPops();
    if (!wasOpen) pop.classList.add('open');
  });
}

function closeAllPops(){
  document.querySelectorAll('.hc-pop.open').forEach(function(p){ p.classList.remove('open'); });
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function setBrightness(v, src){
  settings.brightness = Math.min(100, Math.max(20, v));
  saveSettings();
  applyBrightness();
  syncSliders('bri', Math.round(settings.brightness), src);
}

function setNightLight(v, src){
  settings.nightLight = Math.min(100, Math.max(0, Math.round(Number(v) || 0)));
  saveSettings();
  applyNightLight();
  syncSliders('nl', settings.nightLight, src);
}

function syncSliders(kind, value, src){
  const sel = kind === 'bri' ? '.hc-bri-slider' : '.hc-nl-slider';
  document.querySelectorAll(sel).forEach(function(s){
    if (s !== src) s.value = value;
    const lbl = s.parentNode.querySelector('.hc-pop-val, .st-val');
    if (lbl) lbl.textContent = value + '%';
  });
}

function initBattery(){
  if (!navigator.getBattery){
    if (trayBatInfo) trayBatInfo.textContent = '🍑 о_- .[Опаньки, браузер мне не дал заряд акума...] 🍑';
    if (trayBatBtn) trayBatBtn.style.opacity = '0.35'; 
    return;
  }
  navigator.getBattery().then(function(b){
    const THRESHOLDS = [
      { lvl: 4,  color: '#fa0032', title: '🍑 Батарея',
        text: 'Осталось меньше 5% заряда, Скорее сохраняй всё важное и втыкай зарядку, иначе минус данные каторые ты забыл(а) сохранить)))...' },
      { lvl: 14, color: '#ef4444', title: '🍑 Батарея',
        text: 'Осталось меньше 15% заряда, подключай зарядку к ПК, или нажми Ctrl+M и подумай, а не забыл ли ты что-то сохранить? А то АКБ скоро сядет))...' },
      { lvl: 19, color: '#f59e0b', title: '🍑 Батарея',
        text: 'Осталось меньше 20% заряда, иди там зарядку от устройства поищи, а то заряд скоро будет на нуле)' }
    ];
    const MAX_LVL = THRESHOLDS[THRESHOLDS.length - 1].lvl; 
    const WARNED = {};

    function update(){
      const lvl = Math.round(b.level * 100);
      if (trayBatBtn) trayBatBtn.title = 'Текущий заряд батареи: ' + lvl + '%' + (b.charging ? ', и акум заряжается ⚡' : '');
      if (trayBatFill) trayBatFill.setAttribute('width', String(13 * b.level));
      if (trayBatBolt) trayBatBolt.style.display = b.charging ? '' : 'none';
      if (trayBatInfo){
        trayBatInfo.innerHTML = '<b>' + lvl + '%</b>  <br> ' + (b.charging ? 'Питание от сети ' : 'Питание от батареи ');
      }

      const cur = THRESHOLDS.find(function(t){ return !b.charging && lvl <= t.lvl; });
      if (cur){
        if (trayBatBtn) trayBatBtn.style.color = cur.color;
        if (!WARNED[cur.lvl]){
          WARNED[cur.lvl] = true;
          HENCORE.notify(cur.title, cur.text);
        }
      } else {
        if (trayBatBtn) trayBatBtn.style.color = '';
      }


      if (b.charging || lvl > MAX_LVL){
        for (const k in WARNED){
         if (k !== 'full') delete WARNED[k];
        }
      }


      if (b.charging && lvl === 100){
        if (!WARNED.full){
          WARNED.full = true;
          HENCORE.notify('🍑 Батарея', 'Аккум заряжен, так что снимай устройство с зарядки, а то АКБ угробишь и будешь жить у розетки)))');
        }
      } else {
        delete WARNED.full;
      }
    }
    update();
    b.addEventListener('levelchange', update);
    b.addEventListener('chargingchange', update);
  }).catch(function(){});
}


let fpsFrames = 0, fpsLast = performance.now();
function fpsLoop(t){
  fpsFrames++;
  if (t - fpsLast >= 1000){
    const v = Math.round(fpsFrames * 1000 / (t - fpsLast));
    fpsFrames = 0; fpsLast = t;
    const el = document.getElementById('hc-fps');
    if (el) el.textContent = v + ' fps';
  }
  requestAnimationFrame(fpsLoop);
}
requestAnimationFrame(fpsLoop);

const notifications = [];
let unreadCount = 0;

function updateBellBadge(){
  if (!trayBellBadge) return;
  trayBellBadge.style.display = unreadCount > 0 ? '' : 'none';
  trayBellBadge.textContent = unreadCount > 99 ? '99+' : unreadCount;
}

function renderNotifications(){
  if (!notifList) return;
  notifCount.textContent = notifications.length ? ' ( ' + notifications.length + ' шт. )' : '';
  if (!notifications.length){
    notifList.innerHTML = '<div class="hc-notif-empty">Пока пусто 🍑</div>';
    return;
  }
  
  notifList.innerHTML = '';
  notifications.slice(0, 30).forEach(function(n){
    const d = document.createElement('div');
    d.className = 'hc-notif' + (n.unread ? ' unread' : '');
    const t = new Date(n.t);
    d.innerHTML = '<div class="hc-notif-title">' + escapeHtml(n.title) + '</div>' +
      '<div class="hc-notif-text">' + escapeHtml(n.text) + '</div>' +
      '<div class="hc-notif-time">' + String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') + '</div>';
    d.addEventListener('click', function(){ n.unread = false; if (unreadCount > 0) unreadCount--; updateBellBadge(); d.classList.remove('unread'); });
    notifList.appendChild(d);
  });
}

const toastsEl = document.createElement('div');
toastsEl.className = 'hc-toasts';

function showToast(title, text){
  const t = document.createElement('div');
  t.className = 'hc-toast';
  t.innerHTML = '<div class="hc-notif-title">' + escapeHtml(title) + '</div>' +
    '<div class="hc-notif-text">' + escapeHtml(text) + '</div>';
  toastsEl.appendChild(t);
  setTimeout(function(){
    t.classList.add('out');
    setTimeout(function(){ t.remove(); }, 350);
  }, 4000);
}

window.HENCORE = {
  notify: function(title, text){
    notifications.unshift({ t: Date.now(), title: title || 'Уведомление', text: text || '', unread: true });
    if (notifications.length > 50) notifications.length = 50;
    unreadCount = Math.min(unreadCount + 1, 99);
    updateBellBadge();
    renderNotifications();
    showToast(title, text);
  }
};

document.addEventListener('pointerdown', function(e){
  if (
    !e.target.closest('.hc-tray') &&
    !e.target.closest('.hc-cal-pop') &&
    !clockEl.contains(e.target)
  ){
    closeAllPops();
  }
});
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape') closeAllPops();
});

const desktop = document.getElementById('desktop');

const BUILTIN_SETTINGS = { name: 'Настройки', builtin: 'settings', icon: '' };

const startmenu = document.getElementById('startmenu');
const startbtn  = document.getElementById('startbtn');
const smGrid    = document.getElementById('sm-grid');
const smSearch  = document.getElementById('sm-search-input');

function buildStartMenu(filter){
  smGrid.innerHTML = '';
  const q = (filter || '').trim().toLowerCase();
  const items = APPS.concat([BUILTIN_SETTINGS]).filter(function(a){
    return a.name.toLowerCase().includes(q);
  });
  if (!items.length){
    const empty = document.createElement('div');
    empty.className = 'sm-empty';
    empty.textContent = 'Ничего не найдено';
    smGrid.appendChild(empty);
    return;
  }
  items.forEach(function(app){
    const d = document.createElement('div');
    d.className = 'sm-app';
    if (isBuiltin(app)){
      d.innerHTML = '<div class="fallback">⚙</div><span>' + escapeHtml(app.name) + '</span>';
    } else {
      const img = document.createElement('img');
      img.src = app.icon || '';
      img.onerror = function(){
        const fb = document.createElement('div');
        fb.className = 'fallback';
        fb.textContent = app.name.charAt(0).toUpperCase();
        img.replaceWith(fb);
      };
      const lbl = document.createElement('span');
      lbl.textContent = app.name;
      d.appendChild(img); d.appendChild(lbl);
    }
    d.addEventListener('click', function(){ toggleStartMenu(false); openApp(app); });
    d.draggable = true;
    d.addEventListener('dragstart', function(e){
      if (e.dataTransfer){
        e.dataTransfer.setData('text/hencore-app', app.name);
        e.dataTransfer.effectAllowed = 'copy';
      }
      d.classList.add('hc-dragging');
    });
    d.addEventListener('dragend', function(){ d.classList.remove('hc-dragging'); });
    smGrid.appendChild(d);
  });
}

function toggleStartMenu(force){
  const show = force !== undefined ? force : startmenu.classList.contains('hidden');
  startmenu.classList.toggle('hidden', !show);
  startbtn.classList.toggle('open', show);
  if (show){ smSearch.value = ''; buildStartMenu(''); }
}

startbtn.addEventListener('click', function(e){ e.stopPropagation(); toggleStartMenu(); });
smSearch.addEventListener('input', function(){ buildStartMenu(smSearch.value); });
smSearch.addEventListener('keydown', function(e){
  if (e.key === 'Enter'){
    const first = smGrid.querySelector('.sm-app');
    if (first) first.click();
  }
});
document.getElementById('sm-power').addEventListener('click', function(){ location.reload(); });

document.addEventListener('pointerdown', function(e){
  if (!startmenu.classList.contains('hidden') &&
      !startmenu.contains(e.target) && !startbtn.contains(e.target)){
    toggleStartMenu(false);
  }
});
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape' && !startmenu.classList.contains('hidden')) toggleStartMenu(false);
});

let openSettingsRoot = null;
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function buildSettingsUI(root){
  openSettingsRoot = root;
  root.innerHTML =


    '<div style="display:none" class="windowPANEL">' +
    '<div id="4YFFH4UF85G4HGVV88"  class="st-section"><h3><span style="color: var(--accent); padding-right: 3px;  text-shadow: 0px 1px 6px  color-mix(in srgb, transparent 3%, var(--accent));">•</span> Тема системы 📦 <span style=" box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent));border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">Настройка</span> <span style="  padding: 3px 5px; color: color-mix(in srgb, var(--border) 80%, var(--text)); font-size: 12px; margin-left: 1px">ßeta</span></h3>' +
    '<div class="windowPANELin">' +
      '<div class="seg" id="st-theme">' +
        '<button data-v="dark">Тёмная</button>' +
        '<button data-v="light">Светлая</button>' +
      '</div>' +
    '</div>' +
    '</div>' +
    '</div>' +
    
    '<div class="windowPANEL">' +
    '<div id="45IT7UH47GVH875H" class="st-section"><h3><span style="color: var(--accent); padding-right: 3px;  text-shadow: 0px 1px 6px  color-mix(in srgb, transparent 3%, var(--accent));">•</span> Цвет системы 🔴 <span style=" box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent));border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">Настройка</span></h3>' +
    '<div class="windowPANELin">' +
      '<div class="st-row" id="st-swatches"></div>' +
      '<div class="st-row"><label style="font-size:12.5px">Свой цвет:</label>' +
        '<input type="color" id="st-color"  value="' + settings.accent + '">' +
        '<button class="st-btn" id="st-reset-accent">Сбросить</button>' +
      '</div>' +
    '</div>' +
    '</div>' +
    '</div>' +
        '<div class="windowPANEL">' +
    '<div id="457NHG8VG6HR8B68" class="st-section"><h3><span style="color: var(--accent); padding-right: 3px;  text-shadow: 0px 1px 6px  color-mix(in srgb, transparent 3%, var(--accent));">•</span> Обои рабочего стола 🎴 <span style=" box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent));border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">Настройка</span></h3>' +
    '<div class="windowPANELin">' +
      '<div class="st-row" id="st-wps"></div>' +
      '<div class="st-row">' +
        '<label class="st-btn st-file"><input type="file" id="st-wp-file" accept="image/*" multiple>Загрузить обои</label>' +
      '</div>' +
      '<div class="st-hint">Всего можно добавить до ' + CUSTOM_WP_MAX + ' своих обоев.</div>' +
    '</div>' +
    '</div>' +
    '</div>' +
  '<div class="windowPANEL">' +
    '<div id="34RC834596TCG86"  class="st-section"><h3><span style="color: var(--accent); padding-right: 3px;  text-shadow: 0px 1px 6px  color-mix(in srgb, transparent 3%, var(--accent));">•</span> Экран 🔆 <span style=" box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent));border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">Настройка</span></h3>' +
    '<div class="windowPANELin">' +
      '<div class="st-row"><label style="font-size:12.5px">Яркость:</label>' +
        '<input type="range" class="hc-bri-slider" min="20" max="100" value="' + settings.brightness + '">' +
        '<span class="st-val" style="font-size:12px; width:36px">' + settings.brightness + '%</span>' +
      '</div>' +
	        '<div class="st-row">' +
        '<label for="st-interface-zoom" style="font-size:12.5px">Масштаб интерфейса:</label>' +
        '<input type="range" id="st-interface-zoom" min="45" max="125" step="5" ' +
          'value="' + normalizeInterfaceZoom(settings.interfaceZoom) + '">' +
        '<span class="st-val" id="st-interface-zoom-value" style="font-size:12px; width:42px">' +
          normalizeInterfaceZoom(settings.interfaceZoom) + '%' +
        '</span>' +
        '<button class="st-btn" id="st-interface-zoom-reset" type="button">Сбросить</button>' +
      '</div>' +
      '<div class="st-hint"> </div>' +
    '</div>' +
    '</div>' +
    '</div>' +
        '<div class="windowPANEL">' +
    '<div id="47IWGGXF7EW6GCV7F"  class="st-section"><h3><span style="color: var(--accent); padding-right: 3px;  text-shadow: 0px 1px 6px  color-mix(in srgb, transparent 3%, var(--accent));">•</span> Ночной свет 🌙 <span style=" box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent));border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">Настройка</span></h3>' +
    '<div class="windowPANELin">' +
      '<div class="st-row"><label style="font-size:12.5px">Уровень ночного света:</label>' +
        '<input type="range" class="hc-nl-slider" min="0" max="100" value="' + Math.round(Number(settings.nightLight) || 0) + '">' +
        '<span class="st-val" style="font-size:12px; width:36px">' + Math.round(Number(settings.nightLight) || 0) + '%</span>' +
      '</div>' +
    '</div>' +
    '</div>' +
    '</div>' +
        '<div class="windowPANEL">' +
    '<div id="7IC4TGF784E6GTFB8C7G"  class="st-section"><h3><span style="color: var(--accent); padding-right: 3px;  text-shadow: 0px 1px 6px  color-mix(in srgb, transparent 3%, var(--accent));" >•</span> Система 💻 <span style=" box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent));border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">Насройка</span></h3>' +
    '<div class="windowPANELin">' +
      '<div class="st-row">' +
        '<button class="st-btn" id="st-resetall">Сбросить устройство к заводским настройкам</button>' +
      '</div>' +
      '<div class="st-hint"></div>' +
    '</div>'+
    '</div>'+
    '</div>'
	    ;

  const seg = root.querySelector('#st-theme');
  seg.querySelectorAll('button').forEach(function(b){
    b.classList.toggle('on', b.dataset.v === settings.theme);
    b.addEventListener('click', function(){
      settings.theme = b.dataset.v;
      saveSettings(); applySettings();
      seg.querySelectorAll('button').forEach(function(x){ x.classList.toggle('on', x === b); });
    });
  });

  const swRow = root.querySelector('#st-swatches');
  ACCENT_PRESETS.forEach(function(c){
    const s = document.createElement('button');
    s.className = 'swatch' + (c.toLowerCase() === settings.accent.toLowerCase() ? ' on' : '');
    s.style.background = c;
    s.addEventListener('click', function(){
      settings.accent = c;
      saveSettings(); applySettings();
      swRow.querySelectorAll('.swatch').forEach(function(x){ x.classList.toggle('on', x === s); });
      root.querySelector('#st-color').value = c;
    });
    swRow.appendChild(s);
  });
  root.querySelector('#st-color').addEventListener('input', function(e){
    settings.accent = e.target.value;
    saveSettings(); applySettings();
    swRow.querySelectorAll('.swatch').forEach(function(x){ x.classList.remove('on'); });
  });
  root.querySelector('#st-reset-accent').addEventListener('click', function(){
    settings.accent = DEFAULTS.accent;
    saveSettings(); applySettings();
    root.querySelector('#st-color').value = DEFAULTS.accent;
    swRow.querySelectorAll('.swatch').forEach(function(x){
      x.classList.toggle('on', (x.style.background || '').toLowerCase().includes(DEFAULTS.accent));
    });
  });

  buildWallpaperThumbs(root);
  const fileInput = root.querySelector('#st-wp-file');
  fileInput.addEventListener('change', function(){
    const files = Array.from(this.files || []);
    this.value = '';
    (async function(){
      let last = null;
      for (let i = 0; i < files.length; i++){
        last = await addCustomWallpaper(files[i]);
        if (!last) break;
      }
      if (last){
        settings.wallpaper = 'c:' + last.id;
        saveSettings(); applyWallpaper();
      }
      refreshWpSection();
    })();
  });

  const bri = root.querySelector('.hc-bri-slider');
  bri.addEventListener('input', function(){ setBrightness(Number(this.value), this); });
    const zoomSlider = root.querySelector('#st-interface-zoom');

  zoomSlider.addEventListener('input', function(){
    setInterfaceZoom(Number(this.value));
  });

  root.querySelector('#st-interface-zoom-reset').addEventListener('click', function(){
    setInterfaceZoom(100);
  });

  const nl = root.querySelector('.hc-nl-slider');
  nl.addEventListener('input', function(){ setNightLight(Number(this.value), this); });

  root.querySelector('#st-resetall').addEventListener('click', async function(){
    if (!confirm('Сбросить устройство к заводским настройкам? Все данные будут удалены безвозвратно.')) return;

    localStorage.clear();
    sessionStorage.clear();

    try {
      const dbs = await indexedDB.databases();
      await Promise.all(dbs.map(db => new Promise((resolve) => {
        const request = indexedDB.deleteDatabase(db.name);

        request.onsuccess = () => {
          console.log(`✔ База ${db.name} успешно удалена.`);
          resolve();
        };

        request.onerror = (e) => {
          console.error(`❌ Ошибка при удалении базы ${db.name}:`, e.target.error);
          resolve(); 
        };

        request.onblocked = () => {
          
          console.warn(`❌ База ${db.name} заблокирована. Закройте другие вкладки с этой ОС.`);
          resolve(); 
        };
      })));

      location.reload();
    } catch (e) {
      console.error('❌ Критическая ошибка при очистке IndexedDB:', e);
      alert('Не удалось полностью очистить данные. Проверьте консоль (F12).');
    }
  });
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function refreshWpSection(){
  if (!openSettingsRoot || !document.body.contains(openSettingsRoot)) return;
  const row = openSettingsRoot.querySelector('#st-wps');
  if (row) buildWallpaperThumbs(openSettingsRoot);
}

function buildWallpaperThumbs(root){
  const row = root.querySelector('#st-wps');
  if (!row) return;
  row.innerHTML = '';

  WALLPAPERS.forEach(function(wp, i){
    const t = document.createElement('div');
    t.style.backgroundImage = 'url("' + wp + '")';
    t.className = 'wp-thumb' + (settings.wallpaper === i ? ' on' : '');
    t.title = 'Встроенные: ' + wp;
    const probe = new Image();
    probe.onerror = function(){
      t.classList.add('wp-missing');
      t.style.backgroundImage = 'none';
      t.textContent = 'Файл не найден: ' + wp;
    };
    probe.src = wp;
    t.addEventListener('click', function(){
      settings.wallpaper = i;
      saveSettings(); applyWallpaper();
      row.querySelectorAll('.wp-thumb').forEach(function(x){ x.classList.remove('on'); });
      t.classList.add('on');
    });
    row.appendChild(t);
  });

  customWallpapers.forEach(function(it){
    const t = document.createElement('div');
    t.className = 'wp-thumb wp-custom' + (settings.wallpaper === 'c:' + it.id ? ' on' : '');
    t.title = it.name;
    const url = customUrlCache[it.id];
    if (url) t.style.backgroundImage = 'url("' + url + '")';
    else t.classList.add('wp-missing'), t.textContent = 'Нет данных';

    const del = document.createElement('button');
    del.className = 'wp-del';
    del.title = 'Удалить';
    del.innerHTML = WIN_SVG.close;
    del.addEventListener('click', function(e){
      e.stopPropagation();
      deleteCustomWallpaper(it.id);
    });
    t.appendChild(del);

    t.addEventListener('click', function(){
      settings.wallpaper = 'c:' + it.id;
      saveSettings(); applyWallpaper();
      row.querySelectorAll('.wp-thumb').forEach(function(x){ x.classList.remove('on'); });
      t.classList.add('on');
    });
    row.appendChild(t);
  });
}

function injectSystemStyles(){
  const css = [
     
    'html[data-theme="light"]{',
      '--hc-panel:#f5f6f8; --hc-panel2:#ffffff; --hc-border:#d6d9e0;',
      '--hc-text:#202124; --hc-dim:#5f6368; --hc-hover:rgba(0,0,0,.07);',
      '--hc-input:#000000; --hc-shadow:rgba(0,0,0,.18);',
    '}',

    'html[data-theme="light"] .window{background:#f5f6f8!important;border-color:#d6d9e0!important;color:#202124!important;box-shadow:0 18px 50px rgba(0,0,0,.25)!important}',
    'html[data-theme="light"] .win-header{color:#202124!important;border-bottom-color:#d6d9e0!important}',
    'html[data-theme="light"] .win-title{color:#202124!important}',
    'html[data-theme="light"] .win-btns button{color:#5f6368!important;background:transparent!important}',
    'html[data-theme="light"] .win-btns button:hover{background:rgba(0,0,0,.09)!important}',
    'html[data-theme="light"] .win-btns .close:hover{background:#e81123!important;color:#fff!important}',
    'html[data-theme="light"] .win-body.builtin{background:#f5f6f8!important;color:#202124!important}',

    'html[data-theme="light"] .startmenu{background:#fbfbfd!important;border-color:#d6d9e0!important;color:#202124!important}',
    'html[data-theme="light"] .sm-app{color:#202124!important}',
    'html[data-theme="light"] .sm-app:hover{background:rgba(0,0,0,.06)!important}',
    'html[data-theme="light"] .sm-empty{color:#5f6368!important}',
    'html[data-theme="light"] #sm-search-input{background:#fff!important;color:#202124!important;border-color:#d6d9e0!important}',
    'html[data-theme="light"] .app-icon span{color:#f0f0f0!important;}',
    'html[data-theme="light"] .app-icon .active{outline-color:var(--accent)}',
    'html[data-theme="light"] .fb,html[data-theme="light"] .fallback{background:#e3e6ec!important;color:#3c4043!important}',

    'html[data-theme="light"] .st-title{color:#202124!important}',
    'html[data-theme="light"] .st-sub,html[data-theme="light"] .st-hint{color:#5f6368!important}',
    'html[data-theme="light"] .st-section h3{color:#202124!important}',
    'html[data-theme="light"] .st-section{background:#fff!important;border-color:#e2e5ea!important}',
    'html[data-theme="light"] .st-btn{background:#e8eaf0!important;color:#202124!important;border-color:#d6d9e0!important}',
    'html[data-theme="light"] .st-btn:hover{background:#dde0e8!important}',
    'html[data-theme="light"] .st-btn.accent{background:var(--accent)!important;color:#fff!important;border-color:transparent!important}',
    'html[data-theme="light"] .seg button{background:#eef0f4!important;color:#202124!important;border-color:#d6d9e0!important}',
    'html[data-theme="light"] .seg button.on{background:var(--accent)!important;color:#fff!important}',
    'html[data-theme="light"] .st-check{color:#202124!important}',
    'html[data-theme="light"] .wp-missing{background:#eef0f4!important;color:#5f6368!important}',
    'html[data-theme="light"] .hc-slider{accent-color:var(--accent)}',  

    '.hc-rz{position:absolute;z-index:6;touch-action:none}',
    '.hc-rz-n{top:-3px;left:10px;right:10px;height:6px;cursor:ns-resize}',
    '.hc-rz-s{bottom:-3px;left:10px;right:10px;height:6px;cursor:ns-resize}',
    '.hc-rz-e{right:-3px;top:10px;bottom:10px;width:6px;cursor:ew-resize}',
    '.hc-rz-w{left:-3px;top:10px;bottom:10px;width:6px;cursor:ew-resize}',
    '.hc-rz-ne{top:-4px;right:-4px;width:13px;height:13px;cursor:nesw-resize}',
    '.hc-rz-nw{top:-4px;left:-4px;width:13px;height:13px;cursor:nwse-resize}',
    '.hc-rz-se{bottom:-4px;right:-4px;width:13px;height:13px;cursor:nwse-resize}',
    '.hc-rz-sw{bottom:-4px;left:-4px;width:13px;height:13px;cursor:nesw-resize}',
    '.window.maximized .hc-rz{display:none}',
    '.window.hc-dragging iframe,.window.hc-resizing iframe{pointer-events:none}',

    '.st-file{position:relative;overflow:hidden;cursor:pointer}',
         
    '.wp-thumb{position:relative;overflow:hidden}',
    '.wp-del{position:absolute;top:3px;right:3px;width:20px;height:20px;padding:0;display:none;',
      'align-items:center;justify-content:center;border:none;border-radius:5px;cursor:pointer;z-index:2;',
      'background:rgba(0,0,0,.55);color:#fff}',
    '.wp-del svg{width:10px;height:10px;display:block;pointer-events:none}',
    '.wp-thumb:hover .wp-del{display:flex}',
    '.wp-del:hover{background:#e81123}',
     
    '.hc-cal-pop{position:fixed;min-width:250px}',
    '.hc-cal-head{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;margin-bottom:8px}',
    '.hc-cal-nav{border:none;background:transparent;color:inherit;font-size:15px;line-height:1;cursor:pointer;padding:2px 8px;border-radius:6px}',
    '.hc-cal-nav:hover{background:var(--hc-hover)}',
    '.hc-cal-week,.hc-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}',
    '.hc-cal-week span{font-size:10.5px;color:var(--hc-dim);text-align:center;padding:2px 0}',
    '.hc-cal-day{font-size:12px;text-align:center;padding:5px 0;border-radius:6px;cursor:default}',
    '.hc-cal-day:hover{background:var(--hc-hover)}',
    '.hc-cal-day.other{opacity:.35}',
    '.hc-cal-day.today{background:var(--accent);color:#fff;font-weight:600}',
    '#clock{cursor:pointer}',
'.st-file input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer}'
  ].join('\n');

  const st = document.createElement('style');
  st.id = 'hc-system-styles';
  st.textContent = css;
  document.head.appendChild(st);
}

window.addEventListener('DOMContentLoaded', function(){
  injectSystemStyles();
  document.body.appendChild(brightnessEl);
  document.body.appendChild(toastsEl);
  initTray();
  renderTaskbar();

  applySettings();
  loadCustomWallpapers().then(function(){
    applyWallpaper();          
    buildDesktop();
    buildStartMenu('');
  });
});
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
const ICON_POS_KEY = 'hencore_os_icon_pos_v1';
const GRID = { gw: 96, gh: 108, pad: 4 };

function loadIconPos(){
  try { return JSON.parse(localStorage.getItem(ICON_POS_KEY)) || {}; }
  catch(e){ return {}; }
}
function saveIconPos(map){
  try { localStorage.setItem(ICON_POS_KEY, JSON.stringify(map)); }
  catch(e){}
}

function maxGridRows(){
  const h = (desktop ? desktop.clientHeight : innerHeight) || innerHeight;
  return Math.max(1, Math.floor((h - GRID.pad * 2) / GRID.gh));
}
function maxGridCols(){
  const w = (desktop ? desktop.clientWidth : innerWidth) || innerWidth;
  return Math.max(1, Math.floor((w - GRID.pad * 2) / GRID.gw));
}

function cellPos(c, r){ return { x: GRID.pad + c * GRID.gw, y: GRID.pad + r * GRID.gh }; }

function placeIconEl(el, c, r){
  c = Math.min(maxGridCols() - 1, Math.max(0, c));
  r = Math.min(maxGridRows() - 1, Math.max(0, r));
  const p = cellPos(c, r);
  el.style.left = p.x + 'px';
  el.style.top  = p.y + 'px';
  el.dataset.c = String(c);
  el.dataset.r = String(r);
}

function cellOccupied(c, r, skipName){
  const nodes = desktop.querySelectorAll('.app-icon');
  for (let i = 0; i < nodes.length; i++){
    const n = nodes[i];
    if (n.dataset.name === skipName) continue;
    if (Number(n.dataset.c) === c && Number(n.dataset.r) === r) return true;
  }
  return false;
}

function findFreeCell(c0, r0, skipName){
  if (!cellOccupied(c0, r0, skipName)) return { c: c0, r: r0 };
  const maxC = maxGridCols(), maxR = maxGridRows();
  for (let rad = 1; rad < maxC + maxR; rad++){
    let best = null, bestD = Infinity;
    for (let dc = -rad; dc <= rad; dc++){
      for (let dr = -rad; dr <= rad; dr++){
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
        const c = c0 + dc, r = r0 + dr;
        if (c < 0 || r < 0 || c >= maxC || r >= maxR) continue;
        if (cellOccupied(c, r, skipName)) continue;
        const d = dc * dc + dr * dr;
        if (d < bestD){ bestD = d; best = { c: c, r: r }; }
      }
    }
    if (best) return best;
  }
  return { c: c0, r: r0 };
}

function makeIconEl(app){
  const d = document.createElement('div');
  d.className = 'app-icon';
  d.dataset.name = app.name;
  d.tabIndex = 0;
  const ic = document.createElement('div');
  if (isBuiltin(app)){ ic.className = 'fallback'; ic.textContent = '⚙'; }
  else {
    ic.className = 'ic';
    const img = document.createElement('img');
    img.src = app.icon || '';
    img.onerror = function(){
      const fb = document.createElement('div');
      fb.className = 'fallback';
      fb.textContent = app.name.charAt(0).toUpperCase();
      img.replaceWith(fb);
    };
    ic.appendChild(img);
  }
  const lbl = document.createElement('span');
  lbl.textContent = app.name;
  d.appendChild(ic); d.appendChild(lbl);
  return d;
}

function bindIconDrag(el, app){
  let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, dragging = false;

  el.addEventListener('pointerdown', function(e){
    if (e.button !== 0) return;
    desktop.querySelectorAll('.app-icon').forEach(function(x){ x.classList.remove('active'); });
    el.classList.add('active');
    sx = e.clientX; sy = e.clientY;
    ox = el.offsetLeft; oy = el.offsetTop;
    moved = false; dragging = true;
    try { el.setPointerCapture(e.pointerId); } catch(err){}
  });

  el.addEventListener('pointermove', function(e){
    if (!dragging) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
    if (!moved){
      moved = true;
      el.classList.add('hc-drag');
      desktop.classList.add('hc-grid-on');
    }
    el.style.left = Math.max(0, ox + dx) + 'px';
    el.style.top  = Math.max(0, oy + dy) + 'px';
  });

  function finish(){
    if (!dragging) return;
    dragging = false;
    el.classList.remove('hc-drag');
    desktop.classList.remove('hc-grid-on');
    if (!moved) return;
    const r = el.getBoundingClientRect();
    const dr = desktop.getBoundingClientRect();
    const cell = snapToGrid(r.left + r.width / 2 - dr.left, r.top + r.height / 2 - dr.top);
    const free = findFreeCell(cell.c, cell.r, app.name);
    placeIconEl(el, free.c, free.r);
    const map = loadIconPos();
    map[app.name] = { c: free.c, r: free.r };
    saveIconPos(map);
  }
  el.addEventListener('pointerup', finish);
  el.addEventListener('pointercancel', finish);

  el.addEventListener('dblclick', function(){ openApp(app); });
  el.addEventListener('keydown', function(e){ if (e.key === 'Enter') openApp(app); });
}

function snapToGrid(x, y){
  const c = Math.round((x - GRID.pad - GRID.gw / 2) / GRID.gw);
  const r = Math.round((y - GRID.pad - GRID.gh / 2) / GRID.gh);
  return {
    c: Math.min(maxGridCols() - 1, Math.max(0, c)),
    r: Math.min(maxGridRows() - 1, Math.max(0, r))
  };
}

const DESKTOP_KEY = 'hencore_os_desktop_v1';
let desktopApps = null;

function loadDesktopApps(){
  try {
    const raw = JSON.parse(localStorage.getItem(DESKTOP_KEY));

    if (Array.isArray(raw)){
      // Сохраняем все названия: установленные приложения могут
      // появиться в APPS позже, после загрузки IndexedDB.
      return raw.filter(function(name){
        return typeof name === 'string';
      });
    }
  } catch(e) {
    console.error('Не удалось загрузить список рабочего стола:', e);
  }

  return APPS.slice(0, 5).map(function(app){
    return app.name;
  });
}

function saveDesktopApps(){
  try{ localStorage.setItem(DESKTOP_KEY, JSON.stringify(desktopApps)); }catch(e){}
}

function findAppByName(name){
  return APPS.filter(function(a){ return a.name === name; })[0] ||
    (BUILTIN_SETTINGS.name === name ? BUILTIN_SETTINGS : null);
}

function addAppToDesktop(app){
  if (!desktopApps) desktopApps = loadDesktopApps();

  if (desktopApps.indexOf(app.name) === -1){
    desktopApps.push(app.name);
    saveDesktopApps();
  }

  buildDesktop();
}
function removeAppFromDesktop(app){
  if (!desktopApps) desktopApps = loadDesktopApps();
  desktopApps = desktopApps.filter(function(n){ return n !== app.name; });
  saveDesktopApps();
  buildDesktop();
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
(function bindDesktopDrop(){
  if (!desktop) return;
  let hover = false;
  desktop.addEventListener('dragover', function(e){
    let ok = false;
    const types = e.dataTransfer.types;
    for (let i = 0; i < types.length; i++){
      if (types[i] === 'text/hencore-app'){ ok = true; break; }
    }
    if (!ok) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!hover){ hover = true; desktop.classList.add('hc-drop'); }
  });
  desktop.addEventListener('dragleave', function(e){
    if (e.relatedTarget && desktop.contains(e.relatedTarget)) return;
    hover = false;
    desktop.classList.remove('hc-drop');
  });
  desktop.addEventListener('drop', function(e){
    e.preventDefault();
    hover = false;
    desktop.classList.remove('hc-drop');
    const name = e.dataTransfer.getData('text/hencore-app');
    const app = name && findAppByName(name);
    if (!app) return;
    toggleStartMenu(false);
     
    const dr = desktop.getBoundingClientRect();
    const cell = snapToGrid(e.clientX - dr.left, e.clientY - dr.top);
    const free = findFreeCell(cell.c, cell.r, app.name);
    const map = loadIconPos();
    map[app.name] = { c: free.c, r: free.r };
saveIconPos(map);
addAppToDesktop(app);
buildDesktop();
  });
})();

function buildDesktop(){
  if (!desktop) return;
  if (!desktopApps) desktopApps = loadDesktopApps();
  desktop.innerHTML = '';
  const saved = loadIconPos();
  const rowsPerCol = maxGridRows();

  desktopApps.forEach(function(name, i){
    const app = findAppByName(name);
    if (!app) return;
    const el = makeIconEl(app);
    let cell = saved[app.name];
    if (!cell || typeof cell.c !== 'number' || typeof cell.r !== 'number'){
      cell = findFreeCell(Math.floor(i / rowsPerCol), i % rowsPerCol, app.name);
    }
    placeIconEl(el, cell.c, cell.r);
    bindIconDrag(el, app);
    el.addEventListener('contextmenu', function(e){
      e.preventDefault();
      showCtxMenu(e.clientX, e.clientY, [
        { label: 'Убрать с рабочего стола', action: function(){ removeAppFromDesktop(app); } }
      ]);
    });
    desktop.appendChild(el);
  });
}

window.addEventListener('resize', function(){
  if (!desktop || !desktop.children.length) return;
  desktop.querySelectorAll('.app-icon').forEach(function(el){
    placeIconEl(el, Number(el.dataset.c) || 0, Number(el.dataset.r) || 0);
  });
});




(function(){
  if (typeof openApp !== 'function' || typeof createWindow !== 'function'){
    console.warn('❌ Ядро персикового веб-топа загрузилось неправильно, перезапустите HENCORE OS Portable...');
	HENCORE.notify('🍑 Система', 'Ядро персикового веб-топа загрузилось неправильно, перезапустите HENCORE OS Portable...');
    return;
  }

  function renumberApp(app){
    const same = openWins.filter(function(w){ return w.app === app; });
    same.forEach(function(w, i){
      const label = same.length > 1 ? app.name +  ' __ [ ' + (i + 1) + ' Окно ]' : app.name;
      const t = w.el.querySelector('.win-title');
      if (t) t.textContent = label;
      if (w.taskBtn) w.taskBtn.title = label;
    });
  }

  window.openApp = function openAppMulti(app){
    if (!app) return;

    if (isBuiltin(app)){
      const existing = openWins.find(function(w){ return w.app === app; });
      if (existing){ restoreWin(existing); return; }
      createWindow(app);
      return;
    }

    createWindow(app);

    const same = openWins.filter(function(w){ return w.app === app; });
    const n = same.length;
    if (n > 1){
      const win = same[n - 1];
      const step = (n - 1) * 26;
    }
    renumberApp(app);
  };

  const _closeWin = closeWin;
  window.closeWin = function closeWinMulti(win){
    const app = win && win.app;
    _closeWin(win);
    if (app && !isBuiltin(app)) renumberApp(app);
  };

  window.createTaskBtn = function createTaskBtnMulti(app, win){
    const btn = document.createElement('button');
    btn.className = 'task-item' + (win ? ' running' : '');
    btn.title = win
      ? app.name
      : app.name;
    btn.innerHTML =
      (isBuiltin(app) ? '<span class="fb">⚙</span>' : '<img src="' + (app.icon || '') + '" alt="">');
    const img = btn.querySelector('img');
    if (img) img.onerror = function(){
      const fb = document.createElement('span');
      fb.className = 'fb';
      fb.textContent = app.name.charAt(0).toUpperCase();
      img.replaceWith(fb);
    };

    btn._app = app;

    if (win){
      btn._win = win;
      win.taskBtn = btn;
      btn.addEventListener('click', function(){
        if (win.minimized) restoreWin(win);
        else if (activeWin === win) minimizeWin(win);
        else focusWin(win);
      });
    } else {
      btn.addEventListener('click', function(){ openApp(app); });
    }

    btn.addEventListener('contextmenu', function(e){
      e.preventDefault();
      e.stopPropagation();

      const items = [{ label: 'Новое окно 📁', action: function(){ openApp(app); } }];
      items.push(isPinned(app)
        ? { label: 'Открепить от панели задач 📌', action: function(){ togglePinApp(app); } }
        : { label: 'Закрепить на панели задач 📍', action: function(){ togglePinApp(app); } });
		if (win) {
  items.push({
    label: 'Закрыть окно ❌',
    action: function() {
      closeWin(win);
    }
  });
}

      const wins = openWins.filter(function(w){ return w.app === app; });
      if (wins.length > 1){
        items.push({ label: 'Закрыть все окна (' + wins.length + ') ❌', action: function(){
          wins.slice().forEach(function(w){ closeWin(w); });
        }});
      }

      showCtxMenu(e.clientX, e.clientY, items);
    });

    return btn;
  };

  console.log('✔ Несколько окон одного приложения включены');
})();
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw

(function () {
  

  var CFG = {
    height: 3,                             
    bottom: 2,                             
    radius: 3,                               
    idle: 5,                           
    hover: 7,                              
    hoverA: 15,                              
    active: 19,                              
    color: 'color-mix(in srgb, rgb(255,255,255) 9%, var(--accent));',
    colorAR: 'color-mix(in srgb, rgb(255,255,255) 47%, var(--accent));'
  };

  function injectStyles() {
    if (document.getElementById('hc-taskbar-pill-style')) return;
    var st = document.createElement('style');
    st.id = 'hc-taskbar-pill-style';
    st.textContent = `
#taskitems .task-item{position:relative}
#taskitems .task-item::after{
  content:"";
  position:absolute;
  left:50%;
  bottom:${CFG.bottom}px;
  height:${CFG.height}px;
  border-radius:${CFG.radius}px;
  background:${CFG.color};
  transform:translateX(-50%) scaleX(0);
  transform-origin:center;
  opacity:0;
  pointer-events:none;
  transition:transform .25s cubic-bezier(.4,0,.2,1),width .25s ease,opacity .25s ease;
}
#taskitems .task-item.running::after{
  opacity:1;
  width:${CFG.idle}px;
  background:${CFG.colorAR};
  transform:translateX(-50%) scaleX(1);
}
#taskitems .task-item.running:hover::after{ width:${CFG.hoverA}px; }
#taskitems .task-item.active::after{
  opacity:1;
  background:${CFG.color};
  width:${CFG.active}px;
  transform:translateX(-50%) scaleX(1);
}

@media (prefers-reduced-motion:reduce){
  #taskitems .task-item::after{transition:none}
}`;
    (document.head || document.body).appendChild(st);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectStyles);
  } else {
    injectStyles();
  }
})();



(function(){


if (window.HENCORE_WIDGETS_LOADED) return;
window.HENCORE_WIDGETS_LOADED = true;

var W_KEY = 'hencore_os_widgets_v1';
var TASKBAR_H = 48;

var MONTHS = ['Январь','Февраль','Март','Апрель','Май','Июнь',
              'Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
var MONTHS_R = ['января','февраля','марта','апреля','мая','июня',
                'июля','августа','сентября','октября','ноября','декабря'];
var DAYS = ['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];

var DEFS = {
  clock:    { title: 'Часы',      w: 220, h: 122, build: buildClock },
  calendar: { title: 'Календарь', w: 256, h: 296, build: buildCalendar },
  notes:    { title: 'Заметки',   w: 280, h: 250, build: buildNotes },
  g2048:    { title: '2048',      w: 292, h: 372, build: build2048 },
  mines:    { title: 'Сапёр',     w: 308, h: 392, build: buildMines }
};

var widgets = [];
var wdgZ = 50;
var layer = null;
var desktopEl = null;

function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
function p2(n){ return String(n).padStart(2, '0'); }
function pad3(n){ return String(Math.min(999, n)).padStart(3, '0'); }

function loadAll(){
  try{
    var r = JSON.parse(localStorage.getItem(W_KEY));
    if (Array.isArray(r)) return r;
  }catch(e){}
  return [];
}

function saveAll(){
  try{
    localStorage.setItem(W_KEY, JSON.stringify(widgets.map(function(w){
      return { id: w.id, type: w.type, x: w.x, y: w.y, data: w.data };
    })));
  }catch(e){}
}

var lastMenuItems = null;
var menuJustShown = false;
var handledStamp = -1;
var fbMenu = null;

if (typeof window.showCtxMenu === 'function'){
  var origShow = window.showCtxMenu;
  window.showCtxMenu = function(x, y, items){
    lastMenuItems = items;
    menuJustShown = true;
    setTimeout(function(){ menuJustShown = false; }, 0);
    return origShow(x, y, items);
  };
}

function fallbackMenu(x, y, items){
  if (fbMenu) fbMenu.remove();
  var m = document.createElement('div');
  m.className = 'hc-ctx-menu';
  items.forEach(function(it){
    var b = document.createElement('button');
    b.textContent = it.label;
    b.addEventListener('click', function(ev){
      ev.stopPropagation();
      if (fbMenu){ fbMenu.remove(); fbMenu = null; }
      it.action();
    });
    m.appendChild(b);
  });
  document.body.appendChild(m);
  var r = m.getBoundingClientRect();
  m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 6)) + 'px';
  m.style.top  = Math.max(4, Math.min(y, innerHeight - r.height - 6)) + 'px';
  fbMenu = m;
}

function showMenu(x, y, items){
  if (typeof window.showCtxMenu === 'function') window.showCtxMenu(x, y, items);
  else fallbackMenu(x, y, items);
}

document.addEventListener('pointerdown', function(e){
  if (fbMenu && !fbMenu.contains(e.target)){ fbMenu.remove(); fbMenu = null; }
});
document.addEventListener('keydown', function(e){
  if (e.key === 'Escape' && fbMenu){ fbMenu.remove(); fbMenu = null; }
});

function widgetMenuItems(e){
  var extra = [];
  Object.keys(DEFS).forEach(function(type){
    extra.push({
      label: 'Добавить виджет: ' + DEFS[type].title + ' 🍑',
      action: function(){ addWidget(type, e.clientX, e.clientY); }
    });
  });
  if (widgets.length){
    extra.push({ label: 'Убрать все виджеты 🗑', action: clearAllWidgets });
  }
  return extra;
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function handleCtx(e){
  var t = e.target;
  if (!t || !t.closest) return;
  if (t.closest('.hc-ctx-menu')) return;
  if (t.closest('.hc-wdg')) return;    
  if (t.closest('.app-icon') || t.closest('.window') ||
      t.closest('.taskbar') || t.closest('.startmenu') ||
      t.closest('.hc-pop')) return;
  if (!desktopEl || !(t === desktopEl || desktopEl.contains(t))) return;
  if (handledStamp === e.timeStamp) return;    
  handledStamp = e.timeStamp;

  e.preventDefault();
   
  var base = (menuJustShown && Array.isArray(lastMenuItems)) ? lastMenuItems.slice() : [];
  showMenu(e.clientX, e.clientY, base.concat(widgetMenuItems(e)));
}

function addWidget(type, px, py){
  var def = DEFS[type];
  if (!def) return;
  var w = {
    id: 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    type: type, x: 0, y: 0, data: {}
  };
  w.x = clamp(px - def.w / 2, 6, Math.max(6, innerWidth - def.w - 6));
  w.y = clamp(py - 16, 6, Math.max(6, innerHeight - TASKBAR_H - def.h - 6));
  widgets.push(w);
  renderWidget(w);
  saveAll();
}

function renderWidget(w){
  var def = DEFS[w.type];
  if (!def) return;

  var el = document.createElement('div');
  el.className = 'hc-wdg';
  el.style.width = def.w + 'px';
  el.style.height = def.h + 'px';
  el.style.left = w.x + 'px';
  el.style.top = w.y + 'px';
  el.innerHTML =
    '<div class="hc-wdg-head">' +
      '<span class="hc-wdg-title">' + def.title + ' 🍑' + '</span>' +
      '<button class="hc-wdg-close" title="Убрать виджет">&#10005;</button>' +
    '</div>' +
    '<div class="hc-wdg-body"></div>';

  w.el = el;
  w.body = el.querySelector('.hc-wdg-body');
  w.data = w.data || {};
  el.style.zIndex = String(++wdgZ);

  el.addEventListener('pointerdown', function(){
    el.style.zIndex = String(++wdgZ);
  });
  el.querySelector('.hc-wdg-close').addEventListener('click', function(e){
    e.stopPropagation();
    removeWidget(w);
  });
  bindWidgetDrag(w);

  el.addEventListener('contextmenu', function(e){
    e.preventDefault();
    e.stopPropagation();
    var items = [{ label: 'Убрать виджет', action: function(){ removeWidget(w); } }];
    if (def.menu) def.menu(w, items);
    showMenu(e.clientX, e.clientY, items);
  });

  def.build(w);
  layer.appendChild(el);
}

function removeWidget(w){
  if (w._cleanup) w._cleanup();
  if (w.el) w.el.remove();
  var i = widgets.indexOf(w);
  if (i >= 0) widgets.splice(i, 1);
  saveAll();
}

function clearAllWidgets(){
  while (widgets.length) removeWidget(widgets[widgets.length - 1]);
}

function bindWidgetDrag(w){
  var head = w.el.querySelector('.hc-wdg-head');
  var sx = 0, sy = 0, ox = 0, oy = 0, drag = false;

  head.addEventListener('pointerdown', function(e){
    if (e.target.closest('.hc-wdg-close')) return;
    drag = true;
    sx = e.clientX; sy = e.clientY;
    ox = w.x; oy = w.y;
    head.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  head.addEventListener('pointermove', function(e){
    if (!drag) return;
    w.x = clamp(ox + e.clientX - sx, -40, innerWidth - 40);
    w.y = clamp(oy + e.clientY - sy, 0, innerHeight - TASKBAR_H - 34);
    w.el.style.left = w.x + 'px';
    w.el.style.top = w.y + 'px';
  });
  function stop(){
    if (!drag) return;
    drag = false;
    saveAll();
  }
  head.addEventListener('pointerup', stop);
  head.addEventListener('pointercancel', stop);
}

function buildClock(w){
  var b = w.body;
  b.innerHTML =
    '<div class="wdg-clk-time">--:--:--</div>' +
    '<div class="wdg-clk-date"></div>';
  var t = b.querySelector('.wdg-clk-time');
  var dt = b.querySelector('.wdg-clk-date');

  function tick(){
    var n = new Date();
    t.textContent = p2(n.getHours()) + ':' + p2(n.getMinutes()) + ':' + p2(n.getSeconds());
    dt.textContent = DAYS[n.getDay()] + ', ' + n.getDate() + ' ' + MONTHS_R[n.getMonth()];
  }
  tick();
  var iv = setInterval(tick, 1000);
  w._cleanup = function(){ clearInterval(iv); };
}

function buildCalendar(w){
  var b = w.body;
  var d = w.data;
  var now = new Date();
  if (typeof d.y !== 'number'){ d.y = now.getFullYear(); d.m = now.getMonth(); }

  b.innerHTML =
    '<div class="wdg-cal-head">' +
      '<button class="wdg-cal-nav" data-dir="-1">&#8249;</button>' +
      '<span class="wdg-cal-mon"></span>' +
      '<button class="wdg-cal-nav" data-dir="1">&#8250;</button>' +
    '</div>' +
    '<div class="wdg-cal-week">' +
      '<span>Пн</span><span>Вт</span><span>Ср</span><span>Чт</span>' +
      '<span>Пт</span><span>Сб</span><span>Вс</span>' +
    '</div>' +
    '<div class="wdg-cal-grid"></div>';

  var mon = b.querySelector('.wdg-cal-mon');
  var grid = b.querySelector('.wdg-cal-grid');
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
  function render(){
    mon.textContent = MONTHS[d.m] + ' ' + d.y;
    var nd = new Date();
    var start = (new Date(d.y, d.m, 1).getDay() + 6) % 7;    
    var daysIn = new Date(d.y, d.m + 1, 0).getDate();
    var prevDays = new Date(d.y, d.m, 0).getDate();
    var html = '';
    var i, dd;
    for (i = start - 1; i >= 0; i--)
      html += '<span class="wdg-cal-day other">' + (prevDays - i) + '</span>';
    for (dd = 1; dd <= daysIn; dd++){
      var today = (dd === nd.getDate() && d.m === nd.getMonth() && d.y === nd.getFullYear());
      html += '<span class="wdg-cal-day' + (today ? ' today' : '') + '">' + dd + '</span>';
    }
    var rest = (7 - (start + daysIn) % 7) % 7;
    for (dd = 1; dd <= rest; dd++)
      html += '<span class="wdg-cal-day other">' + dd + '</span>';
    grid.innerHTML = html;
  }

  b.querySelectorAll('.wdg-cal-nav').forEach(function(btn){
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      d.m += Number(btn.dataset.dir);
      if (d.m < 0){ d.m = 11; d.y--; }
      if (d.m > 11){ d.m = 0; d.y++; }
      render();
      saveAll();
    });
  });

  render();
}

function buildNotes(w){
  var b = w.body;
  var d = w.data;
  b.innerHTML =
    '<textarea class="wdg-notes-ta" spellcheck="false"' +
      ' placeholder="Пишите здесь — сохранится само&#8230;"></textarea>' +
    '<div class="wdg-notes-hint">Сохраняется автоматически</div>';
  var ta = b.querySelector('textarea');
  ta.value = typeof d.text === 'string' ? d.text : '';
  ta.addEventListener('input', function(){
    d.text = ta.value;
    saveAll();
  });
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function build2048(w){
  var b = w.body;
  var d = w.data;

  if (!Array.isArray(d.cells) || d.cells.length !== 16){
    d.cells = [];
    for (var i = 0; i < 16; i++) d.cells.push(0);
    d.score = 0;
  }
  if (typeof d.best !== 'number') d.best = 0;
  if (typeof d.over !== 'boolean') d.over = false;
  if (typeof d.wonShown !== 'boolean') d.wonShown = false;

  var cellHtml = '';
  for (var i = 0; i < 16; i++) cellHtml += '<div class="w2048-cell"></div>';

  b.innerHTML =
    '<div class="w2048-top">' +
      '<div class="w2048-score"><span>Счёт</span><b class="w2048-cur">0</b></div>' +
      '<div class="w2048-score"><span>Рекорд</span><b class="w2048-best">0</b></div>' +
      '<button class="w2048-new">Заново</button>' +
    '</div>' +
    '<div class="w2048-grid">' + cellHtml +
      '<div class="w2048-overlay"><span class="w2048-ov-text"></span>' +
      '<button class="w2048-ov-btn">Заново</button></div>' +
    '</div>' +
    '<div class="w2048-hint"> </div>';

  var cells = b.querySelectorAll('.w2048-cell');
  var curEl = b.querySelector('.w2048-cur');
  var bestEl = b.querySelector('.w2048-best');
  var overlay = b.querySelector('.w2048-overlay');
  var ovText = b.querySelector('.w2048-ov-text');

  w.el.tabIndex = -1;
  w.el.style.outline = 'none';
  w.el.addEventListener('pointerdown', function(){ w.el.focus(); });
  w.el.addEventListener('keydown', function(e){
    var dir = { ArrowLeft: 0, ArrowRight: 1, ArrowUp: 2, ArrowDown: 3 }[e.key];
    if (dir === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    move(dir);
  });

  function tileCls(v){
    if (v <= 8192) return ' t' + v;
    return ' tbig';
  }

  function render(){
    for (var i = 0; i < 16; i++){
      var v = d.cells[i];
      cells[i].className = 'w2048-cell' + (v ? tileCls(v) : '');
      cells[i].textContent = v ? String(v) : '';
    }
    curEl.textContent = d.score;
    bestEl.textContent = Math.max(d.best, d.score);
  }
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
  function spawn(){
    var empty = [];
    for (var i = 0; i < 16; i++) if (!d.cells[i]) empty.push(i);
    if (!empty.length) return;
    var idx = empty[Math.floor(Math.random() * empty.length)];
    d.cells[idx] = Math.random() < 0.9 ? 2 : 4;
  }

  function canMove(){
    for (var i = 0; i < 16; i++){
      if (!d.cells[i]) return true;
      var r = Math.floor(i / 4), c = i % 4;
      if (c < 3 && d.cells[i] === d.cells[i + 1]) return true;
      if (r < 3 && d.cells[i] === d.cells[i + 4]) return true;
    }
    return false;
  }

  function idxFor(dir, r, k){
    if (dir === 0) return r * 4 + k;           
    if (dir === 1) return r * 4 + (3 - k);     
    if (dir === 2) return k * 4 + r;           
    return (3 - k) * 4 + r;                    
  }

  function move(dir){
    if (d.over) return;
    var changed = false;
    for (var r = 0; r < 4; r++){
      var vals = [], k;
      for (k = 0; k < 4; k++){
        var v = d.cells[idxFor(dir, r, k)];
        if (v) vals.push(v);
      }
      var out = [];
      for (var j = 0; j < vals.length; j++){
        if (j + 1 < vals.length && vals[j] === vals[j + 1]){
          out.push(vals[j] * 2);
          d.score += vals[j] * 2;
          j++;
        } else {
          out.push(vals[j]);
        }
      }
      while (out.length < 4) out.push(0);
      for (k = 0; k < 4; k++){
        var idx = idxFor(dir, r, k);
        if (d.cells[idx] !== out[k]) changed = true;
        d.cells[idx] = out[k];
      }
    }
    if (!changed) return;

    spawn();
    if (d.score > d.best) d.best = d.score;

    if (d.cells.indexOf(2048) !== -1 && !d.wonShown){
      d.wonShown = true;
      ovText.textContent = 'Победа! 2048 \u2713';
      overlay.classList.add('show');
    }
    if (!canMove()){
      d.over = true;
      ovText.textContent = 'Игра окончена';
      overlay.classList.add('show');
    }
    render();
    saveAll();
  }

  function restart(){
    for (var i = 0; i < 16; i++) d.cells[i] = 0;
    d.score = 0;
    d.over = false;
    d.wonShown = false;
    overlay.classList.remove('show');
    spawn();
    spawn();
    render();
    saveAll();
    w.el.focus();
  }

  b.querySelector('.w2048-new').addEventListener('click', function(e){
    e.stopPropagation();
    restart();
  });
  b.querySelector('.w2048-ov-btn').addEventListener('click', function(e){
    e.stopPropagation();
    restart();
  });

  if (d.over){
    ovText.textContent = 'Игра окончена';
    overlay.classList.add('show');
  }

  spawnIfFresh();
  function spawnIfFresh(){
    if (d.cells.every(function(v){ return v === 0; })){
      spawn();
      spawn();
    }
  }
  render();
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function buildMines(w){
  var b = w.body;
  var d = w.data;
  var S = 9, M = 10, N = S * S;

  if (!Array.isArray(d.open) || d.open.length !== N){
    d.mines = null;
    d.open = [];
    d.flag = [];
    for (var q = 0; q < N; q++){ d.open.push(false); d.flag.push(false); }
    d.started = false;
    d.time = 0;
    d.over = false;
    d.win = false;
    d.boomIdx = -1;
  }
  if (typeof d.time !== 'number') d.time = 0;

  b.innerHTML =
    '<div class="wmin-top">' +
      '<span class="wmin-mines">' + pad3(M) + '</span>' +
      '<button class="wmin-face" title="Заново">\uD83D\uDE42</button>' +
      '<span class="wmin-time">' + pad3(d.time) + '</span>' +
    '</div>' +
    '<div class="wmin-grid"></div>' +
    '<div class="wmin-hint">ЛКМ — открыть, ПКМ — флажок</div>';

  var grid = b.querySelector('.wmin-grid');
  var minesEl = b.querySelector('.wmin-mines');
  var timeEl = b.querySelector('.wmin-time');
  var face = b.querySelector('.wmin-face');
  var cells = [];

  for (var i = 0; i < N; i++){
    var c = document.createElement('div');
    c.className = 'wmin-c';
    c.dataset.i = i;
    grid.appendChild(c);
    cells.push(c);
  }

  function neighbors(idx){
    var r = Math.floor(idx / S), cc = idx % S, out = [];
    for (var dr = -1; dr <= 1; dr++){
      for (var dc = -1; dc <= 1; dc++){
        if (!dr && !dc) continue;
        var rr = r + dr, k = cc + dc;
        if (rr >= 0 && rr < S && k >= 0 && k < S) out.push(rr * S + k);
      }
    }
    return out;
  }

  function countNear(idx){
    var n = 0;
    neighbors(idx).forEach(function(j){ if (d.mines[j]) n++; });
    return n;
  }

  function startTimer(){
    stopTimer();
    w._tmr = setInterval(function(){
      d.time = Math.min(999, d.time + 1);
      timeEl.textContent = pad3(d.time);
      if (d.time % 3 === 0) saveAll();
    }, 1000);
  }
  function stopTimer(){
    if (w._tmr){ clearInterval(w._tmr); w._tmr = null; }
  }
  w._cleanup = stopTimer;

  function updateCounter(){
    var flags = 0;
    for (var i = 0; i < N; i++) if (d.flag[i] && !d.open[i]) flags++;
    minesEl.textContent = pad3(Math.max(0, M - flags));
  }

  function renderCell(idx){
    var c = cells[idx];
    var cls = 'wmin-c';
    var txt = '';
    if (d.flag[idx] && !d.open[idx]){
      txt = '\uD83D\uDEA9';
    } else if (d.open[idx]){
      cls += ' open';
      if (d.mines[idx]){
        txt = '\uD83D\uDCA5';
        if (idx === d.boomIdx) cls += ' boom';
      } else {
        var n = countNear(idx);
        if (n){ txt = String(n); cls += ' n' + n; }
      }
    } else if (d.over && d.mines && d.mines[idx]){
      txt = '\uD83D\uDCA5';
    }
    c.className = cls;
    c.textContent = txt;
  }

  function renderAll(){
    for (var i = 0; i < N; i++) renderCell(i);
    updateCounter();
    timeEl.textContent = pad3(d.time);
    face.textContent = d.over ? (d.win ? '\uD83D\uDE0E' : '\uD83D\uDE35') : '\uD83D\uDE42';
  }

  function placeMines(safeIdx){
    var forbidden = {};
    forbidden[safeIdx] = true;
    neighbors(safeIdx).forEach(function(j){ forbidden[j] = true; });
    var pool = [];
    for (var i = 0; i < N; i++) if (!forbidden[i]) pool.push(i);
    for (var j = pool.length - 1; j > 0; j--){
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = pool[j]; pool[j] = pool[k]; pool[k] = tmp;
    }
    d.mines = [];
    for (i = 0; i < N; i++) d.mines.push(false);
    for (i = 0; i < M; i++) d.mines[pool[i]] = true;
    d.started = true;
    startTimer();
  }
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
  function openCell(idx){
    if (d.open[idx] || d.flag[idx]) return;
    d.open[idx] = true;
    if (d.mines[idx]) return;
    if (countNear(idx) === 0){
      neighbors(idx).forEach(openCell);
    }
  }

  function checkWin(){
    var opened = 0;
    for (var i = 0; i < N; i++) if (d.open[i]) opened++;
    if (opened === N - M){
      d.win = true;
      d.over = true;
      stopTimer();
      for (i = 0; i < N; i++) if (d.mines[i]) d.flag[i] = true;
      if (window.HENCORE && HENCORE.notify)
        HENCORE.notify('🍑 Сапёр', 'Поле разминировано за ' + d.time + ' с! \u270C');
    }
  }

  function restart(){
    d.mines = null;
    for (var i = 0; i < N; i++){ d.open[i] = false; d.flag[i] = false; }
    d.started = false;
    d.time = 0;
    d.over = false;
    d.win = false;
    d.boomIdx = -1;
    stopTimer();
    renderAll();
    saveAll();
  }

  grid.addEventListener('click', function(e){
    var c = e.target.closest('.wmin-c');
    if (!c || d.over) return;
    var idx = Number(c.dataset.i);
    if (d.flag[idx]) return;
    if (!d.started) placeMines(idx);
    if (d.mines[idx]){
      d.over = true;
      d.win = false;
      d.boomIdx = idx;
      stopTimer();
      renderAll();
      saveAll();
      return;
    }
    openCell(idx);
    checkWin();
    renderAll();
    saveAll();
  });

  grid.addEventListener('contextmenu', function(e){
    var c = e.target.closest('.wmin-c');
    if (!c || d.over) return;
    e.preventDefault();
    e.stopPropagation();
    var idx = Number(c.dataset.i);
    if (d.open[idx]) return;
    d.flag[idx] = !d.flag[idx];
    updateCounter();
    renderCell(idx);
    saveAll();
  });

  face.addEventListener('click', function(e){
    e.stopPropagation();
    restart();
  });

  if (d.started && !d.over) startTimer();
  renderAll();
}

DEFS.g2048.menu = function(w, items){
  items.push({
    label: 'Новая игра',
    action: function(){
      var btn = w.body.querySelector('.w2048-new');
      if (btn) btn.click();
    }
  });
};
DEFS.mines.menu = function(w, items){
  items.push({
    label: 'Новая игра',
    action: function(){
      var btn = w.body.querySelector('.wmin-face');
      if (btn) btn.click();
    }
  });
};

function injectStyles(){
  var st = document.createElement('style');
  st.id = 'hc-widget-styles';
  st.textContent = [
    '#hc-wdg-layer{position:fixed;left:0;top:0;right:0;bottom:48px;pointer-events:none;z-index:3}',

    '.wdg-clk-time{font-size:38px;font-weight:700;letter-spacing:1px;text-align:center; ',
      'font-variant-numeric:tabular-nums;line-height:1.15;margin-top:4px}',
    '.wdg-clk-date{text-align:center;font-size:13px;opacity:.75;margin-top:2px}',

    '.wdg-cal-head{display:flex;align-items:center;justify-content:space-between;',
      'font-size:13px;font-weight:600}',
    '.wdg-cal-mon{white-space:nowrap}',
    '.wdg-cal-nav{all:unset;cursor:pointer;padding:2px 10px;border-radius:7px;font-size:15px;line-height:1}',
    '.wdg-cal-nav:hover{background:rgba(127,127,127,.22)}',
    '.wdg-cal-week,.wdg-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;',
      'text-align:center;font-size:11.5px}',
    '.wdg-cal-week{margin:8px 0 2px;opacity:.6;flex:0 0 auto}',
    '.wdg-cal-grid{flex:1;align-content:space-between}',
    '.wdg-cal-day{padding:3px 0;border-radius:6px}',
    '.wdg-cal-day.today{background:var(--accent,#4cc2ff);color:#fff;font-weight:700}',
    '.wdg-cal-day.other{opacity:.35}',

    '.wdg-notes-ta{flex:1;resize:none;border:none;background:transparent;color:inherit;',
      'font:inherit;font-size:13px;line-height:1.45;outline:none;',
      'user-select:text;-webkit-user-select:text}',
    '.wdg-notes-ta::placeholder{opacity:.4}',
    '.wdg-notes-hint{font-size:10.5px;opacity:.45;text-align:right;margin-top:4px}',

    '.w2048-top{display:flex;align-items:stretch;justify-content:space-between;gap:8px;margin-bottom:8px}',
    '.w2048-score{display:flex;flex-direction:column;align-items:center;justify-content:center;',
      'background:rgba(127,127,127,.14);border-radius:8px;padding:2px 10px;min-width:58px}',
    '.w2048-score span{font-size:9.5px;opacity:.6}',
    '.w2048-score b{font-size:14px}',
    '.w2048-new,.w2048-ov-btn{all:unset;cursor:pointer;font-size:11.5px;padding:6px 10px;',
      'border-radius:8px;background:rgba(127,127,127,.2)}',
    '.w2048-new:hover,.w2048-ov-btn:hover{background:rgba(127,127,127,.34)}',
    '.w2048-grid{flex:0 0 auto;aspect-ratio:1/1;display:grid;grid-template-columns:repeat(4,1fr);',
      'grid-template-rows:repeat(4,1fr);gap:6px;position:relative}',
    '.w2048-cell{border-radius:8px;background:rgba(127,127,127,.16);',
      'display:flex;align-items:center;justify-content:center;font-weight:800;font-size:22px}',
    '.w2048-cell.t128,.w2048-cell.t256{font-size:19px}',
    '.w2048-cell.t512,.w2048-cell.t1024{font-size:17px}',
    '.w2048-cell.t2048,.w2048-cell.t4096,.w2048-cell.t8192,.w2048-cell.tbig{font-size:15px}',
    '.w2048-cell.t2{background:#eee4da;color:#776e65}',
    '.w2048-cell.t4{background:#ede0c8;color:#776e65}',
    '.w2048-cell.t8{background:#f2b179;color:#fff}',
    '.w2048-cell.t16{background:#f59563;color:#fff}',
    '.w2048-cell.t32{background:#f67c5f;color:#fff}',
    '.w2048-cell.t64{background:#f65e3b;color:#fff}',
    '.w2048-cell.t128{background:#edcf72;color:#fff}',
    '.w2048-cell.t256{background:#edcc61;color:#fff}',
    '.w2048-cell.t512{background:#edc850;color:#fff}',
    '.w2048-cell.t1024{background:#edc53f;color:#fff}',
    '.w2048-cell.t2048{background:#edc22e;color:#fff}',
    '.w2048-cell.t4096{background:#a78bfa;color:#fff}',
    '.w2048-cell.t8192{background:#8b5cf6;color:#fff}',
    '.w2048-cell.tbig{background:#3c3a32;color:#fff}',
    '.w2048-hint{font-size:10.5px;opacity:.5;text-align:center;margin-top:8px}',
    '.w2048-overlay{position:absolute;inset:0;border-radius:8px;background:rgba(15,17,21,.74);',
      'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;',
      'font-weight:700;font-size:19px;opacity:0;pointer-events:none;transition:opacity .25s}',
    '.w2048-overlay.show{opacity:1;pointer-events:auto}',

    '.wmin-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}',
    '.wmin-mines,.wmin-time{font-variant-numeric:tabular-nums;background:rgba(0,0,0,.28);',
      'border-radius:7px;padding:3px 9px;font-weight:700;font-size:14px}',
    'html[data-theme="light"] .wmin-mines,html[data-theme="light"] .wmin-time{background:rgba(0,0,0,.1)}',
    '.wmin-face{all:unset;cursor:pointer;font-size:19px;line-height:1}',
    '.wmin-grid{flex:0 0 auto;display:grid;grid-template-columns:repeat(9,1fr);gap:2px}',
    '.wmin-c{aspect-ratio:1/1;cursor:pointer;border-radius:5px;background:rgba(127,127,127,.26);',
      'display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px}',
    '.wmin-c:hover:not(.open){background:rgba(127,127,127,.42)}',
    '.wmin-c.open{background:rgba(127,127,127,.1);cursor:default}',
    '.wmin-c.boom{background:#e5484d;color:#fff}',
    '.wmin-c.n1{color:#5b9dff}.wmin-c.n2{color:#4ade80}.wmin-c.n3{color:#f87171}',
    '.wmin-c.n4{color:#818cf8}.wmin-c.n5{color:#fbbf24}.wmin-c.n6{color:#22d3ee}',
    '.wmin-c.n7{color:#cbd5e1}.wmin-c.n8{color:#f0abfc}',
    'html[data-theme="light"] .wmin-c.n7{color:#64748b}',
    '.wmin-hint{font-size:10.5px;opacity:.5;text-align:center;margin-top:8px}'
  ].join('\n');
  (document.head || document.body).appendChild(st);
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function init(){
  desktopEl = document.getElementById('desktop');
  layer = document.createElement('div');
  layer.id = 'hc-wdg-layer';
  document.body.appendChild(layer);

  injectStyles();

  if (desktopEl) desktopEl.addEventListener('contextmenu', handleCtx);
  document.addEventListener('contextmenu', handleCtx);

  widgets = loadAll();
  widgets.forEach(renderWidget);
}

if (document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();

(function () {


const style = document.createElement('style');
style.textContent = `
  .sc-overlay{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.45);
    display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif}
  .sc-overlay.hidden{display:none}
  .sc-dialog{background:#1b1e24;border:1px solid #2e3440;border-radius:14px;padding:22px;
    min-width:320px;box-shadow:0 20px 60px rgba(0,0,0,.55);color:#e8eaed}
  .sc-title{font-size:17px;font-weight:600;margin-bottom:4px}
  .sc-sub{font-size:12.5px;opacity:.6;margin-bottom:16px}
  .sc-actions{display:flex;flex-direction:column;gap:8px}
  .sc-btn{all:unset;cursor:pointer;padding:11px 14px;border-radius:10px;font-size:14px;
    border:1px solid #2e3440;transition:.15s;text-align:center;color:#e8eaed}
  .sc-btn:hover{background:rgba(255,255,255,.08)}
  .sc-btn.rec{border-color:#ef4444;color:#ef4444}
  .sc-cancel{font-size:12.5px;opacity:.6;text-align:center;margin-top:12px;cursor:pointer}
  .sc-stop{position:fixed;bottom:64px;left:50%;transform:translateX(-50%);z-index:2147483001;
    display:flex;align-items:center;gap:10px;padding:10px 20px;border-radius:999px;
    background:#ef4444;color:#fff;border:none;cursor:pointer;font-size:14px;
    font-family:system-ui,sans-serif;box-shadow:0 8px 24px rgba(239,68,68,.45)}
  .sc-stop .dot{width:10px;height:10px;border-radius:50%;background:#fff}
  .sc-timer{font-variant-numeric:tabular-nums}
`;
document.head.appendChild(style);

function notify(title, text) {
  if (window.HENCORE && HENCORE.notify) HENCORE.notify(title, text);
  else console.log('🍑 ' + title + ': ' + text);
}

function pad(n) { return String(n).padStart(2, '0'); }

function fileName(ext) {
  const d = new Date();
  const stamp = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
                '_' + pad(d.getHours()) + '-' + pad(d.getMinutes()) + '-' + pad(d.getSeconds());
  return (ext === 'png' ? 'Скриншот ' : 'Запись экрана ') + stamp + '.' + ext;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
}

let overlay = null;

function openChooser() {
  if (overlay) return;
  overlay = document.createElement('div');
  overlay.className = 'sc-overlay';
  overlay.innerHTML =
    '<div class="sc-dialog">' +
      '<div class="sc-title">Захват экрана</div>' +
      '<div class="sc-sub">Ctrl+S &middot; что сделать?</div>' +
      '<div class="sc-actions">' +
        '<button class="sc-btn" data-act="shot">Сделать скриншот</button>' +
        '<button class="sc-btn rec" data-act="rec">Записать видео экрана</button>' +
      '</div>' +
      '<div class="sc-cancel">Отмена (Esc)</div>' +
    '</div>';

  overlay.querySelector('[data-act="shot"]').addEventListener('click', function () {
    closeChooser();
    takeScreenshot();
  });
  overlay.querySelector('[data-act="rec"]').addEventListener('click', function () {
    closeChooser();
    startRecording();
  });
  overlay.querySelector('.sc-cancel').addEventListener('click', closeChooser);
  overlay.addEventListener('pointerdown', function (e) {
    if (e.target === overlay) closeChooser();
  });

  document.body.appendChild(overlay);
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function closeChooser() {
  if (overlay) { overlay.remove(); overlay = null; }
}

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeChooser();
});

document.addEventListener('keydown', function (e) {
  const key = (e.key || '').toLowerCase();
  const isS = key === 's' || key === 'ы';    
  if ((e.ctrlKey || e.metaKey) && isS && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    e.stopImmediatePropagation();
    openChooser();
  }
}, true);

async function takeScreenshot() {
  let stream;
  try {
     
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30 },
      audio: false
    });
  } catch (e) {
    notify('🍑 Скриншот', 'Захват отменён или не разрешён.');
    return;
  }

  const video = document.createElement('video');
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;

  await new Promise(function (res) { video.onloadedmetadata = res; });
  await video.play();
   
  await new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); });

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);

  stream.getTracks().forEach(function (t) { t.stop(); });

  canvas.toBlob(function (blob) {
    if (blob) {
      downloadBlob(blob, fileName('png'));
      notify('🍑 Скриншот', 'Скриншот сохранён: ' + fileName('png'));
    } else {
      notify('🍑 Скриншот', 'Не удалось создать изображение.');
    }
  }, 'image/png');
}

let recorder = null;
let chunks = [];
let stopBtn = null;
let timerInt = null;

async function startRecording() {
  let stream;
  try {
     
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30 },
      audio: { echoCancellation: false, noiseSuppression: false }
    });
  } catch (e) {
    notify('🍑 Запись экрана', 'Захват отменён или не разрешён.');
    return;
  }

  stream.getVideoTracks()[0].addEventListener('ended', stopRecording);

  const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find(function (m) { return MediaRecorder.isTypeSupported(m); }) || '';

  recorder = new MediaRecorder(stream, mime
    ? { mimeType: mime, videoBitsPerSecond: 8000000 }
    : undefined);
  chunks = [];

  recorder.ondataavailable = function (e) {
    if (e.data && e.data.size) chunks.push(e.data);
  };

  recorder.onstop = function () {
    stream.getTracks().forEach(function (t) { t.stop(); });
    const blob = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
    downloadBlob(blob, fileName('webm'));
    notify('🍑 Запись экрана', 'Видео сохранено: ' + fileName('webm'));
    cleanupRecording();
  };

  recorder.start(1000);
  showStopBar();
}

function stopRecording() {
  if (recorder && recorder.state !== 'inactive') recorder.stop();
}

function showStopBar() {
  const start = Date.now();
  stopBtn = document.createElement('button');
  stopBtn.className = 'sc-stop';
  stopBtn.title = 'Остановить запись (или Esc)';
  stopBtn.innerHTML = '<span class="dot"></span><span>Запись идёт</span><span class="sc-timer">00:00</span>';

  const timerEl = stopBtn.querySelector('.sc-timer');
  timerInt = setInterval(function () {
    const s = Math.floor((Date.now() - start) / 1000);
    timerEl.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }, 500);

  stopBtn.addEventListener('click', stopRecording);
  document.body.appendChild(stopBtn);

  document.addEventListener('keydown', scEscStop, true);
}

function scEscStop(e) {
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    stopRecording();
  }
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function cleanupRecording() {
  clearInterval(timerInt);
  if (stopBtn) { stopBtn.remove(); stopBtn = null; }
  document.removeEventListener('keydown', scEscStop, true);
  recorder = null;
  chunks = [];
}

window.ScreenTool = {
  open: openChooser,           
  screenshot: takeScreenshot,  
  record: startRecording,      
  stop: stopRecording          
};

})();
 
(function initTaskbarScroll(){
  const bar = document.getElementById('taskitems');
  if (!bar) return;

  const st = document.createElement('style');
  st.textContent = [
    '#taskitems{overflow-x:auto !important;overflow-y:hidden !important;',
      'scrollbar-width:none !important;-ms-overflow-style:none !important;',
      'flex:1 1 auto !important;min-width:0 !important}',
    '#taskitems::-webkit-scrollbar{display:none !important;width:0;height:0}',
    '#taskitems .task-item{flex:0 0 auto}',
    '.hc-tb-arrow{all:unset;box-sizing:border-box;display:none;align-items:center;justify-content:center;',
      'width:20px;min-width:20px;height:100%;cursor:pointer;color:var(--hc-text,#e8eaed); margin: 0 4px;',
      'flex:0 0 auto;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}',
    '.hc-tb-arrow.show{display:flex}',
    '.hc-tb-arrow:hover{color:var(--accent-light)}',
    '.hc-tb-arrow:active{color:var(--accent)}',
    '.hc-tb-arrow svg{display:block;pointer-events:none}'
  ].join('\n');
  (document.head || document.body).appendChild(st);

  const CHEV_L = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  const CHEV_R = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

  function makeArrow(dir){
    const b = document.createElement('button');
    b.className = 'hc-tb-arrow';
    b.innerHTML = dir < 0 ? CHEV_L : CHEV_R;
    b.title = dir < 0 ? 'Прокрутить влево' : 'Прокрутить вправо';
    b.setAttribute('aria-label', b.title);

    let t1 = null, t2 = null;
    const step = function(){ bar.scrollBy({ left: dir * 200, behavior: 'auto' }); };
    b.addEventListener('pointerdown', function(e){
      e.preventDefault();
      step();
      t1 = setTimeout(function(){ t2 = setInterval(step, 130); }, 400);
    });
    function stop(){ clearTimeout(t1); clearInterval(t2); t1 = t2 = null; }
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function(ev){
      b.addEventListener(ev, stop);
    });
    return b;
  }

  const leftBtn = makeArrow(-1);
  const rightBtn = makeArrow(1);
  bar.parentNode.insertBefore(leftBtn, bar);
  bar.parentNode.insertBefore(rightBtn, bar.nextSibling);

  function syncArrows(){
    const max = bar.scrollWidth - bar.clientWidth;
    const over = max > 2;
    leftBtn.classList.toggle('show', over && bar.scrollLeft > 2);
    rightBtn.classList.toggle('show', over && bar.scrollLeft < max - 2);
  }
  bar.addEventListener('scroll', syncArrows, { passive: true });
  window.addEventListener('resize', syncArrows);
  new MutationObserver(syncArrows).observe(bar, { childList: true });
  requestAnimationFrame(syncArrows);

  bar.addEventListener('wheel', function(e){
    if (bar.scrollWidth <= bar.clientWidth) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!d) return;
    e.preventDefault();
    bar.scrollLeft += d;
  }, { passive: false });

  function scrollBtnIntoView(btn){
    if (!btn) return;
    requestAnimationFrame(function(){
      const b = btn.getBoundingClientRect();
      const c = bar.getBoundingClientRect();
      if (b.left < c.left) bar.scrollBy({ left: b.left - c.left - 8, behavior: 'smooth' });
      else if (b.right > c.right) bar.scrollBy({ left: b.right - c.right + 8, behavior: 'smooth' });
    });
  }

  if (typeof focusWin === 'function'){
    const _focusWin = focusWin;
    focusWin = function(win){
      _focusWin.apply(this, arguments);
      if (win && win.taskBtn && !win.minimized) scrollBtnIntoView(win.taskBtn);
    };
  }
  if (typeof renderTaskbar === 'function'){
    const _renderTaskbar = renderTaskbar;
    renderTaskbar = function(){
      _renderTaskbar.apply(this, arguments);
      requestAnimationFrame(function(){
        syncArrows();
        if (activeWin && activeWin.taskBtn && !activeWin.minimized) scrollBtnIntoView(activeWin.taskBtn);
      });
    };
  }
})();

// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw

(function () {
  'use strict';

  const DB_NAME = 'FileVaultDB';
  const DB_VERSION = 1;
  const STORE = 'files';

  
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

  let capturedBlob = null;
  let currentModal = null;

  
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && (e.key === '`' || e.code === 'Backquote')) {
      e.preventDefault();
      if (!currentModal) takeScreenshot();
    }
  });

  
  async function takeScreenshot() {
    let stream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: false
      });
    } catch (err) {
      if (err.name !== 'NotAllowedError') console.error('Ошибка захвата экрана:', err);
      return;
    }

    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    await new Promise((resolve) => {
      video.onloadedmetadata = () => { video.play(); resolve(); };
    });
    await new Promise((r) => setTimeout(r, 300));

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    stream.getTracks().forEach((t) => t.stop());

    canvas.toBlob((blob) => {
      if (blob) { capturedBlob = blob; showModal(blob); }
    }, 'image/png');
  }

  
  function ensureDB() {
    
    if (typeof db !== 'undefined' && db) return Promise.resolve(db);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains(STORE)) {
          const s = d.createObjectStore(STORE, { keyPath: 'id' });
          s.createIndex('parentId', 'parentId', { unique: false });
          s.createIndex('name', 'name', { unique: false });
          s.createIndex('type', 'type', { unique: false });
          s.createIndex('trashed', 'trashed', { unique: false });
        }
      };
      req.onsuccess = (e) => { window.db = e.target.result; resolve(e.target.result); };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  
  async function saveToDB() {
    const database = await ensureDB();
    const item = {
      id: uid(),
      name: 'HENCORE_SCREENSHOT.png',
      type: 'file',
      parentId: null,              
      size: capturedBlob.size,
      blob: capturedBlob,
      mime: 'image/png',
      created: Date.now(),
      modified: Date.now(),
      trashed: false
    };
    return new Promise((res, rej) => {
      const r = database.transaction(STORE, 'readwrite').objectStore(STORE).add(item);
      r.onsuccess = () => res(item);
      r.onerror = () => rej(r.error);
    });
  }

  
  function showModal(blob) {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 2147483646;
      background: rgba(0,0,0,.55);
      display: flex; align-items: center; justify-content: center;
      font-family: system-ui, sans-serif;
    `;

    const modal = document.createElement('div');
    modal.style.cssText = `
      position: relative;
      background: #1e1e22;
      border: 1px solid #333;
      border-radius: 14px;
      padding: 24px;
      box-shadow: 0 20px 60px rgba(0,0,0,.6);
      color: #eee;
      max-width: 640px;
      width: 90vw;
      text-align: center;
    `;

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '\u00D7';
    closeBtn.title = 'Закрыть';
    closeBtn.style.cssText = `
      position: absolute; top: 8px; right: 8px;
      width: 30px; height: 30px;
      border: none; border-radius: 8px;
      background: #3a3a40; color: #9a9aa0;
      font-size: 20px; line-height: 1; cursor: pointer;
      transition: background .15s, color .15s;
    `;
    closeBtn.onmouseenter = () => { closeBtn.style.background = '#4a4a52'; closeBtn.style.color = '#ddd'; };
    closeBtn.onmouseleave = () => { closeBtn.style.background = '#3a3a40'; closeBtn.style.color = '#9a9aa0'; };

    const title = document.createElement('div');
    title.textContent = 'Скриншот готов';
    title.style.cssText = 'font-size: 18px; font-weight: 600; margin-bottom: 16px;';

    const previewUrl = URL.createObjectURL(blob);
    const img = document.createElement('img');
    img.src = previewUrl;
    img.alt = 'Скриншот';
    img.style.cssText = `
      max-width: 100%; max-height: 300px;
      border-radius: 8px; border: 1px solid #3a3a40;
      object-fit: contain;
    `;

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display: flex; gap: 12px; justify-content: center; margin-top: 20px; flex-wrap: wrap;';

    function makeButton(text, color) {
      const b = document.createElement('button');
      b.textContent = text;
      b.style.cssText = `
        padding: 10px 20px;
        border: none; border-radius: 10px;
        background: ${color};
        color: #fff; font-size: 14px; font-weight: 500;
        cursor: pointer; transition: filter .15s;
      `;
      b.onmouseenter = () => { b.style.filter = 'brightness(1.15)'; };
      b.onmouseleave = () => { b.style.filter = 'brightness(1)'; };
      return b;
    }

    const saveDbBtn = makeButton('Сохранить на диск HENCORE OS', '#353535');
    const saveDiskBtn = makeButton('Сохранить на жесткий диск', '#353535');

    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    function closeModal() {
      URL.revokeObjectURL(previewUrl);
      overlay.remove();
      capturedBlob = null;
      currentModal = null;
    }

    saveDbBtn.addEventListener('click', async () => {
      try {
        await saveToDB();
        title.textContent = 'Сохранено в виртуальный диск HENCORE OS \u2713';
        saveDbBtn.disabled = true;
        saveDbBtn.style.opacity = '.6';
        saveDbBtn.onmouseenter = saveDbBtn.onmouseleave = null;

        
        if (typeof render === 'function') { await render(); }
        if (typeof toast === 'function') { toast('Скриншот сохранён', 'success'); }
        if (typeof updateStorageInfo === 'function') { updateStorageInfo(); }
      } catch (err) {
        console.error('Ошибка сохранения в IndexedDB:', err);
        title.textContent = 'Ошибка сохранения \u2716';
      }
    });

    saveDiskBtn.addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = 'HENCORE_SCREENSHOT.png';
      link.href = previewUrl;
      link.click();
    });

    btnRow.appendChild(saveDbBtn);
    btnRow.appendChild(saveDiskBtn);
    modal.appendChild(closeBtn);
    modal.appendChild(title);
    modal.appendChild(img);
    modal.appendChild(btnRow);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    currentModal = overlay;
  }
})();

// Установщик приложений
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
(function () {
  var DB_NAME = 'hencore_installed_apps';
  var STORE   = 'apps';
  var FLAG    = '__hcInstalled';   
  var installerUrl  = null;   
  var urlCache      = {};     
  var recordsCache  = {};     

  var INSTALLER_ICON = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<rect x="6" y="16" width="52" height="40" rx="7" fill="RGB(255,102,0)"/>' +
    '<rect x="6" y="16" width="52" height="13" rx="7" fill="RGB(195,42,0)"/>' +
    '<path d="M32 32v15m0 0l-8-8m8 8l8-8" stroke="#f0f0f0" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>'
  );

  var dbPromise = null;
  function openDb(){
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject){
      var rq = indexedDB.open(DB_NAME, 1);
      rq.onupgradeneeded = function(){ rq.result.createObjectStore(STORE, { keyPath: 'id' }); };
      rq.onsuccess = function(){ resolve(rq.result); };
      rq.onerror   = function(){ reject(rq.error); };
    });
    return dbPromise;
  }

  function dbReq(store, method){
    var args = Array.prototype.slice.call(arguments, 2);
    return new Promise(function (resolve, reject){
      var rq = store[method].apply(store, args);
      rq.onsuccess = function(){ resolve(rq.result); };
      rq.onerror   = function(){ reject(rq.error); };
    });
  }

  function genId(){
    return 'app' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function fileToStorableBlob(file){
    if (file.arrayBuffer) {
      return file.arrayBuffer().then(function (buf){
        return new Blob([buf], { type: 'text/html' });
      });
    }
    return new Promise(function (resolve, reject){
      var r = new FileReader();
      r.onload  = function(){ resolve(new Blob([r.result], { type: 'text/html' })); };
      r.onerror = function(){ reject(r.error || new Error('Ошибка чтения файла')); };
      r.readAsArrayBuffer(file);
    });
  }

  function blobToDataUrl(blob){
    return new Promise(function (resolve, reject){
      var r = new FileReader();
      r.onload  = function(){ resolve(r.result); };
      r.onerror = function(){ reject(r.error || new Error('Ошибка чтения файла')); };
      r.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl){
    var comma = dataUrl.indexOf(',');
    if (comma < 0) return new Blob([dataUrl], { type: 'text/html' });
    var head = dataUrl.slice(0, comma);
    var body = dataUrl.slice(comma + 1);
    var m    = head.match(/^data:([^;]*)(;base64)?$/);
    var mime = (m && m[1]) || 'text/html';
    if (m && m[2]){
      var raw = atob(body);
      var arr = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
      return new Blob([arr], { type: mime });
    }
    try { return new Blob([decodeURIComponent(body)], { type: mime }); }
    catch (e){ return new Blob([body], { type: mime }); }
  }

  function addAppFromRecord(rec){
    recordsCache[rec.id] = rec;
    var path = rec.path;
    if (rec.mode === 'idb'){
      if (!urlCache[rec.id]){
        var blob = rec.blob || (rec.content != null ? new Blob([rec.content], { type: 'text/html' }) : null);
        if (blob) urlCache[rec.id] = URL.createObjectURL(blob);
      }
      path = urlCache[rec.id] || rec.path || '';
    }
    var app = {
      name:    rec.name,
      path:    path,
      icon:    rec.icon || '',
      desc:    rec.desc || '',
      license: rec.license || '',
      author:  rec.author || ''
    };
    app[FLAG] = rec.id;
    APPS.push(app);
    return app;
  }

  function registerInstallerApp(){
    if (APPS.some(function (a){ return a && a[FLAG] === 'installer'; })) return;
    installerUrl = URL.createObjectURL(new Blob([buildInstallerHtml()], { type: 'text/html' }));
    var entry = { name: 'Установщик', path: installerUrl, icon: INSTALLER_ICON };
    entry[FLAG] = 'installer';
    APPS.push(entry);
  }

  function refreshMenus(){
    try { if (typeof buildStartMenu === 'function') buildStartMenu(''); } catch (e){}
    try { if (typeof renderTaskbar  === 'function') renderTaskbar();   } catch (e){}
    try {
      if (typeof buildDesktop === 'function' && typeof desktopApps !== 'undefined') buildDesktop();
    } catch (e){}
  }

  function listPayload(){
    return Object.keys(recordsCache).map(function (id){
      var r = recordsCache[id];
      return {
        id: id,
        name: r.name,
        mode: r.mode,
        icon: r.icon || '',
        desc: r.desc || '',
        license: r.license || '',
        author: r.author || '',
        added: r.added
      };
    });
  }

  function reply(src, action, data){
    var msg = { __hcInstall: true, action: action };
    if (data) for (var k in data) msg[k] = data[k];
    try { src.postMessage(msg, '*'); } catch (e){}
  }

  function fail(src, msg){ reply(src, 'installResult', { ok: false, error: msg }); }

  async function handleInstall(src, d){
    try {
      var name    = String(d.name || '').trim();
      var mode    = d.mode === 'idb' ? 'idb' : 'path';
      var path    = String(d.path || '').trim();
      var icon    = d.icon || '';
      var desc    = String(d.desc || '').trim();
      var license = String(d.license || '').trim();
      var author  = String(d.author || '').trim();
      var editId  = d.editId || null;

      if (!name) return fail(src, 'Укажите название приложения.');

      var sysDup = APPS.some(function (a){
        return a && a.name === name && (!a[FLAG] || a[FLAG] === 'installer');
      });
      if (sysDup) return fail(src, 'Приложение с таким названием уже существует. Выберите другое.');

      
      if (editId && recordsCache[editId]){
        var sameName = APPS.some(function (a){
          return a && a[FLAG] && a[FLAG] !== 'installer' && a.name === name && a[FLAG] !== editId;
        });
        if (sameName) return fail(src, 'Приложение с таким названием уже установлено. Выберите другое.');

        if (mode === 'idb' && !d.file && !recordsCache[editId].blob){
          return fail(src, 'Файл этого приложения не сохранён — выберите HTML-файл заново.');
        }
        if (mode === 'path' && !path){
          return fail(src, 'Укажите путь к HTML-файлу.');
        }

        var rec = recordsCache[editId];
        rec.name    = name;
        rec.desc    = desc;
        rec.license = license;
        rec.author  = author;

        if (mode === 'idb'){
          rec.mode = 'idb';
          if (d.file){
            rec.path = null;
            rec.blob = await fileToStorableBlob(d.file);
          }
        } else {
          rec.mode = 'path';
          rec.path = path;
          rec.blob = null;
        }
        rec.icon = icon;

        var db = await openDb();
        await dbReq(db.transaction(STORE, 'readwrite').objectStore(STORE), 'put', rec);

        
        for (var i = 0; i < APPS.length; i++){
          if (APPS[i] && APPS[i][FLAG] === editId){
            if (rec.mode === 'idb' && urlCache[editId]){
              URL.revokeObjectURL(urlCache[editId]);
              delete urlCache[editId];
            }
            var newPath = rec.path;
            if (rec.mode === 'idb'){
              if (!urlCache[editId] && rec.blob) urlCache[editId] = URL.createObjectURL(rec.blob);
              newPath = urlCache[editId] || '';
            }
            APPS[i].name    = rec.name;
            APPS[i].path    = newPath;
            APPS[i].icon    = rec.icon || '';
            APPS[i].desc    = rec.desc || '';
            APPS[i].license = rec.license || '';
            APPS[i].author  = rec.author || '';
            break;
          }
        }

        refreshMenus();
        HENCORE.notify('🍑 Установщик', 'Приложение "' + name + '" обновлено.');
        reply(src, 'installResult', { ok: true, apps: listPayload() });
        return;
      }

      
      if (mode === 'idb'){
        var f = d.file;
        if (!f || typeof f.name !== 'string'){
          return fail(src, 'Выберите HTML-файл для установки.');
        }
        if (!(f.type === 'text/html' || /\.(html?|htm)$/i.test(f.name))){
          return fail(src, 'Это не HTML-файл. Выберите файл с расширением .htm или .html.');
        }
      } else {
        if (!path) return fail(src, 'Укажите путь к HTML-файлу.');
      }

      var old = APPS.filter(function (a){
        return a && a[FLAG] && a[FLAG] !== 'installer' && a.name === name;
      })[0];
      if (old) uninstallInternal(old[FLAG]);

      var rec2 = {
        id:      genId(),
        name:    name,
        mode:    mode,
        path:    mode === 'path' ? path : null,
        blob:    null,
        icon:    icon,
        desc:    desc,
        license: license,
        author:  author,
        added:   Date.now()
      };

      if (mode === 'idb'){
        try {
          rec2.blob = await fileToStorableBlob(d.file);
        } catch (err){
          return fail(src, 'Не удалось прочитать файл: ' + ((err && err.message) || err));
        }
      }

      var db2 = await openDb();
      var store2 = db2.transaction(STORE, 'readwrite').objectStore(STORE);
      await dbReq(store2, 'put', rec2);

      addAppFromRecord(rec2);
      refreshMenus();
      HENCORE.notify('🍑 Установщик', 'Приложение "' + name + '" установлено.');
      reply(src, 'installResult', { ok: true, apps: listPayload() });
    } catch (err){
      fail(src, 'Ошибка установки: ' + ((err && err.message) || err));
    }
  }
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
  function uninstallInternal(id){
    var rec = recordsCache[id];

    var idx = -1;
    for (var i = 0; i < APPS.length; i++){
      if (APPS[i] && APPS[i][FLAG] === id){ idx = i; break; }
    }
    if (idx >= 0) APPS.splice(idx, 1);

    try {
      openWins.slice().forEach(function (w){
        if (w.app && w.app[FLAG] === id) closeWin(w);
      });
    } catch (e){}

    try {
      if (rec && typeof pinnedApps !== 'undefined'){
        pinnedApps = pinnedApps.filter(function (n){ return n !== rec.name; });
        savePinned();
      }
    } catch (e){}

    try {
      if (rec && typeof desktopApps !== 'undefined'){
        if (!desktopApps) desktopApps = loadDesktopApps();
        desktopApps = desktopApps.filter(function (n){ return n !== rec.name; });
        saveDesktopApps();
      }
    } catch (e){}

    if (urlCache[id]){ URL.revokeObjectURL(urlCache[id]); delete urlCache[id]; }
    delete recordsCache[id];

    openDb().then(function (db){
      db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id);
    }).catch(function (){});

    refreshMenus();
  }

  function handleRemove(src, id){
    if (recordsCache[id]){
      var name = recordsCache[id].name;
      uninstallInternal(id);
      HENCORE.notify('🍑 Установщик', 'Приложение "' + name + '" удалено.');
    }
    reply(src, 'removeResult', { ok: true, apps: listPayload() });
  }

  
  async function handleExport(src, id){
    try {
      var rec = recordsCache[id];
      if (!rec) return reply(src, 'exportResult', { ok: false, error: 'Приложение не найдено.' });

      var data = {
        hencoreApp: 1,
        name:    rec.name,
        mode:    rec.mode,
        path:    rec.path || '',
        icon:    rec.icon || '',
        desc:    rec.desc || '',
        license: rec.license || '',
        author:  rec.author || '',
        added:   rec.added || null,
        content: null
      };

      if (rec.mode === 'idb'){
        if (rec.content != null) data.content = rec.content;
        else if (rec.blob) data.content = await blobToDataUrl(rec.blob);
        if (!data.content){
          return reply(src, 'exportResult', { ok: false, error: 'Не удалось прочитать содержимое файла приложения.' });
        }
      }

      reply(src, 'exportResult', { ok: true, name: rec.name, json: JSON.stringify(data, null, 2) });
    } catch (err){
      reply(src, 'exportResult', { ok: false, error: 'Ошибка экспорта: ' + ((err && err.message) || err) });
    }
  }

  
  async function handleImport(src, raw){
    try {
      var data;
      try { data = JSON.parse(raw); }
      catch (e){ throw new Error('Некорректный JSON.'); }

      if (!data || data.hencoreApp !== 1) throw new Error('Это не файл приложения HENCORE OS Portable.');

      var name = String(data.name || '').trim();
      if (!name) throw new Error('В файле не указано название приложения.');

      if (APPS.some(function (a){ return a && a.name === name; })){
        throw new Error('Приложение с таким названием уже установлено. Удалите его или переименуйте импортируемое.');
      }

      var hasContent = typeof data.content === 'string' && data.content.length > 0;
      var mode = (data.mode === 'idb' && hasContent) ? 'idb' : 'path';
      var path = String(data.path || '').trim();

      if (mode === 'path' && !path){
        throw new Error('В файле нет ни сохранённого содержимого, ни пути к HTML-файлу.');
      }

      var rec = {
        id:      genId(),
        name:    name,
        mode:    mode,
        path:    mode === 'path' ? path : null,
        blob:    null,
        icon:    data.icon || '',
        desc:    data.desc || '',
        license: data.license || '',
        author:  data.author || '',
        added:   Date.now()
      };

      if (mode === 'idb'){
        rec.blob = data.content.slice(0, 5) === 'data:'
          ? dataUrlToBlob(data.content)
          : new Blob([data.content], { type: 'text/html' });
      }

      var db = await openDb();
      await dbReq(db.transaction(STORE, 'readwrite').objectStore(STORE), 'put', rec);

      addAppFromRecord(rec);
      refreshMenus();
      HENCORE.notify('🍑 Установщик', 'Приложение "' + name + '" импортировано.');
      reply(src, 'importResult', { ok: true, apps: listPayload() });
    } catch (err){
      reply(src, 'importResult', { ok: false, error: 'Ошибка импорта: ' + ((err && err.message) || err) });
    }
  }

  function findFrameBySource(source){
    if (!source) return null;
    var frames = document.querySelectorAll('iframe');
    for (var i = 0; i < frames.length; i++){
      try { if (frames[i].contentWindow === source) return frames[i]; } catch (e){}
    }
    return null;
  }

  window.addEventListener('message', function (e){
    var d = e.data;
    if (!d || d.__hcInstall !== true) return;
    var frame = findFrameBySource(e.source);
    if (!frame || frame.src !== installerUrl) return;   

    if (d.action === 'list'){
      reply(e.source, 'list', { apps: listPayload() });
    } else if (d.action === 'install'){
      handleInstall(e.source, d);
    } else if (d.action === 'remove'){
      handleRemove(e.source, d.id);
    } else if (d.action === 'export'){
      handleExport(e.source, d.id);
    } else if (d.action === 'import'){
      handleImport(e.source, d.json);
    }
  });

  async function loadInstalled(){
    try {
      var db = await openDb();
      var store = db.transaction(STORE).objectStore(STORE);
      var items = await dbReq(store, 'getAll');
      (items || []).forEach(function (rec){
        var already = APPS.some(function (a){ return a && a[FLAG] === rec.id; });
        if (!already) addAppFromRecord(rec);
      });
      refreshMenus();
    } catch (e){}
  }

  registerInstallerApp();
  window.addEventListener('DOMContentLoaded', loadInstalled);
  if (document.readyState !== 'loading') loadInstalled();
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
  function buildInstallerHtml(){
    return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Установщик и редактор приложений</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{height:100%}
  body{
    font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
    background:#14171c;color:#e8eaed;padding:22px 26px;overflow-y:auto;
  }
  h1{font-size:20px;font-weight:600;margin-bottom:2px}
  .sub{color:#8b93a1;font-size:12px;margin-bottom:18px}
  h2{font-size:15px;font-weight:600;margin:22px 0 10px}
  .sec{margin-bottom:14px}
  label.fl{display:block;font-size:12px;color:#9aa3b0;margin-bottom:5px;letter-spacing:.2px}
  input[type=text], textarea{
    width:100%;padding:9px 12px;border-radius:9px;border:1px solid #2e3440;
    background:#1b1e24;color:#e8eaed;font-size:13px;outline:none;
    font-family:inherit;resize:vertical;
  }
  input[type=text]:focus, textarea:focus{border-color:RGB(255,102,0)}
  .radios{display:flex;gap:18px;background:#1b1e24;border:1px solid #2e3440;
    border-radius:9px;padding:10px 14px}
  .radios label{display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px}
  .radios input{accent-color:RGB(255,102,0);cursor:pointer}
  .hint{font-size:11px;color:#6b7482;margin-top:5px}
  input[type=file]{font-size:12px;color:#9aa3b0}
  input[type=file]::file-selector-button{
    background:#242933;color:#e8eaed;border:1px solid #2e3440;border-radius:7px;
    padding:6px 12px;margin-right:10px;cursor:pointer;font-size:12px;
  }
  input[type=file]::file-selector-button:hover{background:#2d3441}
  #icon-prev{width:42px;height:42px;border-radius:10px;margin-top:8px;display:none;
    object-fit:cover;background:#1b1e24;border:1px solid #2e3440}
  .icon-row{display:flex;align-items:center;gap:14px}
  button.main{
    width:100%;padding:11px;border:none;border-radius:10px;cursor:pointer;
    background:RGB(255,102,0);color:#0c1116;font-size:14px;font-weight:600;margin-top:6px;
  }
  button.main:hover{filter:brightness(1.1)}
  #edit-bar{
    display:none;align-items:center;gap:10px;background:#1d2b38;
    border:1px solid #2a4a63;border-radius:10px;padding:8px 12px;
    font-size:13px;margin-bottom:12px;
  }
  #edit-bar b{color:RGB(255,102,0)}
  #btn-cancel-edit{
    margin-left:auto;background:none;border:1px solid #2e3440;color:#9aa3b0;
    border-radius:7px;padding:4px 10px;font-size:12px;cursor:pointer;
  }
  #btn-cancel-edit:hover{background:#242933}
  #status{min-height:18px;font-size:12px;margin-top:9px;color:#8b93a1;white-space:pre-wrap}
  #status.err{color:#ff7b72}
  #status.ok{color:#4ade80}
  .app-row{
    display:flex;align-items:center;gap:12px;background:#1b1e24;
    border:1px solid #2e3440;border-radius:10px;padding:9px 12px;margin-bottom:7px;
  }
  .app-row img{width:34px;height:34px;border-radius:8px;object-fit:cover;background:#242933;flex:0 0 34px}
  .app-row .letter{
    width:34px;height:34px;border-radius:8px;background:#242933;flex:0 0 34px;
    display:flex;align-items:center;justify-content:center;font-weight:700;color:RGB(255,102,0);
  }
  .app-info{flex:1;min-width:0}
  .app-name{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .app-mode{font-size:11px;color:#8b93a1}
  .app-meta{font-size:11px;color:#6b7482;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .btns{display:flex;gap:6px;flex:0 0 auto}
  .row-btn{
    background:#242933;border:1px solid #2e3440;color:#c6cdd8;border-radius:7px;
    padding:5px 10px;font-size:12px;cursor:pointer;
  }
  .row-btn:hover{background:#2d3441}
  .del{
    background:#242933;border:1px solid #3a2530;color:#ff7b72;border-radius:7px;
    padding:5px 10px;font-size:12px;cursor:pointer;flex:0 0 auto;
  }
  .del:hover{background:#2a1b21}
  .empty{color:#6b7482;font-size:12px;padding:6px 2px}
  ::-webkit-scrollbar{ width:6px; height:6px; }
::-webkit-scrollbar-track{background:color-mix(in srgb, var(--panel) 38%, transparent);  border-radius:5px ;}
::-webkit-scrollbar-thumb{  background:color-mix(in srgb, RGB(255,102,0) 28%, transparent); border-radius:5px ; backdrop-filter: blur(16px); }
::-webkit-scrollbar-thumb:hover{  background:color-mix(in srgb, RGB(255,102,0) 49%, transparent); }
::-webkit-scrollbar-thumb:active{ background:color-mix(in srgb, RGB(255,102,0) 69%, transparent); }
</style>
</head>
<body>
  <h1>Установщик</h1>
  <div class="sub">Создавайте, устанавливайте, редактируйте, удаляйте приложения в этом приложении веб-топа</div>

  <div id="edit-bar">
    <span>Редактирование: <b id="edit-name"></b></span>
    <button id="btn-cancel-edit">Отмена</button>
  </div>

  <div class="sec">
    <label class="fl">Название приложения</label>
    <input type="text" id="i-name" placeholder="Например: Блокнот " maxlength="40">
  </div>

  <div class="sec">
    <label class="fl">Источник файла</label>
    <div class="radios">
      <label><input type="radio" name="mode" value="path" checked> Путь к файлу, или адрес сайта</label>
      <label><input type="radio" name="mode" value="idb"> HTML файл с устройства</label>
    </div>
    <div class="hint" id="mode-hint">Сохраняет только путь к файлу или сайту, но не сам HTML файл</div>
  </div>

  <div class="sec" id="sec-path">
    <label class="fl">Путь к HTML-файлу или адрес сайта</label>
    <input type="text" id="i-path" placeholder="Apps/myapp.htm или https://www.google.com...">
  </div>

  <div class="sec" id="sec-idb" style="display:none">
    <label class="fl">HTML-файл</label>
    <input type="file" id="i-file" accept=".htm,.html,text/html">
 <div class="file-hint" id="file-hint" style="display:none"></div>
  </div>

  <div class="sec">
    <label class="fl">Иконка приложения (необязательно)</label>
    <div class="icon-row" id="iconpath-row" style="display:block">
      <input type="text" id="i-iconpath" placeholder="Icons/my.png" style="margin-bottom:7px">
    </div>
    <div class="icon-row">
      <input type="file" id="i-icon" accept="image/*">
      <img id="icon-prev" alt="">
    </div>
    <div class="hint">Лучше всего поставить иконку, ведь если её не поставить то автоматически будет созданна простая иконка.</div>
  </div>

  <div class="sec">
    <label class="fl">Описание приложения (необязательно)</label>
    <textarea id="i-desc" rows="3" maxlength="500" placeholder="Что делает это приложение"></textarea>
  </div>

  <div class="sec">
    <label class="fl">Автор приложения (необязательно)</label>
    <input type="text" id="i-author" placeholder="Например: Ivan" maxlength="60">
  </div>

  <div class="sec">
    <label class="fl">Лицензия приложения (необязательно)</label>
    <input type="text" id="i-license" placeholder="Например: MIT, freeware, проприетарная" maxlength="60">
  </div>

  <button class="main" id="btn-install">Собрать и установить как приложение веб-топа</button>
  <div id="status"></div>

  <h2>Установить приложение из файла</h2>
  <div class="sec">
    <input type="file" id="i-import" accept=".json,application/json">
    <div class="hint">Файл, полученный через кнопку «Экспорт». Для приложений в IndexedDB вместе с настройками переносится и сам HTML-файл.</div>
  </div>

  <h2>Установленные приложения на виртуальном диске</h2>
  <div id="list"><div class="empty">Загрузка…</div></div>
<br><br>
<script>
(function(){
  var $ = function(id){ return document.getElementById(id); };
  var iconData = '';
  var pickedFile = null;
  var editingId = null;
  var radios = document.querySelectorAll('input[name=mode]');

  function status(msg, cls){
    var s = $('status');
    s.textContent = msg || '';
    s.className = cls || '';
  }

  function applyModeUi(idb){
    $('sec-path').style.display = idb ? 'none' : 'block';
    $('sec-idb').style.display  = idb ? 'block' : 'none';
    $('iconpath-row').style.display = idb ? 'none' : 'block';
    $('mode-hint').textContent = idb
      ? 'Сохраняет сам HTML файл на виртуальный диск, а не путь к файлу'
      : 'Сохраняет только путь к файлу или сайту, но не сам HTML файл';
  }

  function setModeChecked(idb){
    radios.forEach(function (r){ r.checked = (r.value === 'idb') === idb; });
    applyModeUi(idb);
  }

  function fillEdit(a){
    editingId = a.id;
    $('i-name').value = a.name || '';
    $('i-desc').value = a.desc || '';
    $('i-author').value = a.author || '';
    $('i-license').value = a.license || '';

    iconData = (a.icon || '').slice(0, 5) === 'data:' ? a.icon : '';
    $('i-iconpath').value = iconData ? '' : (a.icon || '');
    if (iconData){
      $('icon-prev').src = iconData;
      $('icon-prev').style.display = 'block';
    } else {
      $('icon-prev').style.display = 'none';
    }

    setModeChecked(a.mode === 'idb');
    if (a.mode === 'idb'){
      pickedFile = null;
      $('i-file').value = '';
      $('file-hint').textContent = 'Файл уже сохранён. Выберите новый HTML-файл только если хотите заменить его.';
    }

    $('edit-bar').style.display = 'flex';
    $('edit-name').textContent = a.name;
    $('btn-install').textContent = 'Сохранить изменения';
    status('Режим редактирования приложения "' + a.name + '".');
    window.scrollTo(0, 0);
    $('i-name').focus();
  }

  function resetForm(){
    editingId = null;
    $('i-name').value = '';
    $('i-path').value = '';
    $('i-file').value = '';
    $('i-icon').value = '';
    $('i-iconpath').value = '';
    $('i-desc').value = '';
    $('i-author').value = '';
    $('i-license').value = '';
    iconData = '';
    pickedFile = null;
    $('icon-prev').style.display = 'none';
    $('file-hint').textContent = 'Копия файла будет сохранена в базу данных браузера — приложение заработает, даже если удалить оригинал с диска.';
    $('edit-bar').style.display = 'none';
    $('btn-install').textContent = 'Установить';
    setModeChecked(false);
  }
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
  function refreshList(apps){
    var box = $('list');
    box.innerHTML = '';
    if (!apps || !apps.length){
      box.innerHTML = '<div class="empty">Пока ничего не установлено.</div>';
      return;
    }
    apps.forEach(function (a){
      var row = document.createElement('div');
      row.className = 'app-row';
      var ic;
      if (a.icon){
        var img = document.createElement('img');
        img.src = a.icon;
        img.onerror = function(){
          var l = document.createElement('div');
          l.className = 'letter';
          l.textContent = (a.name || '?').charAt(0).toUpperCase();
          img.replaceWith(l);
        };
        ic = img;
      } else {
        ic = document.createElement('div');
        ic.className = 'letter';
        ic.textContent = (a.name || '?').charAt(0).toUpperCase();
      }
      var info = document.createElement('div');
      info.className = 'app-info';
      var nm = document.createElement('div');
      nm.className = 'app-name';
      nm.textContent = a.name;
      var md = document.createElement('div');
      md.className = 'app-mode';
      md.textContent = (a.mode === 'idb' ? 'IndexedDB' : 'Путь к файлу') +
        ' · ' + new Date(a.added).toLocaleDateString();
      info.appendChild(nm);
      info.appendChild(md);

      var bits = [];
      if (a.author) bits.push('Автор: ' + a.author);
      if (a.license) bits.push('Лицензия: ' + a.license);
      if (a.desc) bits.push(a.desc);
      if (bits.length){
        var meta = document.createElement('div');
        meta.className = 'app-meta';
        meta.textContent = bits.join(' · ');
        meta.title = a.desc || '';
        info.appendChild(meta);
      }

      var btns = document.createElement('div');
      btns.className = 'btns';

      var edit = document.createElement('button');
      edit.className = 'row-btn';
      edit.textContent = 'Изменить';
      edit.addEventListener('click', function(){ fillEdit(a); });

      var exp = document.createElement('button');
      exp.className = 'row-btn';
      exp.textContent = 'Экспорт';
      exp.addEventListener('click', function(){
        status('Подготовка экспорта…');
        window.parent.postMessage({ __hcInstall: true, action: 'export', id: a.id }, '*');
      });

      var del = document.createElement('button');
      del.className = 'del';
      del.textContent = 'Удалить';
      del.addEventListener('click', function(){
        if (!confirm('Удалить приложение "' + a.name + '"?')) return;
        window.parent.postMessage({ __hcInstall: true, action: 'remove', id: a.id }, '*');
      });

      btns.appendChild(edit);
      btns.appendChild(exp);
      btns.appendChild(del);
      row.appendChild(ic);
      row.appendChild(info);
      row.appendChild(btns);
      box.appendChild(row);
    });
  }

  function requestList(){
    window.parent.postMessage({ __hcInstall: true, action: 'list' }, '*');
  }

  
  radios.forEach(function (r){
    r.addEventListener('change', function(){
      applyModeUi(r.value === 'idb' && r.checked);
    });
  });

  
  $('i-file').addEventListener('change', function(){
    pickedFile = this.files && this.files[0] ? this.files[0] : null;
    $('file-hint').textContent = pickedFile
      ? 'Выбрано: ' + pickedFile.name
      : (editingId
        ? 'Файл уже сохранён. Выберите новый HTML-файл только если хотите заменить его.'
        : 'Копия файла будет сохранена в базу данных браузера — приложение заработает, даже если удалить оригинал с диска.');
  });

  
  $('i-icon').addEventListener('change', function(){
    var f = this.files && this.files[0];
    if (!f){
      iconData = '';
      $('icon-prev').style.display = 'none';
      return;
    }
    var r = new FileReader();
    r.onload = function(){
      iconData = r.result;
      $('icon-prev').src = iconData;
      $('icon-prev').style.display = 'block';
    };
    r.readAsDataURL(f);
  });

  
  $('i-import').addEventListener('change', function(){
    var f = this.files && this.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function(){
      status('Импорт…');
      window.parent.postMessage({ __hcInstall: true, action: 'import', json: r.result }, '*');
      $('i-import').value = '';
    };
    r.readAsText(f, 'utf-8');
  });

  
  $('btn-install').addEventListener('click', function(){
    var name = $('i-name').value.trim();
    var mode = 'path';
    radios.forEach(function (r){ if (r.checked) mode = r.value; });

    if (!name){ status('Укажите название приложения.', 'err'); return; }

    var msg = {
      __hcInstall: true,
      action: 'install',
      name: name,
      mode: mode,
      desc: $('i-desc').value.trim(),
      author: $('i-author').value.trim(),
      license: $('i-license').value.trim()
    };
    if (editingId) msg.editId = editingId;

    if (mode === 'idb'){
      if (pickedFile){
        msg.file = pickedFile;
      } else if (!editingId){
        status('Выберите HTML-файл для установки.', 'err');
        return;
      }
      msg.path = '';
      msg.icon = iconData || $('i-iconpath').value.trim();
    } else {
      var p = $('i-path').value.trim();
      if (!p){ status('Укажите путь к HTML-файлу.', 'err'); return; }
      msg.path = p;
      msg.icon = iconData || $('i-iconpath').value.trim();
    }

    status(editingId ? 'Сохранение…' : 'Установка…');
    window.parent.postMessage(msg, '*');
  });

  
  $('btn-cancel-edit').addEventListener('click', function(){
    resetForm();
    status('Редактирование отменено.');
  });

  
  window.addEventListener('message', function (e){
    var d = e.data;
    if (!d || d.__hcInstall !== true) return;

    if (d.action === 'list' || d.action === 'installResult' || d.action === 'removeResult' || d.action === 'importResult'){
      if (d.apps) refreshList(d.apps);

      if (d.action === 'installResult'){
        if (d.ok){
          status(editingId ? 'Изменения сохранены.' : 'Готово! Приложение установлено — найдите его в стартовом меню.', 'ok');
          resetForm();
        } else {
          status(d.error || 'Не удалось установить приложение.', 'err');
        }
      }

      if (d.action === 'importResult'){
        if (d.ok){
          status('Готово! Приложение импортировано.', 'ok');
        } else {
          status(d.error || 'Не удалось импортировать приложение.', 'err');
        }
      }
      return;
    }

    if (d.action === 'exportResult'){
      if (!d.ok){
        status(d.error || 'Не удалось экспортировать приложение.', 'err');
        return;
      }
      var fname = (d.name || 'app').replace(/[^\\wа-яёА-ЯЁ-]+/gi, '_') + '.hencore.json';
      var blob = new Blob([d.json], { type: 'application/json' });
      var link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fname;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function(){ URL.revokeObjectURL(link.href); }, 1000);
      status('Экспортировано: ' + fname, 'ok');
    }
  });

  requestList();
})();
<\/script>
</body>
</html>`;
  }

})();
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
// /Установщик приложений
console.log('✔ Ядро персикового веб-топа HENCORE OS Portable загруженно без ошибок')