

setTimeout(function(){  
(function greetingOnLogin(){

  function getGreeting(h){
    if (h >= 5  && h < 12) return '• Доброе утро, Администратор 😉';
    if (h >= 12 && h < 18) return '• Добрый день, Администратор 🙂';
    if (h >= 18 && h < 23) return '• Добрый вечер, Администратор 🙃';
    return '• Доброй ночи, Администратор 😪';   
  }

  function tryNotify(attempt){
    if (window.HENCORE && typeof window.HENCORE.notify === 'function'){
      const hour = new Date().getHours();
      window.HENCORE.notify('🍑 Система', getGreeting(hour));
    } else if (attempt < 5000){

      setTimeout(function(){ tryNotify(attempt + 1); }, 100);
    }
  }

  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){ tryNotify(1); });
  } else {
    tryNotify(0);
  }
})();}, 830);
console.log('🍑 Приветствие веб-топа загруженно в систему')