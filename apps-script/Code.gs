// EDMIIT V25 | SINGLE-FILE GOOGLE APPS SCRIPT BACKEND
// API entry points, independent functions, unchanged data schema.
// Do not add duplicate legacy EDMIIT scripts to this project.

// ============================================================================
// 01 | SETTINGS
// ============================================================================
// EDMIIT V25 — configuration and immutable schema

const ADMIN = 'edmiit.ind@gmail.com';
const VERSION = 'EDMIIT V16 JSON OTP Sheets'; // Protocol retained for backwards compatibility.

const ACCOUNT_MODES = 18;
const PUBLIC_ENQUIRIES = 19;
const STUDENT_WORKSPACE = 20;
const PERFORMANCE_RELEASE = 32;
const AUTH_RELEASE = 25;
const MODULE_RELEASE = 32;
const LOOKUP_THRESHOLD = 250;
let requestTables_ = null;
let requestSheet_ = null;
let requestSheets_ = null;
let requestAlert_ = false;
let requestConfig_ = null;
const SCHEMA = {
Users: ["id","email","name","role","created_at"],
OTP: ["id","email","purpose","digest","expires","attempts","used","created_at"],
Sessions: ["id","uid","role","email","expires","created_at"],
Enquiries: ["id","name","email","country","level","status","created_at","mobile_number","request_id"],
Loans: ["id","uid","name","email","country","amount","admission","status","note","created_at","mobile_number","request_id"],
Intake: ["id","uid","first_name","middle_name","last_name","passport_number","date_of_birth","email","mobile_number","nationality","destination","study_level","last_qualification","last_qualification_stream","specialization","target_programme","target_intake","university_id","passport_status","target_university","onboarding_completed_at","consent_at","academic_records"],
Profiles: ["id","uid","qualification","subject","study_level","preferred_country","intake"],
Applications: ["id","uid","country","programme","status","created_at","updated_at","deadline","closed_at","source","follow_up_date","follow_up_note","history"],
Checklist: ["id","uid","key","status","note"],
Fees: ["id","uid","label","currency","amount_minor","status","scholarship_minor"],
FeeReceipts: ["id","uid","fee_id","reference","amount_minor","paid_at","created_at"],
Plans: ["id","uid","counsellor","next_step","deadline","assessment_status","assessment_data","assessment_updated_at","last_message_seen_id"],
Tasks: ["id","uid","title","detail","deadline","status"],
Documents: ["id","uid","kind","file_id","ext","size","uploaded_at","status","note","ocr"],
Drafts: ["id","uid","kind","data"],
Messages: ["id","uid","sender","body","created_at"],
Audit: ["id","actor","action","created_at"]
};
const DOCS = ['passport','ssc','inter','transcripts','cmm','provisional','degree','lor','sop','moi','english_test'];
const APPLICATION_STATES = ['Submitted','Under review','Counselling','Application submitted','Application on hold','Offers pending','Conditional offer','Unconditional offer','Fee paid','Visa lodged','Visa granted','Enrolled','Visa refused','Rejected','Closed'];
const TERMINAL_APPLICATION_STATES = ['Enrolled','Visa refused','Rejected','Closed'];
const CHECK = [['profile','Academic profile and preferences','Profile review and next-step advice'],
  ['shortlist','Programme and university preferences','University shortlist guidance'],
  ['documents','Academic documents checklist','Document completeness feedback'],
  ['sop','Statement of purpose preparation','SOP review feedback'],
  ['application','Application requirements','Application progress and feedback'],
  ['offer','University response / offer status','Offer guidance where applicable'],
  ['visa','Visa preparation checklist','Next-step guidance where applicable'],
  ['funding','Funding and scholarship readiness','Funding evidence and fee plan'],
  ['language','Language requirement','English examination or accepted waiver where applicable'],
  ['enrollment','Enrollment preparation','Institution-specific enrollment instructions'],
  ['loan_identity','Identity proof','Passport, Aadhaar or PAN as applicable to the lender; prepare privately'],
  ['loan_residence','Residence evidence','Utility bill or other lender-accepted address evidence'],
  ['loan_academics','Academic certificates','School, intermediate and degree marksheets / certificates'],
  ['loan_tests','Entrance and English tests','GRE, TOEFL, IELTS, Duolingo or PTE only where applicable'],
  ['loan_admission','Admission confirmation','Acceptance letter and I-20 or equivalent only when relevant'],
  ['loan_bank','Sponsor bank statements','Prepare around six months of statements if requested; share only with the lender through its secure channel'],
  ['loan_salaried','Salaried sponsor evidence','Recent salary slips and Form 16, as requested by the lender'],
  ['loan_business','Self-employed sponsor evidence','Applicable business registration, tax returns, computation and financial statements'],
  ['loan_agriculture','Agricultural sponsor evidence','Agricultural income certificate where applicable'],
  ['loan_form','Loan application form','Check details and lender-specific requirements before submission']
];
const props_ = () => PropertiesService.getScriptProperties();
function config_(key){
  return requestConfig_?requestConfig_[key]:props_().getProperty(key);
}
function site_(){
  const s = config_('V14_SITE') || 'https://www.edmiit.in/';
  if(!/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:\/[a-z0-9_-]+)*\/?$/i.test(s))throw Error('Invalid site configuration');
  return s.replace(/\/?$/,'/');
}

// ============================================================================
// 02 | CODE
// ============================================================================
// EDMIIT V25 — small HTTP entry module.
// Business operations live in their named .gs modules.

function doGet(e) {
  if (e && e.parameter && e.parameter.ping === '1') return json_(ping_());
  return json_(health_());
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents;
    if (typeof raw !== 'string' || raw.length > 7300000) throw Error('Invalid request body');

    const request = JSON.parse(raw);
    if (!request || request.protocol !== 16 || typeof request.path !== 'string' ||
        !['GET', 'POST'].includes(request.method) || typeof request.token !== 'string') {
      throw Error('Invalid API protocol');
    }

    if (request.method === 'GET' && request.path === '/api/ping') return json_({ok: true, data: ping_()});
    if (request.method === 'GET' && request.path === '/api/health') return json_({ok: true, data: health_()});
    return json_(rpc(request.path, request.method, request.data, request.token));
  } catch (_) {
    return json_({ok: false, error: 'Invalid API request'});
  }
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function rpc(path, method, data, token) {
  return executeRequest_(path, method, data, token);
}

// ============================================================================
// 03 | RUNTIME
// ============================================================================
// EDMIIT V25 — request lifecycle and lock boundaries.

function readConfig_() {
  const p = props_();
  if (typeof p.getProperties === 'function') return p.getProperties();
  const keys = ['V14_SHEET_ID', 'V14_SECRET', 'V14_DRIVE_ID', 'V14_SITE', 'V14_UPLOADS_ENABLED'];
  return Object.fromEntries(keys.map(key => [key, p.getProperty(key)]));
}

function validateRequest_(path, method, data, token) {
  if (!['GET', 'POST'].includes(method) || typeof path !== 'string' || path.length > 200 ||
      typeof token !== 'string' || !data || typeof data !== 'object' || Array.isArray(data) ||
      JSON.stringify(data).length > (path === '/api/intake/upload' ? 7100000 : 65000)) {
    throw Error('Invalid request');
  }
}

function executeRequest_(path, method, data, token) {
  const began = Date.now();
  let lock = null;
  let locked = false;
  let lockMs = 0;

  function commitAndUnlock() {
    if (!locked) return;
    try { SpreadsheetApp.flush(); }
    finally {
      lock.releaseLock();
      locked = false;
    }
  }

  try {
    validateRequest_(path, method, data, token);
    const resolved = resolveRoute_(path, method);
    const route = resolved.route;
    requestConfig_ = readConfig_();
    if (!config_('V14_SHEET_ID') || !config_('V14_SECRET') || !config_('V14_DRIVE_ID')) {
      throw Error('Backend setup required');
    }

    requestTables_ = Object.create(null);
    requestSheets_ = Object.create(null);
    requestSheet_ = null;
    requestAlert_ = false;

    // No LockService call at all for reads or account availability checks.
    if (route.write) {
      const lockStart = Date.now();
      lock = LockService.getScriptLock();
      const waitMs = route.special ? 2500 : 4000;
      if (typeof lock.tryLock === 'function') {
        locked = lock.tryLock(waitMs);
        if (!locked) authError_('BUSY', 'EDMIIT is busy. Please try again shortly.');
      } else {
        lock.waitLock(waitMs);
        locked = true;
      }
      lockMs = Date.now() - lockStart;
    }

    const result = executeRoute_(resolved, data, token);

    if (route.special === 'otp-start') {
      commitAndUnlock();
      const dispatchStart = Date.now();
      const response = otpDispatch_(result);
      response.timings = {
        reservationMs: dispatchStart - began,
        lockMs,
        mailMs: Date.now() - dispatchStart,
        serverMs: Date.now() - began
      };
      return {ok: true, data: response};
    }

    if (route.special === 'otp-verify') {
      commitAndUnlock();
      result.timings = {lockMs, serverMs: Date.now() - began};
    }

    if (requestAlert_) {
      commitAndUnlock();
      dispatchStaffAlert_();
    }

    // Flush before returning a success; failures surface as request errors.
    commitAndUnlock();
    return {ok: true, data: result};
  } catch (error) {
    return {ok: false, error: String(error.message || error).slice(0, 200), code: error.authCode || 'REQUEST_FAILED'};
  } finally {
    // Incorrect-code attempt writes must also be durably committed.
    try { if (locked) commitAndUnlock(); }
    finally {
      requestTables_ = null;
      requestSheets_ = null;
      requestSheet_ = null;
      requestAlert_ = false;
      requestConfig_ = null;
    }
  }
}

// ============================================================================
// 04 | ROUTER
// ============================================================================
// EDMIIT V25 — exact method + path registry, separate from application logic.
// Each route selects one explicit handler, role policy, onboarding policy,
// and lock policy. There is no dynamic function lookup from request data.

function routeRegistry_() {
  const publicRoute = (handler, write = false, special = '') => ({handler, role:'public', write, special});
  const protectedRoute = (handler, role, write = false, skipOnboarding = false, audit = false) =>
    ({handler, role, write, skipOnboarding, audit});

  return {
    'POST /api/account/check': publicRoute(c => accountCheck_(c.d)),
    'POST /api/otp/start': publicRoute(c => otpPrepare_(c.d), true, 'otp-start'),
    'POST /api/otp/verify': publicRoute(c => otpVerify_(c.d), true, 'otp-verify'),
    'POST /api/leads': publicRoute(c => publicEnquiry_(c.path, c.d, c.token), true),
    'POST /api/loans': publicRoute(c => publicEnquiry_(c.path, c.d, c.token), true),
    'POST /api/logout': protectedRoute(logout_, 'any', true, true),

    'GET /api/me': protectedRoute(currentUser_, 'both', false, true),
    'GET /api/workspace/bootstrap': protectedRoute(workspaceBootstrap_, 'both', false, true),
    'GET /api/student': protectedRoute(studentWorkspace_, 'student'),
    'POST /api/student/request': protectedRoute(submitApplication_, 'student', true),
    'POST /api/student/assessment': protectedRoute(submitAssessment_, 'student', true),
    'GET /api/student/notifications': protectedRoute(studentNotifications_, 'student'),
    'POST /api/student/messages/read': protectedRoute(markMessagesRead_, 'student', true),
    'POST /api/student/loan': protectedRoute(submitLoan_, 'student', true),
    'POST /api/student/checklist': protectedRoute(updateChecklist_, 'student', true),
    'POST /api/student/profile': protectedRoute(updateProfile_, 'student', true),
    'POST /api/student/task': protectedRoute(updateTask_, 'student', true),

    'GET /api/intake': protectedRoute(readIntake_, 'student', false, true),
    'POST /api/intake/save': protectedRoute(saveIntake_, 'student', true, true),
    'POST /api/intake/corrections': protectedRoute(correctIntake_, 'both', true),
    'POST /api/intake/ocr': protectedRoute(scanAcademicDocument_, 'student'),
    'POST /api/intake/upload': protectedRoute(uploadFile_, 'student', true),
    'POST /api/intake/delete': protectedRoute(deleteFile_, 'student', true),
    'POST /api/intake/draft': protectedRoute(saveDraft_, 'student', true),
    'POST /api/intake/message': protectedRoute(sendMessage_, 'both', true),
    // A staff download writes an audit record; keep the existing lock policy.
    'GET /api/intake/file': protectedRoute(downloadFile_, 'both', true),
    'GET /api/intake/admin': protectedRoute(adminIntake_, 'admin'),

    'GET /api/admin': protectedRoute(adminWorkspace_, 'admin'),
    'POST /api/admin/status': protectedRoute(adminEnquiryStatus_, 'admin', true, false, true),
    'POST /api/admin/application': protectedRoute(adminApplicationStatus_, 'admin', true, false, true),
    'POST /api/admin/application-create': protectedRoute(adminCreateApplication_, 'admin', true, false, true),
    'POST /api/admin/assessment': protectedRoute(adminAssessment_, 'admin', true, false, true),
    'POST /api/admin/fee-receipt': protectedRoute(adminFeeReceipt_, 'admin', true, false, true),
    'POST /api/admin/loan': protectedRoute(adminLoanStatus_, 'admin', true, false, true),
    'POST /api/admin/checklist': protectedRoute(adminChecklist_, 'admin', true, false, true),
    'POST /api/admin/plan': protectedRoute(adminPlan_, 'admin', true, false, true),
    'POST /api/admin/task': protectedRoute(adminTask_, 'admin', true, false, true),
    'POST /api/admin/task-status': protectedRoute(adminTaskStatus_, 'admin', true, false, true),
    'POST /api/admin/fee': protectedRoute(adminFee_, 'admin', true, false, true),
    'POST /api/admin/fee-status': protectedRoute(adminFeeStatus_, 'admin', true, false, true),
    'POST /api/intake/review': protectedRoute(reviewDocument_, 'admin', true, false, true)
  };
}

function resolveRoute_(path, method) {
  const [pathname, rawQuery = ''] = path.split('?');
  if (/^\/api\/(?:otp\/(?:start|verify)|account\/check)$/.test(pathname) && path.includes('?')) {
    authError_('INVALID_REQUEST', 'Invalid authentication route');
  }

  const registry = routeRegistry_();
  const key = method + ' ' + pathname;
  if (!Object.prototype.hasOwnProperty.call(registry, key)) throw Error('Access denied');

  const query = Object.create(null);
  rawQuery.split('&').filter(Boolean).forEach(part => {
    const [k, v = ''] = part.split('=');
    query[decodeURIComponent(k)] = decodeURIComponent(v);
  });

  return {path: pathname, route: registry[key], query};
}

function executeRoute_(resolved, d, token) {
  const {route, path, query} = resolved;
  const c = {d, token, path, query, f: (key, max = 150, required = true) => txt_(d[key] ?? '', max, required)};
  if (route.role === 'public') return route.handler(c);

  const u = identity_(token);
  const student = u.role === 'student';
  const admin = u.role === 'admin';
  if (route.role === 'student' && !student ||
      route.role === 'admin' && !admin ||
      route.role === 'both' && !student && !admin ||
      route.role === 'any' && !['student', 'admin', 'enquiry'].includes(u.role)) {
    throw Error('Access denied');
  }

  if (student && !route.skipOnboarding && !intakeRecord_(u.id).onboarding_completed_at) {
    throw Error('Complete student onboarding first');
  }

  Object.assign(c, {u, uid: u.id, student, admin});
  const result = route.handler(c);
  if (route.audit) audit_(u.email, path);
  return result;
}

function logout_(c) {
  const row = lookupRows_('Sessions', 'id', c.u.sid || c.u.id)[0];
  if (row) write_('Sessions', Object.assign(row, {expires: 0}));
  return {ok: true};
}

function universityNames_() {
  return DIRECTORY_.map(row => row.name);
}

function universityCountries_() {
  return DIRECTORY_.map(row => row.country);
}

// ============================================================================
// 05 | SECURITY
// ============================================================================
// EDMIIT V25 — input validation, identity and authorization primitives

