(function () {
  var KEY = 'sk_monochrome';

  // Стиль: обесцвечиваем всё, кроме того, что уже grayscale
  var style = document.createElement('style');
  style.textContent = 'html.sk-mono { filter: grayscale(1); }';
  document.head.appendChild(style);

  function isOn() {
    return localStorage.getItem(KEY) === '1';
  }

  function apply() {
    document.documentElement.classList.toggle('sk-mono', isOn());
  }

  // Восстановить при загрузке — до отрисовки, чтобы не мигало
  apply();

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.code === 'KeyM') {
      e.preventDefault();
      localStorage.setItem(KEY, isOn() ? '0' : '1');
      apply();
    }
  });

  // Синхронизация между открытыми окнами ОС
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) apply();
  });
})();





