// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
const NET_CHECK_MS    = 15000;
const NET_TIMEOUT_MS  = 6000;
const NET_HISTORY_MAX = 8;

const NET_PROBES = [
  { name: '[ google.com ] 🍑', kind: 'image', url: 'https://www.google.com/favicon.ico', mode: 'no-cors' },
  { name: '[ cloudflare.com ] 🍑', kind: 'fetch', url: 'https://cloudflare.com/cdn-cgi/trace', mode: 'cors'    },
  { name: '[ max.ru ] 🍑',    kind: 'fetch', url: 'https://max.ru/' }
  
];

const NET_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">' +
    '<rect id="nb1" x="2.5"  y="14.5" width="3.4" height="6"  rx="1"/>' +
    '<rect id="nb2" x="7.7"  y="11.5" width="3.4" height="9"  rx="1"/>' +
    '<rect id="nb3" x="12.9" y="8.5"  width="3.4" height="12" rx="1"/>' +
    '<rect id="nb4" x="18.1" y="5.5"  width="3.4" height="15" rx="1"/>' +
  '</svg>';

let netBtn = null, netRows = {}, netBusy = false;
let netHistory = [];           
let netFails = 0;              
let netWasOffline = null;      
let netProbeIdx = 0;           

function netSetBars(level, color){
  if (!netBtn) return;
  netBtn.style.color = color || '';
  [1, 2, 3, 4].forEach(function(i){
    const b = netBtn.querySelector('#nb' + i);
    if (b) b.style.opacity = i <= level ? '1' : '0.16';
  });
}