function now_(){
  return new Date().toISOString();
}
function mac_(s){
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s,config_('V14_SECRET')));
}
function eq_(a,b){
  a = String(a);
  b = String(b);
  let n = a.length^b.length;
  for(let i = 0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i) || 0)^(b.charCodeAt(i) || 0);
  return n === 0;
}
function email_(s){
  s = String(s || '').trim().toLowerCase();
  if(s.length>150 || !/^\S+@[^\s@]+\.[^\s@]+$/.test(s) || s.split('@').length !== 2)throw Error('Enter a valid email');
  return s;
}
function txt_(v,max,required){
  if(typeof v !== 'string' || v.length>max || required && !v.trim())throw Error('Invalid or missing field');
  return v.trim();
}
function one_(v,a){
  if(!a.includes(v))throw Error('Invalid selection');
  return v;
}
function date_(v){
  if(v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(Date.parse(v)) || new Date(v).toISOString().slice(0,10) !== v))throw Error('Invalid date');
  return v;
}
function identity_(t){
  if(typeof t !== 'string' || t.length>200 || t.length<40)throw Error('Sign in required');
  const digest = mac_('session:'+t),s = lookupRows_('Sessions','id',digest).find(x => eq_(x.id,digest) && x.expires>Date.now());
  if(!s)throw Error('Session expired. Sign in again.');
  if(s.role === 'enquiry')return s;
  const u = lookupRows_('Users','id',s.uid).find(x => x.role === s.role && x.email === s.email);
  if(!u || u.role === 'admin' && u.email !== ADMIN)throw Error('Access denied');
  return Object.assign(clean_(u),{sid:s.id,login_at:s.created_at || ''});
}
function student_(id){
  if(!Number.isSafeInteger(id) || !lookupRows_('Users','id',id).some(x => x.role === 'student'))throw Error('Invalid student');
  return id;
}
function audit_(actor,action){
  add_('Audit',{actor:actor,action:action,created_at:now_()});
}
function authError_(code,message){
  const e = Error(message);
  e.authCode = code;
  throw e;
}
function authId_(id){
  return typeof id === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id);
}
function authPurpose_(d){
  const e = email_(d.email),p = one_(d.purpose,['student','student-login','student-register','admin','enquiry']);
  if(p === 'admin' && e !== ADMIN || p.startsWith('student') && e === ADMIN)authError_('ACCOUNT_MODE','Use the correct account sign-in');
  return {e,p};
}

// ============================================================================
// 06 | STORAGE
// ============================================================================
// EDMIIT V25 — Sheets access, request-local snapshots, and targeted large-table lookups.
function sheet_(name) {
  if (!Object.prototype.hasOwnProperty.call(SCHEMA, name)) throw Error('Invalid table');
  if (!requestSheet_) requestSheet_ = SpreadsheetApp.openById(config_('V14_SHEET_ID'));
  if (!requestSheets_) return requestSheet_.getSheetByName(name);
  if (!requestSheets_[name]) requestSheets_[name] = requestSheet_.getSheetByName(name);
  return requestSheets_[name];
}

// JSON-encoded cells retain types and prevent formula injection.
function decodeRow_(name, cells, rowNumber) {
  const row = {_row: rowNumber};
  SCHEMA[name].forEach((key, index) => {
    row[key] = cells[index] === '' ? '' : JSON.parse(String(cells[index]));
  });
  return row;
}

function readRows_(name, knownCount) {
  const table = sheet_(name);
  const count = knownCount === undefined ? table.getLastRow() - 1 : knownCount;
  if (count < 1) return [];
  return table.getRange(2, 1, count, SCHEMA[name].length).getValues()
    .map((cells, index) => decodeRow_(name, cells, index + 2));
}

function rows_(name, knownCount) {
  if (!requestTables_) return readRows_(name, knownCount);
  if (!Object.prototype.hasOwnProperty.call(requestTables_, name)) {
    requestTables_[name] = readRows_(name, knownCount);
  }
  return requestTables_[name].map(row => Object.assign({}, row));
}

// Small tables: retain the single range read. Large tables: search only the
// selected key column and transfer matching rows. No persistent auth cache.
function lookupRows_(name, key, value) {
  if (requestTables_ && Object.prototype.hasOwnProperty.call(requestTables_, name)) {
    return rows_(name).filter(row => row[key] === value);
  }

  const table = sheet_(name);
  const count = table.getLastRow() - 1;
  const column = SCHEMA[name].indexOf(key) + 1;
  if (!column) throw Error('Invalid lookup field');

  if (count > LOOKUP_THRESHOLD && (typeof value === 'string' || typeof value === 'number')) {
    const range = table.getRange(2, column, count, 1);
    if (typeof range.createTextFinder === 'function') {
      // Exact encoded value, case-sensitive, literal text. Decode and recheck
      // server-side; if the display format differs, fall back to the full read.
      const hits = range.createTextFinder(JSON.stringify(value))
        .matchEntireCell(true).matchCase(true).useRegularExpression(false).findAll();
      const matches = hits.map(hit => {
        const row = hit.getRow();
        const cells = table.getRange(row, 1, 1, SCHEMA[name].length).getValues()[0];
        return decodeRow_(name, cells, row);
      }).filter(row => row[key] === value);
      if (matches.length) return matches;
    }
  }

  return rows_(name, count).filter(row => row[key] === value);
}

function invalidateTable_(name) {
  if (requestTables_) delete requestTables_[name];
}

function write_(name, row) {
  const table = sheet_(name);
  const values = SCHEMA[name].map(key => JSON.stringify(row[key] === undefined ? '' : row[key]));
  if (row._row) table.getRange(row._row, 1, 1, values.length).setValues([values]);
  else table.appendRow(values);
  invalidateTable_(name);
  return row;
}

// Called only under the mutation lock. Always persist the sequence before
// appending so interruption cannot allocate the same ID twice.
function add_(name, row) {
  const p = props_();
  const id = Number(p.getProperty('V14_SEQ') || 0) + 1;
  p.setProperty('V14_SEQ', String(id));
  return write_(name, Object.assign({id}, row));
}

function up_(name, uid, values, extra) {
  const existing = rows_(name).find(row => row.uid === uid && (!extra || row[extra] === values[extra]));
  return existing ? write_(name, Object.assign(existing, values)) : add_(name, Object.assign({uid}, values));
}

function clean_(row) {
  const copy = Object.assign({}, row);
  delete copy._row;
  return copy;
}

function own_(name, uid) {
  return rows_(name).filter(row => row.uid === uid).map(clean_);
}

function get_(name, uid, fallback) {
  return own_(name, uid)[0] || fallback;
}

function change_(name, id, patch, uid) {
  const existing = lookupRows_(name, 'id', id).find(row => uid === undefined || row.uid === uid);
  if (!existing) throw Error('Record not found');
  write_(name, Object.assign(existing, patch));
}

// ============================================================================
// 07 | AUTH
// ============================================================================
// EDMIIT V25 — account availability, OTP lifecycle and sessions.
// All durable mutations are performed under the runtime's script lock.

function accountLimit_(email) {
  const cache = CacheService.getScriptCache();
  const bucket = Math.floor(Date.now() / 60000);
  const key = 'v20:lookup:' + bucket;
  const person = 'v20:person:' + mac_('lookup:' + email).slice(0, 36);
  const values = typeof cache.getAll === 'function'
    ? cache.getAll([key, person])
    : {[key]: cache.get(key), [person]: cache.get(person)};
  const total = Number(values[key] || 0);
  const count = Number(values[person] || 0);

  if (total >= 90 || count >= 12) throw Error('Too many account checks. Please wait and try again.');
  cache.put(key, String(total + 1), 120);
  cache.put(person, String(count + 1), 300);
}

function accountCheck_(data) {
  const email = email_(data.email);
  const purpose = one_(data.purpose, ['student-login', 'student-register']);
  accountLimit_(email);
  if (email === ADMIN) return {available: false, message: 'Use the appropriate account sign-in.'};

  const exists = lookupRows_('Users', 'email', email).some(user => user.role === 'student');
  if (purpose === 'student-register') {
    return exists
      ? {available: false, message: 'This email is already registered. Please sign in.'}
      : {available: true, message: 'Email available. Continue to verify it.'};
  }

  return exists
    ? {available: true, message: 'Account found. Continue to verify your email.'}
    : {available: false, message: 'No student account found. Please create an account.'};
}

function checkAccountEligibility_(email, purpose) {
  if (!['student-login', 'student-register'].includes(purpose)) return;
  const hint = accountCheck_({email, purpose});
  if (!hint.available) {
    authError_(purpose === 'student-login' ? 'NO_ACCOUNT' : 'ACCOUNT_EXISTS', hint.message);
  }
}

function checkOtpLimits_(rows, email, now) {
  const daily = rows.filter(row => row.created_at > now - 86400000);
  if (daily.length >= 60) authError_('QUOTA', 'The verification service has reached its daily limit.');
  if (daily.filter(row => row.email === email && row.created_at > now - 3600000).length >= 3) {
    authError_('RATE_LIMIT', 'Too many codes requested. Please wait before trying again.');
  }
  if (daily.some(row => row.email === email && row.created_at > now - 60000)) {
    authError_('COOLDOWN', 'Please wait before requesting another code');
  }
}

function generateOtp_() {
  const nonce = Utilities.getUuid() + Utilities.getUuid();
  const bytes = Utilities.computeHmacSha256Signature(nonce, config_('V14_SECRET'));
  const number = ((bytes[0] & 255) * 16777216 + (bytes[1] & 255) * 65536 +
    (bytes[2] & 255) * 256 + (bytes[3] & 255)) % 1000000;
  return {nonce, code: String(number).padStart(6, '0')};
}

function recoverReservation_(rows, rid, email, purpose, now) {
  if (!rid) return null;
  const prior = rows.find(row => row.id === rid);
  if (!prior) return null;
  if (prior.email !== email || prior.purpose !== purpose) authError_('INVALID_REQUEST', 'Invalid request reference');
  if (prior.used || prior.expires <= now || prior.attempts >= 5) authError_('EXPIRED', 'Code expired. Request another code.');
  return {
    challenge: prior.id, expiresAt: prior.expires,
    resendAt: prior.created_at + 60000, delivery: 'existing'
  };
}

// Find the newest still-valid challenge for exactly this inbox and purpose.
function activeOtp_(rows, email, purpose, now) {
  return rows.filter(row => row.email === email && row.purpose === purpose &&
    !row.used && row.expires > now && row.attempts < 5)
    .sort((a,b) => b.created_at - a.created_at)[0] || null;
}
function resumeOtp_(row) {
  return {challenge: row.id, expiresAt: row.expires, resendAt: row.created_at + 60000, delivery: 'existing'};
}

function otpPrepare_(data) {
  const {e: email, p: purpose} = authPurpose_(data);
  const rid = data.request_id;
  if (rid !== undefined && !authId_(rid)) authError_('INVALID_REQUEST', 'Invalid request reference');

  // One authoritative snapshot retains the exact daily/hourly caps and
  // duplicate detection, even with old rows or manual spreadsheet sorting.
  const now = Date.now();
  const rows = rows_('OTP');
  const prior = recoverReservation_(rows, rid, email, purpose, now);
  if (prior) return prior;

  // Reloading, a second tab, or a lost response must not invalidate a delivered code.
  // Only an explicit resend can replace it, and only within the existing send limits.
  const active = activeOtp_(rows, email, purpose, now);
  if (active && (data.resend !== true || active.created_at > now - 60000)) return resumeOtp_(active);
  checkAccountEligibility_(email, purpose);
  try { checkOtpLimits_(rows, email, now); }
  catch (error) {
    if (active && ['QUOTA','RATE_LIMIT','COOLDOWN'].includes(error.authCode)) {
      return Object.assign(resumeOtp_(active), {sendLimit: error.authCode});
    }
    throw error;
  }
  const {nonce, code} = generateOtp_();

  // A fresh challenge invalidates only this inbox's previous live challenges.
  rows.filter(row => row.email === email && row.purpose === purpose && !row.used && row.expires > now)
    .forEach(row => write_('OTP', Object.assign(row, {used: true})));

  const row = {
    email, purpose, digest: nonce + '|' + mac_(nonce + ':' + code),
    expires: now + 300000, attempts: 0, used: false, created_at: now
  };
  const reserved = rid ? write_('OTP', Object.assign({id: rid}, row)) : add_('OTP', row);

  return {
    challenge: reserved.id, expiresAt: reserved.expires, resendAt: now + 60000,
    delivery: 'pending', mail: {email, purpose, code}
  };
}

function recordWrongCode_(row, recovering) {
  row.attempts++;
  write_('OTP', row);
  if (!recovering && row.attempts >= 5) authError_('EXPIRED', 'Too many incorrect codes. Request another code.');
  authError_('INCORRECT_CODE', 'Incorrect code');
}

function recoverSession_(row, parts, verificationId, valid, token, email) {
  if (verificationId && parts[2] === verificationId && row.attempts < 10) {
    if (!valid) recordWrongCode_(row, true);
    const digest = mac_('session:' + token);
    const live = lookupRows_('Sessions', 'id', digest)
      .some(session => session.email === email && session.expires > Date.now());
    if (live) return {ok: true, token};
  }
  authError_('EXPIRED', 'Code expired. Request another code.');
}

function resolveVerifiedUser_(email, purpose) {
  const role = purpose.startsWith('student') ? 'student' : purpose;
  if (purpose === 'enquiry') return {uid: 0, role};

  let user = lookupRows_('Users', 'email', email)[0];
  if (purpose === 'student-login' && !user) {
    authError_('NO_ACCOUNT', 'No account exists for this verified email. Choose Create account.');
  }
  if (purpose === 'student-register' && user) {
    authError_('ACCOUNT_EXISTS', 'An account already exists for this verified email. Choose Sign in.');
  }
  if (!user) {
    user = add_('Users', {
      email, name: role === 'admin' ? 'EDMIIT Operations' : 'Student',
      role, created_at: now_()
    });
  }
  if (user.role !== role) authError_('ACCOUNT_MODE', 'Access denied');
  return {uid: user.id, role};
}

// Recover only a missing challenge reference, never an exact mismatching/expired ID.
// Recovery shares the same durable wrong-code counter, expiry, and one-use rules.
function selectOtpForVerify_(data, email, purpose, verificationId, now) {
  const exact = lookupRows_('OTP', 'id', data.challenge)[0];
  if (exact) return exact.email === email && exact.purpose === purpose ? exact : null;
  if (data.recover_from_inbox !== true || !authId_(data.challenge) || !authId_(verificationId)) return null;
  const matches = lookupRows_('OTP', 'email', email).filter(row => row.purpose === purpose && row.expires > now);
  // An acknowledged verification request can recover its own session, not mint another.
  const replay = matches.find(row => row.used && String(row.digest).split('|')[2] === verificationId);
  return replay || activeOtp_(matches, email, purpose, now);
}

function otpVerify_(data) {
  const {e: email, p: purpose} = authPurpose_(data);
  const verificationId = data.verify_request_id;
  if (!/^\d{6}$/.test(String(data.code)) || (verificationId !== undefined && !authId_(verificationId))) {
    authError_('INVALID_CODE', 'Enter the six-digit verification code.');
  }

  const row = selectOtpForVerify_(data, email, purpose, verificationId, Date.now());
  if (!row || row.expires <= Date.now() || (row.attempts >= 5 && !row.used)) {
    authError_('EXPIRED', 'Code expired. Request another code.');
  }

  const parts = row.digest.split('|');
  const valid = eq_(parts[1], mac_(parts[0] + ':' + data.code));
  // Derive recovery credentials only for an accepted code or the bounded
  // same-request replay, never for an ordinary wrong-code submission.
  if (row.used) {
    const recovery = verificationId && parts[2] === verificationId && valid
      ? mac_('otp-session:' + parts[0] + ':' + verificationId) + mac_('otp-session-proof:' + parts[0] + ':' + verificationId)
      : null;
    return recoverSession_(row, parts, verificationId, valid, recovery, email);
  }
  if (!valid) recordWrongCode_(row, false);

  const {uid, role} = resolveVerifiedUser_(email, purpose);
  const token = verificationId
    ? mac_('otp-session:' + parts[0] + ':' + verificationId) + mac_('otp-session-proof:' + parts[0] + ':' + verificationId)
    : Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid();

  write_('Sessions', {
    id: mac_('session:' + token), uid, role, email,
    expires: Date.now() + (purpose === 'enquiry' ? 900000 : 28800000), created_at: now_()
  });
  row.attempts++;
  row.used = true;
  if (verificationId) row.digest = parts[0] + '|' + parts[1] + '|' + verificationId;
  write_('OTP', row);

  // Audit failure must not hide successful authentication.
  try { audit_(email, 'Email verified: ' + purpose); } catch (_) {}
  return {ok: true, token};
}

// ============================================================================
// 08 | MAIL
// ============================================================================
// EDMIIT V25 — mail rendering and independent dispatch

