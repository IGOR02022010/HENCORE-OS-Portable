(function () {
  'use strict';

  if (window.__HENCORE_MONOCHROME_LOADED__) {
    return;
  }

  window.__HENCORE_MONOCHROME_LOADED__ = true;

  var KEY = 'sk_monochrome';
  var enabled = false;

  try {
    enabled = localStorage.getItem(KEY) === '1';
  } catch (error) {
    console.warn(
      'Монохромный режим: не удалось прочитать настройку.',
      error
    );
  }

  var style = document.createElement('style');
  style.textContent = 'html.sk-mono { filter: grayscale(1); }';

  (document.head || document.documentElement).appendChild(style);

  function apply() {
    document.documentElement.classList.toggle('sk-mono', enabled);
  }

  function setEnabled(value) {
    enabled = Boolean(value);

    try {
      localStorage.setItem(KEY, enabled ? '1' : '0');
    } catch (error) {
      console.warn(
        'Монохромный режим: не удалось сохранить настройку.',
        error
      );
    }

    apply();
    return enabled;
  }

  // Переключение из консоли или другого скрипта:
  // hencoremonochrome()
  //
  // Возвращает true, если режим включён, иначе false.
  window.hencoremonochrome = function () {
    return setEnabled(!enabled);
  };

  apply();

  window.addEventListener('keydown', function (event) {
    if (event.ctrlKey && event.code === 'KeyM' && !event.repeat) {
      event.preventDefault();
      window.hencoremonochrome();
    }
  });

  // Синхронизация с другими вкладками и окнами браузера.
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY && event.key !== null) return;

    try {
      enabled = localStorage.getItem(KEY) === '1';
      apply();
    } catch (error) {
      console.warn(
        'Монохромный режим: не удалось синхронизировать настройку.',
        error
      );
    }
  });
})();


