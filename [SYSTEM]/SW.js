const VERSION = 'v8.3';
const CACHE_NAME = 'hencore-os-' + VERSION;
const PRECACHE = [
    '.hensystxt',
    '.nomedia',
    'cert.pem',
    'DESKTOP-LITE.html',
    'DESKTOP-PRO.html',
    'desktop.ini',
    'key.pem',
    'LICENSE.txt',
    'manifest.json',
    'pwa101.ico',
    'pwa128.png',
    'pwa192.svg',
    'pwa521.png',
    'SW.js',
    'SWinstrument.py',
    'Apps/.hensystxt',
    'Apps/.nomedia',
    'Apps/7Zip.htm',
    'Apps/Areset.htm',
    'Apps/BOviever.htm',
    'Apps/BROWSER.htm',
    'Apps/CALC.htm',
    'Apps/Camera.htm',
    'Apps/color edit.htm',
    'Apps/Converter.htm',
    'Apps/desktop.ini',
    'Apps/FocusIframe.js',
    'Apps/gallary.htm',
    'Apps/GIMP.htm',
    'Apps/HENaut.htm',
    'Apps/hencoreAI.htm',
    'Apps/henDag.htm',
    'Apps/IDBexplorer.htm',
    'Apps/J2MEemu.htm',
    'Apps/MDeditor.htm',
    'Apps/Notepad.htm',
    'Apps/Notes.htm',
    'Apps/pdfV.htm',
    'Apps/pixelforgepro.htm',
    'Apps/PNG2GIF.htm',
    'Apps/PNG2SVG.htm',
    'Apps/PR.htm',
    'Apps/qr.htm',
    'Apps/quickedit.htm',
    'Apps/RAMexplorer.htm',
    'Apps/SAP.htm',
    'Apps/ScroBaApp.css',
    'Apps/shahski3d.htm',
    'Apps/shifr.htm',
    'Apps/terravia.htm',
    'Apps/TRAN.htm',
    'Apps/txt2base3264.htm',
    'Apps/WORDlite.htm',
    'Apps/assets/.hensystxt',
    'Apps/assets/.nomedia',
    'Apps/assets/a (39).png',
    'Apps/assets/a (4).png',
    'Apps/assets/a (42).png',
    'Apps/assets/a (51).png',
    'Apps/assets/a (54).png',
    'Apps/assets/a (55).png',
    'Apps/assets/a (56).png',
    'Apps/assets/a (57).png',
    'Apps/assets/a (58).png',
    'Apps/assets/a (65).png',
    'Apps/assets/BMS.png',
    'Apps/assets/desktop.ini',
    'Apps/assets/d_appbar.png',
    'Apps/assets/d_chart.png',
    'Apps/assets/d_close.png',
    'Apps/assets/d_color.png',
    'Apps/assets/d_create.png',
    'Apps/assets/d_dedent.png',
    'Apps/assets/d_drag.png',
    'Apps/assets/d_encoding.png',
    'Apps/assets/d_goto.png',
    'Apps/assets/d_highlight.png',
    'Apps/assets/d_indent.png',
    'Apps/assets/d_input.png',
    'Apps/assets/d_lock.png',
    'Apps/assets/d_open.png',
    'Apps/assets/d_paste.png',
    'Apps/assets/d_redo.png',
    'Apps/assets/d_refresh.png',
    'Apps/assets/d_run.png',
    'Apps/assets/d_saf.png',
    'Apps/assets/d_save.png',
    'Apps/assets/d_saveas.png',
    'Apps/assets/d_search.png',
    'Apps/assets/d_select.png',
    'Apps/assets/d_time.png',
    'Apps/assets/d_translate.png',
    'Apps/assets/d_undo.png',
    'Apps/assets/d_wrap.png',
    'Apps/assets/gallary.png',
    'Apps/assets/icon_launch.png',
    'Apps/assets/ic_add_24dp.png',
    'Apps/assets/ic_back_24dp.png',
    'Apps/assets/ic_doc_24dp.png',
    'Apps/assets/ic_drive_24dp.png',
    'Apps/assets/ic_dropbox_24dp.png',
    'Apps/assets/ic_edit_24dp.png',
    'Apps/assets/ic_exit_24dp.png',
    'Apps/assets/ic_file_24dp.png',
    'Apps/assets/ic_filter_off_24dp.png',
    'Apps/assets/ic_filter_on_24dp.png',
    'Apps/assets/ic_folder_24dp.png',
    'Apps/assets/ic_forward_24dp.png',
    'Apps/assets/ic_help_24dp.png',
    'Apps/assets/ic_history_24dp.png',
    'Apps/assets/ic_mail_24dp.png',
    'Apps/assets/ic_net_24dp.png',
    'Apps/assets/ic_onedrive_24dp.png',
    'Apps/assets/ic_overflow_24dp.png',
    'Apps/assets/ic_replace_24dp.png',
    'Apps/assets/ic_save_24dp.png',
    'Apps/assets/ic_sd_24dp.png',
    'Apps/assets/ic_select_all_24dp.png',
    'Apps/assets/ic_settings_24dp.png',
    'Apps/assets/ic_sort_24dp.png',
    'Apps/assets/ic_theme_24dp.png',
    'Apps/assets/ic_usb_24dp.png',
    'Apps/assets/ic_web_24dp.png',
    'Apps/assets/pwa21.png',
    'Apps/assets/pwa25.png',
    'Apps/JSmin/.hensystxt',
    'Apps/JSmin/active-line.min.js',
    'Apps/JSmin/all.min.css',
    'Apps/JSmin/brace-fold.min.js',
    'Apps/JSmin/clike.min.js',
    'Apps/JSmin/closebrackets.min.js',
    'Apps/JSmin/closetag.min.js',
    'Apps/JSmin/codemirror.min.css',
    'Apps/JSmin/codemirror.min.js',
    'Apps/JSmin/comment-fold.min.js',
    'Apps/JSmin/comment.min.js',
    'Apps/JSmin/css-hint.min.js',
    'Apps/JSmin/css.min.js',
    'Apps/JSmin/dart.min.js',
    'Apps/JSmin/desktop.ini',
    'Apps/JSmin/dialog.min.css',
    'Apps/JSmin/dialog.min.js',
    'Apps/JSmin/dockerfile.min.js',
    'Apps/JSmin/dracula.min.css',
    'Apps/JSmin/FileSaver.min.js',
    'Apps/JSmin/foldcode.min.js',
    'Apps/JSmin/foldgutter.min.css',
    'Apps/JSmin/foldgutter.min.js',
    'Apps/JSmin/go.min.js',
    'Apps/JSmin/html-hint.min.js',
    'Apps/JSmin/htmlmixed.min.js',
    'Apps/JSmin/indent-fold.min.js',
    'Apps/JSmin/javascript-hint.min.js',
    'Apps/JSmin/javascript.min.js',
    'Apps/JSmin/jsmediatags.min.js',
    'Apps/JSmin/jsQR.min.js',
    'Apps/JSmin/jszip.js',
    'Apps/JSmin/lua.min.js',
    'Apps/JSmin/markdown.min.js',
    'Apps/JSmin/marked.min.js',
    'Apps/JSmin/matchbrackets.min.js',
    'Apps/JSmin/matchtags.min.js',
    'Apps/JSmin/material-darker.min.css',
    'Apps/JSmin/nano_py.js',
    'Apps/JSmin/pascal.min.js',
    'Apps/JSmin/perl.min.js',
    'Apps/JSmin/php.min.js',
    'Apps/JSmin/powershell.min.js',
    'Apps/JSmin/purify.min.js',
    'Apps/JSmin/python.min.js',
    'Apps/JSmin/qrcode.min.js',
    'Apps/JSmin/ruby.min.js',
    'Apps/JSmin/rust.min.js',
    'Apps/JSmin/search.min.js',
    'Apps/JSmin/searchcursor.min.js',
    'Apps/JSmin/shell.min.js',
    'Apps/JSmin/show-hint.min.css',
    'Apps/JSmin/show-hint.min.js',
    'Apps/JSmin/simplescrollbars.min.css',
    'Apps/JSmin/simplescrollbars.min.js',
    'Apps/JSmin/sql.min.js',
    'Apps/JSmin/sublime.min.js',
    'Apps/JSmin/swift.min.js',
    'Apps/JSmin/textile.min.js',
    'Apps/JSmin/toml.min.js',
    'Apps/JSmin/trailingspace.min.js',
    'Apps/JSmin/vb.min.js',
    'Apps/JSmin/vue.min.js',
    'Apps/JSmin/xml-fold.min.js',
    'Apps/JSmin/xml.min.js',
    'Apps/JSmin/yaml.min.js',
    'css/.hensystxt',
    'css/.nomedia',
    'css/desktop.ini',
    'css/scrolbarWEBTOP.css',
    'css/style-LITE.css',
    'css/style-PRO.css',
    'Icons/.hensystxt',
    'Icons/.nomedia',
    'Icons/52.svg',
    'Icons/67.svg',
    'Icons/7Zip.png',
    'Icons/ai.svg',
    'Icons/Base3264.png',
    'Icons/Browser.png',
    'Icons/BV.png',
    'Icons/calc4.jpg',
    'Icons/camera.png',
    'Icons/colorstudio.png',
    'Icons/Converter.png',
    'Icons/desktop.ini',
    'Icons/ex2.jfif',
    'Icons/ex3.jfif',
    'Icons/FastEdit.png',
    'Icons/gallary.png',
    'Icons/HENaut.png',
    'Icons/hencoreAi.png',
    'Icons/henDag.png',
    'Icons/J2MEemu.png',
    'Icons/MDeditor.png',
    'Icons/note.png',
    'Icons/Notes.png',
    'Icons/P2G.png',
    'Icons/P2S.png',
    'Icons/pdf.png',
    'Icons/PF.png',
    'Icons/PFpro.png',
    'Icons/pr.png',
    'Icons/QRcode.png',
    'Icons/reset.png',
    'Icons/SAP.png',
    'Icons/SH8.png',
    'Icons/shahski.png',
    'Icons/terravia.png',
    'Icons/tran.png',
    'Icons/WORD.png',
    'js/.hensystxt',
    'js/.nomedia',
    'js/constDATA.js',
    'js/CoreOS.js',
    'js/DESfolders.js',
    'js/desktop.ini',
    'js/DOPscripts.js',
    'js/HELLO.js',
    'js/Loocscreen.js',
    'js/NETdrive.js',
    'js/SHOWapps.js',
    'js/Terminal.js',
    'js/VERwebtop.js',
    'js/WeatherWI.js',
    'SHA-256/.hensystxt',
    'SHA-256/.nomedia',
    'SHA-256/desktop.ini',
    'SHA-256/SHA-256_LIST.txt',
    'Walpaper/.hensystxt',
    'Walpaper/.nomedia',
    'Walpaper/1.jpg',
    'Walpaper/2.jpg',
    'Walpaper/desktop.ini',
    'Walpaper/SHINKOR OS 1.webp',
    'Walpaper/SHINKOR OS 2.jpg',
];


self.addEventListener('install', function(event){
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){

      return Promise.all(PRECACHE.map(function(url){
        return cache.add(url).catch(function(){  });
      }));
    }).then(function(){
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(
        keys.filter(function(k){ return k !== CACHE_NAME; })
            .map(function(k){ return caches.delete(k); })
      );
    }).then(function(){
      return self.clients.claim();
    })
  );
});


self.addEventListener('fetch', function(event){
  const req = event.request;

  if (req.method !== 'GET') return;                    
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;    


  if (req.mode === 'navigate'){
    event.respondWith(
      fetch(req).catch(function(){
        return caches.match('DESKTOP-PRO.html').then(function(r){
          return r || caches.match('/');
        });
      })
    );
    return;
  }


  event.respondWith(
    caches.match(req).then(function(cached){
      const fresh = fetch(req).then(function(resp){
        if (resp && resp.ok){
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(function(c){ c.put(req, copy); });
        }
        return resp;
      }).catch(function(){ return cached; });
      return cached || fresh;
    })
  );
});
