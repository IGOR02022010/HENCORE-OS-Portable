// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
setTimeout(function(){  
(function greetingOnLogin(){
  function getGreeting(h){
    if (h >= 5  && h < 12) return 'Доброе утро, Админ(ша) 😉, и я кстати рад тебя снова видеть) 💛';
    if (h >= 12 && h < 18) return 'Добрый день, Админ(ша) 🙂, и я кстати рад тебя снова видеть) 🧡';
    if (h >= 18 && h < 23) return 'Добрый вечер, Админ(ша) 🙃, и я кстати рад тебя снова видеть) 💜';
    return 'Доброй ночи, Админ(ша) 😪, и я кстати рад тебя снова видеть... И спать давай иди, а то на утро в хлам будешь как обычно) 🖤';   
  }
  function tryNotify(attempt){
    if (window.HENCORE && typeof window.HENCORE.notify === 'function'){
      const hour = new Date().getHours();
      window.HENCORE.notify('🍑 Система', getGreeting(hour));
    } else if (attempt < 5000){
      setTimeout(function(){ tryNotify(attempt + 1); }, 100);
    }
  }
// 0JTQsNC90L3Ri9C5INC60L7QvNC80LXQvdGC0LDRgNC40Lkg0LLRgdGC0YDQvtC10L0g0LIg0LrQvtC0INCy0LXQsS3RgtC+0L/QsCBIRU5DT1JFIE9TIFBvcnRhYmxlCiAxKSDQn9GA0L7QtdC60YI6IEhFTkNPUkUgT1MgUG9ydGFibGUKIDIpINCg0LXQv9C+0LfQuNGC0L7RgNC40Lk6IGh0dHBzOi8vZ2l0aHViLmNvbS9JR09SMDIwMjIwMTAvSEVOQ09SRS1PUy1Qb3J0YWJsZQogMykg0JDQstGC0L7RgDogSUdPUjAyMDIyMDEw
  if (document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){ tryNotify(1); });
  } else {
    tryNotify(0);
  }
})();}, 1767);
console.log('✔ Приветствие веб-топа загруженно в систему')