const MAIL_LOGO_PNG = [
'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'
].join('');
function mailHtml_(title,copy,code){
  return ('<!doctype html><html lang="en"><body style="margin:0;background:#f2f0ec;color:#071f4c;font-family:Arial,sans-s' +
  'erif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f0ec"><tr><' +
  'td align="center" style="padding:24px 10px"><table role="presentation" width="100%" cellspacing="0" cellpaddin' +
  'g="0" style="max-width:560px;background:#fff;border:1px solid #e0e4ea;border-radius:14px;overflow:hidden"><tr>' +
  '<td style="padding:22px 30px;border-bottom:4px solid #ff7900"><img src="cid:edmiitLogo" alt="EDMIIT" width="18' +
  '0" style="display:block;width:180px;max-width:100%;height:auto"></td></tr><tr><td style="padding:30px"><p styl' +
  'e="color:#aa4900;font-size:13px;font-weight:bold;margin:0 0 10px">EDMIIT · Student services</p><h1 style="font' +
  '-size:26px;line-height:1.2;margin:0 0 16px;color:#071f4c">')+title+'</h1><p style="font-size:15px;line-height:1.6;color:#34465c;margin:0 0 18px">'+copy+'</p>'+(code?'<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="background:#071f4c;color:#fff;padding:24px 8px;border-radius:10px"><span style="font-family:monospace;font-size:34px;font-weight:bold;letter-spacing:8px">'+code+'</span></td></tr></table><p style="font-size:14px;line-height:1.6;color:#34465c">Valid for 5 minutes. Do not share this code, including with EDMIIT staff. If you did not request it, ignore this message.</p>':'')+('<p style="font-size:14px;color:#34465c">Make Your Global Dreams Happen.</p></td></tr><tr><td style="padding:20' +
  'px 30px;background:#071f4c;color:#fff;font-size:13px;line-height:1.6">EDMIIT · International education guidanc' +
  'e<br><a href="https://www.edmiit.in/" style="color:#ffd0a0">www.edmiit.in</a> · <a href="mailto:edmiit.ind@gma' +
  'il.com" style="color:#ffd0a0">Contact EDMIIT</a></td></tr></table></td></tr></table></body></html>');
}
function brandedMail_(to,subject,body,title,copy,code){
  MailApp.sendEmail({to,subject,body,name:'EDMIIT',replyTo:ADMIN,htmlBody:mailHtml_(title,copy,code),inlineImages:{edmiitLogo:Utilities.newBlob(Utilities.base64Decode(MAIL_LOGO_PNG),'image/png','edmiit.png')}});
}
// OTP messages are deliberately small and attachment-free. Staff mail remains branded.
function sendOtpEmail_(email, purpose, code) {
  const action = purpose === 'student-register' ? 'create your account' : 'continue securely';
  const body = 'Your EDMIIT verification code is ' + code + '.\n\nEnter this code on the EDMIIT website to ' + action + '. It expires in 5 minutes. Never share this code. If you did not request it, ignore this email.';
  MailApp.sendEmail({to: email, subject: 'EDMIIT verification code', body, name: 'EDMIIT', replyTo: ADMIN, htmlBody: '<div style="font-family:Arial,sans-serif;color:#102548;max-width:440px;padding:24px;border:1px solid #e1e8f3;border-radius:12px"><div style="font-size:23px;font-weight:800;color:#092951">EDMIIT<span style="color:#ff8400">.</span></div><h2 style="font-size:18px">Your verification code</h2><p style="font-size:32px;letter-spacing:5px;font-weight:700;color:#0c2e58">'+code+'</p><p>This code expires in 5 minutes. Never share it.</p><p style="font-size:12px;color:#52647a">If you did not request this code, ignore this email. EDMIIT · International education guidance</p></div>'});
}
function mailFailureCode_(error) {
  const message = String(error && error.message || '').toLowerCase();
  if (/quota|too many times|limit exceeded/.test(message)) return 'MAIL_QUOTA';
  if (/permission|authoriz|access denied|not allowed/.test(message)) return 'MAIL_PERMISSION';
  return 'MAIL_UNCONFIRMED';
}
// Best-effort dispatch receipt cache only (no inbox address, code, or session).
function deliveryReceiptKey_(challenge) { return 'v24:otp-delivery:' + String(challenge); }
function otpDeliveryResult_(publicResult, delivery, deliveryCode) {
  const receipt = {delivery};
  if (deliveryCode) receipt.deliveryCode = deliveryCode;
  try { CacheService.getScriptCache().put(deliveryReceiptKey_(publicResult.challenge), JSON.stringify(receipt), 300); } catch (_) {}
  return Object.assign({ok: true}, publicResult, receipt);
}
function otpDispatch_(result) {
  // Never return or log the code, mail payload, address, or raw provider error.
  const {mail, ...publicResult} = result;
  if (!mail) {
    // Absence from this cache never prevents verification or triggers a duplicate send.
    try {
      const receipt = JSON.parse(CacheService.getScriptCache().get(deliveryReceiptKey_(publicResult.challenge)) || 'null');
      if (receipt) return Object.assign({ok: true}, publicResult, {previousDelivery:receipt.delivery, deliveryCode:receipt.deliveryCode});
    } catch (_) {}
    return Object.assign({ok: true}, publicResult);
  }
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return otpDeliveryResult_(publicResult, 'unavailable', 'MAIL_QUOTA');
    sendOtpEmail_(mail.email, mail.purpose, mail.code);
    return otpDeliveryResult_(publicResult, 'sent');
  } catch (error) {
    const deliveryCode = mailFailureCode_(error);
    const delivery = deliveryCode === 'MAIL_UNCONFIRMED' ? 'unconfirmed' : 'unavailable';
    console.warn('EDMIIT OTP dispatch: ' + deliveryCode);
    return otpDeliveryResult_(publicResult, delivery, deliveryCode);
  }
}
function dispatchStaffAlert_(){
  try{
    if(MailApp.getRemainingDailyQuota()>65)brandedMail_(ADMIN,'EDMIIT — new website enquiry','A public enquiry is waiting in the EDMIIT admin workspace. Contact details have not been verified.','New website enquiry','An enquiry is waiting in the administrative workspace. Contact details have not been verified. Sign in to review it.','');
  } catch(_){
  }
}

// ============================================================================
// 09 | STUDENT
// ============================================================================
// EDMIIT V25 — student portal, application, checklist and task handlers

function checklist_(uid){
  const a = own_('Checklist',uid);
  return CHECK.map(x => Object.assign({key:x[0],label:x[1],deliverable:x[2],status:'Not started',note:''},a.find(r => r.key === x[0]) || {}));
}
function studentPlan_(uid) {
  return get_('Plans',uid,{counsellor:'',next_step:'',deadline:'',assessment_status:'Pending',assessment_data:{},assessment_updated_at:'',last_message_seen_id:0});
}
function applicationAllowance_(uid, plan, requests) {
  plan = plan || studentPlan_(uid); requests = requests || own_('Applications',uid);
  const assessed = plan.assessment_status === 'Completed';
  const used = new Set(requests.map(r => r.country)).size;
  return {used, selfLimit:assessed?3:1, assistedLimit:assessed&&plan.counsellor?5:(assessed?3:1), assessed, counsellorAssigned:!!plan.counsellor};
}
function studentNotifications_(c) {
  const plan = studentPlan_(c.uid), messages = own_('Messages',c.uid).filter(r => r.sender==='staff');
  const last = Number(plan.last_message_seen_id)||0;
  return {unread:messages.filter(r=>Number(r.id)>last).length, latest:messages.length?messages[messages.length-1].created_at:''};
}
function markMessagesRead_(c) {
  const staff = own_('Messages',c.uid).filter(r=>r.sender==='staff');
  const through = Number(c.d.through_id);
  if (!Number.isSafeInteger(through)||through<0)throw Error('Invalid message reference');
  const seen = Math.max(Number(studentPlan_(c.uid).last_message_seen_id)||0,...staff.filter(r=>r.id<=through).map(r=>r.id),0);
  up_('Plans',c.uid,{last_message_seen_id:seen});
  return {ok:true,unread:staff.filter(r=>r.id>seen).length};
}
function feeRecords_(uid) {
  const receipts = own_('FeeReceipts',uid);
  return own_('Fees',uid).map(f=>{
    const receiptRows = receipts.filter(r=>r.fee_id===f.id), scholarship = Number(f.scholarship_minor)||0;
    const net = Math.max(0,f.amount_minor-scholarship);
    const paid = receiptRows.length?receiptRows.reduce((a,r)=>a+r.amount_minor,0):(f.status==='Paid'?net:0);
    return {...f,scholarship_minor:scholarship,net_minor:net,paid_minor:paid,balance_minor:f.status==='Waived'?0:Math.max(0,net-paid),receipts:receiptRows,legacyPaid:f.status==='Paid'&&!receiptRows.length};
  });
}
function studentData_(uid, loginAt, accountCreatedAt) {
  const requests = own_('Applications',uid), plan = studentPlan_(uid);
  const documents = own_('Documents',uid).map(r=>({kind:r.kind,uploaded_at:r.uploaded_at,status:r.status}));
  return {requests,checklist:checklist_(uid),fees:feeRecords_(uid),profile:get_('Profiles',uid,{qualification:'',subject:'',study_level:'',preferred_country:'',intake:''}),plan,tasks:own_('Tasks',uid),loans:own_('Loans',uid),allowance:applicationAllowance_(uid,plan,requests),documents,loginAt:loginAt||'',accountCreatedAt:accountCreatedAt||'',notifications:studentNotifications_({uid})};
}
function currentUser_(c){
  const {u, uid} = c;
  return {id:uid,name:u.name,email:u.email,role:u.role};
}
function workspaceBootstrap_(c){
  const {u, uid, admin} = c;
  const user = {id:uid,name:u.name,email:u.email,role:u.role};
  if(admin)return {user};
  const intake = intakeRecord_(uid);
  return {user,intake,workspace:intake.onboarding_completed_at?studentData_(uid,u.login_at,u.created_at):null,detail:intake.onboarding_completed_at?intake_(uid):null};
}
function studentWorkspace_(c){ return studentData_(c.uid,c.u.login_at,c.u.created_at); }
function createApplication_(uid, d, assisted) {
  const country = one_(d.country,universityNames_()), programme = txt_(d.programme,100,true);
  if (!intakeRecord_(uid).onboarding_completed_at)throw Error('Complete student onboarding first');
  const requests=own_('Applications',uid), plan=studentPlan_(uid), allowance=applicationAllowance_(uid,plan,requests);
  if(requests.some(r=>r.country===country))throw Error('An application for this university already exists. Contact your counsellor for changes.');
  if(assisted&&(!allowance.assessed||!allowance.counsellorAssigned))throw Error('Complete assessment and assign a counsellor before adding an assisted application.');
  if(allowance.used >= (assisted?allowance.assistedLimit:allowance.selfLimit))throw Error(allowance.assessed?'University limit reached. Contact your counsellor for further guidance.':'Complete your assessment to unlock more university applications.');
  const time=now_();
  add_('Applications',{uid,country,programme,status:'Submitted',created_at:time,updated_at:time,source:assisted?'Counsellor':'Student',history:[{status:'Submitted',at:time}]});
  return {ok:true};
}
function submitApplication_(c){return createApplication_(c.uid,c.d,false);}
function adminCreateApplication_(c){return createApplication_(student_(c.d.uid),c.d,true);}
function submitAssessment_(c){
  const plan=studentPlan_(c.uid),d=c.d;
  if(plan.assessment_status==='Completed'||plan.assessment_status==='Submitted')throw Error('Assessment already submitted. Please wait for your counsellor.');
  const values={goals:txt_(d.goals,600,true),readiness:one_(d.readiness,['Ready','Preparing','Need guidance']),funding:one_(d.funding,['Self-funded','Scholarship','Education loan','Not decided']),language:one_(d.language,['Completed','Preparing','Not required / confirm with counsellor','Not decided'])};
  if(d.confirm!=='yes')throw Error('Confirm your assessment details');
  up_('Plans',c.uid,{assessment_status:'Submitted',assessment_data:values,assessment_updated_at:now_()});
  return {ok:true};
}
function adminAssessment_(c){
  const uid=student_(c.d.uid),plan=studentPlan_(uid),status=one_(c.d.status,['Correction required','Completed']);
  if(plan.assessment_status!=='Submitted'||!plan.assessment_data||!plan.assessment_data.goals)throw Error('Student assessment must be submitted first');
  up_('Plans',uid,{assessment_status:status,assessment_updated_at:now_()});
  return {ok:true};
}
function submitLoan_(c){
  const {d, u, uid} = c;
  if(d.consent !== 'yes')throw Error('Consent required');
  add_('Loans',{uid:uid,name:u.name,email:u.email,mobile_number:intakeRecord_(uid).mobile_number || '',country:one_(d.country,['Not decided',...universityCountries_()]),amount:one_(d.amount,['Not decided','Below 10 lakh','10–25 lakh','25–50 lakh','Above 50 lakh']),admission:one_(d.admission,['Exploring','Applied','Offer received']),status:'New',note:'',created_at:now_()});
  return {ok:true};
}
function updateChecklist_(c){
  const {d, uid} = c;
  one_(d.key,CHECK.map(x => x[0]));
  const current = checklist_(uid).find(x => x.key === d.key);
  one_(current.status,['Not started','Correction required','Ready for review']);
  if(d.checked !== undefined && typeof d.checked !== 'boolean')throw Error('Invalid checklist action');
  if(d.checked === false && current.status !== 'Ready for review')return {ok:true};
  up_('Checklist',uid,{key:d.key,status:d.checked === false?'Not started':'Ready for review',note:current.note},'key');
  return {ok:true};
}
function updateProfile_(c){
  const {d, uid, f} = c;
  up_('Profiles',uid,{qualification:f('qualification',100,false),subject:f('subject',100,false),study_level:one_(d.study_level,['','Undergraduate','Postgraduate','Other','Undecided']),preferred_country:one_(d.preferred_country,['','Not decided',...universityCountries_()]),intake:f('intake',50,false)});
  return {ok:true};
}
function updateTask_(c){
  const {d, uid} = c;
  const r = own_('Tasks',uid).find(x => x.id === d.id);
  if(!r || !['Open','Correction required'].includes(r.status))throw Error('Task not available');
  change_('Tasks',d.id,{status:'Ready for review'},uid);
  return {ok:true};
}

// ============================================================================
// 10 | INTAKE
// ============================================================================
// EDMIIT V25 — onboarding, secure documents, drafts and messaging

