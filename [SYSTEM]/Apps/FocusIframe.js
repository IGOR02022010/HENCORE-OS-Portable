(function () {
  'use strict';

  if (window.parent === window) {
    console.log('[HENCORE Focus] Приложение открыто отдельно.');
    return;
  }

  document.addEventListener('pointerdown', function (event) {
    if (!event.isTrusted) return;

    window.parent.postMessage(
      { type: 'hencore:iframe-pointerdown' },
      '*'
    );
  }, true);

  console.log('[HENCORE Focus] Скрипт приложения загружен.');
})();