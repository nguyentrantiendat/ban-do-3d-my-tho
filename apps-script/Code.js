/**
 * Đồng bộ địa điểm giữa Google Sheet và bản đồ 3D Mỹ Tho (Cloudflare).
 * SYNC_KEY (trùng với Worker) và MAP_URL (địa chỉ trang) nằm trong Secret.js, hoặc đặt ở Thuộc tính tập lệnh để ghi đè.
 * Đừng chia sẻ quyền chỉnh sửa bảng tính cho người lạ: người đó đọc được khóa này.
 */
const SHEET = 'Địa điểm';
const COLS = [
  ['id', 'Mã (không sửa)'], ['name', 'Tên địa điểm'], ['cat', 'Loại'], ['note', 'Ghi chú'], ['addr', 'Địa chỉ'],
  ['phone', 'Điện thoại'], ['web', 'Trang web'], ['lat', 'Vĩ độ'], ['lng', 'Kinh độ'], ['hidden', 'Ẩn (1 = ẩn)'],
  ['deleted', 'Đã xóa (1 = xóa)'], ['base_id', 'Mã gốc (không sửa)'], ['updated_at', 'Cập nhật lúc'], ['updated_by', 'Người sửa'],
];
const CATS = {
  food: 'Ăn uống', cafe: 'Cà phê', shop: 'Mua sắm', stay: 'Lưu trú', sight: 'Tham quan', worship: 'Tôn giáo', health: 'Y tế', edu: 'Giáo dục',
  gov: 'Hành chính', bank: 'Ngân hàng', transport: 'Giao thông', fun: 'Giải trí', nature: 'Công viên', beauty: 'Làm đẹp', service: 'Dịch vụ',
};
const prop = (k) => PropertiesService.getScriptProperties().getProperty(k) || (typeof CONFIG === 'undefined' ? null : CONFIG[k]);
const reply = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

/** Worker gọi vào đây mỗi khi quản trị viên thêm, sửa hoặc xóa địa điểm. */
function doPost(e) {
  let data;
  try { data = JSON.parse(e.postData.contents); } catch (_) { return reply({ ok: false, error: 'JSON không hợp lệ' }); }
  const key = prop('SYNC_KEY');
  if (!key || data.key !== key) return reply({ ok: false, error: 'Sai khóa đồng bộ' });
  if (data.action === 'mail') {
    try { sendCode_(data.to, data.code); return reply({ ok: true }); } catch (err) { return reply({ ok: false, error: String(err) }); }
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return reply({ ok: false, error: 'Bảng tính đang bận' });
  try { writeRows_(data.rows || []); return reply({ ok: true, count: data.rows.length }); }
  catch (err) { return reply({ ok: false, error: String(err) }); }
  finally { lock.releaseLock(); }
}

function sendCode_(to, code) {
  if (!/^\d{6}$/.test(code)) throw new Error('Mã không hợp lệ');
  MailApp.sendEmail({
    to, name: 'Bản đồ 3D Mỹ Tho', subject: code + ' là mã đăng nhập Bản đồ 3D Mỹ Tho',
    body: 'Mã đăng nhập quản trị của bạn: ' + code + '\n\nMã có hiệu lực trong 10 phút. Nếu bạn không yêu cầu mã này, hãy bỏ qua email.',
  });
}
/** Chạy hàm này một lần trong trình soạn thảo để cấp quyền gửi email và ghi bảng tính. */
function capQuyen() { sheet_(); Logger.log('Đã cấp quyền. Số email còn gửi được hôm nay: ' + MailApp.getRemainingDailyQuota()); }

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (sh) return sh;
  sh = ss.insertSheet(SHEET, 0);
  sh.getRange(1, 1, 1, COLS.length).setValues([COLS.map((c) => c[1])]).setFontWeight('bold').setBackground('#12463d').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  const col = (k) => COLS.findIndex((c) => c[0] === k) + 1, n = sh.getMaxRows() - 1;
  for (const k of ['id', 'name', 'note', 'addr', 'phone', 'web', 'base_id']) sh.getRange(2, col(k), n, 1).setNumberFormat('@');
  sh.getRange(2, col('updated_at'), n, 1).setNumberFormat('dd/mm/yyyy hh:mm');
  sh.getRange(2, col('cat'), n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Object.values(CATS), true).build());
  sh.setColumnWidth(col('name'), 220).setColumnWidth(col('note'), 320).setColumnWidth(col('addr'), 220);
  return sh;
}
// Chặn chữ bắt đầu bằng =, +, -, @ biến thành công thức
const safe_ = (v) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v);
const toCells_ = (r) => COLS.map(([k]) => k === 'cat' ? CATS[r.cat] || r.cat : k === 'updated_at' ? new Date(r.updated_at) : safe_(r[k] == null ? '' : r[k]));