(function () {
  'use strict';

  if (window.__HENCORE_DIGITAL_ACTIVITY_LOADED__) {
    return;
  }

  if (
    typeof APPS === 'undefined' ||
    !Array.isArray(APPS) ||
    typeof window.createWindow !== 'function' ||
    typeof window.focusWin !== 'function' ||
    typeof window.minimizeWin !== 'function' ||
    typeof window.restoreWin !== 'function' ||
    typeof window.closeWin !== 'function'
  ) {
    console.error(
      'Цифровая Активность: не найдено совместимое ядро HENCORE OS. ' +
      'Подключите DOPscripts.js после CoreOS.js и проверьте, ' +
      'что функции управления окнами доступны через window.'
    );
    return;
  }

  const STORAGE_KEY = 'hencore_digital_activity_v1';
  const APP_NAME = 'Цифровая Активность';
  const SAVE_INTERVAL = 17000;

  // Максимальное количество дат в истории активности.
  const MAX_STORED_DAYS = 10;

  if (APPS.some(function (app) {
    return app && app.name === APP_NAME;
  })) {
    console.error(
      'Цифровая Активность: приложение с таким именем уже существует.'
    );
    return;
  }

  const ICON = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" rx="15" fill="#ff6600"/>' +
      '<path d="M15 47V34M26 47V24M37 47V30M48 47V15" ' +
        'stroke="white" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M12 51h40" stroke="white" stroke-width="3" ' +
        'stroke-linecap="round" opacity=".75"/>' +
    '</svg>'
  );

  function nonNegativeNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : 0;
  }

  function emptyData() {
    return {
      version: 1,
      webtopLaunches: 0,
      webtopTotalMs: 0,
      days: {},
      apps: {}
    };
  }

  function isRecord(value) {
    return value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value);
  }

  // Оставляем только 10 самых новых дат.
  // Общие показатели и статистика приложений не изменяются.
  function trimDays(days) {
    const keys = Object.keys(days).sort();
    const excess = keys.length - MAX_STORED_DAYS;

    for (let i = 0; i < excess; i += 1) {
      delete days[keys[i]];
    }
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyData();

      const parsed = JSON.parse(raw);
      if (!isRecord(parsed)) return emptyData();

      const result = emptyData();

      result.webtopLaunches = nonNegativeNumber(parsed.webtopLaunches);
      result.webtopTotalMs = nonNegativeNumber(parsed.webtopTotalMs);

      if (isRecord(parsed.days)) {
        Object.keys(parsed.days).forEach(function (key) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
            result.days[key] = nonNegativeNumber(parsed.days[key]);
          }
        });

        // Сокращаем также историю, сохранённую старой версией скрипта.
        trimDays(result.days);
      }

      if (isRecord(parsed.apps)) {
        Object.keys(parsed.apps).forEach(function (key) {
          const item = parsed.apps[key];

          // Служебные имена объектов не используются как ключи приложений.
          if (
            key === '__proto__' ||
            key === 'constructor' ||
            key === 'prototype' ||
            !isRecord(item)
          ) {
            return;
          }

          result.apps[key] = {
            name: String(item.name || 'Без названия'),
            launches: nonNegativeNumber(item.launches),
            totalMs: nonNegativeNumber(item.totalMs)
          };
        });
      }

      return result;
    } catch (error) {
      console.warn(
        'Цифровая Активность: не удалось прочитать статистику.',
        error
      );
      return emptyData();
    }
  }

  let data = loadData();
  let storageError = false;

  function saveData() {
    // Дополнительная проверка перед каждой записью в localStorage.
    trimDays(data.days);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      storageError = false;
    } catch (error) {
      if (!storageError) {
        console.error(
          'Цифровая Активность: не удалось сохранить статистику ' +
          'в localStorage.',
          error
        );
      }

      storageError = true;
    }
  }

  function dateKey(timestamp) {
    const date = new Date(timestamp);

    function pad(value) {
      return String(value).padStart(2, '0');
    }

    return (
      date.getFullYear() + '-' +
      pad(date.getMonth() + 1) + '-' +
      pad(date.getDate())
    );
  }

  function nextMidnight(timestamp) {
    const date = new Date(timestamp);

    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + 1
    ).getTime();
  }

  function ensureDay(key) {
    if (!Object.prototype.hasOwnProperty.call(data.days, key)) {
      data.days[key] = 0;
    }

    return key;
  }

  // ID установленного приложения сохраняется при переименовании.
  // Для остальных приложений используется builtin или имя.
  function appKey(app) {
    if (!app) return '';

    if (app.__hcInstalled) {
      return 'installed:' + String(app.__hcInstalled);
    }

    if (app.builtin) {
      return 'builtin:' + String(app.builtin);
    }

    return 'name:' + String(app.name || 'Без названия');
  }

  function ensureApp(app) {
    const key = appKey(app);
    if (!key) return null;

    if (!Object.prototype.hasOwnProperty.call(data.apps, key)) {
      data.apps[key] = {
        name: String(app.name || 'Без названия'),
        launches: 0,
        totalMs: 0
      };
    }

    const item = data.apps[key];

    item.name = String(app.name || item.name || 'Без названия');
    item.launches = nonNegativeNumber(item.launches);
    item.totalMs = nonNegativeNumber(item.totalMs);

    return item;
  }

  function currentTrackedApp() {
    if (document.visibilityState !== 'visible') {
      return null;
    }

    if (
      typeof activeWin === 'undefined' ||
      !activeWin ||
      activeWin.minimized ||
      !activeWin.app
    ) {
      return null;
    }

    if (
      typeof openWins !== 'undefined' &&
      Array.isArray(openWins) &&
      openWins.indexOf(activeWin) === -1
    ) {
      return null;
    }

    return activeWin.app;
  }

  let trackingVisible = document.visibilityState === 'visible';
  let trackedApp = currentTrackedApp();
  let lastTick = Date.now();
  let pageHidden = false;

  // Начисляет интервал, разбивая время вебтопа по местным дням.
  function addInterval(from, to, app) {
    if (to <= from) return;

    const duration = to - from;
    data.webtopTotalMs += duration;

    let cursor = from;

    while (cursor < to) {
      const boundary = nextMidnight(cursor);
      const end = boundary > cursor ? Math.min(boundary, to) : to;
      const key = ensureDay(dateKey(cursor));

      data.days[key] = nonNegativeNumber(data.days[key]) + (end - cursor);
      cursor = end;
    }

    // Удаление старых дат не уменьшает общее время вебтопа.
    trimDays(data.days);

    if (app) {
      const item = ensureApp(app);

      if (item) {
        item.totalMs += duration;
      }
    }
  }

  function flushTime() {
    const now = Date.now();

    if (!pageHidden && trackingVisible && now > lastTick) {
      addInterval(lastTick, now, trackedApp);
    }

    // При переводе часов назад начинаем новый интервал с текущего времени.
    lastTick = now;
  }

  function updateTrackingState() {
    trackingVisible =
      !pageHidden && document.visibilityState === 'visible';

    trackedApp = trackingVisible ? currentTrackedApp() : null;
    lastTick = Date.now();
  }

  function formatDuration(value) {
    let seconds = Math.floor(nonNegativeNumber(value) / 1000);

    const days = Math.floor(seconds / 86400);
    seconds %= 86400;

    const hours = Math.floor(seconds / 3600);
    seconds %= 3600;

    const minutes = Math.floor(seconds / 60);
    seconds %= 60;

    const parts = [];

    if (days) parts.push(days + ' д');
    if (hours) parts.push(hours + ' ч');
    if (minutes) parts.push(minutes + ' мин');

    if (!days && !hours) {
      parts.push(seconds + ' сек');
    }

    return parts.join(' ') || '0 сек';
  }

  function formatDate(key) {
    const parts = key.split('-');
    if (parts.length !== 3) return key;

    return parts[2] + '.' + parts[1] + '.' + parts[0];
  }

  function escapeText(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getSortedApps() {
    return Object.keys(data.apps)
      .map(function (key) {
        return data.apps[key];
      })
      .filter(function (item) {
        return isRecord(item);
      })
      .sort(function (a, b) {
        return (
          nonNegativeNumber(b.totalMs) - nonNegativeNumber(a.totalMs) ||
          nonNegativeNumber(b.launches) - nonNegativeNumber(a.launches)
        );
      });
  }

  const style = document.createElement('style');

  style.textContent = `
    .hc-activity-body {
      position: relative;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }

    .hc-activity-root {
      position: absolute;
      inset: 0;
      min-width: 0;
      min-height: 0;
      overflow-x: hidden;
      overflow-y: auto;
      box-sizing: border-box;
      padding: 22px;
      background: #15181e;
      color: #edf0f5;
      font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
      user-select: text;
      -webkit-overflow-scrolling: touch;
    }

    .hc-activity-root * {
      box-sizing: border-box;
    }

    .hc-activity-root h2 {
      margin: 25px 0 10px;
      font-size: 17px;
    }

    .hc-activity-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 10px;
    }

    .hc-activity-card,
    .hc-activity-panel {
      border: 1px solid #343945;
      background: #20242d;
      border-radius: 12px;
      padding: 14px;
    }

    .hc-activity-card span {
      display: block;
      color: #a8b0bd;
      font-size: 12px;
      margin-bottom: 5px;
    }

    .hc-activity-card strong {
      display: block;
      font-size: 19px;
      overflow-wrap: anywhere;
    }

    .hc-activity-table-wrap {
      overflow-x: auto;
    }

    .hc-activity-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 430px;
    }

    .hc-activity-table th,
    .hc-activity-table td {
      padding: 10px 8px;
      border-bottom: 1px solid #343945;
      text-align: left;
      vertical-align: top;
    }

    .hc-activity-table th {
      color: #a8b0bd;
      font-size: 12px;
      font-weight: 500;
    }

    .hc-activity-table tr:last-child td {
      border-bottom: 0;
    }

    .hc-activity-table td:first-child {
      overflow-wrap: anywhere;
    }

    .hc-activity-empty {
      color: #a8b0bd;
      padding: 8px 0;
    }

    .hc-activity-note {
      color: #a8b0bd;
      font-size: 12px;
      margin-top: 16px;
    }

    .hc-activity-error {
      color: #ff9b9b;
      margin-top: 12px;
    }

    html[data-theme="light"] .hc-activity-root {
      background: #f5f6f8;
      color: #202124;
    }

    html[data-theme="light"] .hc-activity-card,
    html[data-theme="light"] .hc-activity-panel {
      background: #fff;
      border-color: #d6d9e0;
    }

    html[data-theme="light"] .hc-activity-card span,
    html[data-theme="light"] .hc-activity-table th,
    html[data-theme="light"] .hc-activity-empty,
    html[data-theme="light"] .hc-activity-note {
      color: #626975;
    }

    html[data-theme="light"] .hc-activity-table th,
    html[data-theme="light"] .hc-activity-table td {
      border-bottom-color: #e2e5ea;
    }

    html[data-theme="light"] .hc-activity-error {
      color: #a11b1b;
    }
  `;

  (document.head || document.documentElement).appendChild(style);

  function renderActivity(root) {
    if (!root || !root.isConnected) return;

    const today = dateKey(Date.now());
    const todayMs = nonNegativeNumber(data.days[today]);
    const apps = getSortedApps();
    const days = Object.keys(data.days).sort().reverse();

    const appRows = apps.map(function (item, index) {
      return (
        '<tr>' +
          '<td>' + (index + 1) + '. ' + escapeText(item.name) + '</td>' +
          '<td>' + formatDuration(item.totalMs) + '</td>' +
          '<td>' + nonNegativeNumber(item.launches) + '</td>' +
        '</tr>'
      );
    }).join('');

    const dayRows = days.map(function (key) {
      return (
        '<tr>' +
          '<td>' + escapeText(formatDate(key)) + '</td>' +
          '<td>' + formatDuration(data.days[key]) + '</td>' +
        '</tr>'
      );
    }).join('');

    root.innerHTML =
      '<div class="hc-activity-cards">' +
        '<div class="hc-activity-card">' +
          '<span>Сегодня в вебтопе</span>' +
          '<strong>' + formatDuration(todayMs) + '</strong>' +
        '</div>' +

        '<div class="hc-activity-card">' +
          '<span>Всего в вебтопе</span>' +
          '<strong>' + formatDuration(data.webtopTotalMs) + '</strong>' +
        '</div>' +

        '<div class="hc-activity-card">' +
          '<span>Запусков вебтопа</span>' +
          '<strong>' + nonNegativeNumber(data.webtopLaunches) + '</strong>' +
        '</div>' +

        '<div class="hc-activity-card">' +
          '<span>Приложений в статистике</span>' +
          '<strong>' + apps.length + '</strong>' +
        '</div>' +
      '</div>' +

      '<h2>Приложения за всё время</h2>' +
      '<div class="hc-activity-panel hc-activity-table-wrap">' +
        (
          apps.length
            ? '<table class="hc-activity-table">' +
                '<thead><tr>' +
                  '<th>Приложение</th>' +
                  '<th>Активное время</th>' +
                  '<th>Запусков</th>' +
                '</tr></thead>' +
                '<tbody>' + appRows + '</tbody>' +
              '</table>'
            : '<div class="hc-activity-empty">' +
                'Пока нет данных о приложениях.' +
              '</div>'
        ) +
      '</div>' +

      '<h2>Время в вебтопе по дням</h2>' +
      '<div class="hc-activity-panel hc-activity-table-wrap">' +
        (
          days.length
            ? '<table class="hc-activity-table">' +
                '<thead><tr>' +
                  '<th>Дата</th>' +
                  '<th>Время в вебтопе</th>' +
                '</tr></thead>' +
                '<tbody>' + dayRows + '</tbody>' +
              '</table>'
            : '<div class="hc-activity-empty">' +
                'Пока нет данных по дням.' +
              '</div>'
        ) +
      '</div>' +

      '<div class="hc-activity-note">' +
        'В истории хранится не более ' + MAX_STORED_DAYS + ' последних дат. ' +
        'Общие показатели сохраняются за всё время. ' +
        'Приложения отсортированы по активному времени. ' +
        'Каждое новое окно считается запуском. ' +
        'Время свёрнутых и неактивных окон не учитывается. ' +
        'Когда вкладка вебтопа скрыта, подсчёт времени приостанавливается.' +
      '</div>' +

      (
        storageError
          ? '<div class="hc-activity-error">' +
              'Не удалось сохранить данные в localStorage. ' +
              'Проверьте настройки и доступное место в браузере.' +
            '</div>'
          : ''
      );
  }

  const activityRoots = new Set();

  function refreshActivityWindows() {
    activityRoots.forEach(function (root) {
      if (!root.isConnected) {
        activityRoots.delete(root);
        return;
      }

      renderActivity(root);
    });
  }

  const activityApp = {
    name: APP_NAME,
    icon: ICON,
    path: 'about:blank',
    width: 72,
    height: 76,
    __hcDigitalActivity: true
  };

  APPS.push(activityApp);
  window.__HENCORE_DIGITAL_ACTIVITY_LOADED__ = true;

  // Глубина позволяет корректно обрабатывать ситуацию, когда одна
  // функция ядра вызывает другую обёрнутую функцию управления окнами.
  let windowOperationDepth = 0;

  function beginWindowOperation() {
    if (windowOperationDepth === 0) {
      flushTime();
    }

    windowOperationDepth += 1;
  }

  function endWindowOperation() {
    windowOperationDepth -= 1;

    if (windowOperationDepth === 0) {
      updateTrackingState();
    }
  }

  function wrapWindowFunction(name) {
    const original = window[name];

    window[name] = function () {
      beginWindowOperation();

      try {
        return original.apply(this, arguments);
      } finally {
        endWindowOperation();
      }
    };
  }

  wrapWindowFunction('focusWin');
  wrapWindowFunction('minimizeWin');
  wrapWindowFunction('restoreWin');
  wrapWindowFunction('closeWin');

  const originalCreateWindow = window.createWindow;

  window.createWindow = function (app) {
    beginWindowOperation();

    const before =
      typeof openWins !== 'undefined' && Array.isArray(openWins)
        ? openWins.slice()
        : [];

    let result;

    try {
      result = originalCreateWindow.apply(this, arguments);
    } finally {
      endWindowOperation();
    }

    const created =
      typeof openWins !== 'undefined' && Array.isArray(openWins)
        ? openWins.find(function (win) {
            return win && before.indexOf(win) === -1 && win.app === app;
          })
        : null;

    if (created && app) {
      const item = ensureApp(app);

      if (item) {
        item.launches += 1;
      }

      if (app.__hcDigitalActivity) {
        const body =
          created.el && typeof created.el.querySelector === 'function'
            ? created.el.querySelector('.win-body')
            : null;

        if (body) {
          body.innerHTML = '';
          body.classList.add('hc-activity-body');

          const root = document.createElement('div');
          root.className = 'hc-activity-root';

          body.appendChild(root);
          activityRoots.add(root);
          renderActivity(root);
        } else {
          console.error(
            'Цифровая Активность: в созданном окне не найден .win-body.'
          );
        }
      }

      saveData();
      refreshActivityWindows();
    }

    return result;
  };

  // Загрузка или перезагрузка страницы считается запуском вебтопа.
  data.webtopLaunches += 1;
  ensureDay(dateKey(Date.now()));
  saveData();

  document.addEventListener('visibilitychange', function () {
    // Сначала завершаем интервал с предыдущим состоянием видимости.
    flushTime();
    updateTrackingState();
    saveData();
    refreshActivityWindows();
  });

  window.addEventListener('pagehide', function () {
    flushTime();
    pageHidden = true;
    updateTrackingState();
    saveData();
  });

  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      data.webtopLaunches += 1;
      ensureDay(dateKey(Date.now()));

      pageHidden = false;
      updateTrackingState();
      saveData();
      refreshActivityWindows();
    }
  });

  setInterval(function () {
    flushTime();
    updateTrackingState();
    saveData();
    refreshActivityWindows();
  }, SAVE_INTERVAL);

  function refreshMenus() {
    try {
      if (typeof buildStartMenu === 'function') {
        const search = document.getElementById('sm-search-input');
        buildStartMenu(search ? search.value : '');
      }
    } catch (error) {
      console.warn('Не удалось обновить меню приложений:', error);
    }

    try {
      if (typeof renderTaskbar === 'function') {
        renderTaskbar();
      }
    } catch (error) {
      console.warn('Не удалось обновить панель задач:', error);
    }

    try {
      if (typeof buildDesktop === 'function') {
        buildDesktop();
      }
    } catch (error) {
      console.warn('Не удалось обновить рабочий стол:', error);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', refreshMenus);
  } else {
    refreshMenus();
  }

  console.log('✔ Цифровая Активность подключена');
})();
// TaskbarDrag.js
// Перетаскивание и сохранение порядка иконок панели задач HENCORE OS Portable.
// Подключать обычным <script> после CoreOS.js.