function intakeRecord_(uid){
  const r = get_('Intake',uid,{});
  delete r.id;
  delete r.uid;
  return r;
}
function intake_(uid){
  return {intake:intakeRecord_(uid),documents:own_('Documents',uid).map(x => {
    delete x.file_id;
    return Object.assign(x,{name:x.kind+'.'+x.ext});
  }),drafts:Object.fromEntries(own_('Drafts',uid).map(x => [x.kind,x.data])),messages:own_('Messages',uid).slice(-100),uploadsEnabled:config_('V14_UPLOADS_ENABLED') === 'YES'};
}
function readIntake_(c){
  const {uid} = c;
  return intake_(uid);
}
function adminIntake_(c){
  const {uid, query} = c;
  return intake_(student_(Number(query.uid)));
}
function downloadFile_(c){
  const {u, uid, query, student, admin} = c;
  const target = admin?student_(Number(query.uid)):uid,k = one_(query.kind,DOCS),r = own_('Documents',target).find(x => x.kind === k);
  if(!r)throw Error('Document not found');
  const b = DriveApp.getFileById(r.file_id).getBlob().getBytes();
  if(admin)audit_(u.email,'Document downloaded: student '+target+' / '+k);
  return {content:Utilities.base64Encode(b),name:'EDMIIT-'+target+'-'+k+'.'+r.ext};
}
function saveIntake_(c){
  const {d, u, uid, f} = c;
  const a = {...intakeRecord_(uid)};
  for(const k of ['first_name','middle_name','last_name','passport_number','date_of_birth','email','mobile_number','nationality','destination','study_level','last_qualification','last_qualification_stream','specialization','target_programme','target_intake','university_id','passport_status'])a[k] = f(k,k === 'email' || k === 'target_programme'?150:100,!['middle_name','passport_number'].includes(k));
  if(email_(a.email) !== u.email || !/^\+?[\d ()-]{7,25}$/.test(a.mobile_number) || date_(a.date_of_birth)>now_().slice(0,10) || d.consent !== 'yes')throw Error('Invalid identity or consent');
  one_(a.study_level,['Undergraduate','Postgraduate','Doctorate','Foundation','Other','Undecided']);
  one_(a.destination,['Not decided',...universityCountries_()]);
  one_(a.passport_status,['Available','Not yet available']);
  if(config_('V14_UPLOADS_ENABLED') !== 'YES'){
    if(a.passport_number)throw Error('Passport number collection is not enabled. Submit passport status only.');
    a.passport_number = a.passport_status === 'Available'?(intakeRecord_(uid).passport_number || ''):'';
  } else if(a.passport_status !== 'Available')a.passport_number = '';
  const uni = DIRECTORY_.find(x => String(x.id) === a.university_id);
  if(a.university_id !== 'undecided' && (!uni || uni.country !== a.destination))throw Error('University must match destination');
  validateEducation_(d,a);
  a.target_university = uni?.name || 'Not decided';
  a.onboarding_completed_at = a.onboarding_completed_at || now_();
  a.consent_at = now_();
  up_('Intake',uid,a);
  up_('Profiles',uid,{qualification:a.last_qualification,subject:a.specialization,study_level:a.study_level,preferred_country:a.destination,intake:a.target_intake});
  change_('Users',uid,{name:[a.first_name,a.middle_name,a.last_name].filter(Boolean).join(' ')});
  return {ok:true};
}
function correctIntake_(c) {
  const target=c.admin?student_(Number(c.d.uid)):c.uid, previous=intakeRecord_(target);
  if(!previous.onboarding_completed_at)throw Error('Complete onboarding first');
  const a={};
  for(const k of ['first_name','middle_name','last_name','mobile_number','nationality','date_of_birth','passport_status'])a[k]=txt_(c.d[k],100,k!=='middle_name');
  if(!/^\+?[\d ()-]{7,25}$/.test(a.mobile_number)||!date_(a.date_of_birth)||a.date_of_birth>now_().slice(0,10))throw Error('Invalid mobile or date of birth');
  one_(a.passport_status,['Available','Not yet available']);
  if(a.passport_status!=='Available')a.passport_number='';
  if(c.d.passport_number!==undefined&&a.passport_status==='Available'){
    const passport=txt_(c.d.passport_number,20,false).toUpperCase().replace(/\s/g,'');
    if(passport&&config_('V14_UPLOADS_ENABLED')!=='YES'&&passport!==previous.passport_number)throw Error('Passport number collection is not enabled.');
    if(passport&&!/^[A-Z0-9]{5,20}$/.test(passport))throw Error('Check passport number.');
    a.passport_number=passport;
  }
  if(c.d.academic_records!==undefined)a.academic_records=validateAcademicRecords_(c.d.academic_records);
  up_('Intake',target,a);
  const name=[a.first_name,a.middle_name,a.last_name].filter(Boolean).join(' ');
  change_('Users',target,{name});
  audit_(c.u.email,'Personal profile corrected: student '+target);
  return {intake:intakeRecord_(target),name};
}
function privateUploadFolder_(id) {
  if(!id)throw Error('Document storage has not been configured');
  const folder=DriveApp.getFolderById(id);
  if(!folder||folder.getSharingAccess()!==DriveApp.Access.PRIVATE)throw Error('Document storage must be restricted to authorized users');
  return folder;
}
function uploadFile_(c){
  const {d, uid} = c;
  if(config_('V14_UPLOADS_ENABLED') !== 'YES')throw Error('Document uploads are disabled pending privacy and malware review.');
  const k = one_(d.kind,DOCS);
  if(d.consent !== 'yes' || typeof d.content !== 'string' || ! /^[A-Za-z0-9+/]+={0,2}$/.test(d.content) || d.content.length%4)throw Error('Invalid file or consent');
  const b = Utilities.base64Decode(d.content);
  if(b.length<8 || b.length>5242880)throw Error('Invalid size');
  const h = b.slice(0,8).map(x => x&255);
  let ext = h.slice(0,5).join(',') === '37,80,68,70,45'?'pdf':h.slice(0,3).join(',') === '255,216,255'?'jpg':h.join(',') === '137,80,78,71,13,10,26,10'?'png':'';
  if(!ext)throw Error('Invalid file type');
  const prev = own_('Documents',uid).find(x => x.kind === k);
  const folder = privateUploadFolder_(config_('V14_DRIVE_ID'));
  const mime={pdf:'application/pdf',jpg:'image/jpeg',png:'image/png'}[ext];
  const file = folder.createFile(Utilities.newBlob(b,mime,Utilities.getUuid()+'.'+ext));
  const record={kind:k,ext:ext,size:b.length,uploaded_at:now_(),status:'Submitted',note:'',ocr:null};
  try{up_('Documents',uid,{...record,file_id:file.getId()},'kind');}catch(e){try{DriveApp.getFileById(file.getId()).setTrashed(true)}catch(_){}throw e;}
  if(prev){try{DriveApp.getFileById(prev.file_id).setTrashed(true)}catch(e){console.warn('Previous document cleanup requires administrator review');}}
  return {ok:true,document:{...record,name:k+'.'+ext}};
}
function deleteFile_(c){
  const {d, uid} = c;
  const k = one_(d.kind,DOCS),r = rows_('Documents').find(x => x.uid === uid && x.kind === k);
  if(r){
    DriveApp.getFileById(r.file_id).setTrashed(true);
    sheet_('Documents').deleteRow(r._row);
    invalidateTable_('Documents');
  }
  return {ok:true};
}
function saveDraft_(c){
  const {d, uid} = c;
  const k = one_(d.kind,['declaration','lor','sop','moi','mos']),v = {};
  if(!d.values || typeof d.values !== 'object')throw Error('Invalid draft');
  for(const key of ['name','institution','programme','author','relationship','date','body','achievements','goals','language','sender_institution','department','sender_address','destination_country','designation','contact','signature'])v[key] = txt_(d.values[key]??'', ['body','achievements','goals','relationship'].includes(key)?3500:200,false);
  date_(v.date);
  up_('Drafts',uid,{kind:k,data:v},'kind');
  return {ok:true};
}
function sendMessage_(c){
  const {d, uid, f, student} = c;
  const target = student?uid:student_(d.uid);
  add_('Messages',{uid:target,sender:student?'student':'staff',body:f('body',1000),created_at:now_()});
  return {ok:true};
}
function reviewDocument_(c){
  const {d, uid, f} = c;
  const target = student_(d.uid),r = own_('Documents',target).find(x => x.kind === one_(d.kind,DOCS));
  if(!r)throw Error('Document not found');
  change_('Documents',r.id,{status:one_(d.status,['Submitted','Reviewed','Correction required','Not applicable']),note:f('note',400,false)},target);
  return {ok:true};
}

// ============================================================================
// 11 | ADMIN
// ============================================================================
// EDMIIT V25 — authorized operations, checklist review, fees and tasks

function adminWorkspace_(c){
  const {uid, query, student} = c;
  const scope = query.scope || 'all';
  one_(scope,['all','overview','enquiries','students','applications','checklist','plans','loans','messages']);
  const users = rows_('Users').filter(x => x.role === 'student'),namesById = new Map(users.map(s => [s.id,s.name]));
  const extended = ['all','checklist','plans'].includes(scope);
  const latest=new Map();if(scope==='messages')for(const m of rows_('Messages'))latest.set(m.uid,{sender:m.sender,created_at:m.created_at});
  return {loans:['all','loans'].includes(scope)?rows_('Loans').map(clean_).reverse():[],leads:['all','overview','enquiries'].includes(scope)?rows_('Enquiries').map(clean_).reverse():[],students:users.map(s => ({id:s.id,name:s.name,email:s.email,...(scope==='messages'?{latest:latest.get(s.id)||null}:{}),...(extended?studentData_(s.id):{})})),requests:['all','applications'].includes(scope)?rows_('Applications').map(r => ({...clean_(r),name:namesById.get(r.uid) || ''})).reverse():[]};
}
function adminEnquiryStatus_(c){
  const {d} = c;
  change_('Enquiries',d.id,{status:one_(d.status,['New','Contacted','Counselling','Closed'])});
  return {ok:true};
}
function adminApplicationStatus_(c){
  const {d} = c;
  const app=lookupRows_('Applications','id',d.id)[0];if(!app)throw Error('Application not found');
  const status=one_(d.status,APPLICATION_STATES), time=now_(),history=Array.isArray(app.history)?app.history.slice():[];
  if(status!==app.status)history.push({status,at:time});
  const patch={status,updated_at:time,closed_at:TERMINAL_APPLICATION_STATES.includes(status)?(app.closed_at||time):'',history};
  if(d.deadline!==undefined)patch.deadline=date_(txt_(d.deadline,10,false));
  if(d.follow_up_date!==undefined)patch.follow_up_date=date_(txt_(d.follow_up_date,10,false));
  if(d.follow_up_note!==undefined)patch.follow_up_note=txt_(d.follow_up_note,400,false);
  change_('Applications',d.id,patch,app.uid);
  return {ok:true};
}
function adminLoanStatus_(c){
  const {d, f} = c;
  change_('Loans',d.id,{status:one_(d.status,['New','Contacted','Guidance provided','Closed']),note:f('note',400,false)});
  return {ok:true};
}
function adminChecklist_(c){
  const {d, uid, f} = c;
  up_('Checklist',student_(d.uid),{key:one_(d.key,CHECK.map(x => x[0])),status:one_(d.status,['Not started','Ready for review','Correction required','Reviewed','Not applicable']),note:f('note',400,false)},'key');
  return {ok:true};
}
function adminPlan_(c){
  const {d, uid, f} = c;
  up_('Plans',student_(d.uid),{counsellor:f('counsellor',100,false),next_step:f('next_step',400,false),deadline:date_(f('deadline',10,false))});
  return {ok:true};
}
function adminTask_(c){
  const {d, uid, f} = c;
  add_('Tasks',{uid:student_(d.uid),title:f('title',100),detail:f('detail',400,false),deadline:date_(f('deadline',10,false)),status:'Open'});
  return {ok:true};
}
function adminTaskStatus_(c){
  const {d, uid} = c;
  change_('Tasks',d.id,{status:one_(d.status,['Open','Ready for review','Completed','Correction required'])},student_(d.uid));
  return {ok:true};
}
function minorAmount_(value, allowZero) {
  const amount=String(value??'');
  if(!/^\d{1,8}(\.\d{1,2})?$/.test(amount)||Number(amount)>10000000||(!allowZero&&Number(amount)<=0))throw Error('Invalid amount');
  return Math.round(Number(amount)*100);
}
function adminFee_(c){
  const {d,f}=c, amount=minorAmount_(d.amount,false), scholarship=minorAmount_(d.scholarship||'0',true);
  if(scholarship>amount)throw Error('Scholarship cannot exceed total fee');
  add_('Fees',{uid:student_(d.uid),label:f('label',100),currency:one_(d.currency,['INR','USD','CAD','GBP','AUD','EUR','NZD','AED']),amount_minor:amount,scholarship_minor:scholarship,status:one_(d.status,['Due','Paid','Waived'])});
  return {ok:true};
}
function adminFeeReceipt_(c){
  const d=c.d,uid=student_(d.uid),fee=feeRecords_(uid).find(r=>r.id===d.id);
  if(!fee||fee.status==='Waived')throw Error('Fee record not available');
  const amount=minorAmount_(d.amount,false),reference=txt_(d.reference,100,true),paidAt=date_(txt_(d.paid_at,10,true));
  if(paidAt>now_().slice(0,10))throw Error('Receipt date cannot be in the future');
  if(fee.receipts.some(r=>r.reference===reference))throw Error('Receipt already recorded');
  // A legacy fully-paid status may be documented with an actual receipt, without double counting it.
  const recorded=fee.receipts.reduce((a,r)=>a+r.amount_minor,0);
  if(recorded+amount>fee.net_minor)throw Error('Receipts exceed the net fee');
  add_('FeeReceipts',{uid,fee_id:fee.id,reference,amount_minor:amount,paid_at:paidAt,created_at:now_()});
  change_('Fees',fee.id,{status:recorded+amount===fee.net_minor?'Paid':'Due'},uid);
  return {ok:true};
}
function adminFeeStatus_(c){
  const d=c.d,uid=student_(d.uid),record=feeRecords_(uid).find(f=>f.id===d.id),status=one_(d.status,['Due','Paid','Waived']);
  if(!record)throw Error('Fee record not found');
  if(record.receipts.length&&status==='Paid'&&record.paid_minor<record.net_minor)throw Error('Record the remaining receipt first');
  if(record.receipts.length&&status==='Due'&&record.paid_minor>=record.net_minor)throw Error('Fee is fully paid');
  change_('Fees',d.id,{status},uid);
  return {ok:true};
}

// ============================================================================
// 12 | ENQUIRIES
// ============================================================================
// EDMIIT V25 — public admission and loan enquiries

function publicEnquiry_(p,d,token){
  const table = p === '/api/leads'?'Enquiries':'Loans';
  const email = email_(d.email);
  if(d.consent !== 'yes')throw Error('Please provide consent');
  if(d.website_trap)throw Error('Unable to submit enquiry');
  let uid = '',legacy = false;
  if(token){
    const u = identity_(token);
    if(!['enquiry','student'].includes(u.role) || u.email !== email)throw Error('Invalid enquiry identity');
    legacy = u.role === 'enquiry';
    uid = u.role === 'student'?u.id:'';
  }
  const mobile = String(d.mobile_number || '').trim();
  const digits = mobile.replace(/\D/g,'');
  if((!legacy || mobile) && (!/^\+?[\d ()-]{7,25}$/.test(mobile) || digits.length<7 || digits.length>15))throw Error('Enter a valid mobile number including country code if applicable');
  const rid = String(d.request_id || '');
  if((!legacy || rid) && !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(rid))throw Error('Invalid request reference. Reload the form and try again.');
  const name = txt_(d.name,100,true),country = txt_(d.country,180,true),common = {name,email,mobile_number:mobile,request_id:rid,country,status:'New',created_at:now_()};
  let record;
  if(table === 'Enquiries'){
    one_(country,['Not decided',...DIRECTORY_.map(x => x.name)]);
    record = {...common,level:one_(d.level,['Undergraduate','Postgraduate','Other'])};
  } else{
    one_(country,['Not decided',...DIRECTORY_.map(x => x.country)]);
    record = {...common,uid,amount:one_(d.amount,['Not decided','Below 10 lakh','10–25 lakh','25–50 lakh','Above 50 lakh']),admission:one_(d.admission,['Exploring','Applied','Offer received']),note:''};
  }
  const all = rows_('Enquiries').concat(rows_('Loans'));
  const prior = rid && rows_(table).find(x => x.request_id === rid);
  if(prior){
    if(prior.email !== email || prior.mobile_number !== mobile || prior.name !== name || prior.country !== country || (table === 'Enquiries'?prior.level !== record.level:prior.amount !== record.amount || prior.admission !== record.admission))throw Error('Request reference already used');
    return {ok:true,reference:rid};
  }
  const now = Date.now(),recent = all.filter(x => Date.parse(x.created_at)>now-3600000);
  if(recent.length>=60 || all.filter(x => Date.parse(x.created_at)>now-86400000).length>=300 || recent.filter(x => x.email === email || (digits && String(x.mobile_number || '').replace(/\D/g,'') === digits)).length>=5)throw Error('Enquiry limit reached. Please contact EDMIIT or try again later.');
  add_(table,record);
  audit_(email,'Public enquiry submitted (contact details not verified)');
 // No OTP or outbound email to unverified addresses. Optional bounded staff alert.
 try{
    const key = 'V19_ALERT_DAY',day = now_().slice(0,10),parts = String(props_().getProperty(key) || '').split(':'),count = parts[0] === day?Number(parts[1]) || 0:0;
    if(count<15){
      props_().setProperty(key,day+':'+(count+1));
      requestAlert_ = true;
    }
  } catch(_){
  }
  return {ok:true,reference:rid};
}

// ============================================================================
// 13 | CATALOGUE
// ============================================================================
// EDMIIT V25 — education catalogue; data only, not request processing

