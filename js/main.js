(function () {
  'use strict';

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  var STRINGS = {
    ru: { menuOpen: 'Открыть меню', menuClose: 'Закрыть меню', nav: 'Основная навигация',
          review: 'Отзыв клиента', openReview: 'Открыть фото отзыва', close: 'Закрыть',
          send: 'Отправить', sending: 'Отправляем…',
          badName: 'Введите имя.', badPhone: 'Проверьте номер телефона.',
          sendError: 'Не удалось отправить. Попробуйте ещё раз или напишите нам в Instagram.' },
    ro: { menuOpen: 'Deschide meniul', menuClose: 'Închide meniul', nav: 'Navigare principală',
          review: 'Recenzia clientului', openReview: 'Deschide fotografia recenziei', close: 'Închide',
          send: 'Trimite', sending: 'Se trimite…',
          badName: 'Introdu numele.', badPhone: 'Verifică numărul de telefon.',
          sendError: 'Nu s-a putut trimite. Încearcă din nou sau scrie-ne pe Instagram.' }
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
    document.querySelector('.booking__close').setAttribute('aria-label', t.close);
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

  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/iulialadaniuc213@gmail.com';
  var booking = document.getElementById('booking');
  var bookingForm = document.getElementById('booking-form');
  var bookingDone = booking.querySelector('.booking__done');
  var bookingStatus = booking.querySelector('.booking__status');
  var submitBtn = bookingForm.querySelector('[type="submit"]');
  var nameInput = bookingForm.elements.name;
  var phoneInput = bookingForm.elements.phone;

  function showStatus(text) {
    bookingStatus.textContent = text || '';
    bookingStatus.hidden = !text;
  }

  function openBooking() {
    setMenu(false);
    bookingForm.hidden = false;
    bookingDone.hidden = true;
    showStatus('');
    nameInput.classList.remove('is-invalid');
    phoneInput.classList.remove('is-invalid');
    booking.showModal();
    nameInput.focus();
  }

  if (typeof booking.showModal === 'function') {
    document.querySelectorAll('[data-book]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); openBooking(); });
    });
    if (location.hash === '#booking') openBooking();
  }

  booking.addEventListener('click', function (e) {
    if (e.target === booking || e.target.closest('.booking__close, [data-close]')) booking.close();
  });

  bookingForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = STRINGS[lang];
    var name = nameInput.value.trim();
    var phone = phoneInput.value.trim();
    var nameOk = name.length >= 2;
    var phoneOk = /^[+\d\s().-]+$/.test(phone) && phone.replace(/\D/g, '').length >= 6;
    nameInput.classList.toggle('is-invalid', !nameOk);
    phoneInput.classList.toggle('is-invalid', !phoneOk);
    if (!nameOk) { showStatus(t.badName); nameInput.focus(); return; }
    if (!phoneOk) { showStatus(t.badPhone); phoneInput.focus(); return; }
    if (bookingForm.elements._honey.value) { bookingForm.hidden = true; bookingDone.hidden = false; return; }

    showStatus('');
    submitBtn.disabled = true;
    submitBtn.textContent = t.sending;

    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        'Имя': name,
        'Телефон': phone,
        'Язык сайта': lang === 'ro' ? 'Română' : 'Русский',
        _subject: 'Новая заявка с сайта MKL Detailing — ' + name,
        _template: 'table',
        _captcha: 'false'
      })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || String(data.success) === 'false') throw new Error(data.message || 'send failed');
        });
      })
      .then(function () {
        bookingForm.reset();
        bookingForm.hidden = true;
        bookingDone.hidden = false;
      })
      .catch(function () { showStatus(STRINGS[lang].sendError); })
      .then(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = STRINGS[lang].send;
      });
  });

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