(function () {
  'use strict';

  if (window.__hencoreTaskbarDragLoaded) return;
  window.__hencoreTaskbarDragLoaded = true;

  const STORAGE_KEY = 'hencore_os_taskbar_order_v1';
  const DRAG_DISTANCE = 6;

  let bar = null;
  let drag = null;
  let suppressClickUntil = 0;
  let order = loadOrder();

  function loadOrder() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

      if (Array.isArray(saved)) {
        return Array.from(new Set(saved.filter(function (name) {
          return typeof name === 'string' && name.length > 0;
        })));
      }
    } catch (error) {
      console.warn('Не удалось прочитать порядок панели задач:', error);
    }

    return [];
  }

  function saveOrder() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(order));
    } catch (error) {
      console.warn('Не удалось сохранить порядок панели задач:', error);
    }
  }

  function getButtons() {
    if (!bar) return [];

    return Array.from(bar.children).filter(function (element) {
      return element.classList.contains('task-item') &&
        element._app &&
        typeof element._app.name === 'string';
    });
  }

  function getName(button) {
    return button && button._app ? button._app.name : null;
  }

  // Добавляем новые приложения в конец списка, не удаляя отсутствующие:
  // они могут появиться позже или быть временно закрыты.
  function rememberVisibleApps() {
    getButtons().forEach(function (button) {
      const name = getName(button);

      if (name && order.indexOf(name) === -1) {
        order.push(name);
      }
    });
  }

  function applyOrder() {
    if (!bar) return;

    rememberVisibleApps();

    const positions = new Map();

    order.forEach(function (name, index) {
      positions.set(name, index);
    });

    const buttons = getButtons();

    // Для нескольких окон одного приложения сохраняется их текущий порядок.
    const sorted = buttons.map(function (button, index) {
      return { button: button, index: index };
    }).sort(function (a, b) {
      const posA = positions.get(getName(a.button));
      const posB = positions.get(getName(b.button));

      return posA - posB || a.index - b.index;
    });

    // Не переставляем элементы без необходимости.
    sorted.forEach(function (item, index) {
      const current = getButtons()[index];

      if (current !== item.button) {
        bar.insertBefore(item.button, current || null);
      }
    });
  }

  function injectStyles() {
    if (document.getElementById('hc-taskbar-drag-style')) return;

    const style = document.createElement('style');
    style.id = 'hc-taskbar-drag-style';
    style.textContent = [
      '#taskitems .task-item {',
      '  touch-action: pan-y;',
      '  -webkit-user-select: none;',
      '  user-select: none;',
      '}',
      '#taskitems .task-item img {',
      '  -webkit-user-drag: none;',
      '  pointer-events: none;',
      '}',
      '#taskitems .task-item.hc-tb-dragging {',
      '  opacity: .45;',
      '  cursor: grabbing;',
      '}',
      '#taskitems.hc-tb-reordering {',
      '  cursor: grabbing;',
      '}'
    ].join('\n');

    (document.head || document.documentElement).appendChild(style);
  }

  function markDragging(name, enabled) {
    getButtons().forEach(function (button) {
      if (getName(button) === name) {
        button.classList.toggle('hc-tb-dragging', enabled);
      }
    });

    if (bar) bar.classList.toggle('hc-tb-reordering', enabled);
  }

  function moveName(sourceName, targetName, after) {
    if (!sourceName || !targetName || sourceName === targetName) return;

    const sourceIndex = order.indexOf(sourceName);
    if (sourceIndex === -1) return;

    order.splice(sourceIndex, 1);

    const targetIndex = order.indexOf(targetName);
    if (targetIndex === -1) {
      order.push(sourceName);
    } else {
      order.splice(targetIndex + (after ? 1 : 0), 0, sourceName);
    }

    applyOrder();
    markDragging(sourceName, true);
  }

  function findTarget(clientX, sourceName) {
    const candidates = getButtons().filter(function (button) {
      return getName(button) !== sourceName;
    });

    if (!candidates.length) return null;

    // Находим ближайшую кнопку по горизонтали, в том числе если указатель
    // находится немного выше или ниже панели.
    let closest = null;
    let closestDistance = Infinity;

    candidates.forEach(function (button) {
      const rect = button.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const distance = Math.abs(clientX - center);

      if (distance < closestDistance) {
        closestDistance = distance;
        closest = { button: button, center: center };
      }
    });

    return closest;
  }

  function onPointerDown(event) {
    if (event.button !== 0 || !event.isPrimary) return;

    const button = event.target.closest('.task-item');

    if (!button || button.parentElement !== bar || !getName(button)) return;

    drag = {
      pointerId: event.pointerId,
      name: getName(button),
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      originalOrder: order.slice()
    };
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.moved) {
      if (Math.hypot(dx, dy) < DRAG_DISTANCE) return;

      drag.moved = true;
      markDragging(drag.name, true);
    }

    if (event.cancelable) event.preventDefault();

    const rect = bar.getBoundingClientRect();

    // Небольшая автоматическая прокрутка у краёв переполненной панели.
    if (event.clientX < rect.left + 30) {
      bar.scrollLeft -= 12;
    } else if (event.clientX > rect.right - 30) {
      bar.scrollLeft += 12;
    }

    const target = findTarget(event.clientX, drag.name);
    if (!target) return;

    moveName(
      drag.name,
      getName(target.button),
      event.clientX > target.center
    );
  }

  function finishDrag(event, cancelled) {
    if (!drag || event.pointerId !== drag.pointerId) return;

    if (drag.moved) {
      if (cancelled) {
        order = drag.originalOrder;
        applyOrder();
      } else {
        saveOrder();
      }

      markDragging(drag.name, false);

      // После перетаскивания кнопка не должна открыть или свернуть окно.
      suppressClickUntil = Date.now() + 500;
    }

    drag = null;
  }

  function init() {
    bar = document.getElementById('taskitems');

    if (!bar) {
      console.warn('TaskbarDrag: элемент #taskitems не найден.');
      return;
    }

    injectStyles();

    bar.addEventListener('pointerdown', onPointerDown);

    window.addEventListener('pointermove', onPointerMove, {
      passive: false
    });

    window.addEventListener('pointerup', function (event) {
      finishDrag(event, false);
    });

    window.addEventListener('pointercancel', function (event) {
      finishDrag(event, true);
    });

    bar.addEventListener('click', function (event) {
      if (Date.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
        suppressClickUntil = 0;
      }
    }, true);

    // Ядро полностью пересоздаёт кнопки при открытии и закрытии окон.
    // Оборачиваем его существующую функцию, чтобы сразу восстановить порядок.
    if (typeof renderTaskbar === 'function') {
      const originalRenderTaskbar = renderTaskbar;

      renderTaskbar = function () {
        const result = originalRenderTaskbar.apply(this, arguments);
        applyOrder();
        return result;
      };
    } else {
      console.warn('TaskbarDrag: функция renderTaskbar не найдена.');
    }

    applyOrder();
    console.log('✔ Перетаскивание иконок панели задач включено');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
// TaskbarDrop.js
// Закрепление приложений перетаскиванием из меню на панель задач.
// Для HENCORE OS Portable.

(function () {
  'use strict';

  // Защита от повторного подключения.
  if (window.HENCORE_TASKBAR_DROP_LOADED) return;
  window.HENCORE_TASKBAR_DROP_LOADED = true;

  const APP_TYPE = 'text/hencore-app';
  let draggingFromMenu = false;
  let draggedName = '';

  function init() {
    const menuGrid = document.getElementById('sm-grid');
    const taskItems = document.getElementById('taskitems');
    const taskbar = document.querySelector('.taskbar');

    if (!menuGrid || !taskItems) {
      console.warn(
        '[TaskbarDrop] Не найдены #sm-grid или #taskitems. ' +
        'Проверьте, что файл подключён после CoreOS.js.'
      );
      return;
    }

    // Если есть общая панель, принимаем приложение на всей её площади.
    // Иначе областью сброса будет список кнопок.
    const dropZone = taskbar || taskItems;

    const style = document.createElement('style');
    style.id = 'hc-taskbar-drop-style';
    style.textContent = `
      .hc-taskbar-drop-target {
        outline: 2px dashed var(--accent, #ff6600) !important;
        outline-offset: -3px;
      }
    `;
    (document.head || document.body).appendChild(style);

    function clearDrag() {
      draggingFromMenu = false;
      draggedName = '';
      dropZone.classList.remove('hc-taskbar-drop-target');
    }

    function hasAppType(transfer) {
      if (!transfer || !transfer.types) return false;
      return Array.from(transfer.types).includes(APP_TYPE);
    }

    function pinApp(name) {
      if (!name || typeof findAppByName !== 'function') return;

      const app = findAppByName(name);
      if (!app) {
        console.warn('[TaskbarDrop] Приложение не найдено:', name);
        return;
      }

      // togglePinApp переключает состояние, поэтому вызываем его
      // только для ещё не закреплённого приложения.
      if (!isPinned(app)) {
        togglePinApp(app);
      }

      // Закрываем меню, но не вызываем openApp().
      if (typeof toggleStartMenu === 'function') {
        toggleStartMenu(false);
      }
    }

    // Существующий обработчик ядра сам записывает имя приложения
    // в dataTransfer. Здесь дополнительно отслеживаем источник.
    menuGrid.addEventListener('dragstart', function (event) {
      const item = event.target.closest('.sm-app');
      if (!item || !menuGrid.contains(item)) return;

      const label = item.querySelector('span');
      draggingFromMenu = true;
      draggedName = label ? label.textContent : '';
    });

    menuGrid.addEventListener('dragend', clearDrag);

    dropZone.addEventListener('dragover', function (event) {
      if (!draggingFromMenu || !hasAppType(event.dataTransfer)) return;

      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      dropZone.classList.add('hc-taskbar-drop-target');
    });

    dropZone.addEventListener('dragleave', function (event) {
      if (event.relatedTarget && dropZone.contains(event.relatedTarget)) {
        return;
      }
      dropZone.classList.remove('hc-taskbar-drop-target');
    });

    dropZone.addEventListener('drop', function (event) {
      if (!draggingFromMenu || !hasAppType(event.dataTransfer)) return;

      event.preventDefault();
      event.stopPropagation();

      const name = event.dataTransfer.getData(APP_TYPE) || draggedName;
      clearDrag();
      pinApp(name);
    });

    // Убираем подсветку и после отменённого перетаскивания.
    document.addEventListener('dragend', clearDrag);
    window.addEventListener('blur', clearDrag);

    console.log('✔ Перетаскивание приложений на панель задач включено');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
// WindowSnap.js
// Быстрое растягивание и закрепление окон для HENCORE OS Portable.
// Подключать обычным <script> после CoreOS.js, не как type="module".

(function () {
  'use strict';

  if (window.HENCORE_WINDOW_SNAP_LOADED) return;
  window.HENCORE_WINDOW_SNAP_LOADED = true;

  const CONFIG = {
    // Расстояние до края, при котором срабатывает привязка.
    edgeDistance: 18,

    // Минимальное движение указателя для начала перетаскивания.
    dragThreshold: 4,

    // Минимальный размер при обычном изменении окна.
    minWidth: 320,
    minHeight: 200,

    // Резервная высота панели задач, если .taskbar не найден.
    fallbackTaskbarHeight: 48
  };

  // Состояние хранится отдельно от win.saved ядра, чтобы не мешать
  // стандартной кнопке разворачивания окна.
  const states = new WeakMap();

  let gesture = null;
  let preview = null;

  function zoom() {
    const value = parseFloat(getComputedStyle(document.documentElement).zoom);
    return Number.isFinite(value) && value > 0 ? value : 1;
  }

  function point(e) {
    const z = zoom();

    return {
      x: e.clientX / z,
      y: e.clientY / z
    };
  }

  function workArea() {
    const z = zoom();

    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;

    let bottom = height;
    const bar = document.querySelector('.taskbar');

    if (bar && getComputedStyle(bar).display !== 'none') {
      const r = bar.getBoundingClientRect();

      // Учитываем панель только если она находится в нижней части экрана.
      if (r.height > 0 && r.top >= window.innerHeight / 2) {
        bottom = Math.min(height, r.top / z);
      }
    } else {
      bottom = height - CONFIG.fallbackTaskbarHeight;
    }

    return {
      left: 0,
      top: 0,
      right: width,
      bottom: Math.max(1, bottom),
      width: width,
      height: Math.max(1, bottom)
    };
  }

  function rect(el) {
    const z = zoom();
    const r = el.getBoundingClientRect();

    return {
      left: r.left / z,
      top: r.top / z,
      width: r.width / z,
      height: r.height / z
    };
  }

  function setRect(el, r) {
    // Размеры задаются по внешнему контуру окна.
    const cs = getComputedStyle(el);

    let width = r.width;
    let height = r.height;

    if (cs.boxSizing !== 'border-box') {
      width -=
        (parseFloat(cs.paddingLeft) || 0) +
        (parseFloat(cs.paddingRight) || 0) +
        (parseFloat(cs.borderLeftWidth) || 0) +
        (parseFloat(cs.borderRightWidth) || 0);

      height -=
        (parseFloat(cs.paddingTop) || 0) +
        (parseFloat(cs.paddingBottom) || 0) +
        (parseFloat(cs.borderTopWidth) || 0) +
        (parseFloat(cs.borderBottomWidth) || 0);
    }

    el.style.left = r.left + 'px';
    el.style.top = r.top + 'px';
    el.style.width = Math.max(0, width) + 'px';
    el.style.height = Math.max(0, height) + 'px';
  }

  function copyRect(r) {
    return {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height
    };
  }

  function getWin(el) {
    if (typeof openWins === 'undefined') return null;

    return openWins.find(function (win) {
      return win.el === el;
    }) || null;
  }

  function focus(win) {
    if (win && typeof focusWin === 'function') {
      focusWin(win);
    }
  }

  function ensurePreview() {
    if (preview) return preview;

    preview = document.createElement('div');
    preview.className = 'hc-snap-preview';
    document.body.appendChild(preview);

    return preview;
  }

  function showPreview(r) {
    const el = ensurePreview();

    el.style.display = 'block';
    el.style.left = r.left + 'px';
    el.style.top = r.top + 'px';
    el.style.width = r.width + 'px';
    el.style.height = r.height + 'px';
  }

  function hidePreview() {
    if (preview) preview.style.display = 'none';
  }

  function splitRect(side) {
    const a = workArea();
    const half = a.width / 2;

    return {
      left: side === 'left' ? a.left : a.left + half,
      top: a.top,
      width: half,
      height: a.height
    };
  }

  function applySplit(el, side, original) {
    states.set(el, {
      mode: side,
      restore: copyRect(original)
    });

    setRect(el, splitRect(side));
  }

  function resizeResult(g, p) {
    const dx = p.x - g.start.x;
    const dy = p.y - g.start.y;
    const b = g.base;
    const dir = g.dir;

    let left = b.left;
    let top = b.top;
    let width = b.width;
    let height = b.height;

    if (dir.includes('e')) {
      width = Math.max(CONFIG.minWidth, b.width + dx);
    }

    if (dir.includes('s')) {
      height = Math.max(CONFIG.minHeight, b.height + dy);
    }

    if (dir.includes('w')) {
      width = Math.max(CONFIG.minWidth, b.width - dx);
      left = b.left + b.width - width;
    }

    if (dir.includes('n')) {
      height = Math.max(CONFIG.minHeight, b.height - dy);
      top = b.top + b.height - height;
    }

    return { left, top, width, height };
  }

  function edgeAxes(dir, p) {
    const a = workArea();
    const d = CONFIG.edgeDistance / zoom();

    const vertical =
      (dir.includes('n') && p.y <= a.top + d) ||
      (dir.includes('s') && p.y >= a.bottom - d);

    const horizontal =
      (dir.includes('w') && p.x <= a.left + d) ||
      (dir.includes('e') && p.x >= a.right - d);

    return { vertical, horizontal };
  }

  function stretchedRect(current, axes) {
    const a = workArea();
    const result = copyRect(current);

    if (axes.vertical) {
      result.top = a.top;
      result.height = a.height;
    }

    if (axes.horizontal) {
      result.left = a.left;
      result.width = a.width;
    }

    return result;
  }

  function splitSide(p) {
    const a = workArea();
    const d = CONFIG.edgeDistance / zoom();

    if (p.x <= a.left + d) return 'left';
    if (p.x >= a.right - d) return 'right';

    return null;
  }

  function capture(el, pointerId) {
    try {
      el.setPointerCapture(pointerId);
    } catch (err) {
      // Если захват недоступен, события всё равно обрабатываются документом.
    }
  }

  function release(el, pointerId) {
    try {
      if (el.hasPointerCapture(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch (err) {
      // Указатель уже мог быть освобождён браузером.
    }
  }

  function startGesture(e) {
    if (gesture || e.button !== 0 || !e.target.closest) return;

    const resizeHandle = e.target.closest('.hc-rz');
    const header = e.target.closest('.win-header');

    if (!resizeHandle && !header) return;
    if (header && e.target.closest('.win-btns')) return;

    const el = (resizeHandle || header).closest('.window');
    const win = el && getWin(el);

    if (!win || win.minimized || win.maximized) return;

    let dir = '';

    if (resizeHandle) {
      const match = resizeHandle.className.match(
        /(?:^|\s)hc-rz-(n|s|e|w|ne|nw|se|sw)(?:\s|$)/
      );

      if (!match) return;
      dir = match[1];
    }

    const p = point(e);
    const current = rect(el);
    const existing = states.get(el);

    gesture = {
      type: resizeHandle ? 'resize' : 'drag',
      pointerId: e.pointerId,
      captureEl: resizeHandle || header,
      el: el,
      win: win,
      dir: dir,
      start: p,
      base: current,
      original: existing ? copyRect(existing.restore) : copyRect(current),
      previousState: existing || null,
      moved: false,
      side: null,
      axes: null
    };

    focus(win);

    el.classList.add(
      resizeHandle ? 'hc-resizing' : 'hc-dragging'
    );

    capture(gesture.captureEl, e.pointerId);

    // Не даём обработчикам ядра начать второе перетаскивание.
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function moveGesture(e) {
    const g = gesture;

    if (!g || e.pointerId !== g.pointerId) return;

    const p = point(e);
    const dx = p.x - g.start.x;
    const dy = p.y - g.start.y;

    if (!g.moved) {
      if (Math.hypot(dx, dy) < CONFIG.dragThreshold / zoom()) {
        e.stopImmediatePropagation();
        return;
      }

      g.moved = true;

      if (g.type === 'drag' && g.previousState) {
        // Сохраняем относительную точку захвата заголовка.
        const ratio = Math.max(
          0,
          Math.min(1, (g.start.x - g.base.left) / g.base.width)
        );

        const restored = copyRect(g.previousState.restore);
        const a = workArea();

        restored.width = Math.min(restored.width, a.width);
        restored.height = Math.min(restored.height, a.height);

        restored.left = p.x - restored.width * ratio;
        restored.top = Math.max(0, p.y - (g.start.y - g.base.top));

        setRect(g.el, restored);
        states.delete(g.el);

        g.base = restored;
        g.start = p;
      } else if (g.type === 'resize' && g.previousState) {
        // Обычное ручное изменение снимает прежнюю привязку.
        states.delete(g.el);
      }
    }

    if (g.type === 'drag') {
      const currentDx = p.x - g.start.x;
      const currentDy = p.y - g.start.y;

      setRect(g.el, {
        left: g.base.left + currentDx,
        top: Math.max(0, g.base.top + currentDy),
        width: g.base.width,
        height: g.base.height
      });

      g.side = splitSide(p);

      if (g.side) {
        showPreview(splitRect(g.side));
      } else {
        hidePreview();
      }
    } else {
      const result = resizeResult(g, p);
      setRect(g.el, result);

      g.axes = edgeAxes(g.dir, p);

      if (g.axes.vertical || g.axes.horizontal) {
        showPreview(stretchedRect(result, g.axes));
      } else {
        hidePreview();
      }
    }

    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function finishGesture(e, cancelled) {
    const g = gesture;

    if (!g || e.pointerId !== g.pointerId) return;

    // Сбрасываем gesture до releasePointerCapture:
    // lostpointercapture может сработать синхронно.
    gesture = null;

    hidePreview();

    g.el.classList.remove('hc-dragging', 'hc-resizing');

    if (!cancelled && g.moved && g.el.isConnected) {
      if (g.type === 'drag' && g.side) {
        // Сохраняем размер до привязки, но позицию берём текущую.
        // При следующем перетаскивании окно окажется под указателем.
        applySplit(g.el, g.side, rect(g.el));
      }

      if (
        g.type === 'resize' &&
        g.axes &&
        (g.axes.vertical || g.axes.horizontal)
      ) {
        states.set(g.el, {
          mode: 'stretch',
          restore: copyRect(g.original),
          vertical: g.axes.vertical,
          horizontal: g.axes.horizontal
        });

        setRect(g.el, stretchedRect(rect(g.el), g.axes));
      }
    }

    release(g.captureEl, g.pointerId);

    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function cancelGesture(e) {
    finishGesture(e, true);
  }

  function updateAnchoredWindows() {
    if (typeof openWins === 'undefined') return;

    openWins.forEach(function (win) {
      const state = states.get(win.el);

      if (!state || win.maximized) return;

      if (state.mode === 'left' || state.mode === 'right') {
        setRect(win.el, splitRect(state.mode));
      } else if (state.mode === 'stretch') {
        setRect(
          win.el,
          stretchedRect(rect(win.el), {
            vertical: state.vertical,
            horizontal: state.horizontal
          })
        );
      }
    });
  }

  function init() {
    const style = document.createElement('style');

    style.textContent = `
      .hc-snap-preview {
        position: fixed;
        display: none;
        box-sizing: border-box;
        pointer-events: none;
        z-index: 2147482999;
        background: color-mix(
          in srgb,
          var(--accent, #4cc2ff) 22%,
          transparent
        );
        border: 2px solid var(--accent, #4cc2ff);
        border-radius: 10px;
      }
    `;

    document.head.appendChild(style);

    // Capture-фаза позволяет заменить перетаскивание ядра,
    // не редактируя CoreOS.js и не создавая двойных обработчиков.
    document.addEventListener('pointerdown', startGesture, true);
    document.addEventListener('pointermove', moveGesture, true);

    document.addEventListener('pointerup', function (e) {
      finishGesture(e, false);
    }, true);

    document.addEventListener('pointercancel', cancelGesture, true);
    document.addEventListener('lostpointercapture', cancelGesture, true);

    window.addEventListener('resize', updateAnchoredWindows);

    console.log('✔ WindowSnap: привязка и растягивание окон включены');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();



(function () {
  'use strict';

  if (window.__HENCORE_BATTERY_SAVER_LOADED__) return;
  window.__HENCORE_BATTERY_SAVER_LOADED__ = true;

  const STORAGE_KEY = 'hencore_battery_saver_v2';

  const LOW_BATTERY_LEVEL = 0.15;
  const SAVER_BRIGHTNESS = 45;

  const AUTO_MONO_CLASS = 'hc-saver-monochrome';

  let battery = null;
  let batteryAvailable = false;


  let saverActive = false;


  let previousBrightness = null;


  let userChangedBrightness = false;


  let saverMonochrome = false;

  let autoButton = null;
  let manualButton = null;
  let statusText = null;

  function loadPreferences() {
    const defaults = {
      autoEnabled: true,
      manualEnabled: false
    };

    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) return defaults;

      const saved = JSON.parse(raw);

      if (!saved || typeof saved !== 'object') {
        return defaults;
      }

      return {
        autoEnabled:
          typeof saved.autoEnabled === 'boolean'
            ? saved.autoEnabled
            : defaults.autoEnabled,

        manualEnabled:
          typeof saved.manualEnabled === 'boolean'
            ? saved.manualEnabled
            : defaults.manualEnabled
      };
    } catch (error) {
      console.warn(
        '[BatterySaver] Не удалось загрузить настройки:',
        error
      );

      return defaults;
    }
  }

  const preferences = loadPreferences();

  function savePreferences() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(preferences)
      );

      return true;
    } catch (error) {
      console.warn(
        '[BatterySaver] Не удалось сохранить настройки:',
        error
      );

      return false;
    }
  }

  function checkDependencies() {
    if (
      typeof settings === 'undefined' ||
      typeof setBrightness !== 'function' ||
      typeof applyBrightness !== 'function' ||
      typeof syncSliders !== 'function'
    ) {
      console.error(
        '[BatterySaver] Функции яркости CoreOS.js не найдены.'
      );

      return false;
    }

    if (typeof window.hencoremonochrome !== 'function') {
      console.error(
        '[BatterySaver] Не найден монохромный режим. ' +
        'Подключите скрипт после DOPscripts.js.'
      );

      return false;
    }

    return true;
  }

  function injectStyles() {
    if (document.getElementById('hc-battery-saver-style')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'hc-battery-saver-style';

    style.textContent = `
      html.${AUTO_MONO_CLASS} {
        filter: grayscale(1);
      }

      .hc-saver-controls {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px solid rgba(127, 127, 127, .3);
      }

      .hc-saver-button {
        box-sizing: border-box;
        width: 100%;
        padding: 8px 10px;
        border: 1px solid rgba(127, 127, 127, .35);
        border-radius: 8px;
        background: rgba(127, 127, 127, .12);
        color: inherit;
        font: inherit;
        font-size: 12px;
        text-align: left;
        cursor: pointer;
      }

      .hc-saver-button:hover {
        background: rgba(127, 127, 127, .24);
      }

      .hc-saver-button:focus-visible {
        outline: 2px solid var(--accent, #ff6600);
        outline-offset: 2px;
      }

      .hc-saver-status {
        font-size: 11px;
        line-height: 1.4;
        opacity: .75;
      }
    `;

    (document.head || document.documentElement).appendChild(style);
  }

  function setSaverMonochrome(enabled) {
    saverMonochrome = Boolean(enabled);

    document.documentElement.classList.toggle(
      AUTO_MONO_CLASS,
      saverMonochrome
    );
  }

  function getBrightness() {
    const value = Number(settings.brightness);

    if (!Number.isFinite(value)) {
      return 100;
    }

    return Math.min(100, Math.max(20, value));
  }


  function applyTemporaryBrightness(value) {
    settings.brightness = value;
    applyBrightness();
    syncSliders('bri', Math.round(value));
  }

  function wrapBrightnessControl() {
    const originalSetBrightness = setBrightness;

    setBrightness = function () {
      if (saverActive) {
        userChangedBrightness = true;
      }

      return originalSetBrightness.apply(this, arguments);
    };
  }

  function wrapMonochromeControl() {
    const originalToggle = window.hencoremonochrome;

    window.hencoremonochrome = function () {

      if (saverActive && saverMonochrome) {
        setSaverMonochrome(false);

        return document.documentElement.classList.contains('sk-mono');
      }

      return originalToggle.apply(this, arguments);
    };
  }

  function activateSaver() {
    if (saverActive) return;

    previousBrightness = getBrightness();
    userChangedBrightness = false;
    saverActive = true;

    applyTemporaryBrightness(SAVER_BRIGHTNESS);

    if (!document.documentElement.classList.contains('sk-mono')) {
      setSaverMonochrome(true);
    }

    console.log('[BatterySaver] Режим энергосбережения включён.');
  }

  function deactivateSaver() {
    if (!saverActive) return;

    setSaverMonochrome(false);

    if (
      !userChangedBrightness &&
      previousBrightness !== null
    ) {
      applyTemporaryBrightness(previousBrightness);
    }

    saverActive = false;
    previousBrightness = null;
    userChangedBrightness = false;

    console.log('[BatterySaver] Режим энергосбережения выключен.');
  }

  function automaticCondition() {
    return (
      preferences.autoEnabled &&
      batteryAvailable &&
      battery !== null &&
      battery.charging === false &&
      Number.isFinite(battery.level) &&
      battery.level < LOW_BATTERY_LEVEL
    );
  }

  function updateSaver() {
    const shouldBeActive =
      preferences.manualEnabled || automaticCondition();

    if (shouldBeActive) {
      activateSaver();
    } else {
      deactivateSaver();
    }

    updateButtons();
  }

  function updateButtons() {
    if (autoButton) {
      autoButton.textContent = preferences.autoEnabled
        ? 'Отключить автоматическую экономию заряда'
        : 'Включить автоматическую экономию заряда';

      autoButton.setAttribute(
        'aria-pressed',
        String(preferences.autoEnabled)
      );
    }

    if (manualButton) {
      manualButton.textContent = preferences.manualEnabled
        ? 'Выключить ручной режим энергосбережения'
        : 'Включить ручной режим энергосбережения';

      manualButton.setAttribute(
        'aria-pressed',
        String(preferences.manualEnabled)
      );
    }

    if (!statusText) return;

    let message;

    if (preferences.manualEnabled) {
      message = 'Энергосбережение включено вручную.';
    } else if (automaticCondition()) {
      message = 'Энергосбережение включено автоматически.';
    } else {
      message = 'Энергосбережение выключено.';
    }

    if (!batteryAvailable) {
      message += ' Данные батареи недоступны: автоматика не работает.';
    }

    statusText.textContent = message;
  }

function addControls() {
  const pop = document.getElementById('hc-battery-pop');


  if (!pop) return false;


  if (pop.querySelector('.hc-saver-controls')) return true;

  const controls = document.createElement('div');
  controls.className = 'hc-saver-controls';

  autoButton = document.createElement('button');
  autoButton.type = 'button';
  autoButton.className = 'hc-saver-button';

  manualButton = document.createElement('button');
  manualButton.type = 'button';
  manualButton.className = 'hc-saver-button';

  statusText = document.createElement('div');
  statusText.className = 'hc-saver-status';
  statusText.setAttribute('aria-live', 'polite');

  autoButton.addEventListener('click', function (event) {
    event.stopPropagation();

    preferences.autoEnabled = !preferences.autoEnabled;
    savePreferences();
    updateSaver();
  });

  manualButton.addEventListener('click', function (event) {
    event.stopPropagation();

    preferences.manualEnabled = !preferences.manualEnabled;
    savePreferences();
    updateSaver();
  });

  controls.appendChild(autoButton);
  controls.appendChild(manualButton);
  controls.appendChild(statusText);

  pop.appendChild(controls);

  updateButtons();

  console.log('[BatterySaver] Кнопки добавлены в окно батареи.');

  return true;
}
function waitForBatteryControls() {

  if (addControls()) return;


  const observer = new MutationObserver(function () {
    if (addControls()) {
      observer.disconnect();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });


  setTimeout(function () {
    observer.disconnect();

    if (!document.getElementById('hc-battery-pop')) {
      console.error(
        '[BatterySaver] Окно батареи не найдено. ' +
        'Проверьте batPop.id = "hc-battery-pop" в CoreOS.js.'
      );
    }
  }, 15000);
}

  function initBattery() {
    if (typeof navigator.getBattery !== 'function') {
      console.warn(
        '[BatterySaver] Battery Status API не поддерживается браузером.'
      );

      updateSaver();
      return;
    }

    navigator.getBattery()
      .then(function (manager) {
        battery = manager;
        batteryAvailable = true;

        battery.addEventListener('levelchange', updateSaver);
        battery.addEventListener('chargingchange', updateSaver);

        updateSaver();
      })
      .catch(function (error) {
        batteryAvailable = false;

        console.warn(
          '[BatterySaver] Не удалось получить данные батареи:',
          error
        );

        updateSaver();
      });
  }

  function syncPreferencesFromStorage(event) {
    if (event.key !== STORAGE_KEY && event.key !== null) return;

    const saved = loadPreferences();

    preferences.autoEnabled = saved.autoEnabled;
    preferences.manualEnabled = saved.manualEnabled;

    updateSaver();
  }

  function init() {
    if (!checkDependencies()) return;

    injectStyles();
    wrapBrightnessControl();
    wrapMonochromeControl();
    waitForBatteryControls();

    window.addEventListener('storage', syncPreferencesFromStorage);

    updateSaver();

    initBattery();

    console.log('[BatterySaver] Скрипт подключён.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, {
      once: true
    });
  } else {
    init();
  }
})();
async function hencoreosportablelscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch (error) {
    console.error("Не удалось переключить полноэкранный режим:", error);
  }
}
(function () {
  'use strict';

  const MESSAGE_TYPE = 'hencore:iframe-pointerdown';

  window.addEventListener('message', function (event) {
    if (!event.data || event.data.type !== MESSAGE_TYPE) return;

    if (typeof openWins === 'undefined' ||
        typeof focusWin !== 'function') {
      console.error('[HENCORE Focus] Не найден менеджер окон CoreOS.');
      return;
    }

    // Ищем окно по iframe, отправившему сообщение.
    const win = openWins.find(function (item) {
      if (!item || item.minimized || !item.el) return false;

      const frame = item.el.querySelector('.win-body > iframe');

      return frame && frame.contentWindow === event.source;
    });

    if (!win) {
      console.warn('[HENCORE Focus] Окно отправителя не найдено.');
      return;
    }

    // Используем функцию ядра: она обновит z-index и панель задач.
    if (typeof activeWin === 'undefined' || activeWin !== win) {
      focusWin(win);
    }
  });

  console.log('[HENCORE Focus] Обработчик ядра загружен.');
})();
