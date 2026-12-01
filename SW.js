
const VERSION = 'v8.0';
const CACHE_NAME = 'hencore-os-' + VERSION;
const PRECACHE = [
    '.nomedia',
    'cert.pem',
    'index.html',
    'key.pem',
    'LICENSE.txt',
    'manifest.json',
    'pwa128.png',
    'pwa521.png',
    'README.md',
    'RUN_SERVER.py',
    'SW.js',
    'SWinstrument.py',
    '[SYSTEM]/.nomedia',
    '[SYSTEM]/desktop.ini',
    '[SYSTEM]/Apps/.nomedia',
    '[SYSTEM]/Apps/7Zip.htm',
    '[SYSTEM]/Apps/Areset.htm',
    '[SYSTEM]/Apps/BOviever.htm',
    '[SYSTEM]/Apps/BROWSER.htm',
    '[SYSTEM]/Apps/CALC.htm',
    '[SYSTEM]/Apps/Camera.htm',
    '[SYSTEM]/Apps/click.htm',
    '[SYSTEM]/Apps/Converter.htm',
    '[SYSTEM]/Apps/desktop.ini',
    '[SYSTEM]/Apps/gallary.htm',
    '[SYSTEM]/Apps/GIMP.htm',
    '[SYSTEM]/Apps/HENaut.htm',
    '[SYSTEM]/Apps/IDBexplorer.htm',
    '[SYSTEM]/Apps/Notepad.htm',
    '[SYSTEM]/Apps/Notes.htm',
    '[SYSTEM]/Apps/pdfV.htm',
    '[SYSTEM]/Apps/PR.htm',
    '[SYSTEM]/Apps/qr.htm',
    '[SYSTEM]/Apps/quickedit.htm',
    '[SYSTEM]/Apps/RAMexplorer.htm',
    '[SYSTEM]/Apps/SAP.htm',
    '[SYSTEM]/Apps/Sgame.htm',
    '[SYSTEM]/Apps/shifr.htm',
    '[SYSTEM]/Apps/TRAN.htm',
    '[SYSTEM]/Apps/WORDlite.htm',
    '[SYSTEM]/Apps/assets/.nomedia',
    '[SYSTEM]/Apps/assets/a (39).png',
    '[SYSTEM]/Apps/assets/a (4).png',
    '[SYSTEM]/Apps/assets/a (42).png',
    '[SYSTEM]/Apps/assets/a (51).png',
    '[SYSTEM]/Apps/assets/a (54).png',
    '[SYSTEM]/Apps/assets/a (55).png',
    '[SYSTEM]/Apps/assets/a (56).png',
    '[SYSTEM]/Apps/assets/a (57).png',
    '[SYSTEM]/Apps/assets/a (58).png',
    '[SYSTEM]/Apps/assets/a (65).png',
    '[SYSTEM]/Apps/assets/desktop.ini',
    '[SYSTEM]/Apps/assets/d_appbar.png',
    '[SYSTEM]/Apps/assets/d_chart.png',
    '[SYSTEM]/Apps/assets/d_close.png',
    '[SYSTEM]/Apps/assets/d_color.png',
    '[SYSTEM]/Apps/assets/d_create.png',
    '[SYSTEM]/Apps/assets/d_dedent.png',
    '[SYSTEM]/Apps/assets/d_drag.png',
    '[SYSTEM]/Apps/assets/d_encoding.png',
    '[SYSTEM]/Apps/assets/d_goto.png',
    '[SYSTEM]/Apps/assets/d_highlight.png',
    '[SYSTEM]/Apps/assets/d_home.png',
    '[SYSTEM]/Apps/assets/d_indent.png',
    '[SYSTEM]/Apps/assets/d_input.png',
    '[SYSTEM]/Apps/assets/d_lock.png',
    '[SYSTEM]/Apps/assets/d_open.png',
    '[SYSTEM]/Apps/assets/d_paste.png',
    '[SYSTEM]/Apps/assets/d_redo.png',
    '[SYSTEM]/Apps/assets/d_refresh.png',
    '[SYSTEM]/Apps/assets/d_run.png',
    '[SYSTEM]/Apps/assets/d_saf.png',
    '[SYSTEM]/Apps/assets/d_save.png',
    '[SYSTEM]/Apps/assets/d_saveas.png',
    '[SYSTEM]/Apps/assets/d_search.png',
    '[SYSTEM]/Apps/assets/d_select.png',
    '[SYSTEM]/Apps/assets/d_time.png',
    '[SYSTEM]/Apps/assets/d_translate.png',
    '[SYSTEM]/Apps/assets/d_undo.png',
    '[SYSTEM]/Apps/assets/d_wrap.png',
    '[SYSTEM]/Apps/assets/gallary.png',
    '[SYSTEM]/Apps/assets/icon_launch.png',
    '[SYSTEM]/Apps/assets/ic_add_24dp.png',
    '[SYSTEM]/Apps/assets/ic_back_24dp.png',
    '[SYSTEM]/Apps/assets/ic_doc_24dp.png',
    '[SYSTEM]/Apps/assets/ic_drive_24dp.png',
    '[SYSTEM]/Apps/assets/ic_dropbox_24dp.png',
    '[SYSTEM]/Apps/assets/ic_edit_24dp.png',
    '[SYSTEM]/Apps/assets/ic_exit_24dp.png',
    '[SYSTEM]/Apps/assets/ic_file_24dp.png',
    '[SYSTEM]/Apps/assets/ic_filter_off_24dp.png',
    '[SYSTEM]/Apps/assets/ic_filter_on_24dp.png',
    '[SYSTEM]/Apps/assets/ic_folder_24dp.png',
    '[SYSTEM]/Apps/assets/ic_forward_24dp.png',
    '[SYSTEM]/Apps/assets/ic_help_24dp.png',
    '[SYSTEM]/Apps/assets/ic_history_24dp.png',
    '[SYSTEM]/Apps/assets/ic_mail_24dp.png',
    '[SYSTEM]/Apps/assets/ic_net_24dp.png',
    '[SYSTEM]/Apps/assets/ic_onedrive_24dp.png',
    '[SYSTEM]/Apps/assets/ic_overflow_24dp.png',
    '[SYSTEM]/Apps/assets/ic_replace_24dp.png',
    '[SYSTEM]/Apps/assets/ic_save_24dp.png',
    '[SYSTEM]/Apps/assets/ic_sd_24dp.png',
    '[SYSTEM]/Apps/assets/ic_select_all_24dp.png',
    '[SYSTEM]/Apps/assets/ic_settings_24dp.png',
    '[SYSTEM]/Apps/assets/ic_sort_24dp.png',
    '[SYSTEM]/Apps/assets/ic_theme_24dp.png',
    '[SYSTEM]/Apps/assets/ic_usb_24dp.png',
    '[SYSTEM]/Apps/assets/ic_web_24dp.png',
    '[SYSTEM]/Apps/assets/pwa21.png',
    '[SYSTEM]/Apps/assets/pwa25.png',
    '[SYSTEM]/Apps/assets/WORD1.png',
    '[SYSTEM]/Apps/assets/WORD2.png',
    '[SYSTEM]/Apps/assets/WORD3.png',
    '[SYSTEM]/Apps/assets/WORD4.png',
    '[SYSTEM]/Apps/assets/WORD5.png',
    '[SYSTEM]/Apps/assets/WORD6.png',
    '[SYSTEM]/Apps/assets/WORD7.png',
    '[SYSTEM]/Apps/assets/WORD8.png',
    '[SYSTEM]/Apps/assets/WORD9.png',
    '[SYSTEM]/Apps/JSmin/active-line.min.js',
    '[SYSTEM]/Apps/JSmin/all.min.css',
    '[SYSTEM]/Apps/JSmin/brace-fold.min.js',
    '[SYSTEM]/Apps/JSmin/clike.min.js',
    '[SYSTEM]/Apps/JSmin/closebrackets.min.js',
    '[SYSTEM]/Apps/JSmin/closetag.min.js',
    '[SYSTEM]/Apps/JSmin/codemirror.min.css',
    '[SYSTEM]/Apps/JSmin/codemirror.min.js',
    '[SYSTEM]/Apps/JSmin/comment-fold.min.js',
    '[SYSTEM]/Apps/JSmin/comment.min.js',
    '[SYSTEM]/Apps/JSmin/css-hint.min.js',
    '[SYSTEM]/Apps/JSmin/css.min.js',
    '[SYSTEM]/Apps/JSmin/dart.min.js',
    '[SYSTEM]/Apps/JSmin/desktop.ini',
    '[SYSTEM]/Apps/JSmin/dialog.min.css',
    '[SYSTEM]/Apps/JSmin/dialog.min.js',
    '[SYSTEM]/Apps/JSmin/dockerfile.min.js',
    '[SYSTEM]/Apps/JSmin/dracula.min.css',
    '[SYSTEM]/Apps/JSmin/FileSaver.min.js',
    '[SYSTEM]/Apps/JSmin/foldcode.min.js',
    '[SYSTEM]/Apps/JSmin/foldgutter.min.css',
    '[SYSTEM]/Apps/JSmin/foldgutter.min.js',
    '[SYSTEM]/Apps/JSmin/go.min.js',
    '[SYSTEM]/Apps/JSmin/html-hint.min.js',
    '[SYSTEM]/Apps/JSmin/htmlmixed.min.js',
    '[SYSTEM]/Apps/JSmin/indent-fold.min.js',
    '[SYSTEM]/Apps/JSmin/javascript-hint.min.js',
    '[SYSTEM]/Apps/JSmin/javascript.min.js',
    '[SYSTEM]/Apps/JSmin/jsmediatags.min.js',
    '[SYSTEM]/Apps/JSmin/jszip.js',
    '[SYSTEM]/Apps/JSmin/lua.min.js',
    '[SYSTEM]/Apps/JSmin/markdown.min.js',
    '[SYSTEM]/Apps/JSmin/matchbrackets.min.js',
    '[SYSTEM]/Apps/JSmin/matchtags.min.js',
    '[SYSTEM]/Apps/JSmin/material-darker.min.css',
    '[SYSTEM]/Apps/JSmin/nano_py.js',
    '[SYSTEM]/Apps/JSmin/pascal.min.js',
    '[SYSTEM]/Apps/JSmin/perl.min.js',
    '[SYSTEM]/Apps/JSmin/php.min.js',
    '[SYSTEM]/Apps/JSmin/powershell.min.js',
    '[SYSTEM]/Apps/JSmin/python.min.js',
    '[SYSTEM]/Apps/JSmin/qrcode.min.js',
    '[SYSTEM]/Apps/JSmin/ruby.min.js',
    '[SYSTEM]/Apps/JSmin/rust.min.js',
    '[SYSTEM]/Apps/JSmin/search.min.js',
    '[SYSTEM]/Apps/JSmin/searchcursor.min.js',
    '[SYSTEM]/Apps/JSmin/shell.min.js',
    '[SYSTEM]/Apps/JSmin/show-hint.min.css',
    '[SYSTEM]/Apps/JSmin/show-hint.min.js',
    '[SYSTEM]/Apps/JSmin/simplescrollbars.min.css',
    '[SYSTEM]/Apps/JSmin/simplescrollbars.min.js',
    '[SYSTEM]/Apps/JSmin/sql.min.js',
    '[SYSTEM]/Apps/JSmin/sublime.min.js',
    '[SYSTEM]/Apps/JSmin/swift.min.js',
    '[SYSTEM]/Apps/JSmin/textile.min.js',
    '[SYSTEM]/Apps/JSmin/toml.min.js',
    '[SYSTEM]/Apps/JSmin/trailingspace.min.js',
    '[SYSTEM]/Apps/JSmin/vb.min.js',
    '[SYSTEM]/Apps/JSmin/vue.min.js',
    '[SYSTEM]/Apps/JSmin/xml-fold.min.js',
    '[SYSTEM]/Apps/JSmin/xml.min.js',
    '[SYSTEM]/Apps/JSmin/yaml.min.js',
    '[SYSTEM]/css/.nomedia',
    '[SYSTEM]/css/desktop.ini',
    '[SYSTEM]/css/style.css',
    '[SYSTEM]/Icons/.nomedia',
    '[SYSTEM]/Icons/4.jpg',
    '[SYSTEM]/Icons/7Zip.png',
    '[SYSTEM]/Icons/Browser.png',
    '[SYSTEM]/Icons/BV.png',
    '[SYSTEM]/Icons/calc4.jpg',
    '[SYSTEM]/Icons/camera.png',
    '[SYSTEM]/Icons/Converter.png',
    '[SYSTEM]/Icons/desktop.ini',
    '[SYSTEM]/Icons/ex2.jfif',
    '[SYSTEM]/Icons/ex3.jfif',
    '[SYSTEM]/Icons/gallary.png',
    '[SYSTEM]/Icons/GIMP.jpg',
    '[SYSTEM]/Icons/HENaut.png',
    '[SYSTEM]/Icons/note.png',
    '[SYSTEM]/Icons/Notes.png',
    '[SYSTEM]/Icons/pdf.png',
    '[SYSTEM]/Icons/pr.png',
    '[SYSTEM]/Icons/QEdit.webp',
    '[SYSTEM]/Icons/QRcode.png',
    '[SYSTEM]/Icons/reset.png',
    '[SYSTEM]/Icons/SAP.png',
    '[SYSTEM]/Icons/SG.png',
    '[SYSTEM]/Icons/SH8.png',
    '[SYSTEM]/Icons/tran.png',
    '[SYSTEM]/Icons/tran.webp',
    '[SYSTEM]/Icons/WORD.png',
    '[SYSTEM]/Icons/ya.png',
    '[SYSTEM]/js/.nomedia',
    '[SYSTEM]/js/APPdata.js',
    '[SYSTEM]/js/AppInstll.js',
    '[SYSTEM]/js/CONSTdata.js',
    '[SYSTEM]/js/CoreOS.js',
    '[SYSTEM]/js/DESfolders.js',
    '[SYSTEM]/js/desktop.ini',
    '[SYSTEM]/js/HELLO.js',
    '[SYSTEM]/js/Loocscreen.js',
    '[SYSTEM]/js/NETdrive.js',
    '[SYSTEM]/js/SHOWapps.js',
    '[SYSTEM]/js/WeatherWI.js',
    '[SYSTEM]/SHA-256/.nomedia',
    '[SYSTEM]/SHA-256/desktop.ini',
    '[SYSTEM]/SHA-256/SHA-256_LIST.txt',
    '[SYSTEM]/Walpaper/.nomedia',
    '[SYSTEM]/Walpaper/1.jpg',
    '[SYSTEM]/Walpaper/2.jpg',
    '[SYSTEM]/Walpaper/desktop.ini',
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
        return caches.match('index.html').then(function(r){
          return r || caches.match('./');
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
