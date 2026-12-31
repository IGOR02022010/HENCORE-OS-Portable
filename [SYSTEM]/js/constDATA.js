// Заводские параметры
const WALLPAPERS = ['Walpaper/1.jpg', 'Walpaper/2.jpg', 'Walpaper/SHINKOR OS 1.webp', 'Walpaper/SHINKOR OS 2.jpg'];
const SETTINGS_KEY = 'hencore_os_settings_v1';
const DEFAULTS = { theme: 'dark', accent: '#ff6600', wallpaper: 0, nightLight: 0, brightness: 100 };
const ACCENT_PRESETS = [ '#ff6600', '#f19a00', '#06bc09', '#068ebc',  '#4596bf',  '#7075ff', '#ff4000','#aaff00', '#ff69b4'];
const CUSTOM_WP_MAX = 52;
// /Заводские параметры

// Список приложений и игр
const APPS = [
  { name: 'Notepad', path: 'Apps/Notepad.htm', icon: 'Icons/note.png'},
  { name: 'Проводник', path: 'Apps/IDBexplorer.htm', icon: 'Icons/ex3.jfif' },
  { name: 'HB Music', path: 'Apps/SAP.htm', icon: 'Icons/SAP.png' },
  { name: 'Заметки', path: 'Apps/Notes.htm', icon: 'Icons/Notes.png' },
  { name: 'Pixel Forge', path: 'Apps/GIMP.htm', icon: 'Icons/PF.png'},
  { name: 'PDF-V', path: 'Apps/pdfV.htm', icon: 'Icons/pdf.png'},
  { name: 'Галерея', path: 'Apps/gallary.htm', icon: 'Icons/gallary.png'},
  { name: 'QR Генератор', path: 'Apps/qr.htm', icon: 'Icons/QRcode.png'},
  { name: 'Fast Edit', path: 'Apps/quickedit.htm', icon: 'Icons/FastEdit.png'},
  { name: 'Калькулятор', path: 'Apps/CALC.htm', icon: 'Icons/calc4.jpg'},
  { name: 'HENCORE AI', path: 'Apps/hencoreAI.htm', icon: 'Icons/hencoreAi.png' },
  { name: 'Pixel Redactor', path: 'Apps/PR.htm', icon: 'Icons/pr.png' },
  { name: 'J2ME Emu', path: 'Apps/J2MEemu.htm', icon: 'Icons/J2MEemu.png' },
  { name: 'PNG > SVG', path: 'Apps/PNG2SVG.htm', icon: 'Icons/P2S.png' },
  { name: 'Архиватор', path: 'Apps/7Zip.htm', icon: 'Icons/7Zip.png'},
  { name: 'PNG > GIF', path: 'Apps/PNG2GIF.htm', icon: 'Icons/P2G.png' },
  { name: 'Authenticator', path: 'Apps/HENaut.htm', icon: 'Icons/HENaut.png' },
  { name: 'FreeAI Chat', path: 'https://igor02022010.github.io/FreeAI-Chat/', icon: 'Icons/ai.svg' },
  { name: 'Переводчик', path: 'Apps/TRAN.htm', icon: 'Icons/tran.png' },
  { name: 'Color Studio', path: 'Apps/color edit.htm', icon: 'Icons/colorstudio.png' },
  { name: 'HTML Word', path: 'Apps/WORDlite.htm', icon: 'Icons/WORD.png' },
  { name: 'Шашки 3D', path: 'Apps/shahski3d.htm', icon: 'Icons/shahski.png' },
  { name: 'MD Editor', path: 'Apps/MDeditor.htm', icon: 'Icons/MDeditor.png' },
  { name: 'Камера', path: 'Apps/Camera.htm', icon: 'Icons/camera.png' },
  { name: 'Pixel Forge PRO', path: 'Apps/pixelforgepro.htm', icon: 'Icons/PFpro.png' },
  { name: 'Terravia', path: 'Apps/terravia.htm', icon: 'Icons/terravia.png' },
  { name: 'HEN-DAG', path: 'Apps/henDag.htm', icon: 'Icons/henDag.png' },
  { name: 'Шифроватор', path: 'Apps/shifr.htm', icon: 'Icons/SH8.png' },
  { name: 'Base3264', path: 'Apps/txt2base3264.htm', icon: 'Icons/Base3264.png' },
  { name: 'Конвертер', path: 'Apps/Converter.htm', icon: 'Icons/Converter.png' },
  { name: 'Браузер', path: 'Apps/BROWSER.htm', icon: 'Icons/Browser.png' },
  { name: 'Востановление', path: 'Apps/Areset.htm', icon: 'Icons/reset.png' },
  { name: 'Буфер-V', path: 'Apps/BOviever.htm', icon: 'Icons/BV.png' },
  { name: 'ФМ - RAM', path: 'Apps/RAMexplorer.htm', icon: 'Icons/ex2.jfif' },
];
// /Список приложений и игр