const EDUCATION_CATALOG = {
  "12th / Higher Secondary": {
    "PCM / MPC (Science — Mathematics)": [
      "Physics, Chemistry and Mathematics (PCM / MPC)",
      "PCM with Computer Science",
      "PCM with Electronics",
      "PCM with Informatics Practices",
      "PCM with Economics",
      "PCM with Physical Education",
      "PCM with Biology (PCMB)",
      "Other / not listed"
    ],
    "PCB / BiPC (Science — Biology)": [
      "Physics, Chemistry and Biology (PCB / BiPC)",
      "PCB with Biotechnology",
      "PCB with Psychology",
      "PCB with Mathematics (PCMB)",
      "Other / not listed"
    ],
    "PCMB (Science — Mathematics and Biology)": [
      "Physics, Chemistry, Mathematics and Biology (PCMB)",
      "Other / not listed"
    ],
    "Commerce": [
      "Commerce with Mathematics",
      "Commerce without Mathematics",
      "MEC (Mathematics, Economics, Commerce)",
      "CEC (Civics, Economics, Commerce)",
      "Accounts, Business Studies and Economics",
      "Commerce with Computer Applications",
      "Other / not listed"
    ],
    "Arts / Humanities": [
      "History, Political Science and Geography",
      "History, Economics and Political Science",
      "Humanities with Psychology",
      "Humanities with Sociology",
      "HEC (History, Economics, Civics)",
      "Humanities with Mathematics",
      "Humanities with Languages",
      "Humanities — other subject combination",
      "Other / not listed"
    ],
    "Vocational / Technical": [
      "IT / Computer Applications",
      "Healthcare",
      "Agriculture",
      "Automotive",
      "Retail",
      "Electronics",
      "Business and Commerce",
      "Hospitality",
      "Travel and Tourism",
      "Media and Design",
      "Other vocational stream",
      "Other / not listed"
    ],
    "Other / not listed": [
      "Other / not listed"
    ]
  },
  "Diploma": {
    "Diploma in Engineering / Polytechnic": [
      "Computer Science and Engineering",
      "Information Technology",
      "Artificial Intelligence and Machine Learning",
      "AI and Data Science",
      "Data Science",
      "Cyber Security",
      "Computer Science and Business Systems",
      "Electronics and Communication Engineering",
      "Electrical and Electronics Engineering",
      "Electrical Engineering",
      "Electronics and Instrumentation Engineering",
      "Instrumentation and Control Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Chemical Engineering",
      "Petroleum Engineering",
      "Aeronautical Engineering",
      "Aerospace Engineering",
      "Automobile Engineering",
      "Production Engineering",
      "Industrial Engineering",
      "Manufacturing Engineering",
      "Mechatronics",
      "Robotics and Automation",
      "Biotechnology",
      "Biomedical Engineering",
      "Agricultural Engineering",
      "Food Technology",
      "Textile Engineering",
      "Mining Engineering",
      "Metallurgical Engineering",
      "Materials Science and Engineering",
      "Marine Engineering",
      "Naval Architecture",
      "Environmental Engineering",
      "Energy Engineering",
      "Plastic and Polymer Engineering",
      "Ceramic Engineering",
      "Printing Technology",
      "Leather Technology",
      "Geoinformatics",
      "Fire and Safety Engineering",
      "Electronics and Computer Engineering",
      "VLSI Design and Technology",
      "Internet of Things",
      "Construction Technology",
      "Structural Engineering",
      "Transportation Engineering",
      "Other / not listed"
    ],
    "Diploma in Pharmacy (D.Pharm)": [
      "Pharmacy",
      "Other / not listed"
    ],
    "Diploma in Nursing (GNM / ANM)": [
      "General Nursing and Midwifery (GNM)",
      "Auxiliary Nurse Midwifery (ANM)",
      "Other / not listed"
    ],
    "Diploma in Computer Applications / IT": [
      "Computer Applications",
      "Software Development",
      "Computer Science",
      "Data Science",
      "Artificial Intelligence",
      "Machine Learning",
      "Cyber Security",
      "Cloud Computing",
      "Networking",
      "Web Development",
      "Mobile Application Development",
      "Information Technology",
      "Full Stack Development",
      "General",
      "Other / not listed"
    ],
    "Diploma in Education (D.El.Ed / D.Ed)": [
      "Elementary Education",
      "Special Education",
      "Early Childhood Education",
      "Other / not listed"
    ],
    "Diploma in Allied Health / Paramedical": [
      "Medical Laboratory Technology",
      "Radiology",
      "Dialysis Technology",
      "Operation Theatre Technology",
      "Optometry",
      "Anaesthesia Technology",
      "Physiotherapy",
      "Emergency Medical Technology",
      "Medical Records Technology",
      "Other / not listed"
    ],
    "Diploma in Agriculture / Horticulture": [
      "Agriculture",
      "Horticulture",
      "Animal Husbandry",
      "Fisheries",
      "Forestry",
      "Other / not listed"
    ],
    "Diploma in Hotel Management / Hospitality": [
      "Hotel Management",
      "Food Production",
      "Bakery and Confectionery",
      "Food and Beverage Service",
      "Front Office",
      "Housekeeping",
      "Tourism",
      "Other / not listed"
    ],
    "Diploma in Design / Fine Arts": [
      "Fashion Design",
      "Textile Design",
      "Interior Design",
      "Product Design",
      "Industrial Design",
      "Communication Design",
      "Graphic Design",
      "Animation",
      "UI/UX Design",
      "Interaction Design",
      "Visual Communication",
      "Film and Media",
      "Game Design",
      "Fashion Communication",
      "Furniture Design",
      "General",
      "Other / not listed"
    ],
    "Diploma in Business / Commerce": [
      "General",
      "Finance",
      "Accounting",
      "Marketing",
      "Human Resource Management",
      "International Business",
      "Business Analytics",
      "Operations Management",
      "Supply Chain Management",
      "Entrepreneurship",
      "Banking and Insurance",
      "Retail Management",
      "Digital Marketing",
      "Information Systems",
      "Hospital Administration",
      "Healthcare Management",
      "Tourism and Hospitality",
      "Logistics",
      "Family Business",
      "Agribusiness",
      "Other / not listed"
    ],
    "Diploma in Architecture / Planning": [
      "Architectural Assistantship",
      "Architecture",
      "Interior Design",
      "Town Planning",
      "Other / not listed"
    ],
    "Postgraduate Diploma (PG Diploma / PGDM)": [
      "General",
      "Finance",
      "Accounting",
      "Marketing",
      "Human Resource Management",
      "International Business",
      "Business Analytics",
      "Operations Management",
      "Supply Chain Management",
      "Entrepreneurship",
      "Banking and Insurance",
      "Retail Management",
      "Digital Marketing",
      "Information Systems",
      "Hospital Administration",
      "Healthcare Management",
      "Tourism and Hospitality",
      "Logistics",
      "Family Business",
      "Agribusiness",
      "Computer Applications (PGDCA)",
      "Education",
      "Public Health",
      "Journalism",
      "Data Science",
      "Cyber Security",
      "Clinical Research",
      "Counselling Psychology",
      "Other / not listed"
    ],
    "ITI / vocational diploma or certificate": [
      "Electrician",
      "Fitter",
      "Welder",
      "Mechanic",
      "Draughtsman",
      "Computer Operator and Programming Assistant",
      "Electronics Mechanic",
      "Machinist",
      "Refrigeration and Air Conditioning",
      "Other trade",
      "Other / not listed"
    ],
    "Other / not listed": [
      "Other / not listed"
    ]
  },
  "Bachelor's / Undergraduate": {
    "B.Tech (Bachelor of Technology)": [
      "Computer Science and Engineering",
      "Information Technology",
      "Artificial Intelligence and Machine Learning",
      "AI and Data Science",
      "Data Science",
      "Cyber Security",
      "Computer Science and Business Systems",
      "Electronics and Communication Engineering",
      "Electrical and Electronics Engineering",
      "Electrical Engineering",
      "Electronics and Instrumentation Engineering",
      "Instrumentation and Control Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Chemical Engineering",
      "Petroleum Engineering",
      "Aeronautical Engineering",
      "Aerospace Engineering",
      "Automobile Engineering",
      "Production Engineering",
      "Industrial Engineering",
      "Manufacturing Engineering",
      "Mechatronics",
      "Robotics and Automation",
      "Biotechnology",
      "Biomedical Engineering",
      "Agricultural Engineering",
      "Food Technology",
      "Textile Engineering",
      "Mining Engineering",
      "Metallurgical Engineering",
      "Materials Science and Engineering",
      "Marine Engineering",
      "Naval Architecture",
      "Environmental Engineering",
      "Energy Engineering",
      "Plastic and Polymer Engineering",
      "Ceramic Engineering",
      "Printing Technology",
      "Leather Technology",
      "Geoinformatics",
      "Fire and Safety Engineering",
      "Electronics and Computer Engineering",
      "VLSI Design and Technology",
      "Internet of Things",
      "Construction Technology",
      "Structural Engineering",
      "Transportation Engineering",
      "Other / not listed"
    ],
    "B.E. (Bachelor of Engineering)": [
      "Computer Science and Engineering",
      "Information Technology",
      "Artificial Intelligence and Machine Learning",
      "AI and Data Science",
      "Data Science",
      "Cyber Security",
      "Computer Science and Business Systems",
      "Electronics and Communication Engineering",
      "Electrical and Electronics Engineering",
      "Electrical Engineering",
      "Electronics and Instrumentation Engineering",
      "Instrumentation and Control Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Chemical Engineering",
      "Petroleum Engineering",
      "Aeronautical Engineering",
      "Aerospace Engineering",
      "Automobile Engineering",
      "Production Engineering",
      "Industrial Engineering",
      "Manufacturing Engineering",
      "Mechatronics",
      "Robotics and Automation",
      "Biotechnology",
      "Biomedical Engineering",
      "Agricultural Engineering",
      "Food Technology",
      "Textile Engineering",
      "Mining Engineering",
      "Metallurgical Engineering",
      "Materials Science and Engineering",
      "Marine Engineering",
      "Naval Architecture",
      "Environmental Engineering",
      "Energy Engineering",
      "Plastic and Polymer Engineering",
      "Ceramic Engineering",
      "Printing Technology",
      "Leather Technology",
      "Geoinformatics",
      "Fire and Safety Engineering",
      "Electronics and Computer Engineering",
      "VLSI Design and Technology",
      "Internet of Things",
      "Construction Technology",
      "Structural Engineering",
      "Transportation Engineering",
      "Other / not listed"
    ],
    "B.Sc. (Bachelor of Science)": [
      "Physics",
      "Chemistry",
      "Mathematics",
      "Statistics",
      "Computer Science",
      "Information Technology",
      "Data Science",
      "Artificial Intelligence",
      "Electronics",
      "Botany",
      "Zoology",
      "Life Sciences",
      "Microbiology",
      "Biotechnology",
      "Biochemistry",
      "Environmental Science",
      "Geology",
      "Geography",
      "Forensic Science",
      "Nutrition and Dietetics",
      "Food Science",
      "Psychology",
      "Home Science",
      "Agriculture",
      "Fisheries",
      "Horticulture",
      "Forestry",
      "Medical Laboratory Technology",
      "Radiology and Imaging Technology",
      "Operation Theatre Technology",
      "Optometry",
      "Anaesthesia Technology",
      "Cardiac Care Technology",
      "Respiratory Therapy",
      "Medical Technology",
      "Economics",
      "Actuarial Science",
      "General Science",
      "Other / not listed"
    ],
    "B.Sc. Nursing / Post Basic B.Sc. Nursing": [
      "B.Sc. Nursing",
      "Post Basic B.Sc. Nursing",
      "Other / not listed"
    ],
    "B.A. (Bachelor of Arts)": [
      "English",
      "Hindi",
      "Telugu",
      "Tamil",
      "Kannada",
      "Malayalam",
      "Marathi",
      "Bengali",
      "Sanskrit",
      "Urdu",
      "History",
      "Political Science",
      "Public Administration",
      "Sociology",
      "Psychology",
      "Economics",
      "Geography",
      "Philosophy",
      "Education",
      "Journalism and Mass Communication",
      "Social Work",
      "Anthropology",
      "International Relations",
      "Liberal Arts",
      "Fine Arts",
      "Music",
      "Performing Arts",
      "Linguistics",
      "French",
      "German",
      "Other Language",
      "General Arts",
      "Other / not listed"
    ],
    "B.Com. (Bachelor of Commerce)": [
      "General",
      "Accounting and Finance",
      "Taxation",
      "Banking and Insurance",
      "Computer Applications",
      "Business Analytics",
      "International Business",
      "Corporate Secretaryship",
      "Cost Accounting",
      "Financial Markets",
      "E-Commerce",
      "Economics",
      "Auditing",
      "Other / not listed"
    ],
    "BBA / BBM / BMS (Business / Management)": [
      "General",
      "Finance",
      "Accounting",
      "Marketing",
      "Human Resource Management",
      "International Business",
      "Business Analytics",
      "Operations Management",
      "Supply Chain Management",
      "Entrepreneurship",
      "Banking and Insurance",
      "Retail Management",
      "Digital Marketing",
      "Information Systems",
      "Hospital Administration",
      "Healthcare Management",
      "Tourism and Hospitality",
      "Logistics",
      "Family Business",
      "Agribusiness",
      "Other / not listed"
    ],
    "BCA (Bachelor of Computer Applications)": [
      "Computer Applications",
      "Software Development",
      "Computer Science",
      "Data Science",
      "Artificial Intelligence",
      "Machine Learning",
      "Cyber Security",
      "Cloud Computing",
      "Networking",
      "Web Development",
      "Mobile Application Development",
      "Information Technology",
      "Full Stack Development",
      "General",
      "Other / not listed"
    ],
    "B.Pharm (Bachelor of Pharmacy)": [
      "Pharmacy",
      "Pharmaceutical Sciences",
      "Pharmacy Practice",
      "Other / not listed"
    ],
    "Pharm.D (Doctor of Pharmacy — professional entry programme)": [
      "Pharmacy Practice",
      "Clinical Pharmacy",
      "Other / not listed"
    ],
    "MBBS (Medicine)": [
      "Medicine and Surgery",
      "Other / not listed"
    ],
    "BDS (Dental Surgery)": [
      "Dental Surgery",
      "Other / not listed"
    ],
    "BAMS / BHMS / BUMS / BSMS / BNYS": [
      "Ayurveda",
      "Homoeopathy",
      "Unani",
      "Siddha",
      "Naturopathy and Yogic Sciences",
      "Other / not listed"
    ],
    "BPT (Physiotherapy)": [
      "Physiotherapy",
      "Other / not listed"
    ],
    "BOT (Occupational Therapy)": [
      "Occupational Therapy",
      "Other / not listed"
    ],
    "B.Optom (Optometry)": [
      "Optometry",
      "Other / not listed"
    ],
    "BASLP (Audiology and Speech-Language Pathology)": [
      "Audiology and Speech-Language Pathology",
      "Other / not listed"
    ],
    "B.V.Sc. & A.H. (Veterinary Science)": [
      "Veterinary Science and Animal Husbandry",
      "Other / not listed"
    ],
    "B.F.Sc. (Fisheries Science)": [
      "Fisheries Science",
      "Aquaculture",
      "Other / not listed"
    ],
    "B.Sc. Agriculture / Horticulture / Forestry": [
      "Agriculture",
      "Horticulture",
      "Forestry",
      "Agricultural Economics",
      "Agri Business",
      "Sericulture",
      "Other / not listed"
    ],
    "B.Arch (Architecture)": [
      "Architecture",
      "Architectural Design",
      "Other / not listed"
    ],
    "B.Plan (Planning)": [
      "Urban and Regional Planning",
      "Planning",
      "Other / not listed"
    ],
    "B.Des (Design)": [
      "Fashion Design",
      "Textile Design",
      "Interior Design",
      "Product Design",
      "Industrial Design",
      "Communication Design",
      "Graphic Design",
      "Animation",
      "UI/UX Design",
      "Interaction Design",
      "Visual Communication",
      "Film and Media",
      "Game Design",
      "Fashion Communication",
      "Furniture Design",
      "General",
      "Other / not listed"
    ],
    "BFA / BVA / BPA (Fine / Visual / Performing Arts)": [
      "Fashion Design",
      "Textile Design",
      "Interior Design",
      "Product Design",
      "Industrial Design",
      "Communication Design",
      "Graphic Design",
      "Animation",
      "UI/UX Design",
      "Interaction Design",
      "Visual Communication",
      "Film and Media",
      "Game Design",
      "Fashion Communication",
      "Furniture Design",
      "General",
      "Painting",
      "Sculpture",
      "Music",
      "Dance",
      "Theatre",
      "Photography",
      "Other / not listed"
    ],
    "LL.B. / Integrated Law (BA LLB, BBA LLB, BCom LLB)": [
      "General",
      "Corporate Law",
      "Criminal Law",
      "Constitutional Law",
      "International Law",
      "Intellectual Property Law",
      "Human Rights Law",
      "Business Law",
      "Tax Law",
      "Cyber Law",
      "Labour Law",
      "Environmental Law",
      "Other / not listed"
    ],
    "B.Ed / B.El.Ed / Integrated Teacher Education": [
      "Education",
      "Elementary Education",
      "Special Education",
      "Physical Education",
      "Subject Education",
      "Other / not listed"
    ],
    "B.P.Ed (Physical Education)": [
      "Physical Education",
      "Sports Science",
      "Other / not listed"
    ],
    "BSW (Social Work)": [
      "Social Work",
      "Community Development",
      "Other / not listed"
    ],
    "BJMC / BAMMC / Journalism and Mass Communication": [
      "Journalism",
      "Mass Communication",
      "Advertising",
      "Public Relations",
      "Film and Television",
      "Digital Media",
      "Other / not listed"
    ],
    "BHM / BHMCT / B.Sc. Hospitality": [
      "Hotel Management",
      "Hospitality",
      "Catering Technology",
      "Tourism",
      "Travel Management",
      "Culinary Arts",
      "Other / not listed"
    ],
    "B.Voc (Bachelor of Vocation)": [
      "Software Development",
      "Automotive",
      "Retail",
      "Healthcare",
      "Tourism",
      "Hospitality",
      "Food Processing",
      "Renewable Energy",
      "Electronics",
      "Banking and Finance",
      "Animation",
      "Logistics",
      "Other / not listed"
    ],
    "B.Lib.I.Sc. (Library and Information Science)": [
      "Library and Information Science",
      "Other / not listed"
    ],
    "B.Stat / B.Math": [
      "Statistics",
      "Mathematics",
      "Other / not listed"
    ],
    "Integrated undergraduate and postgraduate programme": [
      "Integrated B.Sc.–M.Sc.",
      "Integrated B.Tech.–M.Tech.",
      "Integrated BBA–MBA",
      "Integrated BA–MA",
      "Integrated BCA–MCA",
      "Other integrated programme",
      "Other / not listed"
    ],
    "Other / not listed": [
      "Other / not listed"
    ]
  },
  "Master's / Postgraduate": {
    "M.Tech (Master of Technology)": [
      "Computer Science and Engineering",
      "Information Technology",
      "Artificial Intelligence and Machine Learning",
      "AI and Data Science",
      "Data Science",
      "Cyber Security",
      "Computer Science and Business Systems",
      "Electronics and Communication Engineering",
      "Electrical and Electronics Engineering",
      "Electrical Engineering",
      "Electronics and Instrumentation Engineering",
      "Instrumentation and Control Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Chemical Engineering",
      "Petroleum Engineering",
      "Aeronautical Engineering",
      "Aerospace Engineering",
      "Automobile Engineering",
      "Production Engineering",
      "Industrial Engineering",
      "Manufacturing Engineering",
      "Mechatronics",
      "Robotics and Automation",
      "Biotechnology",
      "Biomedical Engineering",
      "Agricultural Engineering",
      "Food Technology",
      "Textile Engineering",
      "Mining Engineering",
      "Metallurgical Engineering",
      "Materials Science and Engineering",
      "Marine Engineering",
      "Naval Architecture",
      "Environmental Engineering",
      "Energy Engineering",
      "Plastic and Polymer Engineering",
      "Ceramic Engineering",
      "Printing Technology",
      "Leather Technology",
      "Geoinformatics",
      "Fire and Safety Engineering",
      "Electronics and Computer Engineering",
      "VLSI Design and Technology",
      "Internet of Things",
      "Construction Technology",
      "Structural Engineering",
      "Transportation Engineering",
      "Power Systems",
      "Power Electronics",
      "Embedded Systems",
      "Communication Systems",
      "Signal Processing",
      "Control Systems",
      "Thermal Engineering",
      "Machine Design",
      "CAD/CAM",
      "Geotechnical Engineering",
      "Water Resources Engineering",
      "Construction Management",
      "Renewable Energy",
      "Industrial Safety",
      "Artificial Intelligence",
      "Quantum Technology",
      "Advanced Manufacturing",
      "Nano Technology",
      "Other / not listed"
    ],
    "M.E. (Master of Engineering)": [
      "Computer Science and Engineering",
      "Information Technology",
      "Artificial Intelligence and Machine Learning",
      "AI and Data Science",
      "Data Science",
      "Cyber Security",
      "Computer Science and Business Systems",
      "Electronics and Communication Engineering",
      "Electrical and Electronics Engineering",
      "Electrical Engineering",
      "Electronics and Instrumentation Engineering",
      "Instrumentation and Control Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Chemical Engineering",
      "Petroleum Engineering",
      "Aeronautical Engineering",
      "Aerospace Engineering",
      "Automobile Engineering",
      "Production Engineering",
      "Industrial Engineering",
      "Manufacturing Engineering",
      "Mechatronics",
      "Robotics and Automation",
      "Biotechnology",
      "Biomedical Engineering",
      "Agricultural Engineering",
      "Food Technology",
      "Textile Engineering",
      "Mining Engineering",
      "Metallurgical Engineering",
      "Materials Science and Engineering",
      "Marine Engineering",
      "Naval Architecture",
      "Environmental Engineering",
      "Energy Engineering",
      "Plastic and Polymer Engineering",
      "Ceramic Engineering",
      "Printing Technology",
      "Leather Technology",
      "Geoinformatics",
      "Fire and Safety Engineering",
      "Electronics and Computer Engineering",
      "VLSI Design and Technology",
      "Internet of Things",
      "Construction Technology",
      "Structural Engineering",
      "Transportation Engineering",
      "Power Systems",
      "Power Electronics",
      "Embedded Systems",
      "Communication Systems",
      "Signal Processing",
      "Control Systems",
      "Thermal Engineering",
      "Machine Design",
      "CAD/CAM",
      "Geotechnical Engineering",
      "Water Resources Engineering",
      "Construction Management",
      "Renewable Energy",
      "Industrial Safety",
      "Artificial Intelligence",
      "Quantum Technology",
      "Advanced Manufacturing",
      "Nano Technology",
      "Other / not listed"
    ],
    "M.Sc. (Master of Science)": [
      "Physics",
      "Chemistry",
      "Mathematics",
      "Statistics",
      "Computer Science",
      "Information Technology",
      "Data Science",
      "Artificial Intelligence",
      "Electronics",
      "Botany",
      "Zoology",
      "Life Sciences",
      "Microbiology",
      "Biotechnology",
      "Biochemistry",
      "Environmental Science",
      "Geology",
      "Geography",
      "Forensic Science",
      "Nutrition and Dietetics",
      "Food Science",
      "Psychology",
      "Home Science",
      "Agriculture",
      "Fisheries",
      "Horticulture",
      "Forestry",
      "Medical Laboratory Technology",
      "Radiology and Imaging Technology",
      "Operation Theatre Technology",
      "Optometry",
      "Anaesthesia Technology",
      "Cardiac Care Technology",
      "Respiratory Therapy",
      "Medical Technology",
      "Economics",
      "Actuarial Science",
      "General Science",
      "Clinical Research",
      "Neuroscience",
      "Genetics",
      "Molecular Biology",
      "Public Health",
      "Bioinformatics",
      "Analytical Chemistry",
      "Organic Chemistry",
      "Inorganic Chemistry",
      "Applied Mathematics",
      "Applied Physics",
      "Geophysics",
      "Astronomy",
      "Oceanography",
      "Materials Science",
      "Applied Psychology",
      "Clinical Psychology",
      "Counselling Psychology",
      "Other / not listed"
    ],
    "M.Sc. Nursing": [
      "General",
      "Medical Surgical Nursing",
      "Community Health Nursing",
      "Child Health Nursing",
      "Obstetrics and Gynaecological Nursing",
      "Mental Health Nursing",
      "Critical Care Nursing",
      "Nursing Administration",
      "Other / not listed"
    ],
    "M.A. (Master of Arts)": [
      "English",
      "Hindi",
      "Telugu",
      "Tamil",
      "Kannada",
      "Malayalam",
      "Marathi",
      "Bengali",
      "Sanskrit",
      "Urdu",
      "History",
      "Political Science",
      "Public Administration",
      "Sociology",
      "Psychology",
      "Economics",
      "Geography",
      "Philosophy",
      "Education",
      "Journalism and Mass Communication",
      "Social Work",
      "Anthropology",
      "International Relations",
      "Liberal Arts",
      "Fine Arts",
      "Music",
      "Performing Arts",
      "Linguistics",
      "French",
      "German",
      "Other Language",
      "General Arts",
      "Other / not listed"
    ],
    "M.Com. (Master of Commerce)": [
      "General",
      "Accounting and Finance",
      "Taxation",
      "Banking and Insurance",
      "Computer Applications",
      "Business Analytics",
      "International Business",
      "Corporate Secretaryship",
      "Cost Accounting",
      "Financial Markets",
      "E-Commerce",
      "Economics",
      "Auditing",
      "Other / not listed"
    ],
    "MBA / MMS (Business Administration / Management)": [
      "General",
      "Finance",
      "Accounting",
      "Marketing",
      "Human Resource Management",
      "International Business",
      "Business Analytics",
      "Operations Management",
      "Supply Chain Management",
      "Entrepreneurship",
      "Banking and Insurance",
      "Retail Management",
      "Digital Marketing",
      "Information Systems",
      "Hospital Administration",
      "Healthcare Management",
      "Tourism and Hospitality",
      "Logistics",
      "Family Business",
      "Agribusiness",
      "Other / not listed"
    ],
    "MCA (Master of Computer Applications)": [
      "Computer Applications",
      "Software Development",
      "Computer Science",
      "Data Science",
      "Artificial Intelligence",
      "Machine Learning",
      "Cyber Security",
      "Cloud Computing",
      "Networking",
      "Web Development",
      "Mobile Application Development",
      "Information Technology",
      "Full Stack Development",
      "General",
      "Other / not listed"
    ],
    "M.Pharm (Master of Pharmacy)": [
      "Pharmaceutics",
      "Pharmaceutical Chemistry",
      "Pharmacology",
      "Pharmacognosy",
      "Pharmacy Practice",
      "Regulatory Affairs",
      "Quality Assurance",
      "Industrial Pharmacy",
      "Pharmaceutical Analysis",
      "Pharmaceutical Biotechnology",
      "Other / not listed"
    ],
    "MD / MS (Medicine / Surgery)": [
      "General Medicine",
      "General Surgery",
      "Paediatrics",
      "Obstetrics and Gynaecology",
      "Orthopaedics",
      "Dermatology",
      "Psychiatry",
      "Radiodiagnosis",
      "Anaesthesiology",
      "Ophthalmology",
      "ENT",
      "Pathology",
      "Microbiology",
      "Pharmacology",
      "Community Medicine",
      "Anatomy",
      "Physiology",
      "Biochemistry",
      "Emergency Medicine",
      "Respiratory Medicine",
      "Forensic Medicine",
      "Other / not listed"
    ],
    "MDS (Dental Surgery)": [
      "Prosthodontics",
      "Periodontics",
      "Orthodontics",
      "Oral and Maxillofacial Surgery",
      "Conservative Dentistry and Endodontics",
      "Oral Medicine and Radiology",
      "Paediatric Dentistry",
      "Public Health Dentistry",
      "Oral Pathology",
      "Other / not listed"
    ],
    "MPT (Physiotherapy)": [
      "Orthopaedics",
      "Neurology",
      "Cardiopulmonary",
      "Sports",
      "Paediatrics",
      "Community Physiotherapy",
      "Other / not listed"
    ],
    "MOT (Occupational Therapy)": [
      "Neurology",
      "Orthopaedics",
      "Paediatrics",
      "Mental Health",
      "Occupational Therapy",
      "Other / not listed"
    ],
    "MPH (Public Health)": [
      "Public Health",
      "Epidemiology",
      "Health Policy",
      "Global Health",
      "Biostatistics",
      "Other / not listed"
    ],
    "MHA (Hospital Administration)": [
      "Hospital Administration",
      "Healthcare Management",
      "Other / not listed"
    ],
    "M.V.Sc. (Veterinary Science)": [
      "Veterinary Medicine",
      "Veterinary Surgery",
      "Animal Nutrition",
      "Animal Genetics and Breeding",
      "Veterinary Public Health",
      "Veterinary Pathology",
      "Other / not listed"
    ],
    "M.F.Sc. (Fisheries Science)": [
      "Aquaculture",
      "Fisheries Resource Management",
      "Fish Processing Technology",
      "Aquatic Environment Management",
      "Other / not listed"
    ],
    "M.Sc. Agriculture / Horticulture / Forestry": [
      "Agronomy",
      "Horticulture",
      "Plant Breeding and Genetics",
      "Soil Science",
      "Entomology",
      "Plant Pathology",
      "Agricultural Economics",
      "Agricultural Extension",
      "Forestry",
      "Seed Science",
      "Food Technology",
      "Other / not listed"
    ],
    "M.Arch / M.Plan (Architecture / Planning)": [
      "Architecture",
      "Urban Design",
      "Landscape Architecture",
      "Sustainable Architecture",
      "Conservation",
      "Urban Planning",
      "Regional Planning",
      "Transport Planning",
      "Housing",
      "Other / not listed"
    ],
    "M.Des (Design)": [
      "Fashion Design",
      "Textile Design",
      "Interior Design",
      "Product Design",
      "Industrial Design",
      "Communication Design",
      "Graphic Design",
      "Animation",
      "UI/UX Design",
      "Interaction Design",
      "Visual Communication",
      "Film and Media",
      "Game Design",
      "Fashion Communication",
      "Furniture Design",
      "General",
      "Other / not listed"
    ],
    "MFA / MVA / MPA (Fine / Visual / Performing Arts)": [
      "Fashion Design",
      "Textile Design",
      "Interior Design",
      "Product Design",
      "Industrial Design",
      "Communication Design",
      "Graphic Design",
      "Animation",
      "UI/UX Design",
      "Interaction Design",
      "Visual Communication",
      "Film and Media",
      "Game Design",
      "Fashion Communication",
      "Furniture Design",
      "General",
      "Painting",
      "Sculpture",
      "Music",
      "Dance",
      "Theatre",
      "Other / not listed"
    ],
    "LL.M. (Master of Laws)": [
      "General",
      "Corporate Law",
      "Criminal Law",
      "Constitutional Law",
      "International Law",
      "Intellectual Property Law",
      "Human Rights Law",
      "Business Law",
      "Tax Law",
      "Cyber Law",
      "Labour Law",
      "Environmental Law",
      "Other / not listed"
    ],
    "M.Ed (Master of Education)": [
      "Education",
      "Special Education",
      "Educational Technology",
      "Educational Administration",
      "Other / not listed"
    ],
    "M.P.Ed (Physical Education)": [
      "Physical Education",
      "Sports Science",
      "Other / not listed"
    ],
    "MSW (Master of Social Work)": [
      "Social Work",
      "Medical and Psychiatric Social Work",
      "Community Development",
      "Human Resource Management",
      "Child and Family Welfare",
      "Other / not listed"
    ],
    "MJMC / MA Journalism and Mass Communication": [
      "Journalism",
      "Mass Communication",
      "Digital Media",
      "Advertising",
      "Public Relations",
      "Film and Television",
      "Other / not listed"
    ],
    "MHM / MTTM (Hospitality / Tourism)": [
      "Hotel Management",
      "Tourism",
      "Hospitality Management",
      "Travel Management",
      "Other / not listed"
    ],
    "M.Lib.I.Sc. (Library and Information Science)": [
      "Library and Information Science",
      "Other / not listed"
    ],
    "M.Stat / M.Math": [
      "Statistics",
      "Mathematics",
      "Other / not listed"
    ],
    "M.Voc (Master of Vocation)": [
      "Software Development",
      "Healthcare",
      "Retail",
      "Hospitality",
      "Logistics",
      "Design",
      "Renewable Energy",
      "Other / not listed"
    ],
    "M.Phil / research qualification (legacy)": [
      "Research specialization — specify exact subject",
      "Other / not listed"
    ],
    "Other / not listed": [
      "Other / not listed"
    ]
  }
};