function writeRows_(rows) {
  const sh = sheet_(), last = sh.getLastRow();
  const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getDisplayValues().map((r) => r[0]) : [];
  const fresh = [];
  for (const r of rows) {
    const i = ids.indexOf(r.id);
    if (i >= 0) sh.getRange(i + 2, 1, 1, COLS.length).setValues([toCells_(r)]);
    else fresh.push(toCells_(r));
  }
  if (fresh.length) sh.getRange(last + 1, 1, fresh.length, COLS.length).setValues(fresh);
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Bản đồ 3D')
    .addItem('Đẩy bảng tính lên bản đồ', 'pushToMap')
    .addItem('Tải dữ liệu từ bản đồ về', 'pullFromMap').addToUi();
}
function call_(method, payload) {
  const url = prop('MAP_URL'), key = prop('SYNC_KEY');
  if (!url || !key) throw new Error('Chưa đặt MAP_URL và SYNC_KEY trong Thuộc tính tập lệnh.');
  const res = UrlFetchApp.fetch(url.replace(/\/$/, '') + '/api/sync', { method, muteHttpExceptions: true, contentType: 'application/json', headers: { Authorization: 'Bearer ' + key }, ...(payload ? { payload: JSON.stringify(payload) } : {}) });
  let out; try { out = JSON.parse(res.getContentText()); } catch (_) { out = {}; }
  if (res.getResponseCode() !== 200) throw new Error(out.error || 'Bản đồ trả về lỗi ' + res.getResponseCode());
  return out;
}
/** Sửa hoặc thêm dòng trong bảng tính xong thì chạy lệnh này để bản đồ nhận dữ liệu mới. */
function pushToMap() {
  const sh = sheet_(), last = sh.getLastRow(), ui = SpreadsheetApp.getUi();
  if (last < 2) return ui.alert('Bảng tính chưa có địa điểm nào.');
  const vals = sh.getRange(2, 1, last - 1, COLS.length).getValues(), byName = Object.fromEntries(Object.entries(CATS).map(([k, v]) => [v, k]));
  const at = [], rows = [];
  vals.forEach((v, i) => {
    const r = Object.fromEntries(COLS.map(([k], j) => [k, v[j]]));
    if (!String(r.name).trim()) return;
    if (!r.id) { r.id = Utilities.getUuid(); sh.getRange(i + 2, 1).setValue(r.id); }
    r.cat = byName[r.cat] || r.cat || 'service'; delete r.updated_at; delete r.updated_by; rows.push(r); at.push(i + 2);
  });
  try {
    for (let i = 0; i < rows.length; i += 400) {
      const out = call_('post', { rows: rows.slice(i, i + 400) });
      at.slice(i, i + 400).forEach((n) => sh.getRange(n, COLS.length - 1).setValue(new Date(out.updated_at)));
    }
    ui.alert('Đã đẩy ' + rows.length + ' địa điểm lên bản đồ.');
  } catch (err) { ui.alert('Chưa đẩy được: ' + err.message); }
}
function pullFromMap() {
  try { const { rows } = call_('get'); writeRows_(rows); SpreadsheetApp.getUi().alert('Đã tải ' + rows.length + ' địa điểm về bảng tính.'); }
  catch (err) { SpreadsheetApp.getUi().alert('Chưa tải được: ' + err.message); }
}
