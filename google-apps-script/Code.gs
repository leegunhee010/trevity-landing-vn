/* =====================================================================
   TREVITY Cẩm nang K-Marketing (VN) — lưu Google Sheet + báo chủ + tự gửi PDF tiếng Việt
   ─────────────────────────────────────────────────────────────────────
   [Cách deploy]  ── PDF đã nằm trong thư mục landing-vn (trevity-kmkt-guide-vn.pdf)
   1) git push trevity-landing-vn  → PDF lên GitHub Pages
        (kiểm tra: mở EBOOK_URL trên trình duyệt thấy PDF là OK)
   2) https://script.google.com → Dự án mới → dán code này → Lưu
   3) Chạy setup → cấp quyền (email · gọi ngoài)
        (log hiện "Ma phan hoi URL: 200 (OK)" là xong)
   4) Chạy testSendToSelf → kiểm tra email nhận được cẩm nang
   5) [Triển khai] → Ứng dụng web / Thực thi: Tôi / Ai có quyền: BẤT KỲ AI
      → copy URL /exec, dán vào SHEET_ENDPOINT của index.html
   ★ Dự án / Sheet ĐỘC LẬP, gửi PDF tiếng Việt (chủ đề K-Marketing khách Hàn)
   ===================================================================== */

var SHEET_NAME    = 'DangKy';
var NOTIFY_EMAIL  = 'meeneex2@gmail.com';
var SENDER_NAME   = 'TREVITY';

var REPLY_TO   = 'notice@trevity.com';
var FROM_ALIAS = '';

var LANDING_URL   = 'https://leegunhee010.github.io/trevity-landing-vn/';

var EBOOK_URL     = 'https://leegunhee010.github.io/trevity-landing-vn/trevity-kmkt-guide-vn.pdf';
var EBOOK_FILE_ID = '';
var EBOOK_FILENAME = 'Trevity_K-Marketing_Guide_VN.pdf';  // tên file tiếng Anh (ASCII) tránh lỗi hiển thị

var HEADERS = ['Thời gian','Họ tên','Cửa hàng','Ngành','Điện thoại','Email','Ghi chú','Đã gửi cẩm nang'];

function doPost(e){
  try{
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);

    var p   = (e && e.parameter) || {};
    var now = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd HH:mm:ss');

    var sent = sendEbook_(p);
    var sentMark = (sent === true) ? 'O' : ('X(' + sent + ')');

    var sh = getSheet_();
    sh.appendRow([
      now,
      p['hoten']   || '',
      p['cuahang'] || '',
      p['nganh']   || '',
      p['sdt']     || '',
      p['email']   || '',
      p['ghichu']  || '',
      sentMark
    ]);
    lock.releaseLock();

    notify_(p, now, sentMark);
    return json_({ result:'success', sent:sentMark });
  }catch(err){
    return json_({ result:'error', message:String(err) });
  }
}

function doGet(){
  return json_({ result:'ok', sheet: getSheet_().getParent().getUrl() });
}

function setup(){
  var url = getSheet_().getParent().getUrl();
  Logger.log('Sheet DB: ' + url);
  if(EBOOK_URL){
    var code = UrlFetchApp.fetch(EBOOK_URL, {muteHttpExceptions:true}).getResponseCode();
    Logger.log('Ma phan hoi URL: ' + code + (code===200 ? ' (OK)' : ' (PDF chua len, kiem tra URL)'));
  }
  return url;
}

function testSendToSelf(){
  var ok = sendEbook_({ 'hoten':'Test', 'email': NOTIFY_EMAIL });
  Logger.log('Ket qua gui thu: ' + ok);
}