function netSetRow(key, text){
  if (netRows[key]) netRows[key].textContent = text;
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function netStats(){
  const ok = netHistory.filter(function(h){ return h.ok; });
  const rtts = ok.map(function(h){ return h.rtt; });
  const avg = rtts.length
    ? Math.round(rtts.reduce(function(a, b){ return a + b; }, 0) / rtts.length)
    : null;
  let jitter = null;
  if (rtts.length >= 2){
    let s = 0;
    for (let i = 1; i < rtts.length; i++) s += Math.abs(rtts[i] - rtts[i - 1]);
    jitter = Math.round(s / (rtts.length - 1));
  }
  const loss = netHistory.length
    ? Math.round((netHistory.length - ok.length) / netHistory.length * 100)
    : 0;
  return { avg: avg, jitter: jitter, loss: loss };
}

function netQuality(rtt){
  if (rtt === null || rtt < 0) return { bars: 0, label: 'нет соединения', color: '#ef4444' };
  if (rtt < 120) return { bars: 4, label: 'отличный',       color: '#34d399' };
  if (rtt < 300) return { bars: 3, label: 'хороший',        color: '#a3e635' };
  if (rtt < 700) return { bars: 2, label: 'средний',        color: '#fbbf24' };
  return          { bars: 1, label: 'слабый',              color: '#f97316' };
}

function netFetchProbe(probe){
  return new Promise(function(resolve){
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t0 = performance.now();
    const timer = setTimeout(function(){ if (ctrl) ctrl.abort(); resolve(null); }, NET_TIMEOUT_MS);
    const sep = probe.url.indexOf('?') > -1 ? '&' : '?';
    fetch(probe.url + sep + 't=' + Date.now(), {
      mode: probe.mode || 'no-cors',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function(res){
      clearTimeout(timer);
       
      if (probe.mode === 'cors' && res && res.ok === false) return resolve(null);
      resolve(Math.round(performance.now() - t0));
    }).catch(function(){ clearTimeout(timer); resolve(null); });
  });
}

function netImageProbe(probe){
  return new Promise(function(resolve){
    const img = new Image();
    let done = false;
    const t0 = performance.now();
    const timer = setTimeout(function(){
      if (!done){ done = true; img.src = ''; resolve(null); }
    }, NET_TIMEOUT_MS);
    img.onload = function(){
      if (!done){ done = true; clearTimeout(timer); resolve(Math.round(performance.now() - t0)); }
    };
    img.onerror = function(){
      if (!done){ done = true; clearTimeout(timer); resolve(null); }
    };
    const sep = probe.url.indexOf('?') > -1 ? '&' : '?';
    img.src = probe.url + sep + 't=' + Date.now();
  });
}

function netRunProbe(probe){
  return probe.kind === 'image' ? netImageProbe(probe) : netFetchProbe(probe);
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function netPush(ok, rtt){
  netHistory.push({ ok: ok, rtt: rtt });
  if (netHistory.length > NET_HISTORY_MAX) netHistory.shift();
}

function netShowOffline(text){
  netSetBars(0, '#ef4444');
  netSetRow('status', text || 'Оффлайн');
  netSetRow('delay', '—');
  netSetRow('jitter', '—');
  netSetRow('loss', '—');
}

function netApplyState(ok, rtt, probeName){
  const st = netStats();

  if (ok){
    netFails = 0;
    let q = netQuality(st.avg);
     
    if (st.loss >= 50)      q = { bars: 1, label: q.label + ' (нестабильно)', color: '#f97316' };
    else if (st.loss >= 25) q = { bars: Math.max(2, q.bars - 1), label: q.label + ' (потери)', color: '#fbbf24' };
    netSetBars(q.bars, q.color);
    netSetRow('status', 'Онлайн — сигнал ' + q.label);
    netSetRow('delay', (st.avg !== null ? st.avg : rtt) + ' мс');
    netSetRow('jitter', st.jitter !== null ? '±' + st.jitter + ' мс' : '—');
    netSetRow('loss', st.loss + '%');
    netSetRow('probe', probeName);
  } else {
    netFails++;
    if (navigator.onLine === false || netFails >= 2){
      netShowOffline('Оффлайн');
      netSetRow('probe', 'все проверки не прошли');
    } else {
      netSetBars(1, '#f97316');
      netSetRow('status', 'Сеть есть, ответ не получен (' + netFails + '/2)');
      netSetRow('loss', st.loss + '%');
    }
  }

  const offlineNow = !ok && (navigator.onLine === false || netFails >= 2);
  if (offlineNow !== netWasOffline){
    if (netWasOffline !== null){
      HENCORE.notify('🍑 Сеть', offlineNow ? 'Соединение с интернетом потеряно' : 'Соединение восстановлено');
    }
    netWasOffline = offlineNow;
  }
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
function netMeasure(){
  if (netBusy) return;
  netBusy = true;
  if (netBtn) netBtn.classList.add('hc-net-busy');

  let i = netProbeIdx;
  let attempts = 0;

  function step(){
    if (attempts >= NET_PROBES.length){
      netProbeIdx = 0;
      netPush(false, null);
      netApplyState(false, null, null);
      netBusy = false;
      if (netBtn) netBtn.classList.remove('hc-net-busy');
      return;
    }
    const probe = NET_PROBES[i % NET_PROBES.length];
    attempts++;
    netRunProbe(probe).then(function(rtt){
      if (rtt !== null){
        netProbeIdx = i % NET_PROBES.length;  
        netPush(true, rtt);
        netApplyState(true, rtt, probe.name);
        netBusy = false;
        if (netBtn) netBtn.classList.remove('hc-net-busy');
      } else {
        i++;
        step();
      }
    });
  }
  step();
}

function netConnectionInfo(){
  const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!c) return null;
  return { type: c.type || '', eff: c.effectiveType || '', dl: c.downlink || null };
}

function netRefresh(){
  const info = netConnectionInfo();
  if (info){
    if (info.type) netSetRow('type',
      info.type === 'wifi' ? 'Wi-Fi' :
      info.type === 'cellular' ? 'Мобильная сеть' :
      info.type === 'ethernet' ? 'Ethernet' : info.type);
    if (info.eff) netSetRow('eff', info.eff);
    if (info.dl) netSetRow('speed', info.dl + ' Мбит/с )');
  }
  if (navigator.onLine === false){
    netPush(false, null);
    netApplyState(false, null, null);
    return;
  }
  netMeasure();
}

function initNetIndicator(){
  if (!tray || !clockEl) return;

  const wrap = document.createElement('div');
  wrap.className = 'hc-tray-item';

  netBtn = document.createElement('button');
  netBtn.className = 'hc-tray-btn';
  netBtn.id = 'hc-net-btn';
  netBtn.title = 'Состояние сети';
  netBtn.innerHTML = NET_SVG;

  const pop = makePopover('Интернет 🌐');
  pop.innerHTML +=
    '<div class="hc-net-row"><span>Статус</span><b id="net-st"></b></div>' +
    '<div class="hc-net-row"><span>Задержка (сред.)</span><b id="net-rtt"></b></div>' +
    '<div class="hc-net-row"><span>Дрожание</span><b id="net-jit"></b></div>' +
    '<div class="hc-net-row"><span>Потери</span><b id="net-loss"></b></div>' +
    '<div class="hc-net-row"><span>Тип сети</span><b id="net-type"></b></div>' +
    '<div class="hc-net-row"><span>Профиль</span><b id="net-eff"></b></div>' +
    '<div class="hc-net-row"><span>Скорость</span><b id="net-dl"></b></div>' +
    '<div class="hc-net-row"><span>Проверка через</span><b id="net-probe"></b></div>' +
    '<div class="hc-notif-empty"> </div>';

  netRows = {
    status: pop.querySelector('#net-st'),
    delay:  pop.querySelector('#net-rtt'),
    jitter: pop.querySelector('#net-jit'),
    loss:   pop.querySelector('#net-loss'),
    type:   pop.querySelector('#net-type'),
    eff:    pop.querySelector('#net-eff'),
    speed:  pop.querySelector('#net-dl'),
    probe:  pop.querySelector('#net-probe')
  };

  wrap.appendChild(netBtn); wrap.appendChild(pop);
  bindTrayToggle(netBtn, pop);

  netBtn.addEventListener('dblclick', function(){
    netHistory = [];
    netFails = 0;
    netRefresh();
  });

  const fpsEl = tray.querySelector('.hc-fps');
  if (fpsEl) tray.insertBefore(wrap, fpsEl);
  else tray.appendChild(wrap);

  netRefresh();

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn && typeof conn.addEventListener === 'function'){
    conn.addEventListener('change', netRefresh);
  }
  window.addEventListener('online',  netRefresh);
  window.addEventListener('offline', netRefresh);
  setInterval(netRefresh, NET_CHECK_MS);
}
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
(function injectAddonStyles(){
  const st = document.createElement('style');
  st.textContent = [
    '#desktop.hc-grid-on{',
      'background-image:radial-gradient(circle, rgba(127,127,127,.4) 1px, transparent 1.6px);',
      'background-size:' + GRID.gw + 'px ' + GRID.gh + 'px;',
      'background-position:' + GRID.pad + 'px ' + GRID.pad + 'px',
    '}',
    '#desktop .app-icon{position:absolute;touch-action:none;cursor:default;user-select:none;-webkit-user-select:none}',
    '#desktop .app-icon.hc-drag{opacity:.65;z-index:5;transform:scale(1.06)}',
    '#hc-net-btn{position:relative}',
    '#hc-net-btn.hc-net-busy::after{',
      'content:"";position:absolute;right:1px;top:1px;width:6px;height:6px;border-radius:50%;',
      'background:var(--accent,#4cc2ff);animation:hc-net-pulse 1s ease-in-out infinite',
    '}',
    '@keyframes hc-net-pulse{0%,100%{opacity:.2;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}',
    '.hc-net-row{display:flex;justify-content:space-between;gap:14px;font-size:12.5px;padding:3px 0}',
    '.hc-net-row span{color:var(--hc-dim,#9aa0a6)}',
    '.hc-net-row b{font-weight:600;text-align:right}'
  ].join('\n');
  (document.head || document.body).appendChild(st);
})();

window.addEventListener('DOMContentLoaded', function(){
  initNetIndicator();
});
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
console.log('✔ Утилита для анализа сети загруженна в систему')