function validateEducation_(data, intake) {
  if (data.education_catalog !== 20) return;
  const level = intake.last_qualification, course = intake.last_qualification_stream;
  const specialization = intake.specialization;
  const group = Object.prototype.hasOwnProperty.call(EDUCATION_CATALOG, level)
    ? EDUCATION_CATALOG[level] : null;
  if (!group) throw Error('Select your current education level.');

  const other = 'Other / not listed';
  const knownCourse = Object.prototype.hasOwnProperty.call(group, course);
  if (data.education_custom_course === true) {
    if (!course || knownCourse) throw Error('Enter your exact course or select it from the list.');
  } else if (!knownCourse || course === other) {
    throw Error('Select a course or stream for your current education level.');
  }

  const choices = knownCourse ? group[course] : [];
  if (data.education_custom_specialization === true) {
    if (!specialization || specialization === other) throw Error('Enter your exact specialization.');
  } else if (!choices.includes(specialization) || specialization === other) {
    throw Error('Select a specialization for your course.');
  }
}

// ============================================================================
// 14 | DIRECTORY
// ============================================================================
// EDMIIT V25 — university data; one record per line

const DIRECTORY_ = [
  {"id": 1, "name": "University of East Anglia (UEA)", "country": "United Kingdom"},
  {"id": 2, "name": "University of West London (UWL)", "country": "United Kingdom"},
  {"id": 3, "name": "University of East London (UEL)", "country": "United Kingdom"},
  {"id": 4, "name": "Aston University", "country": "United Kingdom"},
  {"id": 5, "name": "Birmingham City University (BCU)", "country": "United Kingdom"},
  {"id": 6, "name": "University of Lancashire (UCLan)", "country": "United Kingdom"},
  {"id": 7, "name": "University of Wolverhampton", "country": "United Kingdom"},
  {"id": 8, "name": "University of Sunderland (Main Campus)", "country": "United Kingdom"},
  {"id": 9, "name": "University of Sunderland in London", "country": "United Kingdom"},
  {"id": 10, "name": "University of Hull (London Campus)", "country": "United Kingdom"},
  {"id": 11, "name": "The University of Law", "country": "United Kingdom"},
  {"id": 12, "name": "University of Staffordshire", "country": "United Kingdom"},
  {"id": 13, "name": "Queen's University Belfast", "country": "United Kingdom"},
  {"id": 14, "name": "University of Reading", "country": "United Kingdom"},
  {"id": 15, "name": "University of Sheffield", "country": "United Kingdom"},
  {"id": 16, "name": "University of South Wales (USW)", "country": "United Kingdom"},
  {"id": 17, "name": "University of Kent", "country": "United Kingdom"},
  {"id": 18, "name": "University of Portsmouth", "country": "United Kingdom"},
  {"id": 19, "name": "University of Hertfordshire", "country": "United Kingdom"},
  {"id": 20, "name": "Teesside University (Main Campus)", "country": "United Kingdom"},
  {"id": 21, "name": "Leeds Trinity University", "country": "United Kingdom"},
  {"id": 22, "name": "Teesside University (London Campus)", "country": "United Kingdom"},
  {"id": 23, "name": "UWE Bristol (University of the West of England)", "country": "United Kingdom"},
  {"id": 24, "name": "University of Bradford", "country": "United Kingdom"},
  {"id": 25, "name": "London South Bank University (LSBU)", "country": "United Kingdom"},
  {"id": 26, "name": "University of the West of Scotland (Scotland Campuses)", "country": "United Kingdom"},
  {"id": 27, "name": "University of the West of Scotland (London Campus)", "country": "United Kingdom"},
  {"id": 28, "name": "Liverpool Hope University", "country": "United Kingdom"},
  {"id": 29, "name": "Middlesex University London", "country": "United Kingdom"},
  {"id": 30, "name": "Bath Spa University", "country": "United Kingdom"},
  {"id": 31, "name": "Cardiff Metropolitan University", "country": "United Kingdom"},
  {"id": 32, "name": "Prifysgol Bangor University", "country": "United Kingdom"},
  {"id": 33, "name": "University of Essex", "country": "United Kingdom"},
  {"id": 34, "name": "Leeds Beckett University", "country": "United Kingdom"},
  {"id": 35, "name": "Oxford Brookes University", "country": "United Kingdom"},
  {"id": 36, "name": "University College Birmingham (UCB)", "country": "United Kingdom"},
  {"id": 37, "name": "Edinburgh Napier University", "country": "United Kingdom"},
  {"id": 38, "name": "University of Greenwich", "country": "United Kingdom"},
  {"id": 39, "name": "University of Dundee", "country": "United Kingdom"},
  {"id": 40, "name": "Ravensbourne University London", "country": "United Kingdom"},
  {"id": 41, "name": "Sheffield Hallam University", "country": "United Kingdom"},
  {"id": 42, "name": "Coventry University (Main Campus)", "country": "United Kingdom"},
  {"id": 43, "name": "Coventry University London", "country": "United Kingdom"},
  {"id": 44, "name": "Coventry University Scarborough", "country": "United Kingdom"},
  {"id": 45, "name": "Berlin School of Business and Innovation (BSBI) - Paris Campus", "country": "France"},
  {"id": 46, "name": "Constructor University", "country": "Germany"},
  {"id": 47, "name": "University of Europe for Applied Sciences (UE)", "country": "Germany"},
  {"id": 48, "name": "Hochschule Fresenius University of Applied Sciences", "country": "Germany"},
  {"id": 49, "name": "mdh University of Applied Sciences (Mediadesign Hochschule)", "country": "Germany"},
  {"id": 50, "name": "CBS International Business School", "country": "Germany"},
  {"id": 51, "name": "SRH University (SRH Universities)", "country": "Germany"},
  {"id": 52, "name": "Rochester Institute of Technology (RIT Dubai)", "country": "United Arab Emirates"},
  {"id": 53, "name": "Amity University Dubai", "country": "United Arab Emirates"},
  {"id": 54, "name": "Northwood University (UAE Program Center)", "country": "United Arab Emirates"},
  {"id": 55, "name": "University of West London (Spain Partner Campus)", "country": "Spain"},
  {"id": 56, "name": "Webster Leiden Campus", "country": "Netherlands"},
  {"id": 57, "name": "Wittenborg University of Applied Sciences", "country": "Netherlands"},
  {"id": 58, "name": "Tio Business School", "country": "Netherlands"},
  {"id": 59, "name": "LaSalle College Montréal", "country": "Canada"},
  {"id": 60, "name": "University of New Brunswick (UNB)", "country": "Canada"},
  {"id": 61, "name": "Cambrian College", "country": "Canada"},
  {"id": 62, "name": "NAIT (Northern Alberta Institute of Technology)", "country": "Canada"},
  {"id": 63, "name": "Capilano University", "country": "Canada"},
  {"id": 64, "name": "Trinity Western University (TWU)", "country": "Canada"},
  {"id": 65, "name": "Durham College", "country": "Canada"},
  {"id": 66, "name": "Alexander College", "country": "Canada"},
  {"id": 67, "name": "University Canada West (UCW)", "country": "Canada"},
  {"id": 68, "name": "George Brown Polytechnic (George Brown College)", "country": "Canada"},
  {"id": 69, "name": "Saskatchewan Polytechnic", "country": "Canada"},
  {"id": 70, "name": "Trent University", "country": "Canada"},
  {"id": 71, "name": "Monash University", "country": "Australia"},
  {"id": 72, "name": "Macquarie University", "country": "Australia"},
  {"id": 73, "name": "Western Sydney University", "country": "Australia"},
  {"id": 74, "name": "Swinburne University of Technology", "country": "Australia"},
  {"id": 75, "name": "Charles Darwin University (CDU)", "country": "Australia"},
  {"id": 76, "name": "UNSW Sydney (University of New South Wales)", "country": "Australia"},
  {"id": 77, "name": "Le Cordon Bleu Melbourne", "country": "Australia"},
  {"id": 78, "name": "Flinders University", "country": "Australia"},
  {"id": 79, "name": "University of Canberra (Sydney Hills Campus)", "country": "Australia"},
  {"id": 80, "name": "University of Canberra (Canberra Main Campus)", "country": "Australia"},
  {"id": 81, "name": "Victoria University (Brisbane Campus)", "country": "Australia"},
  {"id": 82, "name": "Victoria University (Sydney Campus)", "country": "Australia"},
  {"id": 83, "name": "University of Tasmania (Melbourne Campus)", "country": "Australia"},
  {"id": 84, "name": "University of Tasmania (Sydney Campus)", "country": "Australia"},
  {"id": 85, "name": "University of the Sunshine Coast (UniSC)", "country": "Australia"},
  {"id": 86, "name": "James Cook University (JCU)", "country": "Australia"},
  {"id": 87, "name": "CHS - ECA College of Health Sciences", "country": "Australia"},
  {"id": 88, "name": "HELI - Higher Education Leadership Institute", "country": "Australia"},
  {"id": 89, "name": "APIC - Asia Pacific International College", "country": "Australia"},
  {"id": 90, "name": "Auckland University of Technology (AUT)", "country": "New Zealand"},
  {"id": 91, "name": "Victoria University of Wellington (Te Herenga Waka)", "country": "New Zealand"},
  {"id": 92, "name": "Otago Polytechnic", "country": "New Zealand"},
  {"id": 93, "name": "Unitec Institute of Technology", "country": "New Zealand"},
  {"id": 94, "name": "Eastern Institute of Technology (EIT)", "country": "New Zealand"},
  {"id": 95, "name": "Manukau Institute of Technology (MIT)", "country": "New Zealand"},
  {"id": 96, "name": "Toi Ohomai Institute of Technology", "country": "New Zealand"},
  {"id": 97, "name": "Wintec (Waikato Institute of Technology)", "country": "New Zealand"},
  {"id": 98, "name": "UCOL (Universal College of Learning)", "country": "New Zealand"},
  {"id": 99, "name": "Ara Institute of Canterbury", "country": "New Zealand"},
  {"id": 100, "name": "Southern Institute of Technology (SIT)", "country": "New Zealand"},
  {"id": 101, "name": "IPU New Zealand (International Pacific University)", "country": "New Zealand"},
  {"id": 102, "name": "NZMA (New Zealand Management Academies)", "country": "New Zealand"},
  {"id": 103, "name": "Future Skills Academy", "country": "New Zealand"},
  {"id": 104, "name": "Yoobee College of Creative Innovation", "country": "New Zealand"},
  {"id": 105, "name": "Whitecliffe College", "country": "New Zealand"},
  {"id": 106, "name": "ATMC New Zealand", "country": "New Zealand"},
  {"id": 107, "name": "Aotearoa International College of Auckland (AICA)", "country": "New Zealand"},
  {"id": 108, "name": "PIHMS (Pacific International Hotel Management School)", "country": "New Zealand"},
  {"id": 109, "name": "Whitireia and WelTec", "country": "New Zealand"},
  {"id": 110, "name": "AGI Education", "country": "New Zealand"},
  {"id": 111, "name": "Auckland Institute of Studies (AIS)", "country": "New Zealand"},
  {"id": 112, "name": "Healthcare Academy of New Zealand (HANZ)", "country": "New Zealand"},
  {"id": 113, "name": "Florida Atlantic University", "country": "United States"},
  {"id": 114, "name": "Central Michigan University", "country": "United States"},
  {"id": 115, "name": "Indiana Wesleyan University", "country": "United States"},
  {"id": 116, "name": "University of Memphis", "country": "United States"},
  {"id": 117, "name": "Kennesaw State University", "country": "United States"},
  {"id": 118, "name": "Southern Utah University (SUU)", "country": "United States"},
  {"id": 119, "name": "University of Tennessee Health Science Center", "country": "United States"},
  {"id": 120, "name": "Curry College", "country": "United States"},
  {"id": 121, "name": "University of Tennessee at Martin (UT Martin)", "country": "United States"},
  {"id": 122, "name": "Duquesne University", "country": "United States"},
  {"id": 123, "name": "Post University", "country": "United States"},
  {"id": 124, "name": "Washington University of Science and Technology", "country": "United States"},
  {"id": 125, "name": "Radford University", "country": "United States"},
  {"id": 126, "name": "Southern Methodist University (SMU)", "country": "United States"},
  {"id": 127, "name": "San Francisco State University", "country": "United States"},
  {"id": 128, "name": "Middle Tennessee State University (MTSU)", "country": "United States"},
  {"id": 129, "name": "Troy University", "country": "United States"},
  {"id": 130, "name": "Concordia University Chicago", "country": "United States"},
  {"id": 131, "name": "South University", "country": "United States"},
  {"id": 132, "name": "Illinois Institute of Technology (Illinois Tech)", "country": "United States"}
];

