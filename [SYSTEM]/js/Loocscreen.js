(function () {
  if (typeof buildSettingsUI !== 'function' || typeof HENCORE === 'undefined') {
    console.error('🍑 При загрузке экрана блокировки произошла ошибка');
    return;
  }

  var LOCK_KEY = 'hencore_os_lock_v1';

  var DEF_LOCK = {
    method: 'off',
    pin: '',
    pass: '',
    showNotifs: true,
    maxNotifs: 3,
    idleMin: 0
  };

  var METHODS = ['off', 'swipe', 'pin', 'pass'];

  var METHOD_TXT = {
    off: 'Отключено',
    swipe: 'Кнопка (без пароля)',
    pin: 'PIN-код',
    pass: 'Пароль'
  };

  var lockCfg = (function () {
    try {
      var raw = JSON.parse(localStorage.getItem(LOCK_KEY));

      if (raw && typeof raw === 'object') {
        var cfg = Object.assign({}, DEF_LOCK, raw);

        if (METHODS.indexOf(cfg.method) === -1) cfg.method = 'off';
        if (typeof cfg.pin !== 'string') cfg.pin = '';
        if (typeof cfg.pass !== 'string') cfg.pass = '';

        cfg.idleMin = Math.max(0, Number(cfg.idleMin) || 0);
        cfg.maxNotifs = Math.max(1, Number(cfg.maxNotifs) || 3);
        cfg.showNotifs = !!cfg.showNotifs;

        return cfg;
      }
    } catch (e) {}

    return Object.assign({}, DEF_LOCK);
  })();

  function saveLock() {
    try {
      localStorage.setItem(LOCK_KEY, JSON.stringify(lockCfg));
    } catch (e) {
      console.warn('🍑 Не удалось сохранить настройки блокировки:', e);
    }
  }

  /*
   * Формат сохранён для совместимости с ранее установленными PIN и паролями.
   * Это не криптографически стойкое хранение паролей.
   */
  function hashSecret(s) {
    var h = 0x811c9dc5;

    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }

    return 'h' + h.toString(36) + '_' + s.length.toString(36);
  }

  /*
   * Длина исходного PIN записана после последнего символа "_" в base36.
   * Раньше использовалась длина всей строки хеша, из-за чего PIN работал
   * неправильно.
   */
  function storedSecretLength(secret) {
    if (typeof secret !== 'string') return 0;

    var match = /^h[0-9a-z]+_([0-9a-z]+)$/i.exec(secret);
    if (!match) return 0;

    var length = parseInt(match[1], 36);
    return Number.isFinite(length) ? length : 0;
  }

  function hasSecret() {
    if (lockCfg.method === 'pin') return !!lockCfg.pin;
    if (lockCfg.method === 'pass') return !!lockCfg.pass;
    return true;
  }

  function isPasswordless() {
    return lockCfg.method === 'off' ||
      lockCfg.method === 'swipe' ||
      ((lockCfg.method === 'pin' || lockCfg.method === 'pass') && !hasSecret());
  }

  (function injectLockStyles() {
    var st = document.createElement('style');

    st.textContent = [
      '#hc-lock{position:fixed;inset:0;z-index:2147483645;display:none;',
        'flex-direction:column;align-items:center;justify-content:center;',
        'gap:14px;color:#fff;background-color:#101218;',
        'background-size:cover;background-position:center;',
        'font-family:inherit;user-select:none;-webkit-user-select:none;',
        'opacity:0;transition:opacity .32s cubic-bezier(.22,1,.36,1);',
        'isolation:isolate;overflow:auto;box-sizing:border-box;padding:24px 12px;}',
      '#hc-lock.open{display:flex;opacity:1;}',
      '#hc-lock.open.closing{opacity:0;}',
      '#hc-lock.passwordless{cursor:pointer;}',
      '#hc-lock::before{content:"";position:absolute;inset:0;',
        'background:rgba(8,10,14,.55);backdrop-filter:blur(14px);',
        '-webkit-backdrop-filter:blur(14px);}',
      '#hc-lock > *{position:relative;z-index:1;',
        'transition:transform .32s cubic-bezier(.22,1,.36,1),',
        'opacity .32s cubic-bezier(.22,1,.36,1);}',
      '#hc-lock.closing > *{transform:translateY(-14px) scale(.98);opacity:0;}',
      '#hc-lock .lc-clock{font-size:64px;font-weight:600;letter-spacing:2px;',
        'line-height:1;text-shadow:0 2px 18px rgba(0,0,0,.6)}',
      '#hc-lock .lc-date{font-size:15px;opacity:.85;',
        'text-shadow:0 1px 8px rgba(0,0,0,.6)}',
      '#hc-lock .lc-hello{font-size:14px;opacity:.7;',
        'text-shadow:0 1px 8px rgba(0,0,0,.6)}',
      '#hc-lock .lc-card{width:290px;max-width:90vw;padding:16px;',
        'box-sizing:border-box;border-radius:16px;',
        'background:rgba(18,21,26,.72);border:1px solid rgba(255,255,255,.16);',
        'box-shadow:0 16px 40px rgba(0,0,0,.5);display:flex;',
        'flex-direction:column;gap:10px;align-items:center}',
      '#hc-lock .lc-hint{font-size:14px;text-align:center;',
        'text-shadow:0 1px 8px rgba(0,0,0,.6)}',
      '#hc-lock .lc-dots{display:flex;gap:9px;height:12px;align-items:center}',
      '#hc-lock .lc-dots i{width:10px;height:10px;border-radius:50%;',
        'background:rgba(255,255,255,.28);transition:all .15s}',
      '#hc-lock .lc-dots i.f{background:var(--accent,#4cc2ff);',
        'transform:scale(1.15)}',
      '#hc-lock .lc-keypad{display:grid;grid-template-columns:repeat(3,1fr);',
        'gap:8px;width:230px;max-width:100%}',
      '#hc-lock .lc-key{all:unset;cursor:pointer;text-align:center;',
        'font-size:19px;padding:11px 0;border-radius:12px;',
        'background:rgba(255,255,255,.1);transition:background .12s}',
      '#hc-lock .lc-key:hover{background:rgba(255,255,255,.2)}',
      '#hc-lock .lc-key:active{background:rgba(255,255,255,.32)}',
      '#hc-lock .lc-key.ghost{font-size:14px}',
      '#hc-lock .lc-pass{width:100%;box-sizing:border-box;',
        'padding:10px 12px;border-radius:10px;',
        'border:1px solid rgba(255,255,255,.25);',
        'background:rgba(255,255,255,.1);color:#fff;font-size:14px;',
        'outline:none;text-align:center;user-select:text;',
        '-webkit-user-select:text}',
      '#hc-lock .lc-pass::placeholder{color:rgba(255,255,255,.5)}',
      '#hc-lock .lc-btn{all:unset;cursor:pointer;font-size:13.5px;',
        'padding:9px 16px;border-radius:10px;',
        'background:rgba(255,255,255,.14)}',
      '#hc-lock .lc-btn:hover{background:rgba(255,255,255,.24)}',
      '#hc-lock .lc-btn.accent{background:var(--accent,#4cc2ff);',
        'color:#0b0e13;font-weight:600}',
      '#hc-lock .lc-err{font-size:12.5px;color:#ff8a8a;',
        'min-height:16px;text-align:center}',
      '#hc-lock .lc-notifs{width:290px;max-width:90vw;display:flex;',
        'flex-direction:column;gap:6px;max-height:34vh;overflow-y:auto}',
      '#hc-lock .lc-notif{padding:9px 12px;border-radius:12px;',
        'background:rgba(18,21,26,.72);border:1px solid rgba(255,255,255,.14);',
        'text-shadow:0 1px 6px rgba(0,0,0,.5)}',
      '#hc-lock .lc-notif .t{font-size:12.5px;font-weight:600}',
      '#hc-lock .lc-notif .x{font-size:12px;opacity:.8;word-break:break-word}',
      '#hc-lock .lc-notif .w{font-size:10.5px;opacity:.55;margin-top:2px}',
      '#hc-lock .lc-shake{animation:lc-shake .4s}',
      '@keyframes lc-shake{0%,100%{transform:translateX(0)}',
        '20%{transform:translateX(-9px)}40%{transform:translateX(9px)}',
        '60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}',
      'html[data-theme="light"] #hc-lock::before{',
        'background:rgba(240,242,246,.5)}',
      'html[data-theme="light"] #hc-lock .lc-card{',
        'background:rgba(250,250,252,.8);color:#202124;',
        'border-color:rgba(0,0,0,.12)}',
      'html[data-theme="light"] #hc-lock .lc-clock,',
      'html[data-theme="light"] #hc-lock .lc-date,',
      'html[data-theme="light"] #hc-lock .lc-hello,',
      'html[data-theme="light"] #hc-lock .lc-hint{',
        'color:#202124;text-shadow:0 1px 8px rgba(255,255,255,.6)}',
      'html[data-theme="light"] #hc-lock .lc-key{background:rgba(0,0,0,.08)}',
      'html[data-theme="light"] #hc-lock .lc-key:hover{',
        'background:rgba(0,0,0,.16)}',
      'html[data-theme="light"] #hc-lock .lc-pass{',
        'background:rgba(0,0,0,.06);color:#202124;',
        'border-color:rgba(0,0,0,.25)}',
      'html[data-theme="light"] #hc-lock .lc-notif{',
        'background:rgba(250,250,252,.82);color:#202124;',
        'border-color:rgba(0,0,0,.12)}',
      '@media (prefers-reduced-motion:reduce){',
        '#hc-lock,#hc-lock > *{transition:none!important}',
        '#hc-lock .lc-shake{animation:none!important}}',

      /*
       * Исходные стили раздела настроек оставлены без изменений.
       */
      '.lc-row{display:flex;align-items:center;gap:8px;',
        'flex-wrap:wrap;font-size:12.5px}',
      '.lc-row label{font-size:12.5px}'
    ].join('\n');

    (document.head || document.body).appendChild(st);
  })();

  var lockEl = null;
  var lockOpen = false;
  var lockClosing = false;
  var closeTimer = null;
  var lastActivity = Date.now();
  var idleTimer = null;
  var pinKeyHandler = null;

  function ensureLockEl() {
    if (lockEl) {
      /*
       * Держим экран последним элементом body: это помогает, когда у другого
       * элемента такой же z-index. Элементы браузерного top layer могут
       * отображаться выше обычных элементов независимо от z-index.
       */
      if (document.body && lockEl.parentNode === document.body) {
        document.body.appendChild(lockEl);
      }

      return lockEl;
    }

    lockEl = document.createElement('div');
    lockEl.id = 'hc-lock';
    lockEl.setAttribute('role', 'dialog');
    lockEl.setAttribute('aria-modal', 'true');
    lockEl.setAttribute('aria-label', 'Экран блокировки');
    lockEl.tabIndex = -1;

    document.body.appendChild(lockEl);
    return lockEl;
  }

  function lockWallpaper() {
    try {
      var w = settings.wallpaper;
      var url;

      if (typeof w === 'string' && w.indexOf('c:') === 0) {
        url = customUrlCache[w.slice(2)] || WALLPAPERS[0];
      } else {
        url = WALLPAPERS[Number(w) || 0] || WALLPAPERS[0];
      }

      ensureLockEl().style.backgroundImage = 'url("' + url + '")';
    } catch (e) {}
  }

  function greeting() {
    var h = new Date().getHours();

    if (h >= 5 && h < 12) return 'Доброе утро, Админ(ша) 😉';
    if (h >= 12 && h < 18) return 'Добрый день, Админ(ша) 🙂';
    if (h >= 18 && h < 23) return 'Добрый вечер, Админ(ша) 🙃';

    return 'Доброй ночи, Админ(ша) 😪';
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function tickClock() {
    if (!lockOpen || !lockEl) return;

    var d = new Date();
    var c = lockEl.querySelector('.lc-clock');
    var t = lockEl.querySelector('.lc-date');

    if (c) {
      c.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    if (t) {
      t.textContent =
        pad(d.getDate()) + '.' +
        pad(d.getMonth() + 1) + '.' +
        d.getFullYear();
    }
  }

  setInterval(tickClock, 1000);

  function renderLockNotifs() {
    if (!lockEl) return;

    var box = lockEl.querySelector('.lc-notifs');
    if (!box) return;

    box.innerHTML = '';

    if (!lockCfg.showNotifs) return;

    var list = [];

    try {
      if (typeof notifications !== 'undefined' && Array.isArray(notifications)) {
        list = notifications.slice(0, lockCfg.maxNotifs);
      }
    } catch (e) {}

    list.forEach(function (n) {
      if (!n || typeof n !== 'object') return;

      var d = document.createElement('div');
      var title = document.createElement('div');
      var text = document.createElement('div');
      var when = document.createElement('div');
      var date = new Date(n.t);

      d.className = 'lc-notif';
      title.className = 't';
      text.className = 'x';
      when.className = 'w';

      title.textContent = n.title || 'Уведомление';
      text.textContent = n.text || '';

      if (!isNaN(date.getTime())) {
        when.textContent = pad(date.getHours()) + ':' + pad(date.getMinutes());
      }

      d.appendChild(title);
      d.appendChild(text);
      d.appendChild(when);
      box.appendChild(d);
    });
  }

  function fail(errEl, shakeTarget) {
    if (errEl) {
      errEl.textContent = 'Неверно. Попробуйте ещё раз.';
    }

    if (shakeTarget) {
      shakeTarget.classList.remove('lc-shake');
      void shakeTarget.offsetWidth;
      shakeTarget.classList.add('lc-shake');
    }
  }

  function removePinKeyHandler() {
    if (pinKeyHandler) {
      document.removeEventListener('keydown', pinKeyHandler, true);
      pinKeyHandler = null;
    }
  }

  function buildUnlockUI() {
    var el = ensureLockEl();
    var oldCard = el.querySelector('.lc-card');
    var oldHint = el.querySelector('.lc-hint');

    if (oldCard) oldCard.remove();
    if (oldHint) oldHint.remove();

    removePinKeyHandler();

    if (isPasswordless()) {
      el.classList.add('passwordless');

      var hint = document.createElement('div');
      hint.className = 'lc-hint';
      hint.textContent = 'Нажмите в любом месте, чтобы разблокировать';

      if (
        (lockCfg.method === 'pin' || lockCfg.method === 'pass') &&
        !hasSecret()
      ) {
        hint.textContent += ' — ' + METHOD_TXT[lockCfg.method] + ' не задан.';
      }

      el.appendChild(hint);
      return;
    }

    el.classList.remove('passwordless');

    var card = document.createElement('div');
    card.className = 'lc-card';

    var err = document.createElement('div');
    err.className = 'lc-err';
    err.setAttribute('aria-live', 'polite');

    if (lockCfg.method === 'pin' && hasSecret()) {
      var pinLength = storedSecretLength(lockCfg.pin);
      var dots = document.createElement('div');
      var padEl = document.createElement('div');
      var entered = '';
      var submitting = false;

      dots.className = 'lc-dots';
      padEl.className = 'lc-keypad';

      /*
       * При некорректной сохранённой записи не пропускаем пользователя
       * автоматически: это отличается от ситуации, когда PIN не задан.
       */
      if (pinLength < 4 || pinLength > 8) {
        err.textContent = 'Сохранённый PIN имеет неверный формат.';
        card.appendChild(err);
        el.appendChild(card);
        return;
      }

      for (var i = 0; i < pinLength; i++) {
        dots.appendChild(document.createElement('i'));
      }

      var dotEls = dots.querySelectorAll('i');

      function paint() {
        for (var j = 0; j < dotEls.length; j++) {
          dotEls[j].classList.toggle('f', j < entered.length);
        }
      }

      function submitPin() {
        if (!lockOpen || lockClosing || submitting) return;

        submitting = true;

        if (hashSecret(entered) === lockCfg.pin) {
          unlock();
        } else {
          fail(err, dots);
          entered = '';
          paint();
        }

        submitting = false;
      }

      function handlePinKey(k) {
        if (!lockOpen || lockClosing) return;

        if (k === '⌫') {
          entered = entered.slice(0, -1);
          paint();
          return;
        }

        if (k === '→') {
          submitPin();
          return;
        }

        if (!/^\d$/.test(k) || entered.length >= pinLength) return;

        entered += k;
        paint();
        err.textContent = '';

        if (entered.length === pinLength) {
          submitPin();
        }
      }

      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '→']
        .forEach(function (k) {
          var b = document.createElement('button');

          b.type = 'button';
          b.className = 'lc-key' + (k === '⌫' || k === '→' ? ' ghost' : '');
          b.textContent = k;

          if (k === '⌫') b.setAttribute('aria-label', 'Удалить цифру');
          if (k === '→') b.setAttribute('aria-label', 'Подтвердить PIN');

          b.addEventListener('click', function () {
            handlePinKey(k);
          });

          padEl.appendChild(b);
        });

      pinKeyHandler = function (e) {
        if (!lockOpen || lockClosing) return;

        /*
         * Не обрабатываем Enter и пробел на кнопках повторно:
         * браузер сам создаёт click.
         */
        if (/^\d$/.test(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          handlePinKey(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          e.stopPropagation();
          handlePinKey('⌫');
        } else if (e.key === 'Enter' && e.target === lockEl) {
          e.preventDefault();
          e.stopPropagation();
          handlePinKey('→');
        }
      };

      document.addEventListener('keydown', pinKeyHandler, true);

      card.appendChild(dots);
      card.appendChild(padEl);
    } else if (lockCfg.method === 'pass' && hasSecret()) {
      var inp = document.createElement('input');
      var ok = document.createElement('button');

      inp.className = 'lc-pass';
      inp.type = 'password';
      inp.placeholder = 'Введите пароль';
      inp.autocomplete = 'current-password';

      ok.type = 'button';
      ok.className = 'lc-btn accent';
      ok.textContent = 'Войти';

      ok.addEventListener('click', function () {
        if (hashSecret(inp.value) === lockCfg.pass) {
          unlock();
        } else {
          fail(err, card);
          inp.value = '';
          inp.focus();
        }
      });

      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          ok.click();
        }
      });

      card.appendChild(inp);
      card.appendChild(ok);

      setTimeout(function () {
        if (lockOpen && !lockClosing) inp.focus();
      }, 50);
    }

    card.appendChild(err);
    el.appendChild(card);
  }

  function scheduleIdleCheck() {
    clearTimeout(idleTimer);
    idleTimer = null;

    if (lockOpen || lockCfg.method === 'off' || lockCfg.idleMin <= 0) {
      return;
    }

    var remaining = lockCfg.idleMin * 60000 - (Date.now() - lastActivity);

    /*
     * Ограничение нужно для безопасной работы setTimeout с большими
     * значениями, в том числе прочитанными из localStorage.
     */
    var delay = Math.min(Math.max(remaining, 0), 2147483647);

    idleTimer = setTimeout(function () {
      idleTimer = null;

      if (lockOpen || lockCfg.method === 'off' || lockCfg.idleMin <= 0) {
        return;
      }

      if (Date.now() - lastActivity >= lockCfg.idleMin * 60000) {
        showLock();
      } else {
        scheduleIdleCheck();
      }
    }, delay);
  }

  function recordActivity() {
    if (lockOpen) return;

    lastActivity = Date.now();
    scheduleIdleCheck();
  }

  function showLock() {
    if (!document.body) {
      console.warn('🍑 Не удалось открыть блокировку: document.body ещё не создан.');
      return;
    }

    /*
     * Повторный HENCORE.lock() во время анимации отменяет разблокировку.
     */
    if (lockClosing) {
      clearTimeout(closeTimer);
      closeTimer = null;
      lockClosing = false;

      if (lockEl) {
        lockEl.classList.remove('closing');
      }

      return;
    }

    if (lockOpen) return;

    var el = ensureLockEl();

    clearTimeout(idleTimer);
    idleTimer = null;

    try {
      if (typeof closeAllPops === 'function') closeAllPops();
    } catch (e) {}

    try {
      if (typeof toggleStartMenu === 'function') toggleStartMenu(false);
    } catch (e) {}

    lockWallpaper();

    el.innerHTML =
      '<div class="lc-clock"></div>' +
      '<div class="lc-date"></div>' +
      '<div class="lc-hello"></div>' +
      '<div class="lc-notifs"></div>';

    el.querySelector('.lc-hello').textContent = greeting();

    lockOpen = true;
    lockClosing = false;

    buildUnlockUI();
    renderLockNotifs();

    el.classList.remove('closing');
    el.classList.add('open');

    tickClock();

    if (lockCfg.method !== 'pass' || !hasSecret()) {
      el.focus();
    }
  }

  function finishUnlock() {
    if (!lockEl) return;

    lockEl.classList.remove('open', 'closing', 'passwordless');
    lockEl.innerHTML = '';

    removePinKeyHandler();

    lockOpen = false;
    lockClosing = false;
    closeTimer = null;

    lastActivity = Date.now();
    scheduleIdleCheck();
  }

  function unlock() {
    if (!lockOpen || lockClosing || !lockEl) return;

    lockClosing = true;
    lockEl.classList.add('closing');

    var reducedMotion = false;

    try {
      reducedMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}

    if (reducedMotion) {
      finishUnlock();
      return;
    }

    closeTimer = setTimeout(finishUnlock, 340);
  }

  /*
   * Обработчик установлен один раз. Для PIN и пароля нажатие по фону
   * не разблокирует экран.
   */
  document.addEventListener('click', function (e) {
    if (
      !lockOpen ||
      lockClosing ||
      !lockEl ||
      !lockEl.contains(e.target) ||
      !isPasswordless()
    ) {
      return;
    }

    unlock();
  });

  document.addEventListener('keydown', function (e) {
    if (!lockOpen || lockClosing || !isPasswordless()) return;

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      unlock();
    }
  });

  HENCORE.lock = function () {
    showLock();
  };

  ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']
    .forEach(function (eventName) {
      document.addEventListener(eventName, recordActivity, { passive: true });
    });

  /*
   * После возврата на вкладку проверяем время до обработки новой
   * пользовательской активности. Таймеры в фоновых вкладках могут
   * замедляться браузером.
   */
  document.addEventListener('visibilitychange', function () {
    if (
      !document.hidden &&
      !lockOpen &&
      lockCfg.method !== 'off' &&
      lockCfg.idleMin > 0 &&
      Date.now() - lastActivity >= lockCfg.idleMin * 60000
    ) {
      showLock();
    } else if (!document.hidden) {
      scheduleIdleCheck();
    }
  });

  function startLockSystem() {
    scheduleIdleCheck();

    setTimeout(function () {
      if (
        !lockOpen &&
        lockCfg.method !== 'off' &&
        typeof desktop !== 'undefined'
      ) {
        showLock();
      }
    }, 700);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startLockSystem, { once: true });
  } else {
    startLockSystem();
  }

  function buildLockSection(root) {
    root.insertAdjacentHTML(
      'beforeend',

      '<div class="windowPANEL">' +
        '<div id="3784OYT78TB8E9D" class="st-section">' +
          '<h3><span style="color: var(--accent); padding-right: 3px; text-shadow: 0px 1px 6px color-mix(in srgb, transparent 3%, var(--accent));">•</span> Безопасность 🔐 ' +
            '<span style="box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent)); border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">Настройка</span>' +
          '</h3>' +

          '<div class="windowPANELin">' +
            '<div style="margin-bottom: 6px" class="lc-row">' +
              '<label>Способ входа:</label>' +
              '<div class="seg" id="lc-method">' +
                '<button data-v="off">Отключено</button>' +
                '<button data-v="swipe">Кнопка</button>' +
                '<button data-v="pin">PIN-код</button>' +
                '<button data-v="pass">Пароль</button>' +
              '</div>' +
            '</div>' +

            '<div style="margin-bottom: 6px" class="lc-row" id="lc-secret-row">' +
              '<label id="lc-secret-lbl">PIN-код:</label>' +
              '<input class="HENCOREinput" type="password" id="lc-secret-inp" placeholder="4–8 символов" style="width:130px">' +
              '<button class="st-btn" id="lc-secret-save">Сохранить</button>' +
            '</div>' +

            '<div style="margin-bottom: 6px" class="lc-row">' +
              '<label>Уведомления на экране:</label>' +
              '<div class="seg" id="lc-notifs">' +
                '<button data-v="1">Показывать</button>' +
                '<button data-v="0">Скрывать</button>' +
              '</div>' +
              '<label>Сколько:</label>' +
              '<select class="HENCOREinput" id="lc-notifs-count">' +
                '<option value="1">1</option>' +
                '<option value="3">3</option>' +
                '<option value="5">5</option>' +
                '<option value="10">Все</option>' +
              '</select>' +
            '</div>' +

            '<div style="margin-bottom: 6px" class="lc-row">' +
              '<label>Автоблокировка при простое:</label>' +
              '<select class="HENCOREinput" id="lc-idle">' +
                '<option value="0">Выключена</option>' +
                '<option value="1">1 мин</option>' +
                '<option value="5">5 мин</option>' +
                '<option value="10">10 мин</option>' +
                '<option value="30">30 мин</option>' +
              '</select>' +
            '</div>' +

            '<div style="margin-bottom: 6px" class="st-row">' +
              '<button class="st-btn" id="lc-now">Заблокировать сейчас</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="windowPANEL">' +
        '<div id="IO7NBCTF8CBIO5RF8BCE" class="st-section">' +
          '<h3><span style="color: var(--accent); padding-right: 3px; text-shadow: 0px 1px 6px color-mix(in srgb, transparent 3%, var(--accent));">•</span> Комбинации клавиш ⌨ ' +
            '<span style="box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent)); border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">К сведенью</span>' +
          '</h3>' +

          '<div class="windowPANELin">' +
            '<span title="Нажмите комбинацию клавиш Ctrl+Ё и получите скриншот экрана" class="lc-row">' +
              '<span style="font-family: arial black"><span style="color: var(--accent)">Ctrl</span> + <span style="color: var(--accent-light)">Ё</span></span>=' +
              '<span style="color: var(--accent-light)">Сделать скриншот</span>' +
            '</span><br>' +

            '<span title="Нажмите комбинацию клавишь Ctrl+Ы и сможете сделать скриншот экрана или видео экрана" class="lc-row">' +
              '<span style="font-family: arial black"><span style="color: var(--accent)">Ctrl</span> + <span style="color: var(--accent-light)">Ы</span></span>=' +
              '<span style="color: var(--accent-light)">Сделать скриншот или видео экрана</span>' +
            '</span><br>' +

            '<span title="Нажмите комбинацию клавиш Ctrl+Ь и включится монохромный режим" class="lc-row">' +
              '<span style="font-family: arial black"><span style="color: var(--accent)">Ctrl</span> + <span style="color: var(--accent-light)">Ь</span></span>=' +
              '<span style="color: var(--accent-light)">Включить | Выключить монохромный режим</span>' +
            '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="windowPANEL">' +
        '<div id="I97C8G5X4B86FG8X97GR" class="st-section">' +
          '<h3><span style="color: var(--accent); padding-right: 3px; text-shadow: 0px 1px 6px color-mix(in srgb, transparent 3%, var(--accent));">•</span> Автор и проект 🍑 ' +
            '<span style="box-shadow: 0 1px 4px color-mix(in srgb, transparent 56%, var(--accent)); border: 1px solid var(--accent); padding: 3px 5px; background: rgba(0,0,0,0.2); border-radius:8px; color: color-mix(in srgb, var(--accent) 57%, var(--text)); font-size: 11px; margin-left: 4px">К сведенью</span>' +
          '</h3>' +

          '<div class="windowPANELin">' +
            '<span style="margin-bottom: 9px" class="lc-row">Автор веб-топа: ' +
              '<a title="Нажмите чтобы открыть профиль автора" style="color: var(--accent-2)" href="https://github.com/IGOR02022010?tab=repositories" target="_blank" rel="noopener noreferrer">IGOR02022010</a>' +
            '</span>' +

            '<span style="margin-bottom: 9px" class="lc-row">Репозиторий проекта: ' +
              '<a title="Нажмите чтобы открыть репозиторий проекта" style="color: var(--accent-2)" href="https://github.com/IGOR02022010/HENCORE-OS-Portable" target="_blank" rel="noopener noreferrer">HENCORE OS Portable</a>' +
            '</span>' +

            '<span style="margin-bottom: 9px" class="lc-row">Онлайн версия веб-топа: ' +
              '<a title="Нажмите чтобы открыть онлайн версию веб-топа" style="color: var(--accent-2)" href="https://igor02022010.github.io/HENCORE-OS-Portable/" target="_blank" rel="noopener noreferrer">HENCORE OS Portable <span style="color: var(--accent-darklite)">(ONLINE PORT)</span></a>' +
            '</span>' +

            '<span style="margin-bottom: 9px" class="lc-row">Лицензия проекта: ' +
              '<a title="Нажмите чтобы посмотреть лицензию проекта [EN]" style="color: var(--accent-2)" href="LICENSE.txt" target="_blank" rel="noopener noreferrer">Нажмите чтобы посмотреть</a>' +
            '</span>' +

            '<span style="margin-bottom: 9px" class="lc-row">SHA-256 всей системы: ' +
              '<a title="Нажмите чтобы посмотреть хеши всех файлов системы" style="color: var(--accent-2)" href="SHA-256/SHA-256_LIST.txt" target="_blank" rel="noopener noreferrer">Нажмите чтобы посмотреть</a>' +
            '</span>' +

            '<span style="margin-bottom: 9px" class="lc-row">Другие проекты автора: ' +
              '<a title="Нажмите чтобы посмотреть другие репозитории автора" style="color: var(--accent-2)" href="https://github.com/IGOR02022010?tab=repositories" target="_blank" rel="noopener noreferrer">Нажмите чтобы посмотреть</a>' +
            '</span>' +
          '</div>' +
        '</div>' +
      '</div>'
    );

    var $ = function (sel) {
      return root.querySelector(sel);
    };

    function notify(title, text) {
      if (typeof HENCORE.notify === 'function') {
        HENCORE.notify(title, text);
      } else {
        console.log(title + ': ' + text);
      }
    }

    function refreshSecretRow() {
      var isPin = lockCfg.method === 'pin';
      var isPass = lockCfg.method === 'pass';
      var row = $('#lc-secret-row');
      var inp = $('#lc-secret-inp');

      row.style.display = (isPin || isPass) ? '' : 'none';
      $('#lc-secret-lbl').textContent = isPin
        ? 'Новый PIN (4–8 цифр):'
        : 'Новый пароль:';

      inp.value = '';
      inp.placeholder = isPin ? '4–8 цифр' : 'минимум 4 символа';
    }

    var seg = $('#lc-method');

    seg.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.v === lockCfg.method);

      b.addEventListener('click', function () {
        lockCfg.method = b.dataset.v;
        saveLock();

        seg.querySelectorAll('button').forEach(function (x) {
          x.classList.toggle('on', x === b);
        });

        refreshSecretRow();

        lastActivity = Date.now();
        scheduleIdleCheck();

        if (
          lockCfg.method !== 'off' &&
          lockCfg.method !== 'swipe' &&
          !hasSecret()
        ) {
          notify(
            '🍑 Экран блокировки',
            'Задайте ' +
              (lockCfg.method === 'pin' ? 'PIN-код' : 'пароль') +
              ' ниже — иначе вход будет без защиты.'
          );
        }
      });
    });

    $('#lc-secret-save').addEventListener('click', function () {
      var v = $('#lc-secret-inp').value;

      if (lockCfg.method === 'pin') {
        if (!/^\d{4,8}$/.test(v)) {
          notify('🍑 Экран блокировки', 'PIN должен быть от 4 до 8 цифр.');
          return;
        }

        lockCfg.pin = hashSecret(v);
      } else if (lockCfg.method === 'pass') {
        if (v.length < 4) {
          notify('🍑 Экран блокировки', 'Пароль как минимум 4 символа.');
          return;
        }

        lockCfg.pass = hashSecret(v);
      } else {
        return;
      }

      saveLock();
      $('#lc-secret-inp').value = '';

      notify(
        '🍑 Экран блокировки',
        'Способ входа обновлён: ' + METHOD_TXT[lockCfg.method] + '.'
      );
    });

    $('#lc-secret-inp').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        $('#lc-secret-save').click();
      }
    });

    var segN = $('#lc-notifs');

    segN.querySelectorAll('button').forEach(function (b) {
      var on = (lockCfg.showNotifs ? '1' : '0') === b.dataset.v;
      b.classList.toggle('on', on);

      b.addEventListener('click', function () {
        lockCfg.showNotifs = b.dataset.v === '1';
        saveLock();

        segN.querySelectorAll('button').forEach(function (x) {
          x.classList.toggle('on', x === b);
        });
      });
    });

    var cnt = $('#lc-notifs-count');

    cnt.value = String(lockCfg.maxNotifs);

    cnt.addEventListener('change', function () {
      lockCfg.maxNotifs = Number(cnt.value) || 1;
      saveLock();
    });

    var idle = $('#lc-idle');

    idle.value = String(lockCfg.idleMin);

    idle.addEventListener('change', function () {
      lockCfg.idleMin = Number(idle.value) || 0;
      saveLock();

      lastActivity = Date.now();
      scheduleIdleCheck();
    });

    $('#lc-now').addEventListener('click', function () {
      if (lockCfg.method === 'off') {
        notify(
          '🍑 Экран блокировки',
          'Сначала выберите способ входа выше.'
        );
        return;
      }

      /*
       * Если PIN или пароль не задан, экран всё равно открывается
       * и разблокируется нажатием в любом месте.
       */
      showLock();
    });

    refreshSecretRow();
  }

  var origBuildSettingsUI = buildSettingsUI;

  buildSettingsUI = function (root) {
    var result = origBuildSettingsUI.apply(this, arguments);

    try {
      buildLockSection(root);
    } catch (e) {
      console.warn('🍑 Раздел настроек:', e);
    }

    return result;
  };

  console.log('✔ Экран блокировки загрузился правильно');
})();