var TELEGRAM_TOKEN = 'ВСТАВЬТЕ_ТОКЕН_БОТА_СЮДА';

var REVIEWS_SHEET = 'Отзывы';
var BOOKINGS_SHEET = 'Заявки';
var MAX_REVIEWS_ON_SITE = 30;
var MAX_REQUESTS_PER_MINUTE = 20;

function setup() {
  reviewsSheet_();
  bookingsSheet_();

  var response = UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/getUpdates', { muteHttpExceptions: true });
  var data = JSON.parse(response.getContentText());
  if (!data.ok) {
    throw new Error('Telegram не принял токен. Проверьте, что вставили его целиком в первую строку скрипта.');
  }

  var chatId = null;
  for (var i = data.result.length - 1; i >= 0; i--) {
    var message = data.result[i].message;
    if (message && message.chat && message.chat.type === 'private') {
      chatId = message.chat.id;
      break;
    }
  }
  if (!chatId) {
    throw new Error('Бот не видит ваших сообщений. Откройте бота в Telegram, нажмите Start, напишите ему любое слово и запустите setup ещё раз.');
  }

  PropertiesService.getScriptProperties().setProperty('CHAT_ID', String(chatId));
  notify_('✅ Сайт MKL Detailing подключён. Сюда будут приходить заявки и новые отзывы.');
}

function doGet() {
  var sheet = reviewsSheet_();
  var rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues() : [];
  var reviews = [];
  for (var i = rows.length - 1; i >= 0 && reviews.length < MAX_REVIEWS_ON_SITE; i--) {
    var row = rows[i];
    if (row[4] !== true) continue;
    reviews.push({
      date: row[0] instanceof Date ? row[0].toISOString() : '',
      name: String(row[1]),
      rating: Number(row[2]) || 5,
      text: String(row[3])
    });
  }
  return json_({ ok: true, reviews: reviews });
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (tooManyRequests_()) return json_({ ok: false, error: 'busy' });

    var name = clean_(data.name, 60);
    var lang = data.lang === 'ro' ? 'RO' : 'RU';
    if (name.length < 2) return json_({ ok: false, error: 'name' });

    if (data.type === 'booking') {
      var phone = String(data.phone || '').replace(/[^\d+\s().-]/g, '').slice(0, 20);
      if (phone.replace(/\D/g, '').length < 6) return json_({ ok: false, error: 'phone' });
      appendRow_(bookingsSheet_(), [new Date(), name, phone, lang], [2, 3, 4], 0);
      notify_('🚗 Новая заявка с сайта\n\nИмя: ' + name + '\nТелефон: ' + phone + '\nЯзык: ' + lang);
      return json_({ ok: true });
    }

    if (data.type === 'review') {
      var text = clean_(data.text, 1000);
      var rating = Math.max(1, Math.min(5, Math.round(Number(data.rating)) || 5));
      if (text.length < 10) return json_({ ok: false, error: 'text' });
      appendRow_(reviewsSheet_(), [new Date(), name, rating, text, false], [2, 4], 5);
      notify_('⭐ Новый отзыв (' + rating + ' из 5) ждёт одобрения\n\n' + name + ':\n' + text +
        '\n\nЧтобы показать его на сайте, поставьте галочку в таблице, лист «' + REVIEWS_SHEET + '».');
      return json_({ ok: true });
    }

    return json_({ ok: false, error: 'type' });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

function appendRow_(sheet, values, textColumns, checkboxColumn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var row = sheet.getLastRow() + 1;
    for (var i = 0; i < textColumns.length; i++) sheet.getRange(row, textColumns[i]).setNumberFormat('@');
    if (checkboxColumn) sheet.getRange(row, checkboxColumn).insertCheckboxes();
    sheet.getRange(row, 1, 1, values.length).setValues([values]);
  } finally {
    lock.releaseLock();
  }
}

function reviewsSheet_() {
  return sheet_(REVIEWS_SHEET, ['Дата', 'Имя', 'Оценка', 'Отзыв', 'Показывать на сайте'], [140, 160, 80, 520, 170]);
}

function bookingsSheet_() {
  return sheet_(BOOKINGS_SHEET, ['Дата', 'Имя', 'Телефон', 'Язык'], [140, 200, 180, 80]);
}

function sheet_(name, headers, widths) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(name);
  if (sheet) return sheet;
  sheet = book.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.getRange('A:A').setNumberFormat('dd.MM.yyyy HH:mm');
  for (var i = 0; i < widths.length; i++) sheet.setColumnWidth(i + 1, widths[i]);
  return sheet;
}

function clean_(value, maxLength) {
  return String(value || '')
    .replace(/[\u0000-\u0008\u000B-\u001F]/g, '')
    .trim()
    .replace(/^[=+\-@\s]+/, '')
    .slice(0, maxLength);
}

function tooManyRequests_() {
  var cache = CacheService.getScriptCache();
  var key = 'requests-' + Math.floor(Date.now() / 60000);
  var count = Number(cache.get(key)) || 0;
  cache.put(key, String(count + 1), 120);
  return count >= MAX_REQUESTS_PER_MINUTE;
}

function notify_(text) {
  var chatId = PropertiesService.getScriptProperties().getProperty('CHAT_ID');
  if (!chatId) return;
  UrlFetchApp.fetch('https://api.telegram.org/bot' + TELEGRAM_TOKEN + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: text }),
    muteHttpExceptions: true
  });
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