// ============================================================================
// 15 | DIAGNOSTICS
// ============================================================================
// EDMIIT V25 — setup and independent admin diagnostics

function setupEdmiit_(){
  const p = props_();
  const l = LockService.getScriptLock();
  l.waitLock(30000);
  try{
    let ss = p.getProperty('V14_SHEET_ID')?SpreadsheetApp.openById(p.getProperty('V14_SHEET_ID')):SpreadsheetApp.create('EDMIIT V14 — Private Operations');
    p.setProperty('V14_SHEET_ID',ss.getId());
    Object.keys(SCHEMA).forEach(n => {
      let s = ss.getSheetByName(n) || ss.insertSheet(n);
      if(s.getLastRow() === 0){
        s.getRange(1,1,1,SCHEMA[n].length).setValues([SCHEMA[n]]);
        s.setFrozenRows(1);
      } else {
        const expected = SCHEMA[n],actual = s.getRange(1,1,1,expected.length).getValues()[0];
        if(JSON.stringify(actual) !== JSON.stringify(expected)){
          const priorLengths={Enquiries:expected.length-2,Loans:expected.length-2,Sessions:5,Applications:5,Plans:5,Fees:6,Intake:expected.length-1,Documents:expected.length-1};
          const oldLength=priorLengths[n];
          if(!oldLength || actual.slice(0,oldLength).some((v,i)=>v!==expected[i]) || actual.slice(oldLength).some(v=>v!==''))throw Error('Schema mismatch: '+n);
          s.getRange(1,oldLength+1,1,expected.length-oldLength).setValues([expected.slice(oldLength)]);
        }
      }
    });
    if(!p.getProperty('V14_DRIVE_ID'))p.setProperty('V14_DRIVE_ID',DriveApp.createFolder('EDMIIT V14 — Private Documents').getId());
    if(!p.getProperty('V14_SECRET'))p.setProperty('V14_SECRET',Utilities.getUuid()+Utilities.getUuid()+Utilities.getUuid());
    p.setProperty('V14_SITE','https://www.edmiit.in/');
    SpreadsheetApp.flush();
    console.log('Private spreadsheet: '+ss.getUrl());
    console.log('Private folder ID: '+p.getProperty('V14_DRIVE_ID'));
  } finally{
    l.releaseLock();
  }
}
function setupEdmiit(){
  if(String(Session.getActiveUser().getEmail()).toLowerCase() !== ADMIN)throw Error('Run setup from the EDMIIT admin Google account in the script editor');
  return setupEdmiit_();
}

// V25 upgrade for the existing production database. Refuse to create replacement storage.
function upgradeV25() {
  requireEditorAdmin_();
  const p=props_();
  if(!p.getProperty('V14_SHEET_ID')||!p.getProperty('V14_DRIVE_ID')||!p.getProperty('V14_SECRET'))throw Error('Existing production storage is missing. Restore original configuration before upgrading.');
  setupEdmiit_();
  return checkDatabase();
}

// Fast ping shows liveness only; it intentionally calls no Sheets, Drive or Mail services.
function releaseInfo_(ok, mode) {
  return {
  ok, mode, service: VERSION, protocol: 16, accountModes: ACCOUNT_MODES,
  publicEnquiries: PUBLIC_ENQUIRIES, studentWorkspace: STUDENT_WORKSPACE,
  performanceRelease: PERFORMANCE_RELEASE, authRelease: AUTH_RELEASE,
  moduleRelease: MODULE_RELEASE, universityCount: DIRECTORY_.length
  };
}
function ping_() {
  try {
    const p = readConfig_();
    return releaseInfo_(!!(p.V14_SHEET_ID && p.V14_DRIVE_ID && p.V14_SECRET), 'ping');
  } catch (_) {
    return releaseInfo_(false, 'ping');
  }
}

// Deep readiness retained at /exec and /api/health. No personal data returned.
function tableCheck_(config, names) {
  if (!config.V14_SHEET_ID) throw Error('Database not configured');
  const ss = SpreadsheetApp.openById(config.V14_SHEET_ID);
  const available = typeof ss.getSheets === 'function'
  ? Object.fromEntries(ss.getSheets().map(sheet => [sheet.getName(), sheet]))
  : null;
  return Object.fromEntries(names.map(name => {
    const sheet = available ? available[name] : ss.getSheetByName(name);
    const expected = SCHEMA[name];
    // A blank header fails comparison without an extra getLastRow request.
    const matching = !!sheet && JSON.stringify(sheet.getRange(1, 1, 1, expected.length).getValues()[0]) === JSON.stringify(expected);
    return [name, matching];
  }));
}
function health_() {
  try {
    const p = readConfig_();
    const ready = p.V14_SHEET_ID && p.V14_DRIVE_ID && p.V14_SECRET &&
    Object.values(tableCheck_(p, Object.keys(SCHEMA))).every(Boolean) &&
    !!DriveApp.getFolderById(p.V14_DRIVE_ID);
    if (ready) MailApp.getRemainingDailyQuota();
    let uploadsReady=false;try{uploadsReady=!!(p.V14_UPLOADS_ENABLED==='YES'&&privateUploadFolder_(p.V14_DRIVE_ID));}catch(_){}
    return {...releaseInfo_(!!ready, 'deep'),uploadsReady,ocrReady:uploadsReady&&ocrAvailable_()};
  } catch (_) {
    return {...releaseInfo_(false, 'deep'),uploadsReady:false,ocrReady:false};
  }
}

