(function () {
  'use strict';

  var API_URL = '';
  var FALLBACK_URL = 'https://formsubmit.co/ajax/iulialadaniuc213@gmail.com';

  var STRINGS = {
    ru: { menuOpen: 'Открыть меню', menuClose: 'Закрыть меню', nav: 'Основная навигация', close: 'Закрыть',
          send: 'Отправить', sending: 'Отправляем…', locale: 'ru-RU',
          badName: 'Введите имя.', badPhone: 'Проверьте номер телефона.', badText: 'Напишите хотя бы пару слов.',
          sendError: 'Не удалось отправить. Попробуйте ещё раз или позвоните нам.' },
    ro: { menuOpen: 'Deschide meniul', menuClose: 'Închide meniul', nav: 'Navigare principală', close: 'Închide',
          send: 'Trimite', sending: 'Se trimite…', locale: 'ro-RO',
          badName: 'Introdu numele.', badPhone: 'Verifică numărul de telefon.', badText: 'Scrie măcar câteva cuvinte.',
          sendError: 'Nu s-a putut trimite. Încearcă din nou sau sună-ne.' }
  };

  var lang = 'ru';
  var quotesData = null;
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  var quotesBox = document.getElementById('quotes');
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = lightbox.querySelector('img');
  var translatable = Array.prototype.slice.call(document.querySelectorAll('[data-ro]'));

  translatable.forEach(function (el) {
    el._ru = el.tagName === 'META' ? el.content : el.textContent;
  });

  document.getElementById('year').textContent = new Date().getFullYear();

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
    var t = STRINGS[next];
    translatable.forEach(function (el) {
      var value = next === 'ro' ? el.dataset.ro : el._ru;
      if (el.tagName === 'META') el.content = value; else el.textContent = value;
    });
    document.documentElement.lang = next;
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === next));
    });
    nav.setAttribute('aria-label', t.nav);
    document.querySelectorAll('.lightbox__close, .modal__close').forEach(function (b) {
      b.setAttribute('aria-label', t.close);
    });
    burger.setAttribute('aria-label', burger.getAttribute('aria-expanded') === 'true' ? t.menuClose : t.menuOpen);
    renderQuotes();
    if (remember) { try { localStorage.setItem('lang', next); } catch (e) {} }
  }

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? STRINGS[lang].menuClose : STRINGS[lang].menuOpen);
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.removeAttribute('src');
  }

  function renderQuotes() {
    if (!quotesData) return;
    quotesBox.textContent = '';
    quotesData.forEach(function (r) {
      var rating = Math.max(1, Math.min(5, Number(r.rating) || 5));
      var card = document.createElement('blockquote');
      card.className = 'quote';

      var stars = document.createElement('div');
      stars.className = 'quote__stars';
      stars.setAttribute('aria-label', rating + ' / 5');
      stars.textContent = '★★★★★'.slice(0, rating);
      if (rating < 5) {
        var empty = document.createElement('span');
        empty.textContent = '★★★★★'.slice(rating);
        stars.appendChild(empty);
      }

      var text = document.createElement('p');
      text.textContent = String(r.text || '');

      var footer = document.createElement('footer');
      var name = document.createElement('cite');
      name.textContent = String(r.name || '');
      footer.appendChild(name);
      var date = new Date(r.date);
      if (!isNaN(date)) {
        var time = document.createElement('time');
        time.dateTime = date.toISOString();
        time.textContent = date.toLocaleDateString(STRINGS[lang].locale, { year: 'numeric', month: 'long', day: 'numeric' });
        footer.appendChild(time);
      }

      card.appendChild(stars);
      card.appendChild(text);
      card.appendChild(footer);
      quotesBox.appendChild(card);
    });
    quotesBox.hidden = quotesData.length === 0;
  }

  function send(payload) {
    if (API_URL) {
      return fetch(API_URL, { method: 'POST', body: JSON.stringify(payload) })
        .then(function (res) { return res.json(); })
        .then(function (data) { if (!data || !data.ok) throw new Error('rejected'); });
    }
    return fetch(FALLBACK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        'Имя': payload.name,
        'Телефон': payload.phone,
        'Язык сайта': payload.lang === 'ro' ? 'Română' : 'Русский',
        _subject: 'Новая заявка с сайта MKL Detailing — ' + payload.name,
        _template: 'table',
        _captcha: 'false'
      })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || String(data.success) === 'false') throw new Error('rejected');
      });
    });
  }

  function setupModal(dialog, validate) {
    var form = dialog.querySelector('form');
    var done = dialog.querySelector('.modal__done');
    var status = dialog.querySelector('.modal__status');
    var submit = form.querySelector('[type="submit"]');

    function showStatus(text) {
      status.textContent = text || '';
      status.hidden = !text;
    }

    function clearInvalid() {
      form.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });
    }

    function showDone() {
      form.reset();
      form.hidden = true;
      done.hidden = false;
    }

    dialog.addEventListener('click', function (e) {
      if (e.target === dialog || e.target.closest('.modal__close, [data-close]')) dialog.close();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearInvalid();
      var result = validate(form, STRINGS[lang]);
      if (result.error) {
        result.field.classList.add('is-invalid');
        showStatus(result.error);
        result.field.focus();
        return;
      }
      if (form.elements._honey.value) { showDone(); return; }

      showStatus('');
      submit.disabled = true;
      submit.textContent = STRINGS[lang].sending;

      send(result.payload)
        .then(showDone)
        .catch(function () { showStatus(STRINGS[lang].sendError); })
        .then(function () {
          submit.disabled = false;
          submit.textContent = STRINGS[lang].send;
        });
    });

    return function open() {
      setMenu(false);
      clearInvalid();
      showStatus('');
      form.hidden = false;
      done.hidden = true;
      dialog.showModal();
      form.elements.name.focus();
    };
  }

  function validateBooking(form, t) {
    var name = form.elements.name.value.trim();
    var phone = form.elements.phone.value.trim();
    if (name.length < 2) return { error: t.badName, field: form.elements.name };
    if (!/^[+\d\s().-]+$/.test(phone) || phone.replace(/\D/g, '').length < 6) {
      return { error: t.badPhone, field: form.elements.phone };
    }
    return { payload: { type: 'booking', name: name, phone: phone, lang: lang } };
  }

  function validateReview(form, t) {
    var name = form.elements.name.value.trim();
    var text = form.elements.text.value.trim();
    if (name.length < 2) return { error: t.badName, field: form.elements.name };
    if (text.length < 10) return { error: t.badText, field: form.elements.text };
    return { payload: { type: 'review', name: name, text: text, rating: Number(form.elements.rating.value) || 5, lang: lang } };
  }

  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.lang, true); });
  });
  setLang(detectLang(), false);

  burger.addEventListener('click', function () {
    setMenu(!nav.classList.contains('is-open'));
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') setMenu(false);
  });

  document.querySelectorAll('.zoom').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var img = btn.querySelector('img');
      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt;
      lightbox.hidden = false;
    });
  });
  lightbox.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeLightbox(); setMenu(false); }
  });

  var bookingDialog = document.getElementById('booking');
  var reviewDialog = document.getElementById('review');

  if (typeof bookingDialog.showModal === 'function') {
    var openBooking = setupModal(bookingDialog, validateBooking);
    document.querySelectorAll('[data-book]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); openBooking(); });
    });
    if (location.hash === '#booking') openBooking();

    if (API_URL) {
      var openReview = setupModal(reviewDialog, validateReview);
      document.querySelector('[data-review]').addEventListener('click', openReview);
      document.getElementById('review-cta').hidden = false;
      if (location.hash === '#review') openReview();
    }
  }

  if (API_URL) {
    fetch(API_URL)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        quotesData = Array.isArray(data.reviews) ? data.reviews : [];
        renderQuotes();
      })
      .catch(function () {});
  }

  var items = document.querySelectorAll('.section__head, .card, .about__text, .about__list li, .steps li, .ba figure, .shots .zoom, .contacts > *');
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
