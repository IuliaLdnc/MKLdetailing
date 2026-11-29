(function () {
  'use strict';

  // Год в подвале
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Мобильное меню
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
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
    img.alt = 'Отзыв клиента';
    img.loading = 'lazy';
    img.onload = function () {
      slot.textContent = '';
      slot.appendChild(img);
      slot.classList.add('is-filled');
      slot.setAttribute('aria-label', 'Открыть фото отзыва');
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