// Editor-visible checks are admin-only. They do not send mail or change records.
function requireEditorAdmin_() {
  if (String(Session.getActiveUser().getEmail()).toLowerCase() !== ADMIN) {
    throw Error('Run this check from the EDMIIT administrator Google account');
  }
}
function reportCheck_(name, inspect) {
  requireEditorAdmin_();
  const began = Date.now();
  let result;
  try {
    result = inspect();
  }
  catch (_) {
    result = {ok: false, message: 'Check failed. Verify permissions, configuration and service availability.'};
  }
  const report = {check: name, ...result, serverMs: Date.now() - began};
  console.log(JSON.stringify(report, null, 2));
  return report;
}
function checkRouting() {
  return reportCheck_('Routing', () => {
    const routes = routeRegistry_();
    return {ok: Object.keys(routes).length === 41 && Object.values(routes).every(r => typeof r.handler === 'function'), routes: Object.keys(routes).length};
  });
}
function checkDatabase() {
  return reportCheck_('Database', () => {
    const tables = tableCheck_(readConfig_(), Object.keys(SCHEMA));
    return {ok: Object.values(tables).every(Boolean), tables};
  });
}
function checkOTP() {
  return reportCheck_('OTP readiness', () => {
    const config = readConfig_();
    const tables = tableCheck_(config, ['Users', 'OTP']);
    const quota = MailApp.getRemainingDailyQuota();
    let reservedLast24h = null;
    if (tables.OTP) {
      const otp = SpreadsheetApp.openById(config.V14_SHEET_ID).getSheetByName('OTP');
      const count = otp.getLastRow() - 1;
      const column = SCHEMA.OTP.indexOf('created_at') + 1;
      const cutoff = Date.now() - 86400000;
      reservedLast24h = count > 0
        ? otp.getRange(2, column, count, 1).getValues().filter(cell => Number(cell[0]) > cutoff).length
        : 0;
    }
    return {
      ok: !!config.V14_SECRET && Object.values(tables).every(Boolean) && quota > 0 &&
        reservedLast24h !== null && reservedLast24h < 60,
      tables, remainingMailQuota: quota, reservedLast24h, applicationDailyLimit: 60,
      sendsEmail: false
    };
  });
}
function checkSessions() {
  return reportCheck_('Session storage', () => {
    const config = readConfig_();
    const tables = tableCheck_(config, ['Users', 'Sessions']);
    return {ok: !!config.V14_SECRET && Object.values(tables).every(Boolean), tables};
  });
}
function checkEmail() {
  return reportCheck_('Email quota', () => {
    const remaining = MailApp.getRemainingDailyQuota();
    return {ok: remaining > 0, remainingMailQuota: remaining, sendsEmail: false};
  });
}
// Manual editor-only diagnostic. Sends exactly one non-OTP message to the configured admin.
function sendAdminMailTest() {
  return reportCheck_('Admin inbox mail test', () => {
    if (MailApp.getRemainingDailyQuota() < 1) return {ok: false, deliveryCode: 'MAIL_QUOTA', sendsEmail: false};
    try {
      MailApp.sendEmail({to: ADMIN, subject: 'EDMIIT mail delivery test', body: 'EDMIIT Apps Script V24 mail test. This is not an OTP. Confirm that this message arrived in your inbox.', name: 'EDMIIT'});
      return {ok: true, status: 'Accepted by MailApp; confirm receipt in the admin inbox.', sendsEmail: true};
    } catch (error) { return {ok: false, deliveryCode: mailFailureCode_(error), sendsEmail: false}; }
  });
}
function checkDocuments() {
  return reportCheck_('Documents', () => {
    const config = readConfig_();
    const tables = tableCheck_(config, ['Documents']);
    let restricted=false;try{restricted=!!privateUploadFolder_(config.V14_DRIVE_ID);}catch(_){}return {ok:tables.Documents&&restricted,uploadsEnabled:config.V14_UPLOADS_ENABLED==='YES',storageRestricted:restricted,uploadsReady:tables.Documents&&restricted&&config.V14_UPLOADS_ENABLED==='YES'};
  });
}
function checkChecklist() {
  return reportCheck_('Checklist and tasks', () => {
    const tables = tableCheck_(readConfig_(), ['Checklist', 'Tasks', 'Plans']);
    return {ok: Object.values(tables).every(Boolean), tables};
  });
}
function upgradeV28() { return upgradeV25(); }
function upgradeV29() {
  requireEditorAdmin_();
  const result=upgradeV25();
  if(!result.ok)throw Error('Database readiness failed');
  return enableDocumentUploadsV29();
}
function enableDocumentUploadsV29() {
  requireEditorAdmin_();
  const cfg=readConfig_();
  privateUploadFolder_(cfg.V14_DRIVE_ID);
  if(!tableCheck_(cfg,['Documents']).Documents)throw Error('Documents table is not ready');
  props_().setProperty('V14_UPLOADS_ENABLED','YES');
  return checkDocuments();
}
function enableDocumentUploadsV28() {
  requireEditorAdmin_();
  const cfg=readConfig_();if(!cfg.V14_DRIVE_ID||!DriveApp.getFolderById(cfg.V14_DRIVE_ID))throw Error('Private storage unavailable');
  props_().setProperty('V14_UPLOADS_ENABLED','YES');return checkDocuments();
}
function checkBackendHealth() {
  return reportCheck_('Full readiness', health_);
}

// V30 | Academic OCR: private source, no global lock during conversion.
// Store only structured suggestions; never store the raw OCR text.
const OCR_KINDS_=DOCS.slice();
const OCR_FIELDS_=['student_name','date_of_birth','institution','board','qualification','year','roll_number','cgpa','percentage','marks_obtained','total_marks','grade','subject_results','first_name','middle_name','last_name','father_name','mother_name','gender','nationality','passport_number','certificate_number','school_code','exam_session','gpa','test_name','test_score','student_email','mobile_number','reviewed_scan_at'];
function validateAcademicRecords_(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid academic records');
  const result={};
  for(const kind of Object.keys(value)){
    one_(kind,OCR_KINDS_);
    const row=value[kind];if(!row||typeof row!=='object'||Array.isArray(row))throw Error('Invalid academic record');
    result[kind]={};
    for(const key of Object.keys(row)){one_(key,OCR_FIELDS_);result[kind][key]=txt_(row[key],key==='subject_results'?1500:150,false);}
    if(result[kind].date_of_birth)date_(result[kind].date_of_birth);
    if(result[kind].reviewed_scan_at&&!/^\d{4}-\d{2}-\d{2}T[0-9:.]+Z$/.test(result[kind].reviewed_scan_at))throw Error('Invalid scan reference');
  }
  return result;
}
function parseAcademicText_(raw,kind='ssc'){
  const text=String(raw||'').replace(/\r/g,'').replace(/[\u00a0\t]+/g,' ').slice(0,250000);
  const field=(pattern)=>{const m=text.match(pattern);return m?m[1].trim().slice(0,150):'';};
  const result={};
  const set=(key,value)=>{if(value)result[key]=value;};
  const academic=['ssc','inter','transcripts','cmm','provisional','degree'].includes(kind);
  const labeledName=field(/^(?:name of (?:the )?(?:student|candidate|pupil)|(?:student|candidate|pupil)(?:'s)? name)\s*[:–-]?\s*([\p{L} .'-]{2,100})\s*$/imu);
  set('student_name',labeledName||(academic?field(/^name\s*[:–-]\s*([\p{L} .'-]{2,100})\s*$/imu):''));
  const mobile=field(/^(?:student|candidate|applicant)(?:'s)? (?:mobile(?: number)?|phone(?: number)?)\s*[:–-]\s*(\+?[\d ()-]{7,25})\s*$/im);
  if(mobile&&/\d/.test(mobile))set('mobile_number',mobile);
  set('student_email',field(/^(?:student|candidate|applicant)(?:'s)? e-?mail(?: address)?\s*[:–-]\s*([^\s@]+@[^\s@]+\.[^\s@]+)\s*$/im));
  if(academic||kind==='passport'||kind==='english_test'){
    const dob=field(/(?:date of birth|d\.?o\.?b\.?)\s*[:–-]?\s*(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i);
    if(dob){let iso='';const bits=dob.split(/[\/.-]/);
      if(bits.length===3)iso=bits[0].length===4?dob:[bits[2],bits[1].padStart(2,'0'),bits[0].padStart(2,'0')].join('-');
      else{const parts=dob.split(/\s+/),months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],month=months.indexOf(parts[1]?.slice(0,3).toLowerCase())+1;if(month)iso=[parts[2],String(month).padStart(2,'0'),parts[0].padStart(2,'0')].join('-');}
      try{if(date_(iso)&&iso<=now_().slice(0,10))set('date_of_birth',iso);}catch(_){}
    }
    set('gender',field(/^(?:gender|sex)\s*[:–-]?\s*(female|male|other|[FMX])\b/im));
    set('nationality',field(/^nationality\s*[:–-]?\s*([\p{L} ]{2,50})\s*$/imu));
  }
  if(academic){
    set('father_name',field(/^(?:father(?:'s)? name|name of (?:the )?father|father)\s*[:–-]?\s*([\p{L} .'-]{2,100})\s*$/imu));
    set('mother_name',field(/^(?:mother(?:'s)? name|name of (?:the )?mother|mother)\s*[:–-]?\s*([\p{L} .'-]{2,100})\s*$/imu));
    set('certificate_number',field(/(?:certificate(?: number| no\.?)|serial(?: number| no\.?))\s*[:–-]?\s*([A-Z0-9/-]{3,40})/i));
    set('school_code',field(/(?:school code|institution code)\s*[:–-]?\s*([A-Z0-9/-]{2,30})/i));
    set('exam_session',field(/^(?:month (?:and|&) year of (?:exam(?:ination)?|passing)|exam(?:ination)? session|session)\s*[:–-]?\s*([^\n]{3,80})/im));
  }
  if(kind==='passport'){
    const surname=field(/^surname\s*[:–-]?\s*([\p{L} .'-]{1,100})\s*$/imu);
    const given=field(/^given names?\s*[:–-]?\s*([\p{L} .'-]{1,100})\s*$/imu);
    if(given){const names=given.split(/\s+/);set('first_name',names[0]);if(names.length>1)set('middle_name',names.slice(1).join(' '));}
    set('last_name',surname);if(given&&surname)set('student_name',given+' '+surname);
    set('passport_number',field(/(?:passport (?:number|no\.?))\s*[:–-]?\s*([A-Z0-9]{5,20})\b/i).toUpperCase());
  }
  if(kind==='english_test'){
    set('test_name',field(/^(?:test name|test type|examination)\s*[:–-]?\s*([^\n]{2,80})/im));
    set('test_score',field(/(?:overall band(?: score)?|overall score|total score)\s*[:=–-]?\s*(\d{1,3}(?:\.\d+)?)/i));
  }
  set('institution',field(/^(?:name of (?:the )?(?:school|college|institution|university)|(?:school|college|institution|university)(?: name)?)\b\s*[:–-]?\s*([^\n]{2,150})/im));
  set('board',field(/^(?:board(?: of education)?|examining authority)\b\s*[:–-]\s*([^\n]{2,150})/im));
  set('qualification',field(/^(?:qualification|course|programme|program|degree)\s*[:–-]\s*([^\n]{2,150})/im));
  set('year',field(/(?:year of passing|passing year|year of completion|year of examination)\s*[:–-]?\s*((?:19|20)\d{2})/i));
  set('roll_number',field(/(?:roll(?: number| no\.?)|hall ticket(?: number| no\.?)|registration(?: number| no\.?))\s*[:–-]?\s*([A-Z0-9/-]{3,40})/i));
  set('cgpa',field(/(?:\bcgpa\b|cumulative grade point average)\s*[:=–-]?\s*(\d{1,2}(?:\.\d{1,3})?(?:\s*\/\s*\d{1,2}(?:\.\d+)?)?)/i));
  set('gpa',field(/(?:\bgpa\b|grade point average)\s*[:=–-]?\s*(\d{1,2}(?:\.\d{1,3})?(?:\s*\/\s*\d{1,2}(?:\.\d+)?)?)/i));
  set('percentage',field(/(?:overall percentage|aggregate percentage|percentage)\s*[:=–-]?\s*(\d{1,3}(?:\.\d{1,3})?\s*%?)/i));
  set('marks_obtained',field(/(?:total marks obtained|marks obtained|aggregate marks)\s*[:=–-]?\s*(\d{1,5}(?:\.\d+)?)/i));
  set('total_marks',field(/(?:maximum marks|max\.? marks|marks out of)\s*[:=–-]?\s*(\d{1,5}(?:\.\d+)?)/i));
  set('grade',field(/^(?:overall grade|final grade|grade)\s*[:–-]\s*([A-Za-z0-9+ -]{1,30})\s*$/im));
  const subjectRows=text.split('\n').map(line=>line.trim()).filter(line=>/^(?:english|telugu|hindi|sanskrit|mathematics|maths|physical science|general science|biological science|science|social studies|social science|physics|chemistry|biology|botany|zoology|economics|commerce|civics|history|geography|computer science)\s*[:|–-]?\s+\d{1,3}(?:\.\d+)?(?:\s+[A-Z0-9+.-]+){0,6}$/i.test(line)).slice(0,30);
  if(subjectRows.length)result.subject_results=subjectRows.join('\n').slice(0,1500);
  return result;
}
function ocrAvailable_(){try{return typeof Drive!=='undefined'&&!!Drive.About.get({fields:'kind'}).kind;}catch(_){return false;}}
function scanAcademicDocument_(c){
  const kind=one_(c.d.kind,OCR_KINDS_);
  if(config_('V14_UPLOADS_ENABLED')!=='YES')throw Error('Document storage unavailable');
  const record=own_('Documents',c.uid).find(x=>x.kind===kind);
  if(!record)throw Error('Upload the document first');
  if(record.ocr&&record.ocr.status==='review'&&record.ocr.parser_version===32)return {ocr:record.ocr};
  if(typeof Drive==='undefined')throw Error('OCR service is not enabled. Your document is saved.');
  const folderId=config_('V14_DRIVE_ID');privateUploadFolder_(folderId);
  let temp='',ocr;
  // Limit duplicate conversions for one uploaded file; cache stores no document data.
  const cache=CacheService.getScriptCache(),key='ocr:'+mac_('ocr:'+record.file_id).slice(0,40);
  const reserve=LockService.getScriptLock();reserve.waitLock(2500);
  try{invalidateTable_('Documents');const fresh=own_('Documents',c.uid).find(x=>x.kind===kind);if(!fresh||fresh.file_id!==record.file_id)throw Error('Document changed; scan the latest upload.');if(fresh.ocr?.status==='review'&&fresh.ocr.parser_version===32)return {ocr:fresh.ocr};if(cache.get(key))throw Error('Document scan is already running. Check Personal details shortly.');cache.put(key,'1',180);}finally{reserve.releaseLock();}
  try{
    const blob=DriveApp.getFileById(record.file_id).getBlob();
    const converted=Drive.Files.create({name:'EDMIIT temporary OCR',mimeType:'application/vnd.google-apps.document',parents:[folderId]},blob,{ocrLanguage:'en',fields:'id'});
    temp=converted.id;
    const fields=parseAcademicText_(DocumentApp.openById(temp).getBody().getText(),kind);
    ocr={status:Object.keys(fields).length?'review':'manual',fields,scanned_at:now_(),parser_version:32};
  }catch(_){ocr={status:'manual',fields:{},scanned_at:now_(),parser_version:32};}
  finally{if(temp){try{Drive.Files.remove(temp);}catch(_){try{DriveApp.getFileById(temp).setTrashed(true);}catch(_){console.warn('Temporary OCR document cleanup requires administrator review');}}}}
  const lock=LockService.getScriptLock();lock.waitLock(4000);
  try{
    invalidateTable_('Documents');
    const latest=own_('Documents',c.uid).find(x=>x.kind===kind);
    if(!latest||latest.file_id!==record.file_id)throw Error('Document changed; scan the latest upload.');
    change_('Documents',latest.id,{ocr},c.uid);SpreadsheetApp.flush();
  }finally{try{cache.remove(key);}finally{lock.releaseLock();}}
  return {ocr};
}
function upgradeV30(){
  const upload=upgradeV29();
  if(!ocrAvailable_())throw Error('Enable the Drive API advanced service and authorize the updated manifest.');
  return {...upload,ocrReady:true};
}

function upgradeV32(){return upgradeV30();}