/* ---- Gửi cẩm nang PDF (tiếng Việt) cho người đăng ký ---- */
function sendEbook_(p){
  try{
    var to = String(p['email'] || '').trim();
    if(!to || to.indexOf('@') < 0) return 'no-email';

    var blob;
    if(EBOOK_URL){
      blob = UrlFetchApp.fetch(EBOOK_URL).getBlob().setName(EBOOK_FILENAME);
    }else if(EBOOK_FILE_ID){
      blob = DriveApp.getFileById(EBOOK_FILE_ID).getBlob().setName(EBOOK_FILENAME);
    }else{
      return 'no-file-source';
    }
    var name = String(p['hoten'] || '').trim() || 'Quý chủ quán';

    var html =
      '<div style="font-family:\'Be Vietnam Pro\',Arial,sans-serif;max-width:560px;margin:0 auto;color:#2a1a22;line-height:1.75">' +
        '<div style="background:linear-gradient(135deg,#f7941e,#ec1c79);padding:26px 24px;border-radius:14px 14px 0 0;color:#fff">' +
          '<div style="font-size:12px;letter-spacing:3px;color:#ffe27a;font-weight:700">TREVITY · K-MARKETING</div>' +
          '<div style="font-size:21px;font-weight:800;margin-top:8px">Cẩm nang thu hút khách du lịch Hàn Quốc</div>' +
        '</div>' +
        '<div style="border:1px solid #f0dbe4;border-top:0;border-radius:0 0 14px 14px;padding:26px 24px">' +
          '<p>Xin chào ' + escapeHtml_(name) + ', đây là TREVITY.</p>' +
          '<p>Cảm ơn bạn đã đăng ký. Cẩm nang <b>«Bí quyết thu hút khách du lịch Hàn Quốc»</b> ' +
            'được gửi kèm dưới dạng <b>file PDF</b> trong email này.</p>' +
          '<p style="background:#fdeef5;border-left:4px solid #e6187c;padding:12px 16px;border-radius:6px;margin:18px 0">' +
            'Vì sao người Hàn tìm quán trên Naver, họ tin điều gì, và làm sao để quán bạn xuất hiện đúng nơi họ tìm kiếm ' +
            '— tất cả gói gọn trong một cuốn.</p>' +
          '<p>Đọc xong, nếu bạn muốn biết <b>“áp dụng cho quán mình thế nào?”</b>, ' +
            'chỉ cần trả lời email này. Chúng tôi sẽ <b>tư vấn chiến lược K-Marketing miễn phí</b>.</p>' +
          '<p style="margin-top:22px;color:#7a6a72;font-size:13px">TREVITY VIETNAM · Hồ Chí Minh · Daegu · Seoul<br>' +
            '<a href="' + LANDING_URL + '" style="color:#e6187c">' + LANDING_URL + '</a></p>' +
        '</div>' +
      '</div>';

    var plain =
      'Xin chào ' + name + ', day la TREVITY.\n\n' +
      'Cam on ban da dang ky. Cam nang «Bi quyet thu hut khach du lich Han Quoc» duoc gui kem dang PDF trong email nay.\n\n' +
      'Doc xong, neu muon biet cach ap dung cho quan minh, hay tra loi email nay — chung toi se tu van K-Marketing mien phi.\n\n' +
      'TREVITY · Ho Chi Minh · Daegu · Seoul\n' + LANDING_URL;

    var opts = {
      htmlBody: html,
      name: SENDER_NAME,
      replyTo: REPLY_TO || NOTIFY_EMAIL,
      attachments: [blob]
    };
    if(FROM_ALIAS) opts.from = FROM_ALIAS;
    GmailApp.sendEmail(to, '[TREVITY] Cam nang thu hut khach du lich Han Quoc', plain, opts);
    return true;
  }catch(err){
    return String(err);
  }
}

/* ---- nội bộ ---- */
function getSheet_(){
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss;
  if(id){
    ss = SpreadsheetApp.openById(id);
  }else{
    ss = SpreadsheetApp.create('TREVITY K-Marketing DangKy DB (VN)');
    props.setProperty('SHEET_ID', ss.getId());
  }
  var sh = ss.getSheetByName(SHEET_NAME);
  if(!sh){
    sh = ss.getSheets()[0];
    sh.setName(SHEET_NAME);
  }
  if(sh.getLastRow() === 0){
    sh.appendRow(HEADERS);
    sh.getRange(1,1,1,HEADERS.length).setFontWeight('bold').setBackground('#fdeef5');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1,150); sh.setColumnWidth(7,300);
  }
  return sh;
}

function notify_(p, now, sentMark){
  try{
    var body =
      'Co dang ky cam nang K-Marketing moi (VN).\n\n' +
      'Thoi gian : ' + now + '\n' +
      'Ho ten    : ' + (p['hoten']||'') + '\n' +
      'Cua hang  : ' + (p['cuahang']||'') + '\n' +
      'Nganh     : ' + (p['nganh']||'') + '\n' +
      'Dien thoai: ' + (p['sdt']||'') + '\n' +
      'Email     : ' + (p['email']||'') + '\n' +
      'Ghi chu   : ' + (p['ghichu']||'') + '\n\n' +
      'Tu dong gui cam nang : ' + sentMark + '\n';
    MailApp.sendEmail(NOTIFY_EMAIL, '[TREVITY-VN] Dang ky K-Marketing — ' + (p['cuahang']||''), body);
  }catch(err){ /* email loi khong anh huong luu sheet */ }
}

function escapeHtml_(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function json_(obj){
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
