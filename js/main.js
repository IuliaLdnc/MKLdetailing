(function () {
  'use strict';

  // Год в подвале
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // ===== Язык: русский текст в разметке, румынский в data-ro =====
  var STRINGS = {
    ru: { menuOpen: 'Открыть меню', menuClose: 'Закрыть меню', nav: 'Основная навигация',
          review: 'Отзыв клиента', openReview: 'Открыть фото отзыва', close: 'Закрыть' },
    ro: { menuOpen: 'Deschide meniul', menuClose: 'Închide meniul', nav: 'Navigare principală',
          review: 'Recenzia clientului', openReview: 'Deschide fotografia recenziei', close: 'Închide' }
  };
  var lang = 'ru';
  var translatable = Array.prototype.slice.call(document.querySelectorAll('[data-ro]'));
  translatable.forEach(function (el) {
    el._ru = el.tagName === 'META' ? el.content : el.textContent;
  });

  function detectLang() {
    try {
      var saved = localStorage.getItem('lang');
      if (saved === 'ru' || saved === 'ro') return saved;
    } catch (e) {}
    // Без сохранённого выбора: русский браузер — русский, иначе румынский
    var browser = (navigator.language || '').toLowerCase();
    return browser.indexOf('ru') === 0 ? 'ru' : 'ro';
  }

  function setLang(next, remember) {
    lang = next;
    translatable.forEach(function (el) {
      var value = next === 'ro' ? el.dataset.ro : el._ru;
      if (el.tagName === 'META') el.content = value; else el.textContent = value;
    });
    document.documentElement.lang = next;
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === next));
    });
    var t = STRINGS[next];
    document.getElementById('nav').setAttribute('aria-label', t.nav);
    document.querySelector('.lightbox__close').setAttribute('aria-label', t.close);
    document.querySelectorAll('.slot.is-filled').forEach(function (s) {
      s.setAttribute('aria-label', t.openReview);
      s.querySelector('img').alt = t.review;
    });
    var b = document.getElementById('burger');
    b.setAttribute('aria-label', b.getAttribute('aria-expanded') === 'true' ? t.menuClose : t.menuOpen);
    if (remember) { try { localStorage.setItem('lang', next); } catch (e) {} }
  }

  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang, true); });
  });
  setLang(detectLang(), false);

  // Мобильное меню
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? STRINGS[lang].menuClose : STRINGS[lang].menuOpen);
  }
  burger.addEventListener('click', function () {
    setMenu(!nav.classList.contains('is-open'));
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') setMenu(false);
  });

  // Фото отзывов: ячейка заполняется сама, если файл из data-src существует
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = lightbox.querySelector('img');

  document.querySelectorAll('.slot[data-src]').forEach(function (slot) {
    var img = new Image();
    img.alt = STRINGS[lang].review;
    img.loading = 'lazy';
    img.onload = function () {
      slot.textContent = '';
      slot.appendChild(img);
      slot.classList.add('is-filled');
      slot.setAttribute('aria-label', STRINGS[lang].openReview);
      slot.addEventListener('click', function () {
        lightboxImg.src = img.src;
        lightbox.hidden = false;
      });
    };
    img.src = slot.dataset.src;
  });

  function closeLightbox() { lightbox.hidden = true; lightboxImg.removeAttribute('src'); }
  lightbox.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeLightbox(); setMenu(false); }
  });

  // Плавное появление блоков
  var items = document.querySelectorAll('.section__head, .card, .about__text, .about__list li, .steps li, .slot, .contacts > *');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }
})();
