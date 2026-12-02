/** Backend Jejak Alumni. Kontak dan lembar kerja tidak pernah dibagikan publik. */
var ALUMNI_HEADERS = ['ID', 'Dikirim pada', 'Nama', 'Jenjang', 'Tahun lulus', 'Kota', 'Kegiatan', 'Instansi', 'Cerita', 'WhatsApp', 'Email', 'Izin publikasi', 'Status', 'Versi persetujuan'];

function setupDatabase() {
  var props = PropertiesService.getScriptProperties();
  var spreadsheetId = props.getProperty('ALUMNI_SHEET_ID');
  var book = spreadsheetId ? SpreadsheetApp.openById(spreadsheetId) : SpreadsheetApp.create('Jejak Alumni — Madrasah Khairul Falah');
  props.setProperty('ALUMNI_SHEET_ID', book.getId());
  book.setSpreadsheetTimeZone('Asia/Jakarta');
  var sheet = book.getSheetByName('Alumni');
  if (!sheet) sheet = book.insertSheet('Alumni');
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, ALUMNI_HEADERS.length).setValues([ALUMNI_HEADERS]).setBackground('#075345').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, ALUMNI_HEADERS.length, 160);
    sheet.setColumnWidth(3, 220);
    sheet.setColumnWidth(9, 340);
    sheet.getRange('L1').setNote('TRUE hanya jika alumni mengizinkan profilnya tampil di website. Kontak selalu privat.');
    sheet.getRange('M1').setNote('published = tampil jika izin publikasi TRUE; private = privat; hidden = disembunyikan admin.');
  }
  Logger.log('Database alumni siap: ' + book.getUrl());
  return book.getUrl();
}

function doGet() {
  return alumniJson_({ ok: true, service: 'Jejak Alumni Khairul Falah' });
}

function doPost(e) {
  try {
    var contents = e && e.postData && e.postData.contents;
    if (!contents || contents.length > 12000) return alumniJson_({ ok: false, status: 400 });
    var request = JSON.parse(contents);
    var props = PropertiesService.getScriptProperties();
    var secret = props.getProperty('ALUMNI_API_SECRET');
    if (!secret || !request.token || request.token !== secret) return alumniJson_({ ok: false, status: 403 });
    var sheetId = props.getProperty('ALUMNI_SHEET_ID');
    if (!sheetId) return alumniJson_({ ok: false, status: 503 });
    var sheet = SpreadsheetApp.openById(sheetId).getSheetByName('Alumni');
    if (request.action === 'list') return alumniJson_(alumniList_(sheet, request.query || {}));
    if (request.action === 'register') return alumniJson_(alumniRegister_(sheet, request.data, request.clientKey));
    return alumniJson_({ ok: false, status: 400 });
  } catch (error) {
    // Jangan mencatat payload, nomor kontak, atau token ke execution log.
    return alumniJson_({ ok: false, status: 503 });
  }
}

function alumniJson_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function alumniText_(value, max) {
  return typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
}

function alumniCell_(value) {
  var text = String(value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function alumniRegister_(sheet, data, clientKey) {
  if (!data || !/^[a-f0-9-]{36}$/i.test(data.submissionId || '') || data.dataConsent !== true || typeof data.publishConsent !== 'boolean') return { ok: false, status: 400 };
  var name = alumniText_(data.name, 100);
  var year = Number(data.graduationYear);
  var currentYear = Number(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy'));
  if (name.length < 3 || ['MI', 'MTs'].indexOf(data.level) < 0 || !Number.isInteger(year) || year < 1950 || year > currentYear) return { ok: false, status: 400 };
  if (!/^[a-f0-9]{64}$/.test(clientKey || '')) return { ok: false, status: 400 };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, status: 503 };
  try {
    var rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, ALUMNI_HEADERS.length).getValues() : [];
    var existing = rows.find(function (row) { return row[0] === data.submissionId; });
    if (existing) return { ok: true, id: existing[0], published: existing[11] === true && existing[12] === 'published' };
    var cache = CacheService.getScriptCache();
    var rateKey = 'alumni-rate-' + clientKey;
    var count = Number(cache.get(rateKey) || 0);
    if (count >= 5) return { ok: false, status: 429 };
    var status = data.publishConsent ? 'published' : 'private';
    var row = [data.submissionId, new Date().toISOString(), name, data.level, year, alumniText_(data.city, 100), alumniText_(data.activity, 100), alumniText_(data.institution, 120), alumniText_(data.story, 600), alumniText_(data.whatsapp, 24), alumniText_(data.email, 254), data.publishConsent, status, '2026-12-03'];
    row = row.map(function (value) { return typeof value === 'string' ? alumniCell_(value) : value; });
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
    cache.put(rateKey, String(count + 1), 900);
    return { ok: true, id: data.submissionId, published: data.publishConsent };
  } finally {
    lock.releaseLock();
  }
}

function alumniList_(sheet, query) {
  var rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, ALUMNI_HEADERS.length).getValues() : [];
  // Daftar kolom publik ditulis eksplisit; WhatsApp/email tidak pernah masuk respons.
  var publicProfiles = rows.filter(function (row) { return row[11] === true && row[12] === 'published'; }).map(function (row) {
    return { id: String(row[0]), name: String(row[2]), level: String(row[3]), graduationYear: Number(row[4]), city: String(row[5]), activity: String(row[6]), institution: String(row[7]), story: String(row[8]) };
  });
  var years = publicProfiles.map(function (person) { return person.graduationYear; }).filter(function (year, index, all) { return all.indexOf(year) === index; }).sort(function (a, b) { return b - a; });
  var search = alumniText_(query.search, 100).toLocaleLowerCase();
  var filtered = publicProfiles.filter(function (person) {
    return (!search || person.name.toLocaleLowerCase().indexOf(search) >= 0) && (!query.level || person.level === query.level) && (!query.year || person.graduationYear === Number(query.year));
  }).reverse();
  var pages = Math.max(1, Math.ceil(filtered.length / 12));
  var page = Math.min(pages, Math.max(1, Math.floor(Number(query.page) || 1)));
  return { ok: true, items: filtered.slice((page - 1) * 12, page * 12), total: filtered.length, totalPublic: publicProfiles.length, page: page, pages: pages, years: years };
}
