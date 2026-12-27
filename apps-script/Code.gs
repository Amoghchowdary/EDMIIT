// EDMIIT V56 | SINGLE-FILE GOOGLE APPS SCRIPT BACKEND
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
const PERFORMANCE_RELEASE = 56;
const AUTH_RELEASE = 25;
const MODULE_RELEASE = 56;
const DOCUMENT_POLICY = 'one-time-per-type-v1';
const JOURNEY_RELEASE = 46;
const ADMIN_OPERATIONS_RELEASE = 47;
const INTERNSHIP_RELEASE = 56;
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
Enquiries: ["id","name","email","country","level","status","created_at","mobile_number","request_id","destination"],
Loans: ["id","uid","name","email","country","amount","admission","status","note","created_at","mobile_number","request_id"],
Intake: ["id","uid","first_name","middle_name","last_name","passport_number","date_of_birth","email","mobile_number","nationality","destination","study_level","last_qualification","last_qualification_stream","specialization","target_programme","target_intake","university_id","passport_status","target_university","onboarding_completed_at","consent_at","academic_records","profile_photo"],
Profiles: ["id","uid","qualification","subject","study_level","preferred_country","intake"],
Applications: ["id","uid","country","programme","status","created_at","updated_at","deadline","closed_at","source","follow_up_date","follow_up_note","history"],
Checklist: ["id","uid","key","status","note"],
Fees: ["id","uid","label","currency","amount_minor","status","scholarship_minor"],
FeeReceipts: ["id","uid","fee_id","reference","amount_minor","paid_at","created_at"],
Plans: ["id","uid","counsellor","next_step","deadline","assessment_status","assessment_data","assessment_updated_at","last_message_seen_id","journey"],
Tasks: ["id","uid","title","detail","deadline","status"],
Documents: ["id","uid","kind","file_id","ext","size","uploaded_at","status","note","ocr"],
Drafts: ["id","uid","kind","data"],
Messages: ["id","uid","sender","body","created_at","attachment","client_request_id"],
Audit: ["id","actor","action","created_at"],
StudentOps: ["id","uid","student_id","counsellor_id","updated_at"],
Counsellors: ["id","name","email","mobile","active","created_at","updated_at"],
InternshipProfiles: ["id","uid","profile","updated_at"],
InternshipPosts: ["id","roleId","sector","title","description","responsibilities","eligibility","location","mode","duration","compensation","deadline","status","revision","created","updated","published"],
InternshipApplications: ["id","uid","jobId","jobTitle","jobSector","jobRevision","availability","motivation","status","created","updated","history"],
InternshipEnquiries: ["id","requestId","name","email","phone","education","industry","message","status","created","updated"]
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
    if (typeof raw !== 'string' || raw.length > 14500000) throw Error('Invalid request body');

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
      JSON.stringify(data).length > (['/api/intake/upload','/api/intake/message','/api/intake/photo'].includes(path) ? 14000000 : path === '/api/intake/ocr' ? 1250000 : 65000)) {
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
    'POST /api/student/activity': protectedRoute(studentActivity_, 'student', true),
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
    'GET /api/intake/attachment': protectedRoute(downloadAttachmentV42_, 'both', true),
    'GET /api/intake/photo': protectedRoute(readPhotoV42_, 'student'),
    'POST /api/intake/photo': protectedRoute(savePhotoV42_, 'student', true),
    'GET /api/intake/admin': protectedRoute(adminIntake_, 'admin'),

    'GET /api/admin': protectedRoute(adminWorkspace_, 'admin'),
    'GET /api/admin/operations': protectedRoute(adminOperationsV47_, 'admin'),
    'POST /api/admin/student-id': protectedRoute(adminStudentIdV47_, 'admin', true),
    'POST /api/admin/counsellor': protectedRoute(adminCounsellorV47_, 'admin', true),
    'POST /api/admin/allocation': protectedRoute(adminAllocationV47_, 'admin', true),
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
    'POST /api/intake/review': protectedRoute(reviewDocument_, 'admin', true, false, true),
    'GET /api/internships/catalogue': publicRoute(c => ({sectors:INTERNSHIP_CATALOGUE_.sectors})),
    'GET /api/internships/jobs': publicRoute(i56Jobs_),
    'GET /api/internships/job': publicRoute(i56Job_),
    'POST /api/internships/enquiry': publicRoute(i56Enquiry_,true),
    'GET /api/internships/me': protectedRoute(i56Me_,'candidate',false,true),
    'GET /api/internships/bootstrap': protectedRoute(i56CandidateBootstrap_,'candidate',false,true),
    'POST /api/internships/profile': protectedRoute(i56SaveProfile_,'candidate',true,true),
    'GET /api/internships/applications': protectedRoute(i56Applications_,'candidate',false,true),
    'POST /api/internships/applications': protectedRoute(i56Apply_,'candidate',true,true),
    'POST /api/internships/withdraw': protectedRoute(i56Withdraw_,'candidate',true,true),
    'GET /api/internships/admin/bootstrap': protectedRoute(i56AdminBootstrap_,'admin'),
    'GET /api/internships/admin/templates': protectedRoute(c => INTERNSHIP_CATALOGUE_,'admin'),
    'GET /api/internships/admin/jobs': protectedRoute(i56AdminJobs_,'admin'),
    'POST /api/internships/admin/jobs': protectedRoute(i56SaveJob_,'admin',true),
    'GET /api/internships/admin/candidates': protectedRoute(i56AdminCandidates_,'admin'),
    'GET /api/internships/admin/applications': protectedRoute(i56AdminApplications_,'admin'),
    'GET /api/internships/admin/enquiries': protectedRoute(i56AdminEnquiries_,'admin'),
    'POST /api/internships/admin/status': protectedRoute(i56AdminStatus_,'admin',true),
    'POST /api/internships/admin/enquiry-status': protectedRoute(i56AdminEnquiryStatus_,'admin',true)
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
      route.role === 'candidate' && u.role!=='candidate' ||
      route.role === 'any' && !['student', 'candidate', 'admin', 'enquiry'].includes(u.role)) {
    throw Error('Access denied');
  }

  if (student && !route.skipOnboarding && !intakeRecord_(u.id).onboarding_completed_at) {
    throw Error('Complete student onboarding first');
  }

  Object.assign(c, {u, uid: u.id, student, admin});
  const result = route.handler(c);
  if (route.audit) {
    const target=Number(d.uid),record=Number(d.id);
    const refs=(Number.isSafeInteger(target)&&target>0?' / student '+target:'')+(Number.isSafeInteger(record)&&record>0?' / record '+record:'');
    audit_(u.email,path+refs);
  }
  if(student){
    const event={'/api/intake/upload':'uploads','/api/intake/message':'messages','/api/student/request':'actions','/api/student/assessment':'actions','/api/student/task':'actions','/api/student/loan':'actions','/api/intake/corrections':'actions'}[path];
    if(event)try{audit_(u.email,'portal_activity:'+event);}catch(_){}
  }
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
  const e = email_(d.email),p = one_(d.purpose,['student','student-login','student-register','candidate-login','candidate-register','admin','enquiry']);
  if(p === 'admin' && e !== ADMIN || (p.startsWith('student')||p.startsWith('candidate')) && e === ADMIN)authError_('ACCOUNT_MODE','Use the correct account sign-in');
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
  const purpose = one_(data.purpose, ['student-login', 'student-register','candidate-login','candidate-register']);
  accountLimit_(email);
  if (email === ADMIN) return {available: false, message: 'Use the appropriate account sign-in.'};

  const role=purpose.startsWith('candidate')?'candidate':'student';
  const exists = lookupRows_('Users', 'email', email).some(user => user.role === role);
  if (purpose.endsWith('-register')) {
    return exists
      ? {available: false, message: 'This email is already registered. Please sign in.'}
      : {available: true, message: 'Email available. Continue to verify it.'};
  }

  return exists
    ? {available: true, message: 'Account found. Continue to verify your email.'}
    : {available: false, message: 'No account found. Please create an account.'};
}

function checkAccountEligibility_(email, purpose) {
  if (!['student-login','student-register','candidate-login','candidate-register'].includes(purpose)) return;
  const hint = accountCheck_({email, purpose});
  if (!hint.available) {
    authError_(purpose.endsWith('-login') ? 'NO_ACCOUNT' : 'ACCOUNT_EXISTS', hint.message);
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
  const role = purpose.startsWith('student') ? 'student' : purpose.startsWith('candidate') ? 'candidate' : purpose;
  if (purpose === 'enquiry') return {uid: 0, role};

  let user = lookupRows_('Users', 'email', email).find(x=>x.role===role);
  if (purpose.endsWith('-login') && !user) {
    authError_('NO_ACCOUNT', 'No account exists for this verified email. Choose Create account.');
  }
  if (purpose.endsWith('-register') && user) {
    authError_('ACCOUNT_EXISTS', 'An account already exists for this verified email. Choose Sign in.');
  }
  if (!user) {
    user = add_('Users', {
      email, name: role === 'admin' ? 'EDMIIT Operations' : role==='candidate'?'Candidate':'Student',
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
'iVBORw0KGgoAAAANSUhEUgAAASwAAABfCAIAAADd3m35AABPU0lEQVR42u19d5gcxfF2VXXPbLis0ykHlIWQEAKRcxAZk4MJxgST',
'MXwYHME2xuBAsHEQBvuHARsjwICJJiOCSSIjgRASyhnppEu7O9Nd9f3Rs3ubLiiBsDXPPX7waW92Qld11VtvvYXMDF+pAxFFBP57',
'j835BkUEEbc8oo17FwRbjs1voZe+rdKl/6Wsws3BAr+se990d6G/yDcIIMwiIoDRwsJyjsH9enN70F+u9y1rmVt2/i9sA1+Piyz7',
'jWVPgl9YOCoiAqCoYO9lZsuMgERIRAAgANDp3W6eJrrl2HKstw3rL8A3iAizaK0A4Ln/vDflwRcHD+q72w5bjxs1sKGhlrJmKSLG',
'sgAQImGHnqvsnrAhNrlRPPFmkix95a5ty7FBO2F31q4IWGs9TwPABzPmXfebf9z7+KuQCgEUJLzefeu2GTFw1wkjd584erttR/Tt',
'Vdv+hyDGMAAQlk2IthzrGSBtiSC+rJf15YSj1rLb/RYvXX3j7+/7091PpVoCVVNFhCBghTkMIZ2BIACNdb16bDNq4I7jR++8w8gJ',
'22w1bEg/RSp3KmOsgGQNcotFbjHC/6qXtUmMkJkFUCtKZYLJdzx+wx/+uWzucqitUR5ZyzkjQkQiRETLzKGBwEDIQBirjY0Z0n/H',
'CaN33XHrCeOGjdyqfyKh82zbsghGISuW3uEXttRcmPdlBXtFt7kl5vzvN8JSOKTsK2fmXPp3/6OvXHvTfe+/NxuScc/3jDECXHJO',
'FEQARkRFGhFZrDUW0gEEISitqxJDB9RPHDtk153Gbr/tsLEjBlXXVBR+HQOgUtT5jv/Fp0wb97RbNrEtOWG3MMlc/Pna259cfeM/',
'nnr6TVAxrzJhjWU2AJwtS0qhGWOEiSIioggjAoIiIkRlmTmTgnQGBCHpD+hfv/02Q/eauPXOO4zcZvTgutrq/EVvLQMA0QaFrKXL',
'feMawHob5xZYeIsRdrYCcub32fwVv/zdPbdPed6mQlWdBGBro4+AAKAGkBIjzK7Ogv9HLlxFEEBwCCqz4Uwa0gZChiT17V0zZuTA',
'Hbcfs+sOW283dtig/r3yF/oX8fCEQRhQARF8Id+4ZT9cD9jjv8cIO9z9mAmBSDWubfndX/71uz8/vnp5o66qFrJuX+rOsyte24gA',
'CMAIiNknm6vjkyIgECMcGMhkwDD4sape1WOH9dtpu5HbjOy3587jRo8YyJsqRxIQAREglbsBE6aUjm9W73VLivg/YYTMIiBaKQC4',
'855nrrnp7jmzFkJVlef51lgG7o4DK7tWJPqNAABKiYdDBAQUt1ESIgKSsUYa10BL65Dth/z+F5ccesBOltkRAzbK7oEAAGKZibS7',
'OgaQVZ+FHzyZaf3c3/6EeN+RIAB5LnkztIEtG+nm6dHW3QgRhNuL71P/M/1nN/79heffgVhMJ2NihYWFAKXrCKE8rwcjwyuKLYtj',
'V8d8JURC29YGmWDc+GGXnX/caSdMUoQ53HKjvAEAQVSAIABiM2bR+/zRkzD9cbtktmxzePzw7+s+W4sEADqy1i9pa+ryK7YY4ea+',
'E3YP6Ee2rDQBwKzZC6+5aco/HnyRQ6uqq4QNW462AszlfesT2ef/LmuTJSwZUoRo2pogkx4zbsiFZxxz+tcPrEjEQMQyK6U2cLUJ',
'CIhFAVQeAIgYs+At+/5j/MkLavGH8HmzHTLS+/pvvTGHAICwhSiE3nJsvknjl+uAOvGA5XfCsn/gAjxEXNnYdNOf/jX5L482fd6k',
'aiqBwFru8j67dMMdGCGiSJZ5GpUWAdC2tUEQjNth+KVnHXPSUfskkz6AGGNJqQ02BQFmIQRUBGDWLDJv3y/v3Ifz39VBBg2YZFwO',
'/aF/4GWoK8QYJIINA2Phfxjz/GI25431kDfRy+qWETKLAGulQ8P/9/cnfvnHf86fvQSqqj1NNgxz9rHON4MAAAQYJV0IIMAoyCAA',
'ggQgmL0MQSJAQjDpVkinxowb8u1vHX3a8QclEz4AWMtE5C5hA55RZH6ISgDsgjf5tSnw/oP0+XylALUK22zQf6x/2s3+iP1EANhA',
'Hq3nvw9r2YLufMnAjLPDfO71sy+9/+Nf3fXaK+9CMqmTcWsYBFAcXJhtfejGO0NEIiJEBrEsYC3YHORIgASKSBEpAhYRZmZEJKVM',
'OoRMMHpU34vPOfL0kw6qiPsAYAwrVVAYXC8jFGFx/B0LYmc8Ic/fijOfoXRaxQliFWBNGKTCXc6IH/crVdEgJnTo6Jb9Z+NuLJuD',
'2Zdew6aOVjozQmOsM7/pH8279nf3THn0dTBWVyTYsrDIOqZ9ROTKfSY0kM5AaIAMaKysqqyuTCYqq3XMDwKTbk03rm1NN7dBugUA',
'oCJBySRnDLS1Dt964GXnHfeN4/evSMbd7qcUbYSnIxYAkLSANe89wi/dSh+/oE2AnhIkUASZTCZRByfeFN/1mwAAbAXpq2VypZjW',
'/8RuKdxev0WEcm+twMBKPr9+5reuz6TACBExQiSYNREgrmps+vXN9//h9kfamluxppoQ2QqgiEhRcb0jKNX1CgKgDQ20tgIHyfqe',
'244bts+uY/bfZdzQQQ31Pesrq5Mu9WNrM6FpbmpdunzVJ5/Me+2d6S+8+v5HnywbNLD/pd864vQTJ9XWVOQHnxtsfsIgipQAhB8/',
'bR//pZ75giaQhA+CwAaJpDlMDRzlnfFXf8iuYI2jDmyesV839zdXv20vcDtnmo1jaB3vbiMaYTdXfPfadxx3ShU6WwuI5eMXESDC',
'gswEwIaABN1wuLmHsH4hRrERWmZh0VqxyF/veea63z/w2ayFUBnXCq2Jsj9ARkThLh49uRgytNCaArB9+tXutdvY47621/577NCj',
'rgoAZn62ZMashXPnLlu8bNWChYtaWlqJdCzm92qo79uvYZthA8ZuPaR/v7pPZ88f2K937151IGAMk4pe+obGVGxBaQAwC9+y/74e',
'331YhxmKa0EEtkKISNwcBtsd6p95m6rqj9kNsAsy7pcEtHTfGDr/mDBDuWDsq4IeidvQSCEAL3jLznsnDNJ+VQ0N2UX1GiVR4ENF',
'oRCSFgDz2au84ENOrcH6vnrknqp2iLAAMHY78NlwI0QRdo7w2Rff+skN97z66seQSHhx35hQRFyO2J0vc0mfTbVCS3NF356H7L/z',
'N0+YdOAe472Y/ujThS/+54Opr06f9v6suQuXQZt7IhYihJ9AFIgFYUCCiuQ2w3pO+fOVY0cNzGQCz/MQN8YqFwERVIpTnwePX49T',
'/+Cn2jAZA0AQl54iCoSpkA+4MHbSjUgxtgazbrXzC9hE6dZGaFxCFBBmnvryh41rW4jIkQvc7ZCACYJe/Wr3mDgOAJC+iAiz7JPs',
'0pt0/gERQSL+/JPwoavow8dVW5swIEBYWS27nx476lqMVSGLELoKMIhF8uzKmeE/rsCPn1YmQARQYGv72j3Oix/8XdRxtyI2nRtq',
'N0IRIaLPFiy/5oa//X3Ks0aUX1MtzMxihXNAZWfXIQAISiubMdCaHjyi14VnHHbmqQfX1tS88eYn9z089d8vTJs1ZwmkDGgfYgo9',
'IlLgCKJRhkkgBOgiXkAis2jRD646/dofnZ1LUDuxgbL/VNzywwaVhwDhO//kx37iLfgIY0pIAVsAICRABWwDy/aY6xIHfhdYBAyg',
'+tLLgN33PrlPFvwJIgsHYTBm94vmfTQfkjFgBgRgABBQGhpXH3TiHk/e/StjrEu2v0IoUWSWwoBkls80vzs8tmwOVHhIBFZEGMHY',
'FAQTD4+deTd6VQAsgCAWSJsl0+3NX4utmocVMSFCEUQAa9MtodnluOSZf0PtI4BssgWgs0UIJqJ/3P/kZT+6dfmCRkgmQYJg5XLQ',
'Hvg+eh4CkNJAIA7GZGFhcb4ku7kjIaK1K1f0HzLwpzecf8ZJBy1btea2O56+Y8ozs2YtBGMhHsN4QiUJACPckwXA5MeI+ZGPUkQV',
'3vsz5kBe9+C6JiHi3JiIu3RUnm1cEDx0lffGXT4BVMXFWrQMAiLCCsiEGYrBWZMTO54OzILwxcphdWhR3V+ppW4IANj5UJZEMqFq',
'qzHusTUolgQEFfnaglRVVn8paORGOo8FADGp8G/fSqyYA9UVYtLWhAgIAEK+qvW9aY9lev40fvxNYi2SElDAhu+/Ir5mHtRWSRgi',
'GxFgFkSMVXnw6j8zAybED/uh2BBIl4Vz28PgdiSkW5F/sRG6KHT3Xcf/+4Hr1zS1zlu0asHCFXPnz5+3cPnshSsWf54RDrlxFVgL',
'pED74GnQipRTZ0IABNImE0iq7bLvnHrV5acvWrj8mxf+8v4n38w0tkHcp6oKQnBSa9banB2JSCl1NHcXIsKx+KzPlqxpStVVJ9bp',
'xorjT7aoNAKkp90r918RW7VQJTWDSBgQZHsRlYYwaPMq9Nl3+eOPds8dpNgDlnqBTYEQ5u8P67dMi9TrIiqTgA0z1obKorj6rzNN',
'w9aGxoRf3foKigDpzMdPwyevSNJHEzoSZFSAFithQHHCl+/i/S5V9YPEhqS8zMdPqU+fx2SSgwwIC7Q/dBCMV1LqlVt4j29QdX/M',
'W5n5mP+G+5cCHz94QN/BA4o/8eTz7x5yzJUHHb7L2Sft88H0T+fNWzpv4YrFq5qWrW5ra05zqhWMAYWA0KNfw5QpNw4b2PvC7/zu',
'Hw8+CwFDTa1XV8XMRS0VucfYvjwKrjhno0hebPGK5qXLVtVVD7CWiXCd7hmjPZBBadu2OvPAFWrq7XEfoDIOYUgAjOhqlKg0Bpl0',
'ok6dO8UffSDbEEnnLrFzxH+T9tevd/KZb8OI2A69I4GguEAGc6mRgDB/FXg7Ze9aRKJ4cd4bPiICufTerSKntgkApJVON4YL3qT6',
'QcIWlAcznlWpUJQGMQACEq0wREAQUVqvXiSLP4aaAcJcRJ8U4cXLVoWBdfxKQhSHsyKA5erqirq6qlw+2V0jZNcZkY19WCTmad/3',
'IGjt2yN53OF7Hnf4nu6TLa2p5Z+vWbBk1bx5S2Z/tviz+fOXL1r23Su+9ekn8474+lWZljTWVBOgsITGljI/RfIzHCldX4KAQgKg',
'lEo1rnn3ozljRg5gZloXhgpGRQwGUuHcl/nOi2ML3lcVcQHGbJtj1KWhCIJMqrK3vuA+b+helgMiLy88pk72vRw2/VVZuCgMYAFU',
'9CbaE4GvmBZ7WVCC1i5BRyJBIVEAwsgFS4vZNi1DB4oCSLoFPERkEERBjlhcHMETjlUSrMaIOSn5bzwI+LDTfj5n9iIv5rGIKARh',
'sdZTmFnVeNEFx//q6vONtUqpdTDCnGhLVFBiRkTnHYNM2lobhkZrTYSVFYnKisSwwX1h17G5P3/o8VcvPOeXOGiAqvNtaGy0oUnn',
'kVLuP1yLEgICIRCAEIAorUCrjz9ZVBJ4dyOPYgukBFTw/G/woaviQStUJcWGwhZzcQWCkMIgCJIN+qJ7va32EmNAKxHBDhJxLLc3',
'bnTcrBulMFk3fwQA7qbKc81lfUj3m1clQxBAKntHjhUEC70nCgIQKtRVvdpDHF+L09ksd0/AzEqwoq58EMTc1Ba0ZggFhRkkcPRL',
'0sQpTAXSzSWru6q5RC5SESmlWIC0IshCMw6kARQQpdSoEYOqhg5sNdbltZ28DxHBCMhBABJhtlYCC6EBNi5yAFQAYAigpek/b74L',
'cEonHqXMRsQWSdnU6nDKt/XLd+u4B74HJg1IOesSBCHCIMhU9NQX/1NvtZfYEJSm9qumDTeYjRWpboipl6A6pddDAJQrwH6J+MqG',
'PCAAwGG7hwg+AmRhThKK1ikRhCasbPCH7igigB4A4NA9rUxWAoIgyC4cZSBw6zq0pnZwrO84FsCS9E8ACAVJiCyjBUFnMgpBNGsV',
'+YINM0K3mIVdC23R/RK0kw8EAEVGDu83eljPaW/PpmSltL8VyX/rREhIAGAsSyqETABgQEu8urLfoF5DBjT0711XW1XRq2dDMpn0',
'fa+trW3limV1tRU5w+7WgmNDyguXzgj/7xv+Z+/oZEzYgnENRxIl6gBChKFJV9TpC+7TQ/ZiY1DpTbA2cGOZ3LraYcefL00BBLrF',
'gdo4m/wmUdZCAmE9er/M6D35k5exMgmhyRW2iRQoj5tb6JBvUe0QMAEoDcJ6wpHhNnvCzJexogJMGsRxalAAUKmgOcSjz6fKvmIL',
'yPpuwbOIsAizuPpdNpgQcRBPR/6uKyMsrCzl2Vy22718lyGAZdZa777zuGmvfkKVaEx2M2R2IjFEZCxzKs2ZNCgv1qN65IgBE7YZ',
'PH7MwDEjhgwb1r9f34aKuNehL2DpnhsWEEDlBTOesHeemVizXCpj1gQogIC5pn1GACQwJk1JOneKN3xfMSGR17nfWm+a+EYxnnWV',
'n8rBRSUfK5f+uX6xL7DosvFP69gmXqU+5Y+Zmw+Lr1iICR+QhBAFIQwzjRne8dD4wd8HZlBaBAGYVFyfcHPrH76WbFyEcQ+QABCs',
'QBiEawO7x/GxSd8Wa8txFTG3z6HrZCh6P90O73XXQQUCoHIMOjfHpYN3jwCw184Tfus/AkCYzYaV1iLMrRkOGKq90SP77b7T1vvs',
'uu2OE8YMG9pf59+ahEHjXLt8LtUPVg3DOMggKscpRQRXqe9iKbv0kig99Q9y33cSEEo8RjYsImIJgiASc5pi6py/+qMOZGtQ6S4j',
'h3wXnle+gwhpdAkBZrUcN4z20c39JFs+zDKQRSISTPbs+SSnzqwsgkxz58L13uUKKNAd32MHjib/gtfZXhFJ2Ore4/DiJ1ruu0zP',
'fN43VggQKYzXhIedWHH0daArQRhyTCFm1X+Cf/Fj6fuvUHNeVGEGGEILYVW9OuicxOFXISbEJZgo5bJQdAzp0mfbfY+mu/Nc3byW',
'zteHKx5sO3ar2p6JNamQSBOCMYFd3QS+Gj9+1KH773TYpO13GL913M8yBBoXtC18F1bMtavm6VXzafU8aVwCzStMw1Z42mR/9CFs',
'DSnq7oIQRlSCknrgMvXUb7y4L+KDDQEkP3IGAAfNBizqzMn++OPFhN2PQt3SdyIeKKC0QoQIaSzeup0mKhCp0qW0gbuBozogklKU',
'j6Xlf8QYKyL5iqyQK8KWRWFw/bEZF5epbKNM/kOwlpFQdVxPEwDLDMKKVLbs3H5aa62bI9TdJ4Yk1lDfsZWXPBXOfzOY+wamm7B+',
'mDdk11jPrVzLKCDlKVArZqv7jVeXPG3nTwsXvI4tq6FhWGL4Xrp2kEM8EDFibbgnx9lEy1W/oCPgA5hdJx7le5xS36S72N8BrBUQ',
'a2yQG2nWUXRkLQ8e0DB+1OBX3vxUYp5Z2xyrix9xwqSzv37QPnttG/M8ABCbSS14x856Dj54DhfPUKnlvhGUyJsAAngIq+Zl/nBs',
'cPqt3o6n5SKBLt6BMJJi05r52wX+y3epKh8ssAROMDFaEMQAQEyElGoL5JQbkzudATZErbofhzkNAaXI2V06Y1Z8vmZV49rWtrQ1',
'lq2tqEo29KhtaKipTMRzK9JYSxtJwN+1WGqtIxlIgeUrG1d8vqa5qcUaYeFkRbxv79q+veo9z8tes8WowIogwsaW2xLLLyYR4Pb6',
'WMH1O2obi4CIyvLc1jS1rV3bGppQKd2jtqqmOpGVq2RnpUVrxliLAJ5SzpE1tqQaVzWFYYAAtTXVPXtWax0tUWNsqaJs2YACSbEx',
'VkAN3pkG7yxZuRUbGlIkGJXA8vYPxdaIIA3eEQfv6ChgImDDEJVCJAYBEhcpEBFkxRsSMR8lA5wRSeaqbrkHFfM0EcZ9vxQMcy2y',
'3TJC162UqEiAyZBzRSKdxFHM7Hl6+/EjX3zkmbrhI08652vnnXHYtqMGAYAxba3Tn4aZL9GsZ3HZjFgq4zGIT+h5oLOOFAhAECzE',
'vBhw5q6zQ+X525+UT57uYGFaVJpbV6VuOyU24ylV5Yu1jhtYGBug47aa1owc8b3kfpeJDZG6u9MySy4qnvnpwqdfeueV16dPn7lw',
'yYq1zW0pDg0YA8AQ8ysqKxt6VG/Vt8fE8UMn7bPDXjuPjcdjAGBMSLkekHXPo5jF2tDzfCBavab56anvPjX1nQ8+Wrhg6YrGNWtt',
'OnRINXhYW1M5oG/vHSYMP3SfifvtsW3PHlUAEISBVl42uVARRtWV9yHCTmqzxrJWBADvzVzw4MMvTn3lvbkLlzW3hYFlRVhXVTV4',
'cP3eE8ccMmnn3XYao51AZuRu3awEcGp9r7w+/eEnX339vVnzlzQ2rmkNgwCRqiqTA/o1jBnV78Ddxk3aZ4e+feqdKeYnJkVF2mw4',
'zcp9qOjwdGQAeXfuHiyVhkII4LYNBiKXEyEirmhsWtvU5tDFtrZ0JmTIdk7l/akg2iUr1sxZsDwIjeuVcw6EmaurKvr0rJYoJEbo',
'XG1NhENjz7385jv/+ui4idu88NANddXJrFJ2mYCeWZSiR55+7aln/nPZhScP26ofAFhjRFF430X62VsIQCkATwGRAAAzgGAWcWEg',
'BHBtI6IIg0yrrvG//4Lqtx0yAyn31cXfyxaVNk2LwsknxGa9hpUxsQZBELJa3gBCWXq48m1bKrPv2YlTbgNrgHS3N0DrXPLjz715',
'213PP/PKe6nPPwfSEIuDR0CEwjn6DzODsRAYCEJIeKNHDz3xqL3POGnfwf16AohrhlyPeI8QAfHTeUv+dMfj9z366qJ5K8FaiPng',
'KVfscTNzWEQYogtA6te37sQjdrzg7KOHD+1v2WYyZseDLv9o9hIVQ8uM2chKKbRrGo88Zq9/3X61I3A7bxsY89QL01rajCLlQjHL',
'obWSSMYn7T2hpjI589P51/z6rvuffj9sagGtQCnQBITAANZCaCCTgWRsn922/96lxx689wRgcP0AruD07+ffumHyw8+/Oh2aWyFG',
'4HmgtQMfwAhYhiAFNujVr+epxx9w2UXH9e9db60lpaADUTIRJlLzF6987Y2ZSGjCjGUWASJFIPvuNaFfnx5sOdcm4sxjxifzpr39',
'CWqlUCmlBIBZNPGkA7avq6oGBgFWSr34+gcnnPPzNS0ZcLUPJBMCsJE8FKZ9s0YhBSgCqJC0Y+CIhNWevfOPVx66/0QroohEpEMj',
'dKLa/3fPM2efeXWiX0NqyZLvX3nOL350ljGmcwZA7hpCGyKL8vzMtLvpz6f6yVhkeGJz4Jy79mjPEkSHmjgemVYmZYIdj6/41r1o',
'RahcfZkNKj/8fE44+ejEwg8xmQATSsT2FJT8ggSKVtAaBOMnxS54GCkuINDOJegcIxEi9eZ7s35w7V+ff/4dYAVVFVoTIrK1DqKG',
'UhoNIhGxMKcNpIL6fj0uPevQ71xwbCIRC43Rah2oP84FpEN7/e/vu+lP/1qzdBVUVOiEB4jCrsnMFsRmiG5gDgCYTAaam2sbel55',
'2cmXXXS0GLvNfpfMnLNEeYqZJZvSKEV2TeNRR+/10F8jI2RmQDzj2zf97f8ehKqa6JUJg7UgIZjU22/dN3fu4rPPu25NYwvU1Wut',
'oxNG9hDBQ0TKCnJrC0jm7NMOuennF1YlfQBqbGq75Pu/+9u9z4GKU2VSITJbRw2LGI0ScexAxAYWmtv6Du3765+cceox+whbASzl',
'Krlo5dPPlu533I8Wz18BKGDDCApWBK3NO++3/TP331gRjzm3ZaxVRM+8/O4xJ/+gtTkE1OBkuywDCrS2nHDGEffc8j1hYRBP65/+',
'+s6rr/6zauhtQwOgQLnSqjAXADHRkBX3vZJDmQQElKfsipVnnHPM7TddkutW0Z0DdC/+532K14rEMFk99dV3AM4i6qLnX1gsWyLw',
'lBISzjTBE7/wNAoIWutSGpIszIMR/JlXFxdABkBg8StjMOtpu+BtPWgi2CJVJQEOUcXMqjnmd0ckFn+MFXEOA7f3CUBeZVMAEElB',
'Kkj1HeN/83ZQCWDOciQ6RAJdi7MCYpKrr7/rFzc/mEmHurpahK011qgIRiwEp3MAIyIatoBIMUWJxKo1TVf9ePKDj0yd/Nsrdpkw',
'oktflh/yeVp/MHPeuZdPfv2VD6C6wmvoYS1by1nEjsrEMG5QDiJ5HvXquSbky6+67YVpM2791fkxZSFMiU4U1HUK0R0RUUotWrry',
'X0+8Rg29Sau8O0S0qQRV/P6Wh/7+4LOGte7ZYC2bMCwk35B7EtYyoqikB+D95U+Pfjp72WP3XLOqufmoU65+781ZVF+FItYE4gYf',
'REVziLY2ZpaIwkm96pd+3nzaGVe//faMm669gA0TlfJ4mUg9/PhLi2fNifftY6wFqIioNIRQUztj5qLFy1ePHto/Or2wRvX082+0',
'rm6N9x9oQ2YUBEYAIOLKmlenfdrSkqmqioUZ42kdj/mofSJywioC5SUmJNKqbYfMouiXkADZi8difveAGQQA6Ne3jrmNKCmohg8f',
'lMWgBTugNbtdyC0vYUZS4fuP0JIZmPTBMNgo4oTsQ3a1O3K4XFayNCscTCBKN68Npt2jBk0sthQ2oGLhik+DyUcnl34sFXGxIbUn',
'f468QO4/hQitSVfVe+ffrasHcIE9dxgZOonH5tbU6Rfd+NC9z1B9T12pjTHZB23zbh1LW41yRQMGZguole7V992Pl+x/zA/u+N2l',
'xx+xR3fs0Fjraf3Ec2+devbPGptC3aOaLZuIjosoKMIANl9boRS6sFZIKepR//jDL+8/Z27T2gwoErFRkhz9UE5Spf3bQ9YkzIEY',
'TwqWmm41csfdT0EygR4ZY0uLWoXXgFYQALy+fV+c+t6hp/24uaXlvTdn+b3qwzDkiGXGEMmGFeaqIgBgxdrAkkKqq/vtTfdlLE7+',
'5QUmNKqwcMVOcpYFY8q5KYEsOkCElvyE52D+CBphAIB4Io6etpYN26i9EoEE2FpfEzMLi7CbWUSCStDR1HIlC+mSpZSlDQKIo5ea',
'/MvucAk6Szhgn50prqwwMB9+wO6Qa0vrLp4o/MFj2k1kKkheu/5zFgZjUABnvwYm7WqG0SEMyjer5gQ3fy2xaIYkXCmi/EldfT4Q',
'Ut+41eu/nUQwj3QnB1u1tunwk3/80AMv+336EIqJaN9luJdRiRCzsWDBanZOB4xlXVWRsnDi2b/46/0vaK1Llm9RFGo8rZ94/t1j',
'vvmzxrSoqqQJAmaTZ/+Qy88lr2JYpFkubu8O21Rd5SefLl36eRPqWPELdH9KBd1xRCCkAbwSfQdkJKqsQIxCMejUl+euxAQB9ah5',
'+aUP3nt3rq6rCjKZ9ueFUfjaAXCFAMgCltHr3/eWPz7y68kPa0+HxuTfdXTZWgt5DF57WCwALCAZY9tYIP9LXRggZUAqAQnZGhBB',
'JOcuiQgwq8KJ+VfefbBNAKUoB6TOd8K773+GJSnkgcY7/vGEsay6CyoIopLUWl70IfggwsIMkaIoCTBSV0r1yAIWCKVlhaRWOf67',
'iLh9zDYvM5OPr1g2kxIxtAGKILshSdnulWzEC4qCVGiPusrf7lixJkt96DAEzVW506E97ps/f+n5d2I9a0wmyOFjmLdjRPKNREjk',
'NK209pTWShHmwm2k7J+IDUNUhH7srPOvefTp1zyvvB0iIjNr7U17/5OTz/pZIFrF48wC2e7NbPcJZ0MtUkopRVoprUgrUqQQKJKk',
'dHm4sDWM8QR6SsBGYULe027XGssp6QlyLjQpqUe7npu8axYiVDn51+wCiwyYBVgEmK1RFRWUTBppb2mTLOkBEQijk2DOhIiigQcI',
'AGzDUPWIX3nNH994e5avtbU29+Ic4iUIwIJRK0V+hOyoQthBKaD9cH8OQNFkMAJUzlyZiBUIZee4d1I8R4ym9FGuJT0S9CyeSkZl',
'V6EIaK1mfrb43sdewWTcBCElYk8+9Z+X35hBRGUZZLkwNecZGAGCVCzV6rJXdMBdscPOUcERin6i8JQ4tZYzbey0Qa0l0pxaFU4+',
'KTbvXUnGxRqMwBzJe+hZd640Nwdm52MTB/0IbIi50n+nNElrmUhd9pNbpz49ze9ZF2YCzlZos9csSKS1ljCwjavt6kZOp1EALJuW',
'FvP5arO2WUC0IkCUKKrI6rgag4pA+2de/Kv5i1ZorZxfLPDNIojYuKbtGxf8Ym1Ti9KKTViYfES0RQRRpBisTaXt2lbT2GQaW01T',
'yqYzAqAVYTvyRNDes0LF/rtdOtYhKlEYGY3iEMgfd1NaxlBEYphb07aljYMMKuW6bbJVrYK+c5ulMeTD7EqRgHAqY1tabVsbM5NW',
'0Ugfh3UDS65uiSpMh1deezsLFPjELCoBYjHPqtoLbogkZewvz1DzsolcCJ79hAktN6eCwHA6w+k0B4FDX8o9TBTLnAkkCDkIbRBy',
'JpSMCTKBbWkaO3pIvh3qjip+ROqpZ95MrWrWtbWWWWvFBp596Z19dxsnUcGgM75VRFFRkp1i1H6LWIYygaXvWBgABUVAJ0D7uUKs',
'DZuCW0+Of/KiVMTZZlxWCYUaflFlQpEEmczQ8YlT/iRQ0KWVb6xFsYSDhf/1xH/+dMt9uqFnaGy0lNq3AiGtOTCmuaXfwJ4H7LXX',
'rhNHjxo5tKamxhi7dMmK9z/45MXXPnhx2gzTxFhTRYLs0Lac0gRblaz8fGXTZT/76wO3fU9Knp67hp9df9fMGQu9HnVhGAIwCBXm',
'GKyITDrFzW1+feXocQNGjxjes2e9CKxetebjT+bO+OQzs7oFqquV71sr7Xg0QwfTQrCcbxIQlo59FinFqTQEYc9+dYMH9oz7scUr',
'Vs2bt9JY0JVJNuXbeQqeOSIh2rWtmEyMGNG3d6+qIOA581d+vvhzSCRUzLfGAnC+urS1rKp7vPDK+1Nfn7HfbmOdOEv7A2R2qXiZ',
'SLAst0g6IgxhDsInJGE5fNLOTzz15uLlq5UiZMuCixtThm3xXoiAYqorvPqauqhzOpu0m3SwyyETzzzhAGHJCfmUN0IXS7302gdI',
'DMCALKLAj7/54WwoNJYOQ0pXkPXiNpmkNRFDn8rcavuLj0IszHtrRGJF1/VRFQ3iBg6iDW8/13v3aamOiQmiWTFFHR4CQhE7NJWo',
'1mfeRhU9wYTiClDQKTEaERGbW1Pfu+5O8JNZFR1BQmBBEgFRyjNNLf0G9v3u+Wd8/dh9etVXFZxu262OPHgnAHh3+pyb//zwnVOm',
'itbkAdvC3cCwrqt98KEXnzxp0sH7bZ+vrcSWtVZvvPfpLXc+oWrrrBFEEkEUBmEht5C00tqsaerdt+rsi4896ehJo0cN0nnqTCYT',
'vv/x3Hv+9cId901dtbxF1VSyTYNAVqiyeyk9Mrb3s+XHTZw1QGXXrh0zduj3v33i/nuN7927hwJsam579a2Pr7/loeefe0snE1YA',
'ColagrluA9dIG3Bgzj77iPNOPWTrEYOSSV+Aly5f89jT06777T3z5y+jyiRbKBViNEF4533P5IywgCVbcIsMgIDk3HM5pU7pMotz',
'Bb/txg57+cmbmpraFCpCbG0Ldj7s2/MXrKC4JywR+RtAK2VWN552yjG/+un5qUxGKXLCwwICDNU1ScjqTEXDxcpjEkqlMuH02Ysl',
'FhewUV3dj3386bzljU2Uh+mVkteyWzMiM8XqpOdICUodUCczjCQ/0GEDPHACeEmxIZHK/OtH3utTVHVCbNDhs4s43xQGlo673u+/',
'k9gASHVHM9waS4R33ff0rOnzdWVNkXsRFk1gVi07YO+tX3v815ecc0Sv+qrAmtBaVzOw1hpjg9BYIxPGDrvj5svu/ct3K70MZ1pJ',
'F4OoyAKofnXLQ9ZKgZAxAgD8/Dd/y7RlsrBhcWKPaE1j08knHjjt2Vt//qNvjR2zlSaylo21xtrQGOXpHbYbecNPz5321O+OO3J3',
'2/g5EgN2rrRQ7p87fmSkyDY3T9p3/MuP3nDa8fv1610PAFa4uip58L47PHffzy+96BjT1EhaOtLPRUJCUmHm/35z2Z+vv3iH8cOT',
'SV+YQaBf7x7nnHbQy49ev/22W3FrE6livhuLQEXsuZemrV7VnAvp27OxjqwJCjJb7IIsJfm0WkQw1gJIXXVldVWisjJeV5P0HKtO',
'MEc/z71BX+tkwqurTtZWJWuqElVVieqqZHVN0gibHI8k37flJyTufhYuXrFg2eeglbCDUoQ8vXxp48IFKx3Tpyyfs9AmBQFx5N4m',
'EvtAQQWgQCjbPO88lJSE1IigEBVaFNR6wpEiojw//fxN+onrqSIhHCggVZrY5J61UtwahHue5u9xDhgD5ElUQJXO8RhS2NySuvnP',
'D2NcCZtcyTmqfHgqbFx96MG7P3rPLwf1qw+DkK14pHQEzSARKUWeVqSQmcPQnHDEHv+acl1tsgIsoiIXY4hYETbWUmXspZenvfz6',
'h7lZbiysFL37/pxnnnubqpLWWhGOavFIgIoAFVpuXPHjH5x69y3fGdi3PgittSELu9xMEWmlBIGZjbFDBjbcf/v3f/j/jufVawnz',
'WLhS1HtDObFRKcbIgYRypd0s2kWSah05ZuC9d/ysR21VkAmZmQQIkFmMsdbY31x9zlEnHGjbjPJ8QdU+OyAi9QgpbVuDK39w7pmn',
'HBwEGWNsdsdDZsmE4cB+DQ/ceU3vhh4SZgqlUFnAkh9bvGjV2x/Odp/vhHuXr2NUdvhXp9STdsEJRURCzOw0so21AgJIgBh1GuWd',
'3LKIiDHWyQrmDkcazDcVyodV8q/pkzmL001tFLVdAYigQtNqPpmzKGeo5YWV8oQuBYC2O9L0aGDDgoqQkLB495WC3TGn7gukOBWa',
'cfupkfsTYuaDR+DeH2pfizUdSNNEJ2NFEgThgFHxY27EEj3pztmhhPTM1Lc//Wiuisct2/ayP4LSitPBqG1G3PWnH/taZcJQ6Rzs',
'ketpym3ygohKq1Qqvf8u42+54RJua8lLQbLoCwunwn8+9jJkGyaZBQAfeOSVTFNKRQK1mB9Fk6fN2rWXXHLq1d89LTShtewpVdqo',
'gQBEpLWy1gZheO2Pz7ns0lPt2mYVsdUVZmGT/CeHxUJGua/Nf94Swc+Z9M++e1pddTIMQt9TeYixQ1kAQH7x/dPj1QlmoJyFS7vq',
'vk21DR/e/4pzj2JrtdZKtcMmiOBrHQThVgMbLr3wBGnNKKXziCIuMCcI4cOZC6BbDexSbmuXzv4WJZcTSvlwzz2YjuRCuKDw0nEx',
'o8N6w+x5izDMkGAW1gMUQA5mfDoXuqeAIoBgraobgvtcwAE7cEVApBDBzEp7C7phhEgA5PgmGRWjw3+AKmaWTee7LkhgiCTIBgUc',
'oI4lt+cCu9CL0+m3UmVDNFy+G8zMnA099MxbiDHHRkJhFAZnyUSEcuPPL67vUWlZfM8jat/Gs3WKaOPMXVAs7htjTzp670kH7sIt',
'aU1u9UfAPbNAIj71Px+0tAWOckxEmdA89fIb4HsSSSqgg1OQWSllWlr3OXDP668+Lwgz7kuxg/De3RQRKaUs2+uuOmPn3caZ1oz2',
'PMISwQssRM0kF4Bz9K/YDiEiIqfTw0YMOmSfnVhYayp1iUqRNTx6WP89dx4hzatJrLBt1xMiUsqDtrUH7TUmmfBFhAgRBQt79lyA',
'cMRBuyV7VFsT5hB1l6c7rOyzeQuhaw6+QFZ8oiwe1dGfdBSSRwAyZbvEy3QaRsUy7kZvL5WvkgPMmrNc0E/G4ypvYQnx9A8/dY+4',
'rGVLoVQ+EgKb2IHfyWy9G7S1gvKi+oSjJpX8uSMyMiEiZdIGjroqNnQf27oyc8eZ8abF4nlgI0iaAAmwNCMlpW3KyBE/8IftDdaC',
'Ut2fHkWKWlLpN96ZJfEKsUhCDOREqknANK0ZP27Y/nuOD0OLAja0NhAbiglsGNowtMawMRwaNiGHAbvfsBVjLFv+1imHojBCvvqO',
'iDD6etasRbM+XejGYCmiOfOWfjRnESWTWUySARgFEIRt6Pv4i6vO9AgJtQsvBbu4QUUEgjGtbrj6bN/XwHmevQhYl6K3CQLsavbC',
'6CBKEiAiSAcTxg2rrkowMxKVHVPlRDx33nYUZFJAtkw7P9LE7Uc4sUIRFKEiGJYIQWTooF4jh/aRdCZXOwSgqDkL7YrlK9pvpJ1N',
'WopBUBYtKN4c0QEq0iHaj2VbvKTDf8yPKKkbwt26FDV2/9HUuBokNWHs4Bf/8wZQHBisWJ2saGtrLWyd6qIDB0TQr/K/+bfU74+I',
'L/qIKuICBtgR1rgwsRQAEkVk2KRDOfq7iUN/yBJmplwc/3SaVMTEhCRdmJG0ZcKx+yYmfY/Z4LpM7XVjeT6dvXDhggUU89gWwBUM',
'grHkvAXLd5n0bUDdHvXnOdeocQ5sFOBEu6NmtsI2CAJKkDGm8KWIIhW2Nb/zwaztxw8zxnqe/njWgrbm0KuMO3JTO4ahlFm7et9D',
'd91l/AgTslKq+z24SpE1do+JWx+w/7gnHnlVVVVZlhILLKlE5Lgh2Xi4falbGTpkQFRJUsWYc5RDESDC0CEDgWKAhJglf0UmGmI8',
'NnTwgLJLKYe6W+aEr/v27/PeO58RYTE/hyCTzpSDWMpioMhCYIsEkR2jsyvajxQ/mCz/Ajb80EV2j4ialIDcdM153zn32Fff/uTj',
'd9/HioRJBfvuMf4Hl57eq1dNtrLbne9HQA029HoOhW8/nrrzLH/m8zrmofaiXlGXKCMTEYhHbGxzkIon8ZRfJfa/FACDF/8Qe+1e',
'VZFgG3SCIIMQIArbTG1P/+Q/IMYQTDcbBfPgKJy3aHm6pcWrrjU5BisAogIA0LqxKdO4al6enAGWeemF6g4Fv4x5ee8wyyxHBOIZ',
'M+flQLZP5iyC0GYvKZoyIABAHoA6/sh9QICFFVC3/UtW/FfgmIN3e+KhqVii3EUAVqBUwYGEgA0TSeTWRbJcpLqaio74Ivm/qa1L',
'gIfCkBWRdMknCrPSqqaqsiycWSQvH4vFoVAj082vBY563xjbkU92De9YUKJwabqUs/giyLTsrtdJFSfvnWLBBgsMAIxdi4XoMiVU',
'BATs3au+d6/6cWOHnXTs/pkg8LTqUVvheupco162/6DDr2h/E6TZGq9+K33pvzMv3cbP34zLZnsMpF0PM4CAGMsS2mTC7vI1ffD3',
'vME7gUA490W5/8fke2xNbh5H4Sbc3gmFSDYV4MnX6D5jxISo122QtbvaRcubIMSSqCxL4tKEXqwdXMGO8/+yfVdSWgtGYQRSS1d8',
'7rBZAFi4cBlIkO0TbddHtdb6tTW7bjcG0GFe6zikiRAQJo4bHa+pStuSAq+Uz36kfHjj2si6JRYs7LguJduU4zlxt07CbMopxLXT',
'pPMDUCz7uWihIBYCn1Aqa1ZuJylrhwU5bH4jW3s9NCvz2ilDU3dU8RMRZqsV9uxRAVDpXohlwaxmYXvpRdgxivLcf2FnnQAqLcJI',
'fnyfi8zE48MPH+eZz+CiGdi6moEolpT6ITBiFxp3WGzARAIQE3DYmrn7onimheMeWtsB1zMCjEApaQ3MjkfE9viWWANKS1fKq0XS',
'ae72V69aC+QjKgBbxsNJsaxb1xWmkpMUvTABAdStbelctWnFypXOOAto04gSpHr1q+ndUA8ghO3EoO5uhgAg0Kd3XX193eLlregp',
'ABOR8BxMWqJV4wixubQiex3Q3qjZgRRy/orKtkVIQYyQZ0NdFAk6QByivyLMTvNqRygi1KQQ7c/L0rA8Y0Y6eolYOpCpcM/riIOT',
'hbS6Cht1x46TdJTk5I4ATYYzKeEIzaR4gjwfKI4qP7MAZFNgjZhLf0WspcreiV3PlF3PlKANMk0sgn4S4zUUXb8Fa1H7qXu/k5g3',
'XVXExJji9URRTBRhdoTEJl3X4B33KxQVgSllUhzodMcWALBB6HJLwHyeFDs5SsF1WDFlX1o5V6AApKWpRQTYGgAPAEF5gARsJBtu',
'EKCY1oRfoTUBlHYddTfvrayKV1QmYXmzY+EUD1coSe2Ior65nOaloIOCum4d6NRHSEGjXWE8VaZhtewiFoB8/aWu2CBZDqo7HwNQ',
'DibsXsm+ZH+GsvybLGTavt+vS05YsMVkWoKlH1HjXFy9zKyczavmY8sKSLdg0EbWiCArhYkK9ONQ0ZNrB2LtVtR3OA2aoBqG5MTL',
'xBrJmxWOiKg0MIswIqGfBD+ZpfOwOIUIZtB+8O7D3tRbVSImxhS/ABRH9855GSIIA4bjr1UNW4sxqHW2YRy7bSN5ZR+gwom8kost',
'ENxwyfZJ3Z3LCHZI0cwDgxEsYihsJAvtaC8G5EcEAWEAAmBAAtIZo22nSyZ/+RYvZdfQY1lsQQWwY65FOX8j4qYf5Qd2RV+Ul851',
'7rOk8yS2o4J7SR2hXMwj2EGZQkorEF1dJELHiwm7sl7pxkLU5R0mAqebw7nT6O0HaNYLqhV8DzAJQBEP2cmES5MgAzCIAWBgBKmp',
'Sw/YGofuo7beT221M8UqGQAd1IjUPooJleTVUlyFCFAhC5AyjXPt3Rcn0IhoLP98s+MGnIREqwl2PDy5y1nCoRsj0SktrgB8K1oR',
'NbVVgOB6psBNBYk4BCIAYgxYC+hJNpcVFGAuJnxJfmpYhIZKgSd1ncitqXgyQQiECgCSFZXADGAj9FhAkAQQvWTjWmlqaulRXc+A',
'qvM8vNSiBIhgxYrVK1etAq3cmLr2FI+w40WF7RE1Ut50hC4mt2G7EOs6b9x5nQCdGixF10/QHvVxREKWUgAvbzqV6o49IXYZ8neA',
'9FDEEFq3EkVR7KRr+lbse6Hse6Fd+pH98FH7zv1qwTvKCsR8UD6IBbbo8E1P0EcERcASrPVmvcofvWqfui7oPVq2O1ztdIrXbzsE',
'EDYRj7YkYJH2RIKBlHnkx3rVQqnwwNoubgERrITJ+thR1yOQgM0z2nXYCXOvvE+fHqBsdhId5sIwIs2ta79/+TcO32+HdGiUcokx',
'OkkVgcL8TAqsjTAn5xjJckUSHG48AgJb09DQg7MoWn3POjChGx0s7XwrUF68ubHl41lzB/fvIdKRGZZxNFn4V0Tgo48XrFm1SlXW',
'lGTZ2GHVumRbiLa5dR2ktp6KjxEMBB1TDrtt2cWuOXoxeSSeomXhQiQuN5rQKeF3VdzYsIEwIgwsSOT1HeP1HcP7XWw+fjF4606a',
'8ZjX1oKxuFgE5vbOZLDO24qH6IMH7C2byU/MNK/cmtnuGNrzAn/wTi5AhRKVQacUhsygVPqD++n1e7yqBLMRhPzCUJkhZEhhKpBT',
'fqB7j3Ys7cJgo8PxSR0R7nr3qgEfQZiQOK+wiwQg2LSmdfedxsCmOUTEadAN7lcLnGKuAlSY//qRIWx+4LEXD9lvIuaViUtD0KKg',
'zv0HMytFT0ydBsYj0BZsGY+O0uWKQtd/j7AxNfPL6fcVWhd3N9jvzBbyIZYSfLszdLScDkGU72GnoWiUE3ZuqdSZB3I9WmzZGtRJ',
'f9whsTOm0MXPpbY/vi0TcCaDikS13woLg1hhCyIgCjyPEjE/aPVfutNev3fqjm+Ey2eA0m6AY3EOIACIpmk5T/mhB1bEIjNKPu0u',
'svVcfVyUglQQjt3T3/dCdiOEAbNgDHbAc+jwpTn617ChA3r0qDJBmC/GgYgiiPGa+x99afHSVcZYY6yx1ljDHDUuFP3kGhqitobQ',
'BEEYBCYTBJkgDEOT/QmDIAjDML8JYMKYoaoiyQ4KyjIzBJgNY6LqgUenLlm6ikjnOv3z9SxEpKzUhbWsFC1Z0fjA4y9hZQVLMdsp',
'p8vR1aaEgrkKapebQDYkyPVvt2Okhflql8PAS5DgPAw2iuw7PUMe34ALUYAs1bEDxkw0T45KgCiUvGpwh5IcxeFoESUmt/a6evRI',
'SAqEhS2w1YN3Tpx9n7rkqWCb/UwqAxyC1ll5FQEERQrbm6ENCGHCj5P1X/mbvW6PzJPXsm1D0pDlpEhuUixS+PjP44tns+exDYS5',
'OHRwTDfIckStzSQrvJN+SyreLuvUzZy5nC+21g7u23Ob4UMlnc7lDrmxNsqnlYuXT/77k1orYVFETrZdlfvJNTQoIgT0PO37nu/r',
'mO/HfM/zdPbH833fSWU7nqeIjBm91YBB/a2VPA/JDriieGzNipZrJz9IhE7lPm+6Y2eVKLZMRNf98b6Vi1t0zJfy80ARkbqT//A6',
'hFqdfbJbM2iiHbpjjWYsi46Wr/YJCq5TzNgeqUqxTXc8aUOiUk7Ob61vOFruHrKTNwFiow6QUftmXv5z+OR1/sqFKhETtqSAUYlD',
'jdvHowqyFQSqjMXDZvvglcH7T9AJN3pDdhG2kQtgA8oLZk+ll/9MlR4bxtJgO/saov2dyLYEcsy3df/twYQQtThyl5BMpxVh8RTs',
't/d2L7/wJqoqtJwX5gFzqGqqf/vHe76278SdJ44KgtDzdJe0IcdEe2/6Z9f89m70EsAW3PBwGyKKQggymVFDBv/y6nMdHdcY06O2',
'apedtllwzwtYnQCOYC1BAkBrrKrtcdvtjx64x7gjD9rFXUOX9xWGxve9h59845Y//UvXVNrCkk9071ELS7liGbKrw23s+Ltbibqw',
'QDdoFyTduEBX1Ka8mKjz14cFNAYBKQWcO/w7hFXNrW65MrXbYX6O0G6E6zzbEaMYFRDje55nxh8e3neFfXWKTgD4PnRAgIiGWiBR',
'XMc+fTVz46TMsT+P7XuJKwwSktiUeej7CZMBP45su3h5RJAJwwHbxCZdgZGC6EZYIq5CcPzhe/7qd/cHlkvARgCitrbMCWf9+MkH',
'btx6+IAwE4LCfBnf/OdrrbVWYjFvzrxlx5x+zdzZiyEWB2YQBrZgDaCAVrB65VaXf1Nr5QTe3V503KG73jvlKWCfSsgmDvg79Vu/',
'fODvPz1wr+1saBlBK4SSgVlONxVEfN977qX3zrjgF6C9aLTrutkFlpvz1W6WnevQfkEm2z2EpzzzpUPpp1JB1hyEESXpVN6bM3j6',
'g+mzjWHnR7BQ07XohLS+N0QAKNbo6gHe2ffYMyZn/B6YCUjprHQBFeoSkTAgM1gjCT/GrequSzN3niVBs4ASUqnn/qhnvAExD8R0',
'Z0sOCOn4ayleJ8KCqotqUneNEI2x24wYeMSkidzcSm7gUXa8gQizZUpUL1iy9oBjvvfEs9O8mOcaq210sEsXHfqvtY7FvBdfm37A',
'UZfNnbfYb6j1KmK6JqFrK3Rtte5R59XV65raquHDLzj3uJwLICJme/A+E0ePHMAtTYSIkZRbXluq57VYOOobP731708qT3laAWD0',
'7dbaKCm1IOLmK98+5ZkjT/tJY1uGIpHsQgWkghSlbLCmSuL84tlJUNRlVyY66zx96iwZypW/sfBbMO9sJR1DHfpl7CjmLPPBfFhU',
'XDNyftebUqTLzfNiFpWsmPHRgn8+8bqndZ5AoeRJr2GHamvruGwVs0U2iT3P11c8mxowgVvSqDxABCrsG0TJgSZoLaDyKn3/xdsz',
'k4+R9GrbtFSe+LXySSwX+QmXA4rTWHGkTqUgHfKuJ/nbHpmd2SSwkbA691i+c97xygdhK5LPsYqAfqqoXLKi6bCTrvr6eTe8/vYn',
'AKKjQ7kfpYiI3v9o7rnfn3zA8T+at2SNrqwIMkFojQmNCR1ww6LIrF175MG7bT18gBs5JFExkiuTsf/3rWMlE4LWDJhtFJKshqhV',
'nkpZPO/S3xxw7BX/fvr1MDDuqz2ttdbuf0Njn3vp3UNPueqsC37VyqJinu04xJAOuVulCZeU7ZkoNexuVQywgC+x8eaHSjnqIEmO',
'55aLTzvabiNpbcxjNmAhVse+7/XsUQ0clF42A0m84tzLf3vzXx5ZvGx16LwJUVs6PX/RsnmLlkteaKo7L2F3+U/R/BYbeP0m0CVP',
'p+88w3/3MV3hCwiw5MjtzpdxRPSM1hJWJ2IfPhtMPoar+8RaVqq4drpeKFDWqWWTMxtU13uHXAnt5iobJRx1G5G1duftR558/AF/',
'u+Nx3dCzRBdU2FqMeRD3p9z34pRHX9lxfP+dth05cvjghl49RXjVytVz5y15Z8bc/7w73zS1UaXnJZLMFrGgVAwAEqb8OF5+/tFF',
'VROttWU+9esH3Tblubff/4wSMTZFCvPKDQ+nqsrnnn/3uefeHjt++J67bbfNqIG96uuY7eKVn38ya8lr73z64fTZkGGqrhKwdr1G',
'f0r5OoBAgaSArLf9lPajbsKQFvNGfWI5wSssZPlmhaFKqwxO11xrGDCgHo0poyDIQkRNbcGll9/80xvuGDJkYEVFdRgGa1atWvTp',
'/GO/ftidv73UGC4zi6KzbKHzp0OeWKMqesbPeyDzz0vluVu8REzQJaSSG6pIUbOMuFiajMGkH/v4RQEgX7kmUMqNPu3gnZk2A1+7',
'XPfaWozJ4jEbEzNwJbXrrjrz2ZffWrqsSccThouTaWFGEFUds8zTpn027ZWZQApIg1iwaQCEWBISSVWdYGtMNK0l0rJ0J/A8HS5b',
'fvmPzho/ZkgQmsJRnsIMybh3/U/OmnT0d9AIMAoKIoEQt9NXxBqrampYYPpHi6a/9xlQVsPXAoCCWByTcYw5Siq0t0F28o6LOM+S',
'5a4WmCLmB1CdJISYK4hj1xXt9TA/AXCSRTlgpitH0F5d5fyQGgs4eO3/oVDa/0jKBrG77rz1PXf/G8tnhhYJqLZ2TVP47lufOcYf',
'+BpaSSkPuiODv56hKXqJEyabI34atGWiwSzcBSKJMU2xPMXyTr8CMqHZalxsn/OEGRRtEneJyCwDetffOfmHviIQcepypTQ3ay2K',
'UDKp6+t0XY2qSaqaSl3fU9f3VJVJBGutkeLASADE8/ywcc0+h+xz9XfPtIaVG7cr7c5OEYZhuO9uY6+6/GSzcoX2/FLCRq4AKMyU',
'jOu6GlVTraprVE2d7lGve9RSMgaW2fJG91MdVLDXr0SP3bm4ggiiy+/tquJYxll0yLzrGAIlApDD99uxqlcdG4MdCBday6i1qvBV',
'ZUxVxP14HDUxm40BzJR/puTKiYnDf8InXG9SGUTBaASMILTL4Bdu3GzFMuSDuFlyulMSz0mZARr09ZFXo1+7IXPVuzyUojA0k3Yf',
'f9tv/59pSaPkpkDn1NQh12vrRM1MhIqwMey0xjoaK+75sbCpdfSYEXf/6QeepwGj3hopLDcrpYyxP7n89NPPPS5YvUbHkoJa8isF',
'AsgCYkEsWzaWrRVrwVowlo11QzgFhaN8nC05FmohjlJYsueu1rXTL7JAjITrYLEbYKJFhpWfgoKYSJIzT0iP2XZCgrUIuRq6bMAF',
'OhhvyIBeRx26EzenSxxl3iIRySpiMjMLhJH6YBZe2tibCZKLk+IHXG5OuD5sC8Fpwrm5CFLQghnNlcqK9efHA4UUUDcmR3MqY3Y8',
'Sm97lFi7Litg3dKSbGKmQmNOP+GAP954kW1dbTMprTYUASJET3vhyuWjRvR6Yso1/Rpq2XIklSLF1+O0MZj5Lzf9v5NPPSBcvozI',
'qqJGXMRu1EWzEJwiNhnJtPqeV9gBi1mdBi4jCYmlbHjsdskg102LUZJROCcn6o7vCA7Kh3k6LniXorod51SIQrn4ErvDEMJ8Gyml',
'OpKI/Ojbp9Q0xE2QVqSgfSJYGYeChbLEueC4G+Pg1yNQIRJrYwdcbk+4LgxCVAhK5Y8rQhZkAXbdwIBciqRC1LeGkV4L2NBU9vAO',
'vxLbx9tvJBytgz1LK2WMveCMw/5198/61CbMyhUKOKeTvU5oHqJojWyD8PMVBx2623P/umHIwAZrWBGWxkg50Mwhw4T0tz987/vf',
'PcmuXW3SgacV5SaBktO6zO6PZW6EEJAIPV/btkxMyeTrLxnRvyek0jnMPzcPENhCDiLKooGEUCinidllFrHXOq06ZqffoQJqn4SR',
'fSaKsqUX7OrtRINAHOYuhfpLkl0zxeZTjg2WxewFCrHc/LpBVr06176WfbZSuhmy5VFD+//lN1dIJiUmUEROzqvsfp4rbzgev0QD',
'L2STpFUR79SGsQN/YA//gWnLOPgsx3rJUwVEkWLtSyZh4mzeI66B2mSM7HO+7jNOrAHcRJddLi419siDdnv96cknnrifTbfa5hRC',
'TOtY3uCgsuFT9BulSGklVsyqNT0S+Mtrz3n8nl/0793TMiuN3dmlBRjY/uLH5z5w9y+G9usRrlzKofG0p1Sx1miR5A0BECnyYxYo',
'WLl85OC6p+674fzTDrdsyIumJyEKgVA0m14j6XynzCIoQE7bjFQ2K0AkRdQ1Gys/BCDQBJg7A5Fyo+66Cb8gEpHO+/NIOJKISmMi',
'ihQoIe/DEP2oAlYQZiFxIu1kk/P+JDqcf+pIAIMUGWOOO3z32/94hTJtdu1qIiKl3MVBuXgtV3zOIUN6Ey5hIrFB7IifpRsXey/d',
'pSpjYDirFbcuQR0hZELTb6iedDGwlJurs6HhaGf6H4qMMYMH9ppy+9VnvfjuTX964NlXppvGNvA0xDxSmpxGr7QPVCIQdoJ/QWgz',
'aQhNXe/6k0854bILjx46uLcVZkZF7WM6O78AQhIFgTXHHLrbPruO/d1tD912zzNL5y0DpSEed8tGEFyrcd4mxGwzNtUKaVPZp+Gc',
'75zxw0tPrK+ram5uS4eG0yELusEprpEs8DQEFBaioyzQ2tbGaQM6lhW2EgBgT6B1bSYTdB7hu4gltCG3rg4812eWl+NJYE2QxY26',
'OMJQuDVkLwRrcm07TARtbUFochGeZVZKMQunMkFrBqwtqKmITSnIGygegaJBGHDrmkw8BkbaW0ORIBOmM4HTkZGOHYZSKjTBGSfs',
'P3yrPlf+7JaXXp8FrCHuga8VYTRWzo0/FUZCsVDUma2LIorOR66t45omRBTG2Nf/lGlaQh8+C/G4mBDL4dpOtAIhV5LPnwuDoWU8',
'5Lu6ojcYBtrIeEw0tLWz/VA5kGPS3hMm7T3hnQ9mT3lo6nNT35r52aK2tS3A6Bxs9k6MtQIKwde9etZuN26bw/ff5ciDdxk0qDcA',
'GGOVUhBt/9TRoy5u6gHwSFnLPeqqf/q90887/cj7Hn3+wcf+886M+c1r2rKCS3npkwgQecn46JH9D5+08zdPPWLr4f0BwBjjed7o',
'reo8yfiJJAPmwjNUlGlObNW3Nv97Y74aN2pQSyajEIVzb42VhlS919CrCjptEnT/VFtZMWJUf68qyaLRlUnEoBhgQwgVFcnOgRF3',
'kiF9KoePqolVJ1kAUKEgiCWQTAv271WT26acH2qoTw4f3SdZXRua0JX9nKihCCeTOpHVvHPD5USgd4/KYaMaEtU9WVCcNC5bAjCh',
'GTigDxGSK65hh2OqtfLCMNxzp21efOwPjzz55l3/nPra29OXLl1uMwFwND0NFIJSNlERq6zr01BfQEHlErbnutphkUUV+XUWi6Sh',
'aVHmpv0TS2eJHwM2mAfH50CYLC2ksDlWaUxn0qP29C59msiD7ASLL2APLP1kNEOHCACMlbnzls6ePX/ugs8XLG9c09gYBAGIJJOx',
'+voeg/r3Gjak99YjturdK1rWobUF+NN6XaqIMLPTvAOAuYtWfPzxvI/mLF4wf0nj6kZjmYgSiXjvPj2HDx04YZthY0YP8jUBQBAa',
'5dJZxNCEltkJdEUK3hJNIlRInqZ2QQeWwLJA3tiBaEY7IqCnldJUfiRXAYcGwogpkIPlstVgQN/XHWmZ5QONobGcFQzNrpLsdAYi',
'rRXm8fpCtqEVkpxWKmaljkQAfEfQRYwK2IhsrbVOCTcnfpkdOk86pnX2q7pYKixC2ZRkVWPznNkL5y5YumRlYyYIEaCiMtmrZ11D',
'z/oB/XoO6FMTi3m5LoXyRtjFkImufl98BraodLjgDf7tQbGwjRHJWMgyWREFOkhNnXyFMcKXPuqPPgjYAilh6aSUv057eG5ld74T',
'5t9O1hJEa9WdlMYR1IgIFYqjK2wMZ+H6A7txAWIMk3LCGW5UHhdV2/N20fKvcv1grXU6SZen6hy+6WhZdufD3bm2ddqNrGUAUaqr',
'1g9pl9UqY4Sb5GCDysu8cTv+9Szf88FyYekJyxZVhZS0BeEux8W+dR8wd4nHdH9n2xiYahY3ippc8gDBLBpfBNVs9Momu4jKbQvF',
'NP2ORsDnRUGlj6vMpyFvbFtB1a77oHpe/05xHWGdTrKO5o3Fk3e7ts+yli/r6iizPMR20UfMscCzryVLFV5HI+xyx+hqyVhQOjXl',
'Iv+FP6p4HMOw86fDiACcwQrve8/rgROF7RcGinbfr39hNr/xX8eWY9OsivVYErSuy26DLtNy/JhfmmE7YirNRFxI0HAZA2P0A0SS',
'YtzzG2rgRN5sLDAv1ZEv0QJh41d3/9tMYuO2ZXQnLF/vJUHrdFcbdh8kwORXqhP/kI5VkTA4nCL3sAqa1AiNCWt6ePtfBiKwZb1t',
'OdYlat3ojnKTOlzq5hWUzX3X2SxJsTV68E5wzFVhaEkpaFcNcgPnIo4FKuI0w74XqJ5DgQ19pbz+lj3qv+zhb+qQ54uO8ZAI2Ph7',
'fzsYvTe0poG0y1QlOzXHjTHHMAwHjvD3v1iEhfALDvw28EV+uWHqlmOzNeyOzvPFJ1oIgEAx74TfpJO1AMYqYkJAQlSuXgEEJs24',
'78VU0QvY0heeDZa1ov810+pIoPV/IZncRGfu6GHShryk9XxDSGhDf8AEOOpKExpSKpsVuiFaKKlMOHi8v8s3osKg4JfhLP7Xg8wy',
'Usv/A45p0+FtnTETv5x7JSXWxva6KBixq7SlgMgNcUUgRDSAdOjlmKiJxjxsOb6kzX/zdEz/fZa/aY2w45eEAII65h31S+PFkFmI',
'BJQoDaHh0Tv7OxwnzEIqf/DIlmPTGcBXaJ9fj0vdzO+ONun1dea0SLE1/tC9ZNLF1gSgPURAYRMy7HkxqjiwtA9F2nL8z+eoG2JR',
'G+VZbWw9uC89HI3uioTZ2++yoG4rSLUJErcF4cg9/AnHgmWMmle3WOAW//IlR875Mz82he+jL9OhIoowVfaFQ68MAEkricW8I65E',
'HQOU/BLiluN/aqPb6LvNBlogbA7F+k34xEkBc2z3b8K4w2RNazh6b7X1JBEDSLIlF9yyDW4Gp/0C+Im0GTxQAVD6oO+0gaf2Po+Q',
'mMWikwORLVnQluO/Pn9e/1YmFyVveEuBRFNnw9RbDya2PRRjlVFD5RaLW6838hW6hvW44C9k+MxXxwg3urNCIpFNpFS7aZfdll36',
'v9jdfAHftdkYIYiwIFE3F/167L2b2lo2VoPf5rChbaJb2+JSyx56M7p92lARhC83N9h8lulGMeN8w/vfoex9Ke6GvnKrcL37Nb8q',
'EeNmcp1f8FrcdMzpzdlduuP/A+gHr8mI89ZpAAAAAElFTkSuQmCC'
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
  const action = purpose.endsWith('-register') ? 'create your account' : 'continue securely';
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
function activityDay_(ms){return new Date(ms+19800000).toISOString().slice(0,10);}
function studentActivity_(c){
 const section=one_(c.d.section,['Overview','Messages','Personal details','Applications','Action plan','Fee records','Education loans','Document vault','Document studio']);
 const key='activity:'+mac_(c.uid+':'+section+':'+activityDay_(Date.now())).slice(0,40);
 const cache=CacheService.getScriptCache();
 if(!cache.get(key)){audit_(c.u.email,'portal_activity:visits');cache.put(key,'1',21600);}
 return {ok:true};
}
function dailyActivity_(email,auditRows){
 if(!email)return [];
 const days={},now=Date.now();
 for(let i=29;i>=0;i--){const day=activityDay_(now-i*86400000);days[day]={day,visits:0,uploads:0,messages:0,actions:0,signins:0};}
 for(const row of auditRows||lookupRows_('Audit','actor',email)){
   const ms=Date.parse(row.created_at);if(!Number.isFinite(ms))continue;
   const date=activityDay_(ms),action=String(row.action||'');
   const kind=action.startsWith('Email verified:')?'signins':action.startsWith('portal_activity:')?action.slice(16):'';
   if(days[date]&&['visits','uploads','messages','actions','signins'].includes(kind))days[date][kind]++;
 }
 return Object.values(days);
}
// V46 | One shared journey contract for student and counsellor views.
// Status dates are actual recorded events; never infer a missing historic date.
const JOURNEY_STAGES_=Object.freeze([
 ['login','Login'],['personal','Personal details'],['documents','Document submission'],
 ['shortlist','University shortlisting'],['offer','Offer from university'],
 ['loan_start','Start education loan',true],['unconditional','Unconditional offer from university'],
 ['loan_complete','Education loan sanction and disbursement',true],['deposit','Initial deposit to secure university seat'],
 ['interviews','University interviews (if scheduled)',true],['cas_payment','Payment for CAS',true],
 ['cas_document','CAS document received',true],['health','Health certificate / TB test',true],
 ['ihs_visa_slot','IHS and visa slot booking',true],['visa_interview','Visa interview',true],
 ['visa_status','Visa status',true],['flight','Flight booking'],['enrollment','Enrollment']
]);
function journeyTimestamp_(values,last=false){
 const dates=values.filter(x=>typeof x==='string'&&x&&Number.isFinite(Date.parse(x))).sort((a,b)=>Date.parse(a)-Date.parse(b));
 return dates.length?(last?dates.at(-1):dates[0]):'';
}
function journeyFor_(plan,requests,documents,loans,intake,loginAt,auditRows){
 const fromHistory=(states,last=false)=>{
  const events=[];
  for(const r of requests){
   for(const h of Array.isArray(r.history)?r.history:[])if(states.includes(h.status))events.push(h);
   // Legacy status with no timestamp evidence is displayed without a historical timestamp.
   if(states.includes(r.status)&&!events.some(h=>h.status===r.status&&h.at===r.updated_at))events.push({status:r.status,at:''});
  }
  const at=journeyTimestamp_(events.map(x=>x.at),last);
  return events.length?{status:'Completed',at,note:events.find(e=>e.at===at)?.status||events[0].status,source:'Application record'}:null;
 };
 const auto={},login=journeyTimestamp_([loginAt||'',...auditRows.filter(r=>/^Email verified: student(?:-|$)/.test(String(r.action))).map(r=>r.created_at)]);
 if(login)auto.login={status:'Completed',at:login,source:'Sign-in record'};
 if(intake.onboarding_completed_at)auto.personal={status:'Completed',at:intake.onboarding_completed_at,source:'Profile record'};
 const submitted=[...new Set(documents.filter(d=>DOCS.includes(d.kind)).map(d=>d.kind))];
 if(submitted.length)auto.documents={status:submitted.length===DOCS.length?'Completed':'In progress',at:journeyTimestamp_(documents.map(x=>x.uploaded_at),true),note:submitted.length+' of '+DOCS.length+' document types submitted; counsellor confirms required documents.',source:'Document vault'};
 if(requests.length)auto.shortlist={status:'Completed',at:journeyTimestamp_(requests.map(r=>r.created_at)),note:'University request recorded',source:'Application record'};
 auto.offer=fromHistory(['Conditional offer','Unconditional offer']);auto.unconditional=fromHistory(['Unconditional offer']);
 if(loans.length)auto.loan_start={status:'In progress',at:journeyTimestamp_(loans.map(l=>l.created_at)),note:'Loan guidance requested; approval not confirmed.',source:'Loan enquiry'};
 auto.visa_status=fromHistory(['Visa granted','Visa refused'],true);
 if(!auto.visa_status){const lodged=fromHistory(['Visa lodged']);if(lodged)auto.visa_status={...lodged,status:'In progress'};}
 auto.enrollment=fromHistory(['Enrolled']);
 const manual=plan.journey&&typeof plan.journey==='object'?plan.journey:{};
 return JOURNEY_STAGES_.map(([key,label,optional])=>{
  const record=(!['login','personal'].includes(key)&&manual[key])||auto[key]||{};
  return {key,label,optional:!!optional,status:record.status||'Pending',at:record.at||'',note:record.note||'',source:record.source||''};
 });
}
function studentData_(uid, loginAt, accountCreatedAt,email,providedAudit) {
  const requests=own_('Applications',uid),plan=studentPlan_(uid),documents=own_('Documents',uid).map(r=>({kind:r.kind,uploaded_at:r.uploaded_at,status:r.status})),loans=own_('Loans',uid);
  const auditRows=providedAudit||(email?lookupRows_('Audit','actor',email):[]);
  const journey=journeyFor_(plan,requests,documents,loans,intakeRecord_(uid),loginAt,auditRows);
  return {requests,checklist:checklist_(uid),fees:feeRecords_(uid),profile:get_('Profiles',uid,{qualification:'',subject:'',study_level:'',preferred_country:'',intake:''}),plan,tasks:own_('Tasks',uid),loans,allowance:applicationAllowance_(uid,plan,requests),documents,loginAt:loginAt||'',accountCreatedAt:accountCreatedAt||'',notifications:studentNotifications_({uid}),activity:dailyActivity_(email,auditRows),journey};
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
  return {user,intake:publicIntakeV42_(intake),workspace:intake.onboarding_completed_at?studentData_(uid,u.login_at,u.created_at,u.email):null,detail:intake.onboarding_completed_at?intake_(uid):null};
}
function studentWorkspace_(c){ return studentData_(c.uid,c.u.login_at,c.u.created_at,c.u.email); }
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
  return {intake:publicIntakeV42_(intakeRecord_(uid)),documents:own_('Documents',uid).map(x => {
    delete x.file_id;
    return Object.assign(x,{name:x.kind+'.'+x.ext});
  }),drafts:Object.fromEntries(own_('Drafts',uid).map(x => [x.kind,x.data])),messages:own_('Messages',uid).slice(-100).map(publicMessageV42_),uploadsEnabled:config_('V14_UPLOADS_ENABLED') === 'YES',ocrEnabled:ocrEnabled_()};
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
  if(c.d.academic_records!==undefined){
    const validated=validateAcademicRecords_(c.d.academic_records);
    if(validated.profile_passport){
      const pp=validated.profile_passport,old=previous.academic_records?.profile_passport||{};
      if(a.passport_status!=='Available')validated.profile_passport={};
      else{
        if(config_('V14_UPLOADS_ENABLED')!=='YES'&&Object.entries(pp).some(([k,v])=>v&&v!==old[k]))throw Error('Passport details collection is not enabled.');
        for(const k of ['date_of_birth','date_of_issue','date_of_expiry'])if(pp[k])date_(pp[k]);
        const today=now_().slice(0,10);
        if(pp.date_of_birth>today||pp.date_of_issue>today||pp.date_of_birth&&pp.date_of_issue&&pp.date_of_birth>pp.date_of_issue||pp.date_of_issue&&pp.date_of_expiry&&pp.date_of_expiry<pp.date_of_issue)throw Error('Check passport dates.');
      }
    }
    a.academic_records={...(previous.academic_records||{}),...validated};
  }
  if(a.passport_status!=='Available'&&previous.academic_records?.profile_passport)a.academic_records={...(a.academic_records||previous.academic_records),profile_passport:{}};
  up_('Intake',target,a);
  const name=[a.first_name,a.middle_name,a.last_name].filter(Boolean).join(' ');
  change_('Users',target,{name});
  audit_(c.u.email,'Personal profile corrected: student '+target);
  return {intake:publicIntakeV42_(intakeRecord_(target)),name};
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
  // This handler runs under the router's ScriptLock. Reject a second upload
  // before creating a Drive file; the original row, status and OCR stay intact.
  if(own_('Documents',uid).some(x=>x.kind===k))authError_('DOCUMENT_LOCKED','This document has already been submitted and cannot be changed. Contact EDMIIT for assistance.');
  if(d.consent !== 'yes' || typeof d.content !== 'string' || ! /^[A-Za-z0-9+/]+={0,2}$/.test(d.content) || d.content.length%4)throw Error('Invalid file or consent');
  const b = Utilities.base64Decode(d.content);
  if(b.length<8 || b.length>10485760)throw Error('Invalid size');
  const h = b.slice(0,8).map(x => x&255);
  let ext = h.slice(0,5).join(',') === '37,80,68,70,45'?'pdf':h.slice(0,3).join(',') === '255,216,255'?'jpg':h.join(',') === '137,80,78,71,13,10,26,10'?'png':'';
  if(!ext)throw Error('Invalid file type');
  const folder = privateUploadFolder_(config_('V14_DRIVE_ID'));
  const mime={pdf:'application/pdf',jpg:'image/jpeg',png:'image/png'}[ext];
  const file = folder.createFile(Utilities.newBlob(b,mime,Utilities.getUuid()+'.'+ext));
  const record={kind:k,ext:ext,size:b.length,uploaded_at:now_(),status:'Submitted',note:'',ocr:null};
  try{add_('Documents',{uid,...record,file_id:file.getId()});}catch(e){try{DriveApp.getFileById(file.getId()).setTrashed(true)}catch(_){}throw e;}
  return {ok:true,document:{...record,name:k+'.'+ext}};
}
// Keep the legacy route so stale clients receive a clear denial, not an error
// that might be interpreted as permission to retry. Never trash a submitted file.
function deleteFile_(c){
  one_(c.d.kind,DOCS);
  authError_('DOCUMENT_LOCKED','Submitted documents cannot be removed. Contact EDMIIT for assistance.');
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
// V42 private profile photos and message attachments: Drive IDs never leave the server.
function publicIntakeV42_(row){return {...row,profile_photo:!!row.profile_photo?.file_id};}
function publicMessageV42_(row){const {attachment,client_request_id,...rest}=row;return {...rest,attachment:attachment?.file_id?{name:attachment.name,size:attachment.size,ext:attachment.ext}:null};}
function createPrivateFileV42_(content,max,photo=false,name=''){
  if(config_('V14_UPLOADS_ENABLED')!=='YES')throw Error('Secure uploads are unavailable');
  if(typeof content!=='string'||! /^[A-Za-z0-9+/]+={0,2}$/.test(content)||content.length%4)throw Error('Invalid file');
  const bytes=Utilities.base64Decode(content);if(bytes.length<8||bytes.length>max)throw Error('Invalid file size');
  const h=bytes.slice(0,8).map(x=>x&255);
  const ext=h.slice(0,5).join(',')==='37,80,68,70,45'?'pdf':h.slice(0,3).join(',')==='255,216,255'?'jpg':h.join(',')==='137,80,78,71,13,10,26,10'?'png':'';
  if(!ext||(photo&&ext==='pdf'))throw Error(photo?'Choose a JPG or PNG photo':'Choose a PDF, JPG or PNG');
  const safeName=String(name||'attachment').replace(/[\\/\x00-\x1f\x7f]/g,'_').replace(/\.[^.]*$/,'').slice(0,100)||'attachment';
  const mime={pdf:'application/pdf',jpg:'image/jpeg',png:'image/png'}[ext];
  const folder=privateUploadFolder_(config_('V14_DRIVE_ID'));
  const file=folder.createFile(Utilities.newBlob(bytes,mime,Utilities.getUuid()+'.'+ext));
  return {file_id:file.getId(),name:safeName+'.'+ext,size:bytes.length,ext};
}
function deletePrivateFileV42_(record){if(record?.file_id)try{DriveApp.getFileById(record.file_id).setTrashed(true);}catch(_){console.warn('Private file cleanup requires administrator review');}}
function savePhotoV42_(c){
  const previous=intakeRecord_(c.uid).profile_photo;
  if(c.d.remove===true){up_('Intake',c.uid,{profile_photo:''});deletePrivateFileV42_(previous);return {ok:true,profile_photo:false};}
  if(c.d.consent!=='yes')throw Error('Photo consent required');
  const next=createPrivateFileV42_(c.d.content,2*1024*1024,true,'profile');
  try{up_('Intake',c.uid,{profile_photo:next});}catch(e){deletePrivateFileV42_(next);throw e;}
  deletePrivateFileV42_(previous);return {ok:true,profile_photo:true};
}
function privateFileResultV42_(record){if(!record?.file_id)throw Error('File not found');return {content:Utilities.base64Encode(DriveApp.getFileById(record.file_id).getBlob().getBytes()),name:record.name,mime:{pdf:'application/pdf',jpg:'image/jpeg',png:'image/png'}[record.ext]};}
function readPhotoV42_(c){return privateFileResultV42_(intakeRecord_(c.uid).profile_photo);}
function downloadAttachmentV42_(c){
  const target=c.admin?student_(Number(c.query.uid)):c.uid;
  const message=own_('Messages',target).find(r=>r.id===Number(c.query.id));
  if(!message?.attachment?.file_id)throw Error('Attachment not found');
  if(c.admin)audit_(c.u.email,'Message attachment downloaded: student '+target);
  return privateFileResultV42_(message.attachment);
}
function sendMessage_(c){
  const {d,uid,student}=c,target=student?uid:student_(Number(d.uid)),sender=student?'student':'staff';
  const body=txt_(d.body??'',1000,false),requestId=txt_(d.request_id??'',100,false);
  if(!body&&!d.attachment)throw Error('Write a message or attach a file');
  if(requestId&&own_('Messages',target).some(m=>m.sender===sender&&m.client_request_id===requestId))return {ok:true};
  if(d.attachment&&d.consent!=='yes')throw Error('Attachment consent required');
  const attachment=d.attachment?createPrivateFileV42_(d.attachment.content,10485760,false,d.attachment.name):null;
  try{add_('Messages',{uid:target,sender,body,created_at:now_(),attachment,client_request_id:requestId});}catch(e){deletePrivateFileV42_(attachment);throw e;}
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
  const journeyAudit=new Map();if(scope==='plans'||scope==='all'){for(const r of rows_('Audit')){if(!/^Email verified: student(?:-|$)/.test(String(r.action)))continue;const list=journeyAudit.get(r.actor)||[];list.push(r);journeyAudit.set(r.actor,list);}}
  const latest=new Map();if(scope==='messages')for(const m of rows_('Messages'))latest.set(m.uid,{sender:m.sender,created_at:m.created_at});
  return {loans:['all','loans'].includes(scope)?rows_('Loans').map(clean_).reverse():[],leads:['all','overview','enquiries'].includes(scope)?rows_('Enquiries').map(clean_).reverse():[],students:users.map(s => ({id:s.id,name:s.name,email:s.email,...(scope==='messages'?{latest:latest.get(s.id)||null}:{}),...(extended?studentData_(s.id,'',s.created_at,'',journeyAudit.get(s.email)||[]):{})})),requests:['all','applications'].includes(scope)?rows_('Applications').map(r => ({...clean_(r),name:namesById.get(r.uid) || ''})).reverse():[]};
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
  audit_(c.u.email,'Application '+app.id+' updated for student '+app.uid+' / '+status);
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
  const target=student_(d.uid);
  if(d.journey_stage!==undefined){
    const stage=JOURNEY_STAGES_.find(x=>x[0]===d.journey_stage);
    if(!stage||['login','personal'].includes(stage[0]))throw Error('This milestone is recorded automatically.');
    const status=one_(d.journey_status,['Pending','In progress','Completed',...(stage[2]?['Not applicable']:[])]);
    const note=f('journey_note',300,false),plan=studentPlan_(target),journey={...(plan.journey||{})},previous=journey[stage[0]];
    if(!previous||previous.status!==status||previous.note!==note)journey[stage[0]]={status,at:now_(),note,source:'Counsellor update'};
    up_('Plans',target,{journey});return {ok:true};
  }
  const allocation=get_('StudentOps',target,{});
  const assigned=allocation.counsellor_id?lookupRows_('Counsellors','id',allocation.counsellor_id)[0]:null;
  const counsellor=assigned?assigned.name:f('counsellor',100,false);
  if(assigned&&d.counsellor!==undefined&&String(d.counsellor).trim()!==assigned.name)throw Error('Change counsellor via the Counsellors page.');
  up_('Plans',target,{counsellor,next_step:f('next_step',400,false),deadline:date_(f('deadline',10,false))});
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
    const university=DIRECTORY_.find(x=>x.name===country);
    const destination=one_(String(d.destination||university?.country||'Not decided'),['Not decided',...universityCountries_()]);
    if(university&&destination!=='Not decided'&&university.country!==destination)throw Error('Select a university in your preferred country');
    record = {...common,destination,level:one_(d.level,['Undergraduate','Postgraduate','Other'])};
  } else{
    one_(country,['Not decided',...DIRECTORY_.map(x => x.country)]);
    record = {...common,uid,amount:one_(d.amount,['Not decided','Below 10 lakh','10–25 lakh','25–50 lakh','Above 50 lakh']),admission:one_(d.admission,['Exploring','Applied','Offer received']),note:''};
  }
  const all = rows_('Enquiries').concat(rows_('Loans'));
  const prior = rid && rows_(table).find(x => x.request_id === rid);
  if(prior){
    if(prior.email !== email || prior.mobile_number !== mobile || prior.name !== name || prior.country !== country || (table === 'Enquiries'?(prior.level !== record.level || (prior.destination||DIRECTORY_.find(x=>x.name===prior.country)?.country||'Not decided')!==record.destination):prior.amount !== record.amount || prior.admission !== record.admission))throw Error('Request reference already used');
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
          const priorLengths={Enquiries:expected.length-2,Loans:expected.length-2,Sessions:5,Applications:5,Plans:5,Fees:6,Documents:expected.length-1};
          const oldLength=n==='Plans'?[9,5].find(len=>actual.slice(0,len).every((v,i)=>v===expected[i])&&actual.slice(len).every(v=>v==='')):n==='Intake'||n==='Messages'? (n==='Intake'?[23,22]:[6,5]).find(len=>actual.slice(0,len).every((v,i)=>v===expected[i])&&actual.slice(len).every(v=>v==='')) : n==='Enquiries'?[9,7].find(len=>actual.slice(0,len).every((v,i)=>v===expected[i])&&actual.slice(len).every(v=>v==='')):priorLengths[n];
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
  moduleRelease: MODULE_RELEASE, documentPolicy: DOCUMENT_POLICY, journeyRelease:JOURNEY_RELEASE, adminOperationsRelease:ADMIN_OPERATIONS_RELEASE, internshipRelease:INTERNSHIP_RELEASE, universityCount: DIRECTORY_.length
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
    return {...releaseInfo_(!!ready, 'deep'),internshipsReady:!!ready,uploadsReady,ocrReady:uploadsReady&&ocrAvailable_(),ocrProbePassed:ocrEnabled_(),ocrEnabled:ocrEnabled_(),ocrEngine:ocrMode_()};
  } catch (_) {
    return {...releaseInfo_(false, 'deep'),internshipsReady:false,uploadsReady:false,ocrReady:false,ocrProbePassed:false,ocrEnabled:false};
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
    return {ok: Object.keys(routes).length === 68 && Object.values(routes).every(r => typeof r.handler === 'function'), routes: Object.keys(routes).length};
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
const PROFILE_FIELDS_V42_=Object.freeze({
  profile_degree:['highest','gap','years','type','specialisation','scheme','grades','graduation_year','backlogs','backlog_count','accreditation','university'],
  profile_inter:['stream','scheme','grades','board','english_grade','graduation_year'],
  profile_ssc:['scheme','english_grade','grades','graduation_year'],
  profile_test:['exam','score'],
  profile_work:['organisation','joining','exit','experience_years','experience_months','designation'],
  profile_passport:['surname','given_names','date_of_birth','place_of_issue','date_of_issue','date_of_expiry']
});
const OCR_FIELDS_=['student_name','date_of_birth','institution','board','qualification','year','roll_number','cgpa','percentage','marks_obtained','total_marks','grade','subject_results','first_name','middle_name','last_name','father_name','mother_name','gender','nationality','passport_number','certificate_number','school_code','exam_session','gpa','test_name','test_score','student_email','mobile_number','english_grade','stream','specialisation','accreditation','reviewed_scan_at','passport_surname','passport_given_names','passport_place_of_issue','passport_date_of_issue','passport_date_of_expiry'];
function validateAcademicRecords_(value){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid academic records');
  const result={};
  for(const kind of Object.keys(value)){
    one_(kind,[...OCR_KINDS_,...Object.keys(PROFILE_FIELDS_V42_)]);
    const row=value[kind];if(!row||typeof row!=='object'||Array.isArray(row))throw Error('Invalid academic record');
    result[kind]={};
    for(const key of Object.keys(row)){one_(key,PROFILE_FIELDS_V42_[kind]||OCR_FIELDS_);result[kind][key]=txt_(row[key],key==='subject_results'?1500:150,false);}
    if(kind==='profile_work'){for(const k of ['joining','exit'])if(result[kind][k])date_(result[kind][k]);if(result[kind].joining&&result[kind].exit&&result[kind].exit<result[kind].joining)throw Error('Work exit date precedes joining date');}
    if(kind==='profile_degree'&&result[kind].backlogs==='No')result[kind].backlog_count='';
    if(result[kind].date_of_birth)date_(result[kind].date_of_birth);
    if(result[kind].reviewed_scan_at&&!/^\d{4}-\d{2}-\d{2}T[0-9:.]+Z$/.test(result[kind].reviewed_scan_at))throw Error('Invalid scan reference');
  }
  return result;
}
function parseAcademicText_(raw,kind='ssc'){
  const text=String(raw||'').normalize('NFKC').replace(/\r/g,'').replace(/[\u00a0\t]+/g,' ').slice(0,250000)
    .replace(/\b(?:H\.?\s*T\.?|Hall\s*[- ]?Ticket)\s*(?:No\.?|Number)/gi,'Hall Ticket No')
    .replace(/\b(?:Name\s+of\s+the\s+Candidate|Candidate['’]s\s+Name|Name\s+of\s+Pupil)\b/gi,'Candidate Name')
    .replace(/\b(?:Father['’]s|Mother['’]s)\s*Name/gi,m=>m.toLowerCase().startsWith('father')?'Father Name':'Mother Name')
    .replace(/(^|\n)[ ]*((?:candidate name|student name|name of (?:the )?student|name|father name|mother name|date of birth|d\.?o\.?b\.?|school name|name of (?:the )?school|college name|institution name|university name|hall ticket no|roll number|registration number|cgpa|gpa|grade point average|overall grade|percentage|total marks obtained|maximum marks|year of passing|passport no\.?|passport number|surname|given names?|nationality|gender|sex|board|qualification)\s*[:–-]?)\s*\n\s*(?=[\p{L}\d])/gimu,'$1$2: ')
    .replace(/(:)\s*:/g,'$1')
    .replace(/[ \t]+(?=(?:Father(?:'s)? Name|Mother(?:'s)? Name|Date of Birth|Hall Ticket No|School Name|CGPA|GPA|Percentage|Year of Passing)\s*[:–-])/gi,'\n');
  const field=(pattern)=>{const m=text.match(pattern);return m?m[1].trim().slice(0,150):'';};
  const result={};
  const set=(key,value)=>{if(value)result[key]=value;};
  const academic=['ssc','inter','transcripts','cmm','provisional','degree'].includes(kind);
  const labeledName=field(/^(?:name of (?:the )?(?:student|candidate|pupil)|(?:student|candidate|pupil)(?:'s)? name)\s*[:–-]?\s*([\p{L} .'-]{2,100})\s*$/imu);
  set('student_name',labeledName||(academic?field(/^name\s*[:–-]\s*([\p{L} .'-]{2,100})\s*$/imu):''));
  if(academic&&!result.student_name){
    set('student_name',field(/(?:this is to certify that|certified that)\s+([\p{L} .'-]{3,100}?)(?=\s+(?:son|daughter|s\s*\/\s*o|d\s*\/\s*o|has\s+(?:passed|appeared|qualified)|bearing|of\s+the\s+school)\b)/iu));
  }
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
  if(academic){
    if(!result.father_name)set('father_name',field(/(?:\bson of|\bdaughter of|\bs\s*\/\s*o|\bd\s*\/\s*o)\s+([\p{L} .'-]{3,100}?)(?=\s+(?:has|of the|bearing|appeared|passed)\b|[,;\n])/iu));
    if(!result.board)set('board',field(/^((?:board of (?:secondary|intermediate|school) education|central board of secondary education|council for the indian school certificate examinations|board of intermediate education)[^\n]{0,80})$/im));
    if(!result.qualification&&kind==='ssc'&&/secondary school (?:certificate|examination)|\bssc\b/i.test(text))set('qualification','Secondary School Certificate');
    if(!result.year&&result.exam_session)set('year',(result.exam_session.match(/\b(?:19|20)\d{2}\b/)||[])[0]);
  }
  if(kind==='passport'){
    const surname=field(/^surname\s*[:–-]?\s*([\p{L} .'-]{1,100})\s*$/imu);
    const given=field(/^given names?\s*[:–-]?\s*([\p{L} .'-]{1,100})\s*$/imu);
    if(given){const names=given.split(/\s+/);set('first_name',names[0]);if(names.length>1)set('middle_name',names.slice(1).join(' '));}
    set('last_name',surname);if(given&&surname)set('student_name',given+' '+surname);
    set('passport_surname',surname);set('passport_given_names',given);
    set('passport_place_of_issue',field(/^place of issue\s*[:–-]?\s*([\p{L} .,'-]{1,100})\s*$/imu));
    for(const [key,label] of [['passport_date_of_issue','date of issue'],['passport_date_of_expiry','date of expiry']]){
      const raw=field(new RegExp('^'+label+'\\s*[:–-]?\\s*(\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/.\\-]\\d{1,2}[/.\\-]\\d{4})','im'));if(!raw)continue;
      const parts=raw.split(/[/.\-]/),iso=parts[0].length===4?raw:[parts[2],parts[1].padStart(2,'0'),parts[0].padStart(2,'0')].join('-');try{date_(iso);set(key,iso);}catch(_){}
    }
    set('passport_number',field(/(?:passport (?:number|no\.?))\s*[:–-]?\s*([A-Z0-9]{5,20})\b/i).toUpperCase());
  }
  if(kind==='english_test'){
    set('test_name',field(/^(?:test name|test type|examination)\s*[:–-]?\s*([^\n]{2,80})/im));
    set('test_score',field(/(?:overall band(?: score)?|overall score|total score)\s*[:=–-]?\s*(\d{1,3}(?:\.\d+)?)/i));
  }
  set('institution',field(/^(?:name of (?:the )?(?:school|college|institution|university)|(?:school|college|institution|university)(?: name)?)\b\s*[:–-]?\s*([^\n]{2,150})/im));
  set('board',field(/^(?:board(?: of education)?|examining authority)\b\s*[:–-]\s*([^\n]{2,150})/im));
  set('qualification',field(/^(?:qualification|course|programme|program|degree)\s*[:–-]\s*([^\n]{2,150})/im));
  if(academic){set('english_grade',field(/^english(?: grade| marks| score)?\s*[:–-]\s*([A-Z][+0-9-]{0,3}|\d{1,3}(?:\.\d+)?(?:\s*\/\s*\d{1,3})?)\s*$/im));set('stream',field(/^(?:stream|group)\s*[:–-]\s*([^\n]{2,80})/im));set('specialisation',field(/^(?:speciali[sz]ation|branch|major)\s*[:–-]\s*([^\n]{2,100})/im));set('accreditation',field(/^NAAC(?: accreditation| grade)?\s*[:–-]\s*([ABC][+]{0,2})\s*$/im));}
  set('year',field(/(?:graduation year|year of graduation|year of passing|passing year|year of completion|year of examination)\s*[:–-]?\s*((?:19|20)\d{2})/i));
  set('roll_number',field(/(?:roll(?: number| no\.?)|hall ticket(?: number| no\.?)|registration(?: number| no\.?)|enrol(?:l)?ment(?: number| no\.?)|student(?: id| number))\s*[:–-]?\s*([A-Z0-9/-]{3,40})/i));
  set('cgpa',field(/(?:\bcgpa\b|cumulative grade point average)\s*[:=–-]?\s*(\d{1,2}(?:\.\d{1,3})?(?:\s*\/\s*\d{1,2}(?:\.\d+)?)?)/i));
  set('gpa',field(/(?:\bgpa\b|grade point average)\s*[:=–-]?\s*(\d{1,2}(?:\.\d{1,3})?(?:\s*\/\s*\d{1,2}(?:\.\d+)?)?)/i));
  set('percentage',field(/(?:overall percentage|aggregate percentage|percentage of marks|percentage)\s*[:=–-]?\s*(\d{1,3}(?:\.\d{1,3})?\s*%?)/i));
  set('marks_obtained',field(/(?:total marks obtained|marks obtained|aggregate marks|grand total obtained)\s*[:=–-]?\s*(\d{1,5}(?:\.\d+)?)/i));
  set('total_marks',field(/(?:maximum marks|max\.? marks|marks out of)\s*[:=–-]?\s*(\d{1,5}(?:\.\d+)?)/i));
  set('grade',field(/^(?:overall grade|final grade|grade)\s*[:–-]\s*([A-Za-z0-9+ -]{1,30})\s*$/im));
  const subjectRows=text.split('\n').map(line=>line.trim()).filter(line=>/^(?:english|telugu|hindi|sanskrit|mathematics|maths|physical science|general science|biological science|science|social studies|social science|physics|chemistry|biology|botany|zoology|economics|commerce|civics|history|geography|computer science)\s*[:|–-]?\s+(?:\d{1,3}(?:\.\d+)?|[A-F][12+]?)(?:\s+[A-Z0-9+.-]+){0,6}$/i.test(line)).slice(0,30);
  if(subjectRows.length)result.subject_results=subjectRows.join('\n').slice(0,1500);
  return result;
}
function ocrAvailable_(){try{return typeof Drive!=='undefined'&&!!Drive.About.get({fields:'kind'}).kind;}catch(_){return false;}}
// V34: explicit Drive OCR recovery plus independently configurable Cloud Vision.
function ocrMode_(){return String(props_().getProperty('EDMIIT_V34_VISION_PROJECT')||'').trim()?'vision':'drive';}
function ocrEnabled_(){return config_('V14_UPLOADS_ENABLED')==='YES'&&props_().getProperty('EDMIIT_OCR_V35_PROBE')===ocrProbeKey_();}
function ocrProbeKey_(){return 'PASS:'+ocrMode_()+':'+String(props_().getProperty('EDMIIT_V34_VISION_PROJECT')||'').trim();}
function ocrMime_(blob){
  const mime=typeof blob.getContentType==='function'?blob.getContentType():blob.m;
  if(['application/pdf','image/png','image/jpeg'].includes(mime))return mime;
  const b=blob.getBytes().slice(0,8).map(n=>n&255);
  if(b.slice(0,5).join(',')==='37,80,68,70,45')return 'application/pdf';
  if(b.slice(0,3).join(',')==='255,216,255')return 'image/jpeg';
  if(b.join(',')==='137,80,78,71,13,10,26,10')return 'image/png';
  throw Error('Unsupported scan source');
}
function ocrExceptionReason_(e){
  const m=String(e?.message||e||'').toLowerCase();
  if(/permission|authorization|required scope|not authorized|access denied|external_request/.test(m))return 'authorization_required';
  if(/quota|too many|rate limit|service invoked too many/.test(m))return 'quota_or_rate_limit';
  if(/invalid argument|invalid value|invalid request/.test(m))return 'invalid_request';
  return 'request_failed';
}
function ocrFetch_(url,options={}){
  const headers={Authorization:'Bearer '+ScriptApp.getOAuthToken(),...(options.headers||{})};
  return UrlFetchApp.fetch(url,{...options,headers,muteHttpExceptions:true,followRedirects:false});
}
function ocrHttpJson_(response){
  const code=response.getResponseCode();
  if(code<200||code>=300)return {reason:'http_'+code};
  try{return {json:JSON.parse(response.getContentText())};}catch(_){return {reason:'invalid_response'};}
}
function ocrResult_(kind,raw,engine,details={}){
  const fields=raw&&raw.trim()?parseAcademicText_(raw,kind):{};
  return {status:Object.keys(fields).length?'review':raw&&raw.trim()?'manual':'retry',reason:Object.keys(fields).length?'':raw&&raw.trim()?'fields_unmatched':'text_unavailable',fields,scanned_at:now_(),parser_version:42,engine,...details};
}
function ocrFailure_(reason,engine,details={}){
  return {status:'retry',reason,fields:{},scanned_at:now_(),parser_version:42,engine,...details};
}
function readOcrDoc_(id,kind,engine){
  let best=ocrFailure_('text_unavailable',engine),exportHttp=0,exportError='';
  for(let attempt=0;attempt<3;attempt++){
    if(attempt)Utilities.sleep(attempt*750);
    let raw='';
    // REST export avoids relying on the advanced-service Blob representation.
    if(typeof UrlFetchApp!=='undefined'){
      try{const r=ocrFetch_('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'/export?mimeType=text%2Fplain');exportHttp=r.getResponseCode();if(exportHttp===200)raw=r.getContentText('UTF-8');}catch(e){exportError=ocrExceptionReason_(e);}
    }
    if(!raw.trim()&&typeof Drive.Files.export==='function'){
      try{const r=Drive.Files.export(id,'text/plain');raw=typeof r==='string'?r:r.getDataAsString('UTF-8');}catch(_){}
    }
    let result=ocrResult_(kind,raw,engine,{exportHttp});if(result.status==='review')return result;if(result.status==='manual')best=result;
    try{raw=DocumentApp.openById(id).getBody().getText();}catch(_){raw='';}
    result=ocrResult_(kind,raw,engine,{exportHttp});if(result.status==='review')return result;if(result.status==='manual')best=result;
  }
  return {...best,exportHttp,exportError};
}
function driveExplicitOcr_(blob,folderId){
  const mime=ocrMime_(blob),ext=mime==='application/pdf'?'pdf':mime==='image/jpeg'?'jpg':'png';
  const boundary='edmiit_'+Utilities.getUuid().replace(/-/g,'');
  const metadata={title:'EDMIIT temporary OCR.'+ext,mimeType:'application/vnd.google-apps.document',parents:[{id:folderId}]};
  const before='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(metadata)+'\r\n--'+boundary+'\r\nContent-Type: '+mime+'\r\n\r\n';
  const after='\r\n--'+boundary+'--\r\n';
  const payload=Utilities.newBlob(before).getBytes().concat(blob.getBytes(),Utilities.newBlob(after).getBytes());
  const res=ocrHttpJson_(ocrFetch_('https://www.googleapis.com/upload/drive/v2/files?uploadType=multipart&convert=true&ocr=true&ocrLanguage=en&supportsAllDrives=true&fields=id,mimeType',{method:'post',contentType:'multipart/related; boundary='+boundary,payload}));
  return res.json?.id?{id:res.json.id,mimeType:res.json.mimeType}:{reason:res.reason||'conversion_failed'};
}
function driveOcrAttempt_(blob,kind,folderId,explicit){
  const engine=explicit?'drive-explicit':'drive-v3';let id='',result;
  try{
    const converted=explicit?driveExplicitOcr_(blob,folderId):Drive.Files.create({name:'EDMIIT temporary OCR',mimeType:'application/vnd.google-apps.document',parents:[folderId]},blob,{ocrLanguage:'en',fields:'id,mimeType',supportsAllDrives:true});
    id=converted.id||'';
    if(!id)result=ocrFailure_(converted.reason||'conversion_failed',engine);
    else if(converted.mimeType&&converted.mimeType!=='application/vnd.google-apps.document')result=ocrFailure_('not_google_document',engine);
    else result=readOcrDoc_(id,kind,engine);
  }catch(e){result=ocrFailure_('conversion_failed',engine,{failureCode:ocrExceptionReason_(e)});}
  finally{if(id){try{Drive.Files.remove(id);}catch(_){try{DriveApp.getFileById(id).setTrashed(true);}catch(_){console.warn('Temporary OCR document cleanup requires administrator review');}}}}
  return result;
}
// Never enable billable OCR automatically. Configured explicitly by an administrator.
// Reserve a worst-case daily unit allowance before calling Vision (PDF up to five pages).
function reserveVisionUnits_(units){
  const lock=LockService.getScriptLock();lock.waitLock(4000);
  try{
    const p=props_(),today=now_().slice(0,10),key='EDMIIT_V34_VISION_DAILY';
    const stored=String(p.getProperty(key)||'').split(':');
    const used=stored[0]===today?Number(stored[1])||0:0;
    const configured=Number(p.getProperty('EDMIIT_V34_VISION_DAILY_UNITS')||'100');
    const cap=Number.isInteger(configured)&&configured>=1&&configured<=10000?configured:100;
    if(used+units>cap)return false;
    p.setProperty(key,today+':'+(used+units));return true;
  }finally{lock.releaseLock();}
}
function visionOcr_(blob,kind){
  const engine='cloud-vision';let mime,project;
  try{
    project=String(props_().getProperty('EDMIIT_V34_VISION_PROJECT')||'').trim();
    if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project))return ocrFailure_('vision_project_invalid',engine);
    mime=ocrMime_(blob);
    const pdf=mime==='application/pdf',units=pdf?5:1;
    if(!reserveVisionUnits_(units))return ocrFailure_('vision_daily_limit',engine);
    const content=Utilities.base64Encode(blob.getBytes()),features=[{type:'DOCUMENT_TEXT_DETECTION'}];
    const request=pdf?{inputConfig:{mimeType:mime,content},features}:{image:{content},features};
    const endpoint='https://vision.googleapis.com/v1/'+(pdf?'files:annotate':'images:annotate');
    const res=ocrHttpJson_(ocrFetch_(endpoint,{method:'post',contentType:'application/json',headers:{'x-goog-user-project':project},payload:JSON.stringify({requests:[request]})}));
    if(!res.json)return ocrFailure_('vision_'+res.reason,engine);
    const first=res.json.responses?.[0];
    if(!first||first.error?.code)return ocrFailure_('vision_annotation_failed',engine);
    const pages=pdf?first.responses:[first];
    if(!Array.isArray(pages)||!pages.length||pages.some(x=>x.error?.code))return ocrFailure_('vision_annotation_failed',engine);
    const raw=pages.map(x=>x.fullTextAnnotation?.text||x.textAnnotations?.[0]?.description||'').join('\n').trim();
    const totalPages=pdf?Number(first.totalPages)||pages.length:1;
    const result=ocrResult_(kind,raw,engine,{pagesProcessed:pages.length,totalPages,partial:totalPages>pages.length});
    return result;
  }catch(e){return ocrFailure_('vision_'+ocrExceptionReason_(e),engine);}
}
function convertAcademicBlob_(blob,kind,folderId){
  if(ocrMode_()==='vision')return visionOcr_(blob,kind);
  const primary=driveOcrAttempt_(blob,kind,folderId,false);
  if(primary.status==='review'||typeof UrlFetchApp==='undefined')return primary;
  const secondary=driveOcrAttempt_(blob,kind,folderId,true);
  if(secondary.status==='review')return secondary;
  const best=secondary.status==='manual'?secondary:primary.status==='manual'?primary:secondary;
  return {...best,attempts:[{engine:primary.engine,reason:primary.reason,exportHttp:primary.exportHttp||0,failureCode:primary.failureCode||primary.exportError||''},{engine:secondary.engine,reason:secondary.reason,exportHttp:secondary.exportHttp||0,failureCode:secondary.failureCode||secondary.exportError||''}]};
}
function scanAcademicDocument_(c){
  const kind=one_(c.d.kind,OCR_KINDS_);
  if(config_('V14_UPLOADS_ENABLED')!=='YES')throw Error('Document storage unavailable');
  const record=own_('Documents',c.uid).find(x=>x.kind===kind);
  if(!record)throw Error('Upload the document first');
  const pasted=c.d.sourceText!==undefined;
  if(pasted&&(typeof c.d.sourceText!=='string'||!c.d.sourceText.trim()||c.d.sourceText.length>200000))throw Error('Paste certificate text up to 200,000 characters.');
  if(!pasted&&!ocrEnabled_())return {ocr:ocrFailure_('ocr_not_enabled','disabled')};
  if(!pasted&&record.ocr&&record.ocr.status==='review'&&record.ocr.parser_version===42&&record.ocr.engine!=='user-text')return {ocr:record.ocr};
  if(!pasted&&typeof Drive==='undefined')throw Error('OCR service is not enabled. Your document is saved.');
  const folderId=config_('V14_DRIVE_ID');privateUploadFolder_(folderId);
  let ocr;
  // Limit duplicate conversions for one uploaded file; cache stores no document data.
  const cache=CacheService.getScriptCache(),key='ocr:'+mac_('ocr:'+record.file_id).slice(0,40);
  const reserve=LockService.getScriptLock();reserve.waitLock(2500);
  try{invalidateTable_('Documents');const fresh=own_('Documents',c.uid).find(x=>x.kind===kind);if(!fresh||fresh.file_id!==record.file_id)throw Error('Document changed; scan the latest upload.');if(!pasted&&fresh.ocr?.status==='review'&&fresh.ocr.parser_version===42&&fresh.ocr.engine!=='user-text')return {ocr:fresh.ocr};if(cache.get(key))throw Error('Document scan is already running. Check Personal details shortly.');cache.put(key,'1',180);}finally{reserve.releaseLock();}
  try{
    if(pasted){const local=c.d.source==='local-ocr',pages=Math.min(20,Math.max(1,Math.floor(Number(c.d.pagesProcessed)||1))),total=Math.max(pages,Math.min(10000,Number(c.d.totalPages)||pages));ocr=ocrResult_(kind,c.d.sourceText,local?'local-ocr':'user-text',local?{pagesProcessed:pages,totalPages:total,partial:pages<total||c.d.textTruncated===true}:{});}
    else {const blob=DriveApp.getFileById(record.file_id).getBlob();ocr=convertAcademicBlob_(blob,kind,folderId);}
  }catch(_){ocr={status:'retry',reason:'source_unavailable',fields:{},scanned_at:now_(),parser_version:42};}
  const lock=LockService.getScriptLock();lock.waitLock(4000);
  try{
    invalidateTable_('Documents');
    const latest=own_('Documents',c.uid).find(x=>x.kind===kind);
    if(!latest||latest.file_id!==record.file_id)throw Error('Document changed; scan the latest upload.');
    if(!pasted||ocr.status==='review'){change_('Documents',latest.id,{ocr},c.uid);SpreadsheetApp.flush();}
  }finally{try{cache.remove(key);}finally{lock.releaseLock();}}
  return {ocr};
}
function upgradeV30(){
  const upload=upgradeV29();
  if(!ocrAvailable_())throw Error('Enable the Drive API advanced service and authorize the updated manifest.');
  return {...upload,ocrReady:true};
}

function upgradeV32(){return upgradeV30();}

function upgradeV33(){requireEditorAdmin_();props_().setProperty('EDMIIT_OCR_V33_PROBE','PENDING');return upgradeV30();}

// V34 editor-only diagnostics; real OCR of two fictional certificates, no student records touched.
function upgradeV37(){requireEditorAdmin_();props_().setProperty('EDMIIT_OCR_V35_PROBE','PENDING');return {...upgradeV29(),ocrEnabled:false};}
function pauseOCRV37(){requireEditorAdmin_();props_().setProperty('EDMIIT_OCR_V35_PROBE','PENDING');return {ok:true,ocrEnabled:false};}
function authorizeOCRV37(){
  requireEditorAdmin_();
  const scopes=['https://www.googleapis.com/auth/script.external_request','https://www.googleapis.com/auth/drive','https://www.googleapis.com/auth/documents'];
  if(ocrMode_()==='vision')scopes.push('https://www.googleapis.com/auth/cloud-vision');
  ScriptApp.requireScopes(ScriptApp.AuthMode.FULL,scopes);
  return checkOCRAccessV37();
}
function checkOCRAccessV37(){
  requireEditorAdmin_();
  const scopes=['https://www.googleapis.com/auth/script.external_request','https://www.googleapis.com/auth/drive','https://www.googleapis.com/auth/documents'];
  if(ocrMode_()==='vision')scopes.push('https://www.googleapis.com/auth/cloud-vision');
  let authorization='unknown',driveHttp=0,reason='';
  try{if(typeof ScriptApp.getAuthorizationInfo==='function')authorization=String(ScriptApp.getAuthorizationInfo(ScriptApp.AuthMode.FULL,scopes).getAuthorizationStatus());}
  catch(e){reason=ocrExceptionReason_(e);}
  try{driveHttp=ocrFetch_('https://www.googleapis.com/drive/v3/about?fields=kind').getResponseCode();}catch(e){reason=ocrExceptionReason_(e);}
  const result={ok:driveHttp===200,mode:ocrMode_(),authorization,driveHttp,reason,visionConfigured:ocrMode_()==='vision'};
  console.log(JSON.stringify(result));return result;
}
function checkOCRV37(){
  requireEditorAdmin_();props_().setProperty('EDMIIT_OCR_V35_PROBE','PENDING');
  const folder=config_('V14_DRIVE_ID');privateUploadFolder_(folder);
  const samples=[
    ['PNG','image/png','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'],
    ['PDF','application/pdf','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voqqAP0FXKKAPM/iR8PdV1fxZpfjDwbq0Gl+JbCE2x+1Rl4LmEknY4HI+83OD17EA1h3vw88ceN9Y0h/iVrGhroum3K3a6dosUu24kXoXaTkdSOM8E4xnI9oooA5Txza+M5Xs5/A+o6PA8YcT22qQO0c2cbTvT5lIweB1z7VyugfDzX9V8Z2Pir4latY397poP8AZ2nadEyWts56yZf5mbp16EDngY9VooA4r4reBI/HWh20MN6+navp9wt5p98i7jBMvTI7g/0B7Vxmo/D7x344m06x+JGtaEfD1nOtxLa6RFIHvmXoJS+Ao9QvHtnBHtFFAAAAAAMAdqKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACqup6hZ6VYTXup3UFpZwjdJPPIERB7k8CrVeDfECBfHv7QeieDdUJk8O6TYHVLm0zhbiUnC7vUDKcehYd6AOuHx1+GxvPsw8U23mZxkwTBP++9m39a7231fT7nSP7UtLyC507yzKLiBxIhQDJIK5z0PSsvXbnwloOlxWOvTaFpumzAxx2960MMTgdVVWwDjI4FYmg2fhWx+H2vQ+BbqxuNJK3LkWVys8UUjR5ZAVJx1B254z6YoAyU/aA+GLuFHicAnjmxuQPzMdei6HrGna9pkOo6NewXtjMMpNA4ZT6j6juO1eGfs9+M/B+k/A7SbHxFr+iW8sf2nzrO5uo/M2meQ4MRO45BBxjnNR/s3Xtvo/hv4h+IkjltPB39oz3mnq6lQIUDFioP+zsX6rjtQB68njzwy/jd/CC6oh8RKu42flvnGzf9/btzt5xnNdPXyKuhaja/De1+MLQk+I/7dOtygdTZu/l+V/u4wf8AdY19RXutj/hD59e0e2k1MfYGvrW3hzuuf3e9EXAJy3AGAevQ0AbFFYngrWbzxB4W0/VNT0m40a8uULSWFxnzISGIwcqp6AHoOta15532Sf7Njz9jeXnpuxx+tAHF+KPiz4G8L6o2m634itoL5Dh4USSYxn0bYrbT7HFdXomr6frumQajo95Be2MwzHNC4ZW9efUdCO1eKfsoHSG8A6kbryD4hN7P/a/2jHn5zxv3c7cevGd3fNVf2fNbsP8AhbHxH0Lw9JG3h4zi9tEhP7pGDbJDHjjaSRjHGFGKAPoOvOL/AOOHw4sbr7PP4qtGkzjMMcsyf99opX9a9HrC0/w/4c8MaBNa2em6dp+kxREzL5aqmwD5i5PXjOS2fegDQ0XVtP1zTYdQ0e8gvbKYZjmgcMrfiO/t2q7Xhv7LsG6HxtqOlwvb+Fb7WJH0mIgquwFgzKvYY2D/AIDjtXuVABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAV4Z8U47nwJ8X9G+JAtZ7nQJLQ6bqxgQu1uuTtlIH8PK/98Y6kV7nSMAylWAKkYIPegDzbWfG/wn8RabDc65q/hTUreEF40vjFK6ZHOI3BYE4HGM1xH7OUQT4PeNZoYGis7jUr6a1PllFeIwRhWUED5eCOPQjtXsH/AAg/hP7X9q/4RjQvtOc+b/Z8W/Pru25reeGJ4GheNGhZdhjKgqVxjGPTHagDwv8AZo8G+GNU+D2hX+p+HNFvL93uN1zcWMUkjYnkAyzKScAAfhV/9o+6km8PaD4D0QpBe+Jb2OzVY1wIrdCpdsDoAdnHpur13StMsNIsY7LSbK1sbOPOyC2iWKNckk4VQAMkk/jTLjR9MudVttTuNOs5dStlKwXckCtNEDkEK5GVByeh7mgDyaX4V+PJfDbaA/xRQ6ObX7Ebb/hG7bb5O3Zszuz93jOc039n/wASDR/AOv6F4kuPLuPBU89vdSFSxFsu51kwMkjCuABnhR1r2msz/hH9GNxqE50jT/P1FPKvZPsybrpMY2yHGXGOMNnigBfDeuad4l0S11fRbj7Tp10paGXYybgCQeGAI5B6itKq2m2FnpdjFZaZaW9nZxDEcFvGI40Gc4CgADkmrNAHiXi+2+Bmtarf6n4jm0A6nbSul0DdPBM0iEht0Sspc5BH3Tn3qH9nnRhfeJPFfji303+zNG1Mx2ekW3leX/osQCh9vYEKn4hvrXrN94T8O6hfi+v9A0i5vQc/aJrON5M+u4rmtpQFACgADgAdqAMLw14t0TxNJqaaJe/aW0y4a1u/3Tp5Uq5yvzAZ6HkZFeEeJfHWkfFrxPLoU3ifTdC8AWEg+2S3F9Hbz6s4OQiBmBEXHX8euAPobTdH0zSzdHTNOsrM3UhluDbwLH5znqz7QNxPqeaw/wDhXHgf/oTfDf8A4K4P/iaALng/VPDN5py2PhDUdJurOwRIvK064jlWBedoIQnGcHGeuDW9WVoXhzRPD4nGg6NpumCfb5v2K1SHzNucbtoGcZOM+prVoAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiivGvi1rviwfFXwd4U8LeIv7Dh1eCdpZvsMV1hkVmB2uPRccEdaAPZaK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AO8Y/CXwn4y8RHWfEdncXdz9nW1CC5eJAisWHCEEnLdz2FcBo9jN8K/jdoHhnRb+8n8K+IreYiwuZjL9kljVm3Rk8gHAH4nOcCu98U2XxLj126uPCWreGZdMl2mKz1a2lUwYUBgHiOWywLc9M47VmeC/h1rQ8c/8Jp4/1i21PXYoDb2dvZRFLazQ5B255JIZhyO5znjAB6lXgX7VfibToLfw14T1O++x2Gq3qT6nKFZjHaRsM/KoJOW5GB1Svfa860LwRqa/GTXfGmuz2csL2iWGlQwuzNDEDly+VABJGeCfvt+IB478Uvit4GfxP4I8T+DtYW4v9FuvIuLdLSaLfZOMOAXQDgZAGf4/avqSCWOeGOaF1eKRQ6MpyGBGQRWT400GHxR4T1bRLnAjvrZ4NxH3GI+VvwOD+Fch4f0f4geHvhXo2j6fP4buPEljtt2lvXne2a3XcFwVVX3hdg6Y4NAHOfBH/kr3xi/7CFr/AO1q9rrwLwt4J+LvhrxH4l1qxn8BSXWvzRz3STPeFEZN2NgCggfOepPavfE3bF34345x0zQAtFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAVkeKPDej+KtKbTfEOnw39kWD+VKDwwyAwI5B5PI9TWvRQBw/hX4T+B/CmprqGheHra3vUzsmd5JmQ+qmRm2n3GK7iiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA//ZCmVuZHN0cmVhbQplbmRvYmoKMSAwIG9iajw8Ci9SZXNvdXJjZXMgPDwKL1Byb2NTZXQgWyAvUERGIC9JbWFnZUMgXQovWE9iamVjdCA8PAovaW1hZ2UgNSAwIFIKPj4KPj4KL01lZGlhQm94IFsgMCAwIDQwOC4wIDI0OS42IF0KL0NvbnRlbnRzIDIgMCBSCi9UeXBlIC9QYWdlCi9QYXJlbnQgNCAwIFIKPj5lbmRvYmoKMiAwIG9iajw8Ci9MZW5ndGggNDcKPj5zdHJlYW0KcSA0MDguMDAwMDAwIDAgMCAyNDkuNjAwMDAwIDAgMCBjbSAvaW1hZ2UgRG8gUQoKZW5kc3RyZWFtCmVuZG9iago2IDAgb2JqPDwKL1RpdGxlICj+/wBvAGMAcgAtAHMAYQBtAHAAbABlKQovQ3JlYXRpb25EYXRlIChEOjIwMjYxMjIxMTY0NDE4WikKL01vZERhdGUgKEQ6MjAyNjEyMjExNjQ0MThaKQo+PmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM2IGYgCjAwMDAwNDAyMzAgMDAwMDAgbiAKMDAwMDA0MDM5MiAwMDAwMCBuIAowMDAwMDAwMDQwIDAwMDAwIG4gCjAwMDAwMDAwODcgMDAwMDAgbiAKMDAwMDAwMDE0NCAwMDAwMCBuIAowMDAwMDQwNDg3IDAwMDAwIG4gCnRyYWlsZXIKPDwKL1Jvb3QgMyAwIFIKL1NpemUgNwovSW5mbyA2IDAgUgo+PgpzdGFydHhyZWYKNDA2MDEKJSVFT0Y=']
  ];
  const checks=samples.map(([format,mime,data])=>{
    const sample=Utilities.newBlob(Utilities.base64Decode(data),mime,'ocr-test.'+format.toLowerCase());
    const ocr=convertAcademicBlob_(sample,'ssc',folder);
    return {format,ok:String(ocr.fields.student_name||'').toUpperCase()==='SAMPLE TEST STUDENT'&&ocr.fields.date_of_birth==='2004-06-12'&&ocr.fields.gpa==='9.2',engine:ocr.engine,status:ocr.status,reason:ocr.reason||'',fieldCount:Object.keys(ocr.fields).length,attempts:ocr.attempts||[],exportHttp:ocr.exportHttp||0,failureCode:ocr.failureCode||ocr.exportError||''};
  });
  const result={ok:checks.every(x=>x.ok),mode:ocrMode_(),checks};
  props_().setProperty('EDMIIT_OCR_V35_PROBE',result.ok?ocrProbeKey_():'FAIL');
  console.log(JSON.stringify(result));return result;
}

// V42 adds only trailing columns to the existing production tables. Keep the existing OCR probe and URL.
function upgradeV42(){requireEditorAdmin_();if(!props_().getProperty('V14_SHEET_ID')||!props_().getProperty('V14_DRIVE_ID')||!props_().getProperty('V14_SECRET'))throw Error('Existing production storage is missing.');setupEdmiit_();return checkDatabase();}

function upgradeV44(){return upgradeV42();}

// V45: safe upgrade of an existing production project only. Already-compatible
// V42/V44 tables are not rewritten; the release report contains no storage IDs,
// email addresses or student information and sends no OTP.
function upgradeV45(){
  requireEditorAdmin_();
  const p=readConfig_();
  if(!p.V14_SHEET_ID||!p.V14_DRIVE_ID||!p.V14_SECRET)throw Error('Existing production storage is missing. Do not create a new project; open the original EDMIIT Apps Script project.');
  // Validate the existing resources before a possible additive schema upgrade.
  SpreadsheetApp.openById(p.V14_SHEET_ID);
  privateUploadFolder_(p.V14_DRIVE_ID);
  const compatible=Object.values(tableCheck_(p,Object.keys(SCHEMA))).every(Boolean);
  if(!compatible)setupEdmiit_();
  const result=health_();
  const report={check:'V56 backend upgrade',...result,ok:result.ok===true&&result.uploadsReady===true,schemaChanged:!compatible,readyToDeploy:result.ok===true&&result.uploadsReady===true};
  console.log(JSON.stringify(report,null,2));
  return report;
}

function upgradeV46(){return upgradeV45();}

function upgradeV47(){return upgradeV45();}

// V47 | Administrator operations only. Existing student contracts remain unchanged.
const OPS47_PENDING_APPS=['Submitted','Under review','Counselling','Application submitted','Application on hold','Offers pending'];
const OPS47_OFFER_STATES=['Conditional offer','Unconditional offer'];
const OPS47_ENQUIRY_STATES=['New','Contacted','Counselling','Closed'];
const OPS47_LOAN_STATES=['New','Contacted','Guidance provided','Closed'];
function ops47Day_(v){
  if(!v||!Number.isFinite(Date.parse(v)))return '';
  // India Standard Time has no seasonal clock change.
  return new Date(Date.parse(v)+19800000).toISOString().slice(0,10);
}
function ops47Period_(period,anchor){
  one_(period,['all','day','month','quarter','year']);
  if(period==='all')return null;
  const day=date_(anchor||ops47Day_(now_()));if(!day)throw Error('Choose a date');
  const y=Number(day.slice(0,4)),m=Number(day.slice(5,7))-1;
  if(period==='day')return [day,new Date(Date.parse(day)+86400000).toISOString().slice(0,10)];
  const start=period==='year'?0:period==='quarter'?Math.floor(m/3)*3:m;
  const span=period==='year'?12:period==='quarter'?3:1;
  return [new Date(Date.UTC(y,start,1)).toISOString().slice(0,10),new Date(Date.UTC(y,start+span,1)).toISOString().slice(0,10)];
}
function ops47InPeriod_(stamp,range){const day=ops47Day_(stamp);return !range||!!day&&day>=range[0]&&day<range[1];}
function ops47Match_(q,parts){return !q||parts.filter(v=>v!==null&&v!==undefined).some(v=>String(v).toLowerCase().includes(q));}
function ops47Map_(name){return new Map(rows_(name).map(r=>[r.uid,r]));}
function ops47Directory_(){
  const users=rows_('Users').filter(x=>x.role==='student'),intakes=ops47Map_('Intake'),plans=ops47Map_('Plans'),ops=ops47Map_('StudentOps');
  const counsellors=rows_('Counsellors').map(clean_),staff=new Map(counsellors.map(x=>[x.id,x]));
  const validIds=new Set(users.map(x=>x.id)),requests=rows_('Applications').filter(x=>validIds.has(x.uid)).map(clean_),byStudent=new Map();
  for(const a of requests){if(!byStudent.has(a.uid))byStudent.set(a.uid,[]);byStudent.get(a.uid).push(a);}
  const students=users.map(u=>{
    const i=intakes.get(u.id)||{},p=plans.get(u.id)||{},o=ops.get(u.id)||{},apps=byStudent.get(u.id)||[],c=staff.get(o.counsellor_id);
    const universities=[...new Set([...apps.map(a=>a.country),i.target_university].filter(Boolean))];
    const hadOffer=apps.some(a=>OPS47_OFFER_STATES.includes(a.status)||(Array.isArray(a.history)&&a.history.some(h=>OPS47_OFFER_STATES.includes(h.status))));
    return {id:u.id,student_id:o.student_id||'',name:u.name,email:u.email,created_at:u.created_at,profile_complete:!!i.onboarding_completed_at,onboarding_completed_at:i.onboarding_completed_at||'',assessment_status:p.assessment_status||'Pending',counsellor_id:c?c.id:null,counsellor:c?c.name:p.counsellor||'',counsellor_active:c?c.active===true:null,universities,applications:apps.length,had_offer:hadOffer,enrolled:apps.some(a=>a.status==='Enrolled')};
  });
  return {students,byId:new Map(students.map(x=>[x.id,x])),requests,counsellors};
}
function ops47Status_(scope,status,row){
  if(!status||status==='all')return true;
  if(scope==='students'){
    switch(status){
      case 'profile_pending':return !row.profile_complete;
      case 'profile_complete':return row.profile_complete;
      case 'assessment_pending':return ['Pending','Submitted'].includes(row.assessment_status);
      case 'assessment_completed':return row.assessment_status==='Completed';
      case 'assessment_corrections':return row.assessment_status==='Correction required';
      case 'with_offer':return row.had_offer;
      case 'enrolled':return row.enrolled;
      case 'unassigned':return !row.counsellor;
      case 'unregistered_counsellor':return !row.counsellor_id;
      default:return false;
    }
  }
  if(scope==='applications'&&status==='pending')return OPS47_PENDING_APPS.includes(row.status);
  if(scope==='loans'&&status==='open')return row.status!=='Closed';
  if(scope==='documents'&&status==='pending')return ['Submitted','Correction required'].includes(row.status);
  if(scope==='messages'&&status==='awaiting')return row.latest?.sender==='student';
  if(scope==='counsellors')return status==='active'?row.active===true:status==='inactive'?row.active!==true:false;
  return row.status===status;
}
function ops47Identity_(s){return {uid:s?.id||null,student_id:s?.student_id||'',student_name:s?.name||'',student_email:s?.email||''};}
function ops47Page_(rows,options){
  const total=rows.length,page=Math.min(options.page,Math.max(1,Math.ceil(total/options.limit))),start=(page-1)*options.limit;
  return {rows:rows.slice(start,start+options.limit),total,page,limit:options.limit,pages:Math.max(1,Math.ceil(total/options.limit))};
}
function ops47Options_(d){
  const scope=one_(d.scope||'overview',['overview','students','applications','enquiries','documents','loans','counsellors','messages','activity','detail']);
  const period=one_(d.period||'all',['all','day','month','quarter','year']);
  const status=txt_(d.status||'all',60,false),q=txt_(d.q||'',150,false).toLowerCase(),university=txt_(d.university||'',150,false),kind=txt_(d.kind||'',40,false);
  if(university)one_(university,universityNames_());if(kind)one_(kind,DOCS);
  const page=Number(d.page??1),limit=Number(d.limit??25);
  if(!Number.isSafeInteger(page)||page<1||page>100000||!Number.isSafeInteger(limit)||limit<1||limit>50)throw Error('Invalid page');
  const states={students:['profile_pending','profile_complete','assessment_pending','assessment_completed','assessment_corrections','with_offer','enrolled','unassigned','unregistered_counsellor'],applications:['pending',...APPLICATION_STATES],enquiries:OPS47_ENQUIRY_STATES,documents:['pending','Submitted','Reviewed','Correction required','Not applicable'],loans:['open',...OPS47_LOAN_STATES],counsellors:['active','inactive'],messages:['awaiting'],activity:[]};
  if(states[scope]&&status!=='all')one_(status,states[scope]);
  const dateField=one_(d.dateField||'created',['created','updated']);
  return {scope,range:ops47Period_(period,d.anchor),status,q,university,kind,page,limit,dateField};
}
function ops47Conversations_(directory){
  const latest=new Map();for(const row of rows_('Messages')){
    const old=latest.get(row.uid);if(!old||Number(row.id)>Number(old.id))latest.set(row.uid,{id:row.id,sender:row.sender,created_at:row.created_at});
  }
  return directory.students.map(s=>({...s,latest:latest.get(s.id)||null}));
}
function ops47Documents_(directory){
  return rows_('Documents').filter(x=>directory.byId.has(x.uid)).map(r=>({id:r.id,kind:r.kind,ext:r.ext,size:r.size,status:r.status,note:r.note||'',uploaded_at:r.uploaded_at,...ops47Identity_(directory.byId.get(r.uid))}));
}
function ops47Overview_(directory){
  const {students,requests,counsellors}=directory,enquiries=rows_('Enquiries'),loans=rows_('Loans'),documents=ops47Documents_(directory),messages=ops47Conversations_(directory);
  const metrics=[],add=(label,scope,status,rows,unit)=>metrics.push({label,scope,status,count:rows.filter(x=>ops47Status_(scope,status,x)).length,unit});
  add('Registered students','students','all',students,'students');add('Total applications','applications','all',requests,'applications');
  add('Applications pending','applications','pending',requests,'applications');add('Personal details pending','students','profile_pending',students,'students');
  add('Personal details completed','students','profile_complete',students,'students');
  add('Assessments pending','students','assessment_pending',students,'students');add('Assessments completed','students','assessment_completed',students,'students');add('Assessment corrections','students','assessment_corrections',students,'students');
  for(const [label,state] of [['Applications on hold','Application on hold'],['Offers pending','Offers pending'],['Conditional offers','Conditional offer'],['Unconditional offers','Unconditional offer'],['Fee paid','Fee paid'],['Visa lodged','Visa lodged'],['Visa granted','Visa granted'],['Enrollment','Enrolled'],['Visa refused','Visa refused'],['Rejected applications','Rejected']])add(label,'applications',state,requests,'applications');
  add('Students with recorded offers','students','with_offer',students,'students');add('Students enrolled','students','enrolled',students,'students');
  add('Total enquiries','enquiries','all',enquiries,'enquiries');add('New enquiries','enquiries','New',enquiries,'enquiries');
  add('Documents submitted','documents','all',documents,'documents');add('Documents awaiting review','documents','pending',documents,'documents');
  add('Education loan enquiries','loans','all',loans,'enquiries');add('Open loan enquiries','loans','open',loans,'enquiries');
  add('Counsellors active','counsellors','active',counsellors,'counsellors');add('Students without counsellor','students','unassigned',students,'students');
  add('Awaiting staff reply','messages','awaiting',messages,'conversations');
  return {metrics,as_of:now_()};
}
function ops47Activity_(directory){
  const out=[],push=(at,event,record,actor,uid)=>{if(at)out.push({at,event,record,actor:actor||'',...ops47Identity_(directory.byId.get(uid))});};
  for(const s of directory.students){push(s.created_at,'Student registered','Student '+s.id,'',s.id);push(s.onboarding_completed_at,'Personal details completed','Student '+s.id,'',s.id);}
  for(const a of directory.requests){
    const h=Array.isArray(a.history)?a.history:[];
    if(!h.some(x=>x.status==='Submitted'))push(a.created_at,'Application recorded',a.country,'',a.uid);
    for(const x of h)push(x.at,'Application · '+x.status,a.country,'',a.uid);
  }
  for(const d of ops47Documents_(directory))push(d.uploaded_at,'Document submitted',d.kind,'',d.uid);
  for(const r of rows_('Enquiries'))push(r.created_at,'Enquiry received','Enquiry '+r.id,r.email,null);
  for(const r of rows_('Loans'))push(r.created_at,'Loan enquiry received','Loan '+r.id,r.email,r.uid);
  for(const r of rows_('Messages'))push(r.created_at,r.sender==='staff'?'Staff message sent':'Student message received','Conversation '+r.uid,'',r.uid);
  const byEmail=new Map(directory.students.map(x=>[x.email,x.id]));
  for(const r of rows_('Audit'))if(!String(r.action).startsWith('portal_activity:')){const target=String(r.action).match(/\bstudent (\d+)\b/);push(r.created_at,'Operation audit',r.action,r.actor,target?Number(target[1]):byEmail.get(r.actor));}
  return out;
}
function adminOperationsV47_(c){
  const opt=ops47Options_(c.d),directory=ops47Directory_(),{scope}=opt;
  if(scope==='overview')return ops47Overview_(directory);
  if(scope==='detail'){
    const uid=student_(Number(c.d.uid)),s=directory.byId.get(uid);
    return {student:s,detail:intake_(uid),workspace:s.profile_complete?studentData_(uid,'',s.created_at,s.email):null,applications:directory.requests.filter(x=>x.uid===uid),counsellors:directory.counsellors.filter(x=>x.active===true||x.id===s.counsellor_id)};
  }
  let rows=[],stamp='created_at';
  if(scope==='students')rows=directory.students;
  if(scope==='applications'){rows=directory.requests.filter(r=>directory.byId.has(r.uid)).map(r=>({...r,...ops47Identity_(directory.byId.get(r.uid))}));stamp=opt.dateField==='updated'?'updated_at':'created_at';}
  if(scope==='enquiries')rows=rows_('Enquiries').map(clean_);
  if(scope==='loans')rows=rows_('Loans').map(r=>({...clean_(r),...ops47Identity_(directory.byId.get(r.uid))}));
  if(scope==='documents'){rows=ops47Documents_(directory);stamp='uploaded_at';}
  if(scope==='counsellors')rows=directory.counsellors.map(r=>({...r,allocated:directory.students.filter(s=>s.counsellor_id===r.id).length}));
  if(scope==='messages'){rows=ops47Conversations_(directory);stamp='last_message_at';rows=rows.map(r=>({...r,last_message_at:r.latest?.created_at||''}));}
  if(scope==='activity'){rows=ops47Activity_(directory);stamp='at';}
  const filtered=rows.filter(r=>{
    const s=scope==='students'||scope==='messages'?r:directory.byId.get(r.uid);
    const matchesUniversity=!opt.university||(scope==='applications'?r.country===opt.university:scope==='enquiries'?r.country===opt.university:s? s.universities.includes(opt.university):r.country===opt.university);
    return ops47Status_(scope,opt.status,r)&&ops47InPeriod_(r[stamp],opt.range)&&matchesUniversity&&(!opt.kind||scope!=='documents'||r.kind===opt.kind)&&ops47Match_(opt.q,[r.id,r.uid,r.name,r.email,r.student_id,r.student_name,r.student_email,r.mobile_number,r.mobile,r.country,r.destination,r.programme,r.kind,r.event,r.record,r.actor,s?.id,s?.student_id,s?.name,s?.email,s?.counsellor,...(s?.universities||[])]);
  }).sort((a,b)=>String(b[stamp]||'').localeCompare(String(a[stamp]||''))||Number(b.id||0)-Number(a.id||0));
  return {...ops47Page_(filtered,opt),as_of:now_()};
}
function adminStudentIdV47_(c){
  const uid=student_(Number(c.d.uid)),value=txt_(c.d.student_id,32,true).toUpperCase();
  if(!/^[A-Z0-9][A-Z0-9-]{2,31}$/.test(value))throw Error('Use 3–32 letters, numbers or hyphens for the student ID.');
  if(rows_('StudentOps').some(x=>x.uid!==uid&&x.student_id===value))throw Error('This student ID is already assigned.');
  const old=get_('StudentOps',uid,{});if(old.student_id===value)return {ok:true,student_id:value};
  up_('StudentOps',uid,{student_id:value,updated_at:now_()});
  audit_(c.u.email,'Student ID assigned or updated: student '+uid);
  return {ok:true,student_id:value};
}
function adminCounsellorV47_(c){
  const d=c.d;
  if(d.id!==undefined){
    const id=Number(d.id),active=d.active;
    if(typeof active!=='boolean'||!Number.isSafeInteger(id))throw Error('Invalid counsellor update');
    const old=lookupRows_('Counsellors','id',id)[0];if(!old)throw Error('Counsellor not found');
    if(old.active!==active){change_('Counsellors',id,{active,updated_at:now_()});audit_(c.u.email,'Counsellor '+id+' '+(active?'activated':'deactivated'));}
    return {ok:true};
  }
  const name=txt_(d.name,100,true),email=email_(d.email),mobile=txt_(d.mobile||'',30,false);
  if(mobile&&(!/^\+?[\d ()-]{7,25}$/.test(mobile)||mobile.replace(/\D/g,'').length<7))throw Error('Check mobile number');
  const existing=rows_('Counsellors').find(x=>x.email===email);
  if(existing){if(existing.name===name&&existing.mobile===mobile)return {ok:true,id:existing.id};throw Error('A counsellor with this email already exists.');}
  const record=add_('Counsellors',{name,email,mobile,active:true,created_at:now_(),updated_at:now_()});
  audit_(c.u.email,'Counsellor created: '+record.id);return {ok:true,id:record.id};
}
function adminAllocationV47_(c){
  const uid=student_(Number(c.d.uid)),raw=c.d.counsellor_id;
  if(raw!==''&&raw!==null&&(!Number.isSafeInteger(Number(raw))||Number(raw)<1))throw Error('Invalid counsellor');
  const id=raw===''||raw===null?null:Number(raw),old=get_('StudentOps',uid,{}),plan=studentPlan_(uid);
  const record=id===null?null:lookupRows_('Counsellors','id',id)[0];
  if(id!==null&&(!record||record.active!==true&&old.counsellor_id!==id))throw Error('Choose an active counsellor');
  if(old.counsellor_id===id&&plan.counsellor===(record?.name||''))return {ok:true};
  // The existing student's guidance field stays compatible with V46.
  up_('Plans',uid,{counsellor:record?.name||''});
  up_('StudentOps',uid,{counsellor_id:id,updated_at:now_()});
  audit_(c.u.email,'Counsellor '+(id===null?'unassigned':'allocated '+id)+': student '+uid);
  return {ok:true};
}

// ============================================================================
// 16 | INTERNSHIP OPERATIONS (V56)
// ============================================================================
const INTERNSHIP_CATALOGUE_ = {
  "sectors": [
    "Banking & fintech",
    "Business & consulting",
    "Customer service & retail",
    "Design & creative",
    "Education & research",
    "Engineering & infrastructure",
    "Finance & accounting",
    "Healthcare & life sciences",
    "Human resources",
    "Legal & compliance",
    "Marketing & communications",
    "Other",
    "Real estate & construction",
    "Supply chain & logistics",
    "Technology & software",
    "Travel & hospitality"
  ],
  "roles": [
    {
      "id": "t001",
      "sector": "Finance & accounting",
      "title": "ROC COMPLIANCE ANALYST INTERN",
      "description": "Assist the compliance team in organizing corporate records, statutory registers and filing calendars. Learn to assemble documentation for MCA submissions, flag missing approvals and prepare return and incorporation workings for qualified reviewers rather than filing independently.",
      "responsibilities": "Collect documents, maintain registers, learn the MCA portal\nDraft annual returns, director and charge forms for review\nRun a compliance calendar for a set of companies; prepare incorporation files end to end",
      "suggestedSkills": [
        "Corporate records",
        "MCA portal familiarity",
        "Excel",
        "Document review"
      ]
    },
    {
      "id": "t002",
      "sector": "Finance & accounting",
      "title": "COST ANALYST INTERN",
      "description": "Help turn raw expenditure information into useful product and project cost records. Classify direct and indirect costs, trace variances against budgets and develop evidence-based cost-control suggestions for review by the finance team.",
      "responsibilities": "Classify costs, build basic cost sheets\nProduct and project costing, variance analysis\nBuild a cost-control model and present savings to the client",
      "suggestedSkills": [
        "Cost accounting",
        "Spreadsheet models",
        "Variance analysis",
        "Attention to detail"
      ]
    },
    {
      "id": "t003",
      "sector": "Finance & accounting",
      "title": "FINANCIAL ANALYST INTERN",
      "description": "Support financial analysis by organizing statements, checking model inputs and interpreting ratios. Develop forecast scenarios and draft project-finance workings so experienced analysts can assess funding requirements, assumptions and lender questions.",
      "responsibilities": "Data entry in models, ratio analysis\nBuild projections, DPR and CMA data for bank loans\nOwn a full funding model with scenarios and lender queries",
      "suggestedSkills": [
        "Financial statements",
        "Excel modelling",
        "Ratio analysis",
        "Scenario analysis"
      ]
    },
    {
      "id": "t004",
      "sector": "Finance & accounting",
      "title": "GST ANALYST INTERN",
      "description": "Support indirect-tax documentation by checking invoices, GSTIN records and tax-rate workings. Learn reconciliation of sales, purchase and input-credit records and prepare return workings or exception lists for review by an authorized tax professional.",
      "responsibilities": "Sort invoices, check GSTINs and tax rates\nPrepare GSTR-1 and GSTR-3B workings; reconcile input credit\nHandle a client group's returns file; draft notice replies for review",
      "suggestedSkills": [
        "Invoice review",
        "GST concepts",
        "Reconciliation",
        "Spreadsheet accuracy"
      ]
    },
    {
      "id": "t005",
      "sector": "Finance & accounting",
      "title": "INCOME TAX ANALYST INTERN",
      "description": "Assist with income-tax data collection and computation worksheets using authorized or sample records. Learn to reconcile Form 16, AIS and 26AS entries and draft return or TDS workings that a qualified tax professional can review.",
      "responsibilities": "Collect Form 16, AIS and 26AS data; build computation sheets\nPrepare individual and firm ITR drafts and TDS returns\nPrepare company tax workings; draft notice replies for review",
      "suggestedSkills": [
        "Income-tax basics",
        "Excel",
        "Reconciliation",
        "Confidential document handling"
      ]
    },
    {
      "id": "t006",
      "sector": "Finance & accounting",
      "title": "ACCOUNTS EXECUTIVE INTERN",
      "description": "Build foundational accounting skills through voucher classification, ledger checks and bank reconciliations. Support ageing reports, month-end schedules and trial-balance preparation while learning how reliable records flow into financial reporting.",
      "responsibilities": "Voucher entry, bank reconciliation in Tally\nMonth-end closing, debtor and creditor ageing\nFinalise trial balance and draft financial statements for review",
      "suggestedSkills": [
        "Bookkeeping",
        "Tally basics",
        "Bank reconciliation",
        "Account classification"
      ]
    },
    {
      "id": "t007",
      "sector": "Finance & accounting",
      "title": "INTERNAL AUDIT ANALYST INTERN",
      "description": "Assist internal audit reviewers in gathering evidence and testing sample transactions against documented controls. Learn to map business processes, record exceptions objectively and draft findings that distinguish observed evidence from recommendations.",
      "responsibilities": "Vouching, checklist testing\nTest controls, document process gaps\nLead one audit area and draft findings for review",
      "suggestedSkills": [
        "Audit documentation",
        "Sampling",
        "Process mapping",
        "Control testing"
      ]
    },
    {
      "id": "t008",
      "sector": "Finance & accounting",
      "title": "MIS & BI ANALYST INTERN",
      "description": "Transform operational records into reliable management reports. Learn to clean datasets, define consistent indicators, visualize trends and build repeatable reporting workflows that enable reviewers to investigate exceptions rather than relying on manual compilation.",
      "responsibilities": "Clean data, Excel reports\nBuild Power BI or web dashboards\nAutomate a monthly reporting pack end to end",
      "suggestedSkills": [
        "Excel",
        "Data cleaning",
        "Power BI fundamentals",
        "KPI design"
      ]
    },
    {
      "id": "t009",
      "sector": "Finance & accounting",
      "title": "STARTUP CONSULTANT INTERN",
      "description": "Explore the practical steps involved in setting up and developing an early-stage business. Assist with market research, entity comparisons, scheme documentation and funding-readiness materials; organize evidence for a senior consultant's review.",
      "responsibilities": "Research schemes, entity types and markets\nDraft Startup India, MSME and funding documents\nManage a founder's file from incorporation to first funding pitch",
      "suggestedSkills": [
        "Market research",
        "Business documentation",
        "Spreadsheet analysis",
        "Presentation writing"
      ]
    },
    {
      "id": "t010",
      "sector": "Finance & accounting",
      "title": "FINANCE AUTOMATION ENGINEER INTERN",
      "description": "Support finance automation by mapping repetitive data-entry and reconciliation steps. Prototype supervised workflows for invoice extraction, exception checks and reminders, then document accuracy, fallback procedures and human approval requirements.",
      "responsibilities": "Map manual steps, test AI invoice reading\nBuild workflows for reconciliation, reminders and data entry\nDeliver an end-to-end automation with error checks and human review",
      "suggestedSkills": [
        "Process design",
        "API basics",
        "Spreadsheet automation",
        "Test cases"
      ]
    },
    {
      "id": "t011",
      "sector": "Technology & software",
      "title": "AI AUTOMATION ENGINEER INTERN",
      "description": "Develop practical agent-based automation prototypes using approved APIs, documents and tool calls. Work on prompt behavior, structured outputs and error handling before assembling supervised workflows with logs and clear approval checkpoints.",
      "responsibilities": "Prompt design, simple API calls\nBuild agents that use tools, documents and databases\nShip a monitored multi-step agent with human approval points",
      "suggestedSkills": [
        "Python or JavaScript",
        "API fundamentals",
        "Prompt design",
        "Testing"
      ]
    },
    {
      "id": "t012",
      "sector": "Technology & software",
      "title": "WORKFLOW AUTOMATION DEVELOPER INTERN",
      "description": "Learn to convert repetitive business procedures into reliable integrations. Map inputs, triggers and outputs, build low-code or scripted connections between approved systems and verify retries, duplicate handling and alerting before handover.",
      "responsibilities": "Document processes; build simple n8n, Zapier or Make flows\nConnect CRM, email, WhatsApp and accounts systems\nDeliver a complete client workflow with logs and failure alerts",
      "suggestedSkills": [
        "Process mapping",
        "n8n or equivalent",
        "REST APIs",
        "Error handling"
      ]
    },
    {
      "id": "t013",
      "sector": "Technology & software",
      "title": "FULL STACK AI DEVELOPER INTERN",
      "description": "Support software feature development across frontend interfaces, backend services and data storage. Practice Git reviews, accessibility, API integration and automated testing while learning to use AI coding assistance responsibly and validate its output.",
      "responsibilities": "HTML, JavaScript, Git; small bug fixes\nBuild features, APIs and databases with AI coding tools\nShip and support a live module with tests and code review",
      "suggestedSkills": [
        "HTML/CSS",
        "JavaScript",
        "Git",
        "API and SQL basics"
      ]
    },
    {
      "id": "t014",
      "sector": "Technology & software",
      "title": "LLM ENGINEER INTERN",
      "description": "Investigate language-model behavior through structured datasets, benchmark prompts and controlled experiments. Learn evaluation design, compare fine-tuning or retrieval approaches, and document quality, latency, cost and safety trade-offs without assuming any model is correct.",
      "responsibilities": "Label data, write test prompts\nFine-tune open models; build evaluation sets\nCompare models on cost, quality and safety; recommend one for release",
      "suggestedSkills": [
        "Python",
        "Data preparation",
        "LLM evaluation",
        "Experiment tracking"
      ]
    },
    {
      "id": "t015",
      "sector": "Technology & software",
      "title": "DATA SCIENTIST INTERN",
      "description": "Support a data science project from a clear research question to reproducible analysis. Clean and visualize data, assess statistical assumptions, train suitable baseline models and explain limitations to reviewers using evidence and reproducible notebooks.",
      "responsibilities": "Clean datasets, exploratory analysis\nStatistical tests, predictive models\nLead a research question from data collection to final report",
      "suggestedSkills": [
        "Python",
        "Statistics",
        "Data visualization",
        "Model validation"
      ]
    },
    {
      "id": "t016",
      "sector": "Technology & software",
      "title": "QA AUTOMATION ENGINEER INTERN",
      "description": "Help improve release reliability by translating requirements into test scenarios. Build automated browser and API checks, reproduce failures, track defects and learn how regression tests and pipeline gates protect important application workflows.",
      "responsibilities": "Write test cases, report bugs\nAutomate web and API tests\nOwn a release's test plan and automated pipeline",
      "suggestedSkills": [
        "Test design",
        "Playwright or equivalent",
        "API testing",
        "Git"
      ]
    },
    {
      "id": "t017",
      "sector": "Technology & software",
      "title": "CLOUD & DEVOPS ENGINEER INTERN",
      "description": "Learn how software is built, deployed and operated using controlled environments. Assist with container images, CI/CD workflows, service health checks, rollback and backup procedures while documenting resource usage and security configurations.",
      "responsibilities": "Linux, networking, cloud basics\nBuild CI/CD pipelines and containers\nRun a deployment with monitoring, backup and cost control",
      "suggestedSkills": [
        "Linux",
        "Git",
        "Docker",
        "Networking basics"
      ]
    },
    {
      "id": "t018",
      "sector": "Technology & software",
      "title": "CYBERSECURITY ANALYST INTERN",
      "description": "Support defensive security reviews within explicitly authorized systems. Learn access-control checks, safe vulnerability reporting and evidence collection, then help prepare remediation priorities and incident-response documentation without accessing systems outside the approved scope.",
      "responsibilities": "Security basics, access reviews\nVulnerability scans on own, authorised systems\nPrepare a security review and incident response plan",
      "suggestedSkills": [
        "Networking",
        "Access controls",
        "Defensive security",
        "Report writing"
      ]
    },
    {
      "id": "t019",
      "sector": "Technology & software",
      "title": "AI BUSINESS ANALYST INTERN",
      "description": "Help translate business problems into requirements for AI-enabled software. Conduct structured discovery, map current workflows, draft user stories and acceptance criteria, then evaluate whether a prototype solves the problem through meaningful usage and outcome measures.",
      "responsibilities": "Record requirements, map processes\nWrite user stories; test AI use cases with users\nOwn a feature from problem to launch metrics",
      "suggestedSkills": [
        "Requirements analysis",
        "Process mapping",
        "User stories",
        "Analytics"
      ]
    },
    {
      "id": "t020",
      "sector": "Technology & software",
      "title": "ERP IMPLEMENTATION CONSULTANT INTERN",
      "description": "Support an ERP implementation by learning business modules, validating master data and preparing configuration checklists. Assist with migration reconciliation, user acceptance testing and training notes, with deployment decisions made by experienced implementation staff.",
      "responsibilities": "Learn modules, load master data\nConfigure, migrate data, train users\nRun a small client go-live under supervision",
      "suggestedSkills": [
        "ERP fundamentals",
        "Master data",
        "Process mapping",
        "UAT"
      ]
    },
    {
      "id": "t021",
      "sector": "Technology & software",
      "title": "MIS & BI ANALYST INTERN",
      "description": "Help business stakeholders convert fragmented spreadsheets into meaningful reports. Define metrics with users, create dashboards with consistent filters and maintain data-quality checks so recurring review packs remain understandable and reliable.",
      "responsibilities": "Clean data, Excel reports\nBuild Power BI or web dashboards\nAutomate a monthly reporting pack end to end",
      "suggestedSkills": [
        "Excel",
        "Power BI or similar",
        "Data quality",
        "Communication"
      ]
    },
    {
      "id": "t022",
      "sector": "Technology & software",
      "title": "PROJECT COORDINATOR INTERN",
      "description": "Support delivery planning by maintaining task boards, meeting decisions and dependency registers. Learn to flag schedule risks early, coordinate action owners and prepare concise progress updates so project leads can make informed delivery decisions.",
      "responsibilities": "Track tasks, record meetings\nManage sprint boards, risks and client updates\nCoordinate a full delivery cycle",
      "suggestedSkills": [
        "Task planning",
        "Meeting notes",
        "Risk tracking",
        "Communication"
      ]
    },
    {
      "id": "t023",
      "sector": "Human resources",
      "title": "IT RECRUITER INTERN",
      "description": "Assist recruitment operations with approved sourcing channels, candidate communications and interview coordination. Learn to draft role-related screening criteria, keep candidate information confidential and maintain fair, human-led evaluation records throughout a hiring campaign.",
      "responsibilities": "Source profiles, schedule interviews\nScreen candidates; build recruitment workflows\nRun a hiring drive end to end with human decisions at each stage",
      "suggestedSkills": [
        "Recruitment basics",
        "Communication",
        "ATS familiarity",
        "Privacy"
      ]
    },
    {
      "id": "t024",
      "sector": "Real estate & construction",
      "title": "REAL ESTATE SALES EXECUTIVE INTERN",
      "description": "Learn the property enquiry lifecycle from initial conversation to site visit and documentation. Assist with explaining approved project information, maintaining follow-up records and preparing visit schedules while escalating pricing, legal or booking commitments to authorized staff.",
      "responsibilities": "Product knowledge, enquiry handling\nSite visits, client documentation\nRun a launch event or channel partner programme",
      "suggestedSkills": [
        "Customer communication",
        "CRM",
        "Property basics",
        "Follow-ups"
      ]
    },
    {
      "id": "t025",
      "sector": "Marketing & communications",
      "title": "DIGITAL MARKETING EXECUTIVE INTERN",
      "description": "Support township marketing through campaign research, content planning and lead-oriented creative work. Learn to track ad performance, search visibility and enquiry quality, test approved campaign variants and report spending and results without promising conversions.",
      "responsibilities": "Content calendars, design tools, keywords\nRun ads, SEO and lead campaigns with AI tools\nOwn a campaign's budget, funnel and results",
      "suggestedSkills": [
        "Content planning",
        "SEO fundamentals",
        "Campaign analytics",
        "Design tools"
      ]
    },
    {
      "id": "t026",
      "sector": "Real estate & construction",
      "title": "CRM AUTOMATION EXECUTIVE INTERN",
      "description": "Help improve prospect follow-up by standardizing lead records and mapping enquiry-to-booking stages. Prototype consent-aware CRM reminders, routing and visit scheduling; build dashboards that identify missed handoffs for the sales team's review.",
      "responsibilities": "Clean lead data, use CRM\nAutomate follow-ups, site visits and lead scoring\nOwn the enquiry-to-booking pipeline and dashboard",
      "suggestedSkills": [
        "CRM",
        "Workflow automation",
        "Data quality",
        "Lead reporting"
      ]
    },
    {
      "id": "t027",
      "sector": "Real estate & construction",
      "title": "LAND DOCUMENTATION EXECUTIVE INTERN",
      "description": "Assist in organizing land and project records for professional due diligence. Learn to index title-chain materials, encumbrance and revenue documents, identify missing evidence and create ownership-flow diagrams for an advocate's review without issuing legal opinions.",
      "responsibilities": "Collect EC, link documents and revenue records\nPrepare title flow charts for an advocate's review\nMaintain a complete project document file and gap list",
      "suggestedSkills": [
        "Document management",
        "Property records",
        "Excel",
        "Due diligence basics"
      ]
    },
    {
      "id": "t028",
      "sector": "Engineering & infrastructure",
      "title": "SITE ENGINEER INTERN",
      "description": "Support supervised construction monitoring by interpreting drawings, assisting measurements and maintaining site diaries. Learn to document progress, quality observations and safety concerns, and coordinate work-package information without taking independent engineering sign-off responsibility.",
      "responsibilities": "Read drawings, site measurement, safety induction\nDaily progress reports, quality checks\nCoordinate a work package under the site engineer",
      "suggestedSkills": [
        "Drawing interpretation",
        "Measurement",
        "Site documentation",
        "Safety awareness"
      ]
    },
    {
      "id": "t029",
      "sector": "Engineering & infrastructure",
      "title": "GIS & DRONE SURVEY ANALYST INTERN",
      "description": "Learn geospatial workflows for plotting site boundaries and processing authorized survey measurements. Assist with coordinate checks and map preparation, and learn how licensed operators collect imagery and assess quality before digital site models are reviewed.",
      "responsibilities": "QGIS basics, plot mapping\nProcess survey data; prepare layout maps\nDeliver a digital site model with a licensed drone operator",
      "suggestedSkills": [
        "QGIS",
        "Coordinate systems",
        "Survey data",
        "Map preparation"
      ]
    },
    {
      "id": "t030",
      "sector": "Real estate & construction",
      "title": "PROJECT FINANCE ANALYST INTERN",
      "description": "Support project financial planning by organizing development cost, sales and funding assumptions. Build cash-flow scenarios, document sensitivity to schedule and sales changes and prepare evidence for senior analysts reviewing financing options.",
      "responsibilities": "Collect cost and sales data\nPrepare projections and loan documents\nOwn a project cash flow model and lender query list",
      "suggestedSkills": [
        "Excel modelling",
        "Project cash flow",
        "Cost tracking",
        "Scenario analysis"
      ]
    },
    {
      "id": "t031",
      "sector": "Banking & fintech",
      "title": "AI MODEL ENGINEER INTERN",
      "description": "Explore model-development practices using approved financial or sample datasets. Prepare training inputs, compare controlled experiments and evaluate model performance and limitations, with deployment decisions subject to review and documented model-risk checks.",
      "responsibilities": "Python, PyTorch basics; prepare training data\nTrain and fine-tune models; run controlled experiments\nOwn a model from data to evaluation report and deployment",
      "suggestedSkills": [
        "Python",
        "PyTorch basics",
        "Statistics",
        "Model evaluation"
      ]
    },
    {
      "id": "t032",
      "sector": "Banking & fintech",
      "title": "LLM ENGINEER INTERN",
      "description": "Support language-model evaluation for financial-information workflows, focusing on factual consistency and traceability to approved sources. Learn dataset design, retrieval quality and cost/latency measurement while documenting failure cases and human-review boundaries.",
      "responsibilities": "Label data, write test prompts\nFine-tune open models; build evaluation sets\nCompare models on cost, quality and safety; recommend one for release",
      "suggestedSkills": [
        "Python",
        "LLM evaluation",
        "Retrieval basics",
        "Data annotation"
      ]
    },
    {
      "id": "t033",
      "sector": "Banking & fintech",
      "title": "AI AUTOMATION ENGINEER INTERN",
      "description": "Prototype AI-assisted financial operations and information workflows using approved data sources. Map task boundaries, design structured outputs and test exception handling with human approval for consequential actions, while avoiding unsupported financial recommendations.",
      "responsibilities": "Prompt design, simple API calls\nBuild agents that use tools, documents and databases\nShip a monitored multi-step agent with human approval points",
      "suggestedSkills": [
        "Prompt design",
        "API integration",
        "Workflow modelling",
        "Audit logging"
      ]
    },
    {
      "id": "t034",
      "sector": "Banking & fintech",
      "title": "DATA SCIENTIST INTERN",
      "description": "Investigate questions using structured financial or operational datasets. Practice cleaning, exploratory analysis, baseline modelling and leakage-aware validation; explain assumptions, uncertainty and model limitations through reproducible analysis.",
      "responsibilities": "Clean datasets, exploratory analysis\nStatistical tests, predictive models\nLead a research question from data collection to final report",
      "suggestedSkills": [
        "Python",
        "Statistics",
        "Data visualization",
        "Validation"
      ]
    },
    {
      "id": "t035",
      "sector": "Banking & fintech",
      "title": "DATA ENGINEER INTERN",
      "description": "Assist in constructing reliable data ingestion and transformation workflows from approved financial sources. Learn schema validation, scheduling, deduplication, source provenance and failure monitoring while respecting source licensing and data-access boundaries.",
      "responsibilities": "Python, SQL; extract from permitted sources\nBuild scheduled scrapers, cleaning and storage pipelines\nRun a monitored high-volume pipeline with source and consent records",
      "suggestedSkills": [
        "Python",
        "SQL",
        "ETL",
        "Data validation"
      ]
    },
    {
      "id": "t036",
      "sector": "Banking & fintech",
      "title": "MLOPS ENGINEER INTERN",
      "description": "Support the operational side of machine-learning systems by packaging models and documenting deployment environments. Learn versioning, health monitoring, controlled rollback and compute-cost analysis in supervised infrastructure rather than making unsupervised production releases.",
      "responsibilities": "Git, Docker, Linux basics\nPackage models, set up deployment pipelines\nRun live models with monitoring, rollback and GPU cost control",
      "suggestedSkills": [
        "Docker",
        "Git",
        "Linux",
        "Model monitoring"
      ]
    },
    {
      "id": "t037",
      "sector": "Banking & fintech",
      "title": "CREDIT RISK ANALYST INTERN",
      "description": "Learn how credit-risk models organize applicant and portfolio evidence in a controlled learning environment. Support ratio analysis, scorecard validation and exception testing, documenting performance, bias and limitations; lending decisions remain with authorized professionals.",
      "responsibilities": "Study loan data and risk ratios\nBuild scorecards and fraud rules\nValidate a risk model and present its limits and bias checks",
      "suggestedSkills": [
        "Statistics",
        "Credit-risk concepts",
        "Excel or Python",
        "Model validation"
      ]
    },
    {
      "id": "t038",
      "sector": "Banking & fintech",
      "title": "KYC & AML ANALYST INTERN",
      "description": "Assist with identity-verification and screening process documentation using authorized or synthetic records. Learn exception escalation, record retention and audit-trail requirements while avoiding independent determinations or disclosure of sensitive customer information.",
      "responsibilities": "KYC document checks, screening basics\nException handling, regulatory tracking\nDesign an automated KYC process with audit trail",
      "suggestedSkills": [
        "KYC/AML fundamentals",
        "Documentation",
        "Data privacy",
        "Exception review"
      ]
    },
    {
      "id": "t039",
      "sector": "Banking & fintech",
      "title": "FULL STACK AI DEVELOPER INTERN",
      "description": "Contribute to financial software interfaces and supporting API features. Learn to handle authenticated requests, validate and present data correctly, test user workflows and document code changes so financial information is presented with appropriate context and permissions.",
      "responsibilities": "HTML, JavaScript, Git; small bug fixes\nBuild features, APIs and databases with AI coding tools\nShip and support a live module with tests and code review",
      "suggestedSkills": [
        "JavaScript",
        "API development",
        "Database basics",
        "Testing"
      ]
    },
    {
      "id": "t040",
      "sector": "Banking & fintech",
      "title": "AI GOVERNANCE ANALYST INTERN",
      "description": "Help maintain documentation for AI systems, datasets and permitted uses. Learn to design checks for privacy, errors and bias, record incidents and prepare model-release evidence so experienced reviewers can evaluate whether safeguards are adequate.",
      "responsibilities": "Record models, datasets and permissions\nTest for bias, privacy and wrong answers\nPrepare a full model risk file and release checklist",
      "suggestedSkills": [
        "Model documentation",
        "Risk assessment",
        "Privacy",
        "Evaluation design"
      ]
    },
    {
      "id": "t041",
      "sector": "Travel & hospitality",
      "title": "TRAVEL AI DEVELOPER INTERN",
      "description": "Explore AI-supported itinerary planning by structuring destination, preference and schedule data. Build supervised prototypes for itinerary suggestions, test feasibility and factual consistency, and design handoffs to travel staff for availability or booking confirmation.",
      "responsibilities": "Build destination data, test itineraries\nDevelop an AI itinerary builder and chat assistant\nLaunch an assistant connected to live inventory, with staff checks",
      "suggestedSkills": [
        "Python or JavaScript",
        "Prompt design",
        "Travel data",
        "API testing"
      ]
    },
    {
      "id": "t042",
      "sector": "Travel & hospitality",
      "title": "TRAVEL API DEVELOPER INTERN",
      "description": "Assist travel integration development using approved documentation and booking sandboxes. Learn request and response mapping, search availability, error handling and the logic of cancellation and refund flows without making real payments or bookings in the test environment.",
      "responsibilities": "Learn GDS, hotel and flight API basics\nIntegrate search, booking and payment sandboxes\nDeliver a booking flow with cancellation and refund handling",
      "suggestedSkills": [
        "REST APIs",
        "JSON",
        "Web development",
        "Integration testing"
      ]
    },
    {
      "id": "t043",
      "sector": "Travel & hospitality",
      "title": "TRAVEL PRICING ANALYST INTERN",
      "description": "Investigate travel-package pricing using historical fare, seasonal and cost information. Build worksheets to compare demand assumptions, vendor costs and different margin scenarios, then communicate limitations to the travel pricing team before offers are approved.",
      "responsibilities": "Collect fare and season data\nDemand forecasts, competitor price tracking\nBuild and test a package pricing model",
      "suggestedSkills": [
        "Excel",
        "Pricing basics",
        "Forecasting",
        "Data analysis"
      ]
    },
    {
      "id": "t044",
      "sector": "Travel & hospitality",
      "title": "DATA ENGINEER INTERN",
      "description": "Support destination, inventory or travel-operations data workflows from authorized sources. Learn to standardize inconsistent dates, currencies and location fields, validate records, schedule updates and monitor failures so downstream reports use reliable information.",
      "responsibilities": "Python, SQL; extract from permitted sources\nBuild scheduled scrapers, cleaning and storage pipelines\nRun a monitored high-volume pipeline with source and consent records",
      "suggestedSkills": [
        "Python",
        "SQL",
        "ETL",
        "Data quality"
      ]
    },
    {
      "id": "t045",
      "sector": "Travel & hospitality",
      "title": "WORKFLOW AUTOMATION DEVELOPER INTERN",
      "description": "Help travel staff reduce repetitive booking and confirmation tasks through supervised automation. Map customer and vendor handoffs, test reminders and duplicate prevention, and ensure exception paths route to staff before consequential actions occur.",
      "responsibilities": "Document processes; build simple n8n, Zapier or Make flows\nConnect CRM, email, WhatsApp and accounts systems\nDeliver a complete client workflow with logs and failure alerts",
      "suggestedSkills": [
        "Automation tools",
        "API integration",
        "Process mapping",
        "Error handling"
      ]
    },
    {
      "id": "t046",
      "sector": "Travel & hospitality",
      "title": "TRAVEL OPERATIONS EXECUTIVE INTERN",
      "description": "Support the daily coordination of tour operations by organizing bookings, vouchers and traveler document checklists. Learn vendor follow-up, confirmation tracking and itinerary change documentation, escalating unresolved exceptions to experienced operations staff.",
      "responsibilities": "Bookings, vouchers, document checklists\nVendor coordination; automate confirmations and reminders\nRun a group tour's operations file end to end",
      "suggestedSkills": [
        "Operations tracking",
        "Spreadsheet skills",
        "Vendor communication",
        "Documentation"
      ]
    },
    {
      "id": "t047",
      "sector": "Travel & hospitality",
      "title": "TRAVEL CONSULTANT INTERN",
      "description": "Assist travel planning by comparing destinations, assembling draft itineraries and calculating package costs. Learn customer discovery, quotation preparation and follow-up while checking assumptions such as availability, timing and inclusions with authorized travel staff.",
      "responsibilities": "Research destinations, prepare quotes\nDesign packages, handle enquiries through CRM\nOwn a tour product from costing to sale",
      "suggestedSkills": [
        "Destination research",
        "Costing",
        "Communication",
        "CRM"
      ]
    },
    {
      "id": "t048",
      "sector": "Travel & hospitality",
      "title": "VISA DOCUMENTATION EXECUTIVE INTERN",
      "description": "Help organize visa application evidence and country-specific checklists using current official requirements supplied by reviewers. Track missing documents, flag discrepancies and protect applicant information; final advice, eligibility and submissions remain with authorized staff.",
      "responsibilities": "Learn checklists by country\nPrepare application files for review\nManage a group's document tracker and exceptions",
      "suggestedSkills": [
        "Document review",
        "Checklist management",
        "Confidentiality",
        "Communication"
      ]
    },
    {
      "id": "t049",
      "sector": "Technology & software",
      "title": "AI MODEL ENGINEER INTERN",
      "description": "Learn the model lifecycle for software use cases from dataset preparation to controlled training experiments. Compare evaluation metrics, record configurations and investigate errors, with any release requiring documented review and reproducible results.",
      "responsibilities": "Python, PyTorch basics; prepare training data\nTrain and fine-tune models; run controlled experiments\nOwn a model from data to evaluation report and deployment",
      "suggestedSkills": [
        "Python",
        "PyTorch basics",
        "Experiment tracking",
        "Evaluation"
      ]
    },
    {
      "id": "t050",
      "sector": "Technology & software",
      "title": "PYTHON DEVELOPER INTERN",
      "description": "Assist Python service development through small scripts, SQL queries and API tasks. Practice structured error handling, unit tests, readable modules and code review, then learn monitoring and documentation for maintained backend services.",
      "responsibilities": "Python scripts, Git, SQL\nBuild APIs, background jobs and integrations\nOwn a production service with tests and monitoring",
      "suggestedSkills": [
        "Python",
        "Git",
        "SQL",
        "REST API basics"
      ]
    },
    {
      "id": "t051",
      "sector": "Technology & software",
      "title": "DATA ENGINEER INTERN",
      "description": "Support reliable data platforms by developing supervised extraction, transformation and storage workflows. Learn to define schemas, manage incremental updates, validate outputs and monitor scheduled failures so applications can rely on consistent data.",
      "responsibilities": "Python, SQL; extract from permitted sources\nBuild scheduled scrapers, cleaning and storage pipelines\nRun a monitored high-volume pipeline with source and consent records",
      "suggestedSkills": [
        "Python",
        "SQL",
        "ETL",
        "Data monitoring"
      ]
    },
    {
      "id": "t052",
      "sector": "Technology & software",
      "title": "MLOPS ENGINEER INTERN",
      "description": "Help operationalize trained models in controlled software environments. Learn container packaging, version tracking, deployment checks and monitoring, then document rollback and resource usage for engineering review.",
      "responsibilities": "Git, Docker, Linux basics\nPackage models, set up deployment pipelines\nRun live models with monitoring, rollback and GPU cost control",
      "suggestedSkills": [
        "Git",
        "Docker",
        "Linux",
        "ML deployment basics"
      ]
    },
    {
      "id": "t053",
      "sector": "Technology & software",
      "title": "CONVERSATIONAL AI DEVELOPER INTERN",
      "description": "Develop supervised chat and voice assistant prototypes by writing dialogue paths, testing responses and organizing approved knowledge sources. Learn multilingual evaluation, fallback flows and human escalation to make conversational interfaces useful without overstating their reliability.",
      "responsibilities": "Write dialogue flows, test replies\nBuild chat and voice bots on company documents\nLaunch a multilingual assistant with handover to staff",
      "suggestedSkills": [
        "Dialogue design",
        "LLM basics",
        "API integration",
        "Testing"
      ]
    },
    {
      "id": "t054",
      "sector": "Technology & software",
      "title": "MOBILE APP DEVELOPER INTERN",
      "description": "Contribute to mobile application features using established frameworks and supervised development environments. Learn accessible screens, API integration, permissions, offline states and error reporting, and verify changes before preparing a reviewed release build.",
      "responsibilities": "Build simple screens in Flutter or React Native\nAPI integration, notifications, offline use\nRelease an app version with AI features and crash monitoring",
      "suggestedSkills": [
        "Flutter or React Native",
        "REST APIs",
        "Git",
        "Mobile testing"
      ]
    },
    {
      "id": "t055",
      "sector": "Design & creative",
      "title": "UI / UX DESIGNER INTERN",
      "description": "Assist product design by researching user needs and sketching clear task flows. Learn to build interactive prototypes, apply accessibility and consistent design-system patterns, and test usability with feedback before handing specifications to developers.",
      "responsibilities": "Wireframes, Figma basics\nUser research, prototypes, design systems\nOwn a product flow from research to tested design",
      "suggestedSkills": [
        "Figma",
        "User research",
        "Prototyping",
        "Accessibility"
      ]
    },
    {
      "id": "t056",
      "sector": "Technology & software",
      "title": "CUSTOMER SUCCESS EXECUTIVE INTERN",
      "description": "Support customer onboarding by documenting common questions, tracking service requests and creating clear help materials. Learn to analyze usage friction, coordinate issue resolution and design customer follow-ups that preserve consent and human accountability.",
      "responsibilities": "Handle tickets, write help articles\nTrack usage; build support workflows\nOwn onboarding for a customer group",
      "suggestedSkills": [
        "Customer communication",
        "Ticketing",
        "Documentation",
        "Usage metrics"
      ]
    },
    {
      "id": "t057",
      "sector": "Engineering & infrastructure",
      "title": "BIM & CAD DESIGNER INTERN",
      "description": "Build drafting and modelling fundamentals through supervised building-design exercises. Learn drawing conventions, Revit or CAD model organization, coordination checks and visual presentation, with technical design approvals made by qualified professionals.",
      "responsibilities": "AutoCAD drafting, drawing standards\nRevit models, AI-assisted renders\nCoordinate a full model and walkthrough",
      "suggestedSkills": [
        "AutoCAD",
        "Revit",
        "Drawing standards",
        "Model coordination"
      ]
    },
    {
      "id": "t058",
      "sector": "Real estate & construction",
      "title": "REAL ESTATE INVESTMENT ANALYST INTERN",
      "description": "Explore property feasibility analysis by organizing market, rent, location and cost inputs. Learn to compare assumptions and model scenarios, document uncertainties and prepare an evidence-based research report for qualified review rather than issuing investment recommendations.",
      "responsibilities": "Collect prices, rents and location data\nDemand studies, price models, feasibility sheets\nPrepare a full project feasibility report",
      "suggestedSkills": [
        "Excel",
        "Market research",
        "Feasibility analysis",
        "Scenario modelling"
      ]
    },
    {
      "id": "t059",
      "sector": "Business & consulting",
      "title": "ROC COMPLIANCE ANALYST INTERN",
      "description": "Support corporate compliance advisory work by indexing statutory records, identifying document gaps and maintaining filing timelines. Learn to draft structured MCA-related workings and compliance summaries for review and approval by authorized professionals.",
      "responsibilities": "Collect documents, maintain registers, learn the MCA portal\nDraft annual returns, director and charge forms for review\nRun a compliance calendar for a set of companies; prepare incorporation files end to end",
      "suggestedSkills": [
        "Corporate compliance",
        "Document indexing",
        "Excel",
        "MCA basics"
      ]
    },
    {
      "id": "t060",
      "sector": "Business & consulting",
      "title": "GST ANALYST INTERN",
      "description": "Assist with GST reconciliation by comparing transaction evidence and return workings. Learn to identify missing invoices, tax-rate inconsistencies and input-credit differences, then prepare clearly documented reviewer workpapers rather than independently filing returns.",
      "responsibilities": "Sort invoices, check GSTINs and tax rates\nPrepare GSTR-1 and GSTR-3B workings; reconcile input credit\nHandle a client group's returns file; draft notice replies for review",
      "suggestedSkills": [
        "GST basics",
        "Invoice reconciliation",
        "Excel",
        "Exception reporting"
      ]
    },
    {
      "id": "t061",
      "sector": "Business & consulting",
      "title": "INCOME TAX ANALYST INTERN",
      "description": "Support direct-tax preparation by collating authorized income and deduction records, verifying computational inputs and organizing evidence for draft returns. Learn to flag mismatches and prepare reviewer queries while maintaining client confidentiality.",
      "responsibilities": "Collect Form 16, AIS and 26AS data; build computation sheets\nPrepare individual and firm ITR drafts and TDS returns\nPrepare company tax workings; draft notice replies for review",
      "suggestedSkills": [
        "Tax computation basics",
        "Excel",
        "Document review",
        "Data privacy"
      ]
    },
    {
      "id": "t062",
      "sector": "Business & consulting",
      "title": "COST ANALYST INTERN",
      "description": "Help advisory clients understand cost structures through supervised cost-sheet preparation and variance checks. Learn to identify allocation assumptions, compare project or product cost drivers and document potential improvement opportunities for professional review.",
      "responsibilities": "Classify costs, build basic cost sheets\nProduct and project costing, variance analysis\nBuild a cost-control model and present savings to the client",
      "suggestedSkills": [
        "Cost accounting",
        "Excel",
        "Variance analysis",
        "Cost allocation"
      ]
    },
    {
      "id": "t063",
      "sector": "Business & consulting",
      "title": "INTERNAL AUDIT ANALYST INTERN",
      "description": "Assist risk-based audit engagements by organizing evidence, mapping control objectives and testing sample transactions. Learn to document reproducible findings, distinguish control gaps from isolated exceptions and prepare workpapers for senior auditor review.",
      "responsibilities": "Vouching, checklist testing\nTest controls, document process gaps\nLead one audit area and draft findings for review",
      "suggestedSkills": [
        "Control testing",
        "Audit evidence",
        "Process mapping",
        "Reporting"
      ]
    },
    {
      "id": "t064",
      "sector": "Business & consulting",
      "title": "VIRTUAL CFO ANALYST INTERN",
      "description": "Support virtual CFO services by organizing monthly financial data, cash-flow schedules and budget comparisons. Learn to prepare KPI packs, explain variance drivers and maintain a clear record of assumptions and follow-up actions for senior finance reviewers.",
      "responsibilities": "Track cash flow and budgets\nPrepare monthly review packs and KPIs\nRun a client's review cycle under a senior's supervision",
      "suggestedSkills": [
        "Financial reporting",
        "Budgeting",
        "Excel",
        "KPI analysis"
      ]
    },
    {
      "id": "t065",
      "sector": "Business & consulting",
      "title": "ACCOUNTS EXECUTIVE INTERN",
      "description": "Assist accounting engagements by recording sample or authorized transactions, reconciling bank and ledger balances and preparing period-end schedules. Learn how accurate documentation and reviewer sign-off support reliable trial balances and statements.",
      "responsibilities": "Voucher entry, bank reconciliation in Tally\nMonth-end closing, debtor and creditor ageing\nFinalise trial balance and draft financial statements for review",
      "suggestedSkills": [
        "Tally basics",
        "Bookkeeping",
        "Reconciliation",
        "Ledger review"
      ]
    },
    {
      "id": "t066",
      "sector": "Business & consulting",
      "title": "FINANCE AUTOMATION ENGINEER INTERN",
      "description": "Explore how audit and accounting tasks can be streamlined through supervised automation. Map reconciliation and invoice-processing steps, verify data extraction quality and design exception and reviewer checkpoints to maintain a reliable audit trail.",
      "responsibilities": "Map manual steps, test AI invoice reading\nBuild workflows for reconciliation, reminders and data entry\nDeliver an end-to-end automation with error checks and human review",
      "suggestedSkills": [
        "Process mapping",
        "Excel automation",
        "APIs",
        "Validation"
      ]
    },
    {
      "id": "t067",
      "sector": "Engineering & infrastructure",
      "title": "QUANTITY SURVEYOR INTERN",
      "description": "Learn construction measurement and costing by assisting quantity take-offs, rate comparisons and draft BOQs. Support checking contractor-bill workings against measured quantities and prepare cost-variance schedules for review by qualified quantity surveying staff.",
      "responsibilities": "Take-offs, rate collection\nBOQ, contractor bill checks\nBudget against actual cost report with savings proposals",
      "suggestedSkills": [
        "Quantity take-offs",
        "BOQ",
        "Excel",
        "Rate analysis"
      ]
    },
    {
      "id": "t068",
      "sector": "Real estate & construction",
      "title": "RERA COMPLIANCE EXECUTIVE INTERN",
      "description": "Assist property regulatory documentation by organizing project registration records, approval timelines and update evidence. Learn to maintain accurate compliance trackers and flag missing records for authorized reviewers without independently making regulatory determinations.",
      "responsibilities": "Learn project registration documents\nPrepare quarterly update data and approval trackers\nMaintain a full project compliance file for sign-off",
      "suggestedSkills": [
        "RERA awareness",
        "Document management",
        "Compliance tracking",
        "Excel"
      ]
    },
    {
      "id": "t069",
      "sector": "Real estate & construction",
      "title": "PROJECT COORDINATOR INTERN",
      "description": "Support construction project planning through task scheduling, meeting records, action registers and risk tracking. Learn to coordinate information across teams, compare reported progress against milestones and escalate schedule or dependency issues to project leads.",
      "responsibilities": "Track tasks, record meetings\nManage sprint boards, risks and client updates\nCoordinate a full delivery cycle",
      "suggestedSkills": [
        "Planning",
        "Task tracking",
        "Risk registers",
        "Communication"
      ]
    },
    {
      "id": "t070",
      "sector": "Technology & software",
      "title": "Frontend Developer Intern",
      "description": "Develop responsive interfaces from design specifications, implement accessible components, and troubleshoot UI behaviour.",
      "responsibilities": "Build reusable components; validate responsive behaviour; document fixes.",
      "suggestedSkills": [
        "HTML",
        "CSS",
        "JavaScript",
        "accessibility"
      ]
    },
    {
      "id": "t071",
      "sector": "Technology & software",
      "title": "Backend Developer Intern",
      "description": "Implement server-side endpoints, data models, and integration tests under engineering supervision.",
      "responsibilities": "Write API handlers; validate input; test data access and error responses.",
      "suggestedSkills": [
        "Python or Node.js",
        "SQL",
        "REST APIs",
        "testing"
      ]
    },
    {
      "id": "t072",
      "sector": "Technology & software",
      "title": "Software Engineering Intern",
      "description": "Assist with developing and maintaining software modules, reviewing requirements and delivering tested changes.",
      "responsibilities": "Implement scoped features; fix bugs; participate in code review.",
      "suggestedSkills": [
        "Programming",
        "Git",
        "debugging",
        "testing"
      ]
    },
    {
      "id": "t073",
      "sector": "Engineering & infrastructure",
      "title": "Mechanical Engineering Intern",
      "description": "Assist with design drawings, component selection and supervised engineering calculations for mechanical systems.",
      "responsibilities": "Review drawings; compare components; record test results.",
      "suggestedSkills": [
        "CAD",
        "mechanics",
        "technical documentation"
      ]
    },
    {
      "id": "t074",
      "sector": "Engineering & infrastructure",
      "title": "Electrical Engineering Intern",
      "description": "Support review of electrical schematics and supervised testing of low-risk equipment and systems.",
      "responsibilities": "Prepare schematic records; track measurements; document findings.",
      "suggestedSkills": [
        "Circuit fundamentals",
        "electrical drawings",
        "measurement"
      ]
    },
    {
      "id": "t075",
      "sector": "Engineering & infrastructure",
      "title": "Electronics & Embedded Systems Intern",
      "description": "Help prototype and test embedded systems using development boards and supervised laboratory procedures.",
      "responsibilities": "Implement firmware modules; test interfaces; document results.",
      "suggestedSkills": [
        "C/C++",
        "microcontrollers",
        "electronics"
      ]
    },
    {
      "id": "t076",
      "sector": "Engineering & infrastructure",
      "title": "Civil Engineering Intern",
      "description": "Assist with engineering drawings, quantity estimates and site progress reporting under qualified supervision.",
      "responsibilities": "Review drawings; calculate quantities; maintain site documentation.",
      "suggestedSkills": [
        "AutoCAD",
        "estimation",
        "engineering fundamentals"
      ]
    },
    {
      "id": "t077",
      "sector": "Human resources",
      "title": "HR Operations Intern",
      "description": "Assist with onboarding, employee records, recruitment coordination and HR reporting while protecting personal data.",
      "responsibilities": "Schedule interviews; maintain onboarding checklists; compile HR reports.",
      "suggestedSkills": [
        "Communication",
        "spreadsheets",
        "confidentiality"
      ]
    },
    {
      "id": "t078",
      "sector": "Marketing & communications",
      "title": "Social Media Intern",
      "description": "Plan and draft digital content, track campaign engagement and prepare insights for review.",
      "responsibilities": "Create content calendars; draft posts; summarize engagement metrics.",
      "suggestedSkills": [
        "Writing",
        "social media",
        "analytics"
      ]
    },
    {
      "id": "t079",
      "sector": "Marketing & communications",
      "title": "Content Writer Intern",
      "description": "Research and draft clear content for websites, campaigns and learning resources with editorial review.",
      "responsibilities": "Prepare briefs; draft and revise copy; verify facts.",
      "suggestedSkills": [
        "Research",
        "copywriting",
        "editing"
      ]
    },
    {
      "id": "t080",
      "sector": "Marketing & communications",
      "title": "SEO Intern",
      "description": "Support keyword research, content audits and technical search visibility monitoring.",
      "responsibilities": "Review metadata; map search intent; compile performance reports.",
      "suggestedSkills": [
        "SEO fundamentals",
        "spreadsheets",
        "analytics"
      ]
    },
    {
      "id": "t081",
      "sector": "Design & creative",
      "title": "Graphic Design Intern",
      "description": "Create visual concepts and digital assets from brand guidelines, applying feedback and preparing production-ready files.",
      "responsibilities": "Develop layouts; revise artwork; export assets.",
      "suggestedSkills": [
        "Visual hierarchy",
        "typography",
        "design tools"
      ]
    },
    {
      "id": "t082",
      "sector": "Design & creative",
      "title": "Video Editing Intern",
      "description": "Organize media and edit short-form video sequences according to a creative brief.",
      "responsibilities": "Assemble footage; refine cuts; check captions and exports.",
      "suggestedSkills": [
        "Video editing",
        "storytelling",
        "media organization"
      ]
    },
    {
      "id": "t083",
      "sector": "Business & consulting",
      "title": "Operations Intern",
      "description": "Help document workflows, collect performance metrics and identify improvements to day-to-day business operations.",
      "responsibilities": "Map processes; maintain trackers; draft improvement recommendations.",
      "suggestedSkills": [
        "Spreadsheets",
        "process mapping",
        "communication"
      ]
    },
    {
      "id": "t084",
      "sector": "Business & consulting",
      "title": "Business Development Intern",
      "description": "Research prospective markets and support structured outreach and opportunity tracking.",
      "responsibilities": "Build prospect lists; prepare outreach drafts; maintain pipeline reports.",
      "suggestedSkills": [
        "Market research",
        "communication",
        "CRM"
      ]
    },
    {
      "id": "t085",
      "sector": "Healthcare & life sciences",
      "title": "Healthcare Administration Intern",
      "description": "Support non-clinical scheduling, process documentation and administrative reporting while protecting confidential information.",
      "responsibilities": "Track workflows; maintain approved records; compile operational summaries.",
      "suggestedSkills": [
        "Administration",
        "communication",
        "confidentiality"
      ]
    },
    {
      "id": "t086",
      "sector": "Healthcare & life sciences",
      "title": "Life Sciences Research Intern",
      "description": "Assist supervised research through literature review, data organization and documented laboratory support.",
      "responsibilities": "Review literature; record approved observations; summarize findings.",
      "suggestedSkills": [
        "Scientific research",
        "documentation",
        "data handling"
      ]
    },
    {
      "id": "t087",
      "sector": "Education & research",
      "title": "Education Programme Intern",
      "description": "Support learning programme planning, material development and participant feedback analysis.",
      "responsibilities": "Prepare learning resources; coordinate activities; summarize feedback.",
      "suggestedSkills": [
        "Communication",
        "research",
        "instructional planning"
      ]
    },
    {
      "id": "t088",
      "sector": "Education & research",
      "title": "Research Analyst Intern",
      "description": "Collect and organize evidence, assess source quality and prepare supervised research summaries.",
      "responsibilities": "Review sources; structure datasets; draft reports.",
      "suggestedSkills": [
        "Research methods",
        "writing",
        "spreadsheets"
      ]
    },
    {
      "id": "t089",
      "sector": "Supply chain & logistics",
      "title": "Supply Chain Intern",
      "description": "Support inventory, procurement and logistics tracking and help identify bottlenecks using operational data.",
      "responsibilities": "Update trackers; compare supplier data; analyze stock movements.",
      "suggestedSkills": [
        "Inventory fundamentals",
        "Excel",
        "process analysis"
      ]
    },
    {
      "id": "t090",
      "sector": "Supply chain & logistics",
      "title": "Procurement Intern",
      "description": "Assist with supplier research, quotation comparison and purchase documentation under review.",
      "responsibilities": "Compare quotes; maintain supplier records; track purchase requests.",
      "suggestedSkills": [
        "Negotiation basics",
        "spreadsheets",
        "documentation"
      ]
    },
    {
      "id": "t091",
      "sector": "Legal & compliance",
      "title": "Legal Research Intern",
      "description": "Assist qualified legal professionals with research, document organization and summaries of legal materials.",
      "responsibilities": "Research sources; organize case materials; draft review notes.",
      "suggestedSkills": [
        "Legal research",
        "writing",
        "confidentiality"
      ]
    },
    {
      "id": "t092",
      "sector": "Legal & compliance",
      "title": "Compliance Intern",
      "description": "Support compliance monitoring through structured records, checklists and issue tracking under supervision.",
      "responsibilities": "Maintain compliance trackers; document exceptions; prepare reports.",
      "suggestedSkills": [
        "Compliance basics",
        "attention to detail",
        "documentation"
      ]
    },
    {
      "id": "t093",
      "sector": "Customer service & retail",
      "title": "Customer Support Intern",
      "description": "Assist with customer enquiries, issue categorization and service quality reporting using agreed escalation procedures.",
      "responsibilities": "Respond to approved enquiries; update tickets; summarize feedback.",
      "suggestedSkills": [
        "Communication",
        "problem solving",
        "ticketing"
      ]
    },
    {
      "id": "t094",
      "sector": "Customer service & retail",
      "title": "Retail Operations Intern",
      "description": "Support inventory checks, merchandising records and sales performance tracking.",
      "responsibilities": "Maintain stock reports; review merchandising; compile sales observations.",
      "suggestedSkills": [
        "Retail basics",
        "spreadsheets",
        "communication"
      ]
    },
    {
      "id": "custom",
      "sector": "Other",
      "title": "Other / custom role",
      "description": "",
      "responsibilities": "",
      "suggestedSkills": []
    }
  ]
};

// V56 | validation, jobs, candidate profiles and applications, staff operations.
// All writes enter through the existing script lock. No duplicate doGet/doPost.
const I56_EDUCATION_=['Class 12','Diploma','Undergraduate','Graduate','Postgraduate','Professional qualification','Other'];
const I56_TRANSITIONS_={'Submitted':['Under review','Shortlisted','Not selected'],'Under review':['Shortlisted','Interview proposed','Not selected'],'Shortlisted':['Interview proposed','Selected','Not selected'],'Interview proposed':['Selected','Not selected'],'Selected':[],'Not selected':[],'Withdrawn':[]};
function i56JobId_(id){return typeof id==='string'&&/^j[0-9a-f]{32}$/.test(id);}
function i56Day_(){return new Date(Date.now()+19800000).toISOString().slice(0,10);}
function i56Date_(v,required=false){if(typeof v!=='string'||(required&&!v))throw Error('Enter a valid date');return date_(v);}
function i56Phone_(v){const p=txt_(v,25,true),digits=p.replace(/\D/g,'');if(!/^\+?[\d ()-]{7,25}$/.test(p)||digits.length<7||digits.length>15)throw Error('Enter a valid mobile number');return p;}
function i56Fields_(d,fields){return Object.fromEntries(fields.map(([key,max,required])=>[key,txt_(d[key]??'',max,required)]));}
function i56Post_(id){if(!i56JobId_(id))authError_('JOB_UNAVAILABLE','This internship is no longer available.');return lookupRows_('InternshipPosts','id',id)[0]||null;}
function i56Active_(p){return !!p&&p.status==='Published'&&(!p.deadline||p.deadline>=i56Day_());}
function i56PostPublic_(p){const keys=['id','sector','title','description','responsibilities','eligibility','location','mode','duration','compensation','deadline','revision','published','updated'];return Object.fromEntries(keys.map(k=>[k,p[k]]));}
function i56PostAdmin_(p){return {...clean_(p),displayStatus:p.status==='Published'&&!i56Active_(p)?'Expired':p.status};}
function i56Jobs_(){return rows_('InternshipPosts').filter(i56Active_).sort((a,b)=>b.updated.localeCompare(a.updated)).map(i56PostPublic_);}
function i56Job_(c){const p=i56Post_(c.query.id);if(!i56Active_(p))authError_('JOB_UNAVAILABLE','This internship is no longer open.');return i56PostPublic_(p);}
function i56AdminJobs_(){return rows_('InternshipPosts').sort((a,b)=>b.updated.localeCompare(a.updated)).map(i56PostAdmin_);}
function i56SaveJob_(c){
 const d=c.d,id=d.id;
 if(!i56JobId_(id)||!Number.isSafeInteger(d.expectedRevision)||d.expectedRevision<0)throw Error('Invalid post reference');
 const template=INTERNSHIP_CATALOGUE_.roles.find(r=>r.id===d.roleId),sector=one_(d.sector,INTERNSHIP_CATALOGUE_.sectors);
 if(!template||template.id!=='custom'&&template.sector!==sector)throw Error('Select a valid role template for the sector');
 const v=i56Fields_(d,[['title',120,true],['description',4000,true],['responsibilities',4000,true],['eligibility',2500,false],['location',150,false],['duration',120,false],['compensation',150,false]]);
 const mode=one_(d.mode,['','On-site','Remote','Hybrid','To be confirmed']),deadline=i56Date_(d.deadline),status=one_(d.status,['Draft','Published','Closed']);
 if(status==='Published'&&(d.confirmed!==true||!v.location||!mode||!v.duration||!v.eligibility||!v.compensation||deadline&&deadline<i56Day_()))throw Error('Confirm approval and complete location, mode, duration, eligibility and compensation. Check the deadline.');
 const old=i56Post_(id);
 if((old?.revision||0)!==d.expectedRevision)authError_('CONFLICT','This post has changed. Reload before saving.');
 if(old&&(old.roleId!==template.id||old.sector!==sector))throw Error('Role and sector cannot change on an existing post');
 if(!old&&status==='Closed')throw Error('Create the job before closing it');
 const at=now_(),row={...old,id,roleId:template.id,sector,...v,mode,deadline,status,revision:(old?.revision||0)+1,created:old?.created||at,updated:at,published:status==='Published'?(old?.status==='Published'?old.published:at):(old?.published||'')};
 write_('InternshipPosts',row);
 try{audit_(c.u.email,'internship job '+status.toLowerCase()+': '+id);}catch(_){}
 return i56PostAdmin_(row);
}
function i56Profile_(uid){return lookupRows_('InternshipProfiles','uid',uid)[0]?.profile||{};}
function i56PublicUser_(u,profile){return {id:u.id,email:u.email,role:u.role,created:u.created_at,profile:profile||{}};}
function i56Me_(c){return i56PublicUser_(c.u,i56Profile_(c.uid));}
function i56Ready_(p){return ['name','phone','city','education','institution','specialization','graduationYear','availability','mode','skills'].every(k=>typeof p[k]==='string'&&p[k].trim());}
function i56SaveProfile_(c){
 const d=c.d,p=i56Fields_(d,[['name',100,true],['city',120,true],['institution',150,true],['specialization',100,true],['graduationYear',4,true],['skills',600,true],['experience',1000,false]]);
 p.phone=i56Phone_(d.phone);p.education=one_(d.education,I56_EDUCATION_);p.availability=i56Date_(d.availability,true);p.mode=one_(d.mode,['Any','On-site','Remote','Hybrid']);
 if(!/^(19\d\d|20\d\d)$/.test(p.graduationYear))throw Error('Enter a valid graduation year');
 const old=lookupRows_('InternshipProfiles','uid',c.uid)[0],row={...old,uid:c.uid,profile:p,updated_at:now_()};
 if(old)write_('InternshipProfiles',row);else add_('InternshipProfiles',row);
 return i56PublicUser_(c.u,p);
}
function i56AppView_(r,candidate){
 const result={id:r.id,userId:r.uid,jobId:r.jobId,jobTitle:r.jobTitle,jobRevision:r.jobRevision,role:{title:r.jobTitle,sector:r.jobSector},motivation:r.motivation,availability:r.availability,status:r.status,created:r.created,updated:r.updated,history:r.history||[],nextStatuses:I56_TRANSITIONS_[r.status]||[]};
 if(candidate)result.candidate=candidate;
 return result;
}
function i56Applications_(c){return lookupRows_('InternshipApplications','uid',c.uid).sort((a,b)=>b.created.localeCompare(a.created)).map(r=>i56AppView_(r));}
function i56CandidateBootstrap_(c){return {me:i56Me_(c),applications:i56Applications_(c),jobs:i56Jobs_(),catalogue:{sectors:INTERNSHIP_CATALOGUE_.sectors}};}
function i56Apply_(c){
 const d=c.d;if(!i56Ready_(i56Profile_(c.uid)))authError_('PROFILE_REQUIRED','Complete your candidate profile first.');
 const motivation=txt_(d.motivation,1500,true),availability=i56Date_(d.availability,true);
 if(motivation.length<20||d.consent!==true)throw Error('Enter at least 20 characters and provide consent.');
 const p=i56Post_(d.jobId);if(!i56Active_(p))authError_('JOB_UNAVAILABLE','This job has closed or expired.');
 if(d.jobRevision!==p.revision)authError_('CONFLICT','This post has changed. Open the latest posting before applying.');
 const old=lookupRows_('InternshipApplications','uid',c.uid).find(x=>x.jobId===p.id);
 if(old)return {duplicate:true,application:i56AppView_(old)};
 const t=now_(),r=add_('InternshipApplications',{uid:c.uid,jobId:p.id,jobTitle:p.title,jobSector:p.sector,jobRevision:p.revision,availability,motivation,status:'Submitted',created:t,updated:t,history:[{status:'Submitted',note:'Application received for review.',at:t,actor:'Candidate'}]});
 return {duplicate:false,application:i56AppView_(r)};
}
function i56UpdateApp_(r,status,note,actor){const t=now_();return write_('InternshipApplications',{...r,status,updated:t,history:[...(r.history||[]),{status,note,at:t,actor}]});}
function i56Withdraw_(c){const r=lookupRows_('InternshipApplications','id',Number(c.d.id)).find(x=>x.uid===c.uid);if(!r)throw Error('Application not found');if(r.status==='Withdrawn')return i56AppView_(r);if(!['Submitted','Under review','Shortlisted','Interview proposed'].includes(r.status))throw Error('This application cannot be withdrawn');return i56AppView_(i56UpdateApp_(r,'Withdrawn','Withdrawn by candidate.','Candidate'));}
function i56AdminStatus_(c){const d=c.d,r=lookupRows_('InternshipApplications','id',Number(d.id))[0];if(!r)throw Error('Application not found');if(r.status!==d.expectedStatus)authError_('CONFLICT','Status changed. Reload before saving.');const status=one_(d.status,I56_TRANSITIONS_[r.status]||[]),note=txt_(d.note??'',1000,false);return i56AppView_(i56UpdateApp_(r,status,note,'Administrator'));}
function i56AdminCandidates_(){const profiles=new Map(rows_('InternshipProfiles').map(r=>[r.uid,r.profile]));return rows_('Users').filter(u=>u.role==='candidate').map(u=>i56PublicUser_(u,profiles.get(u.id)));}
function i56AdminApplications_(){const byId=new Map(i56AdminCandidates_().map(c=>[c.id,c]));return rows_('InternshipApplications').sort((a,b)=>b.updated.localeCompare(a.updated)).map(r=>i56AppView_(r,byId.get(r.uid)||{id:r.uid,email:'',profile:{}}));}
function i56Enquiry_(c){
 const d=c.d;if(d.consent!==true||d.website_trap||!authId_(d.requestId))throw Error('Consent and a valid request reference are required.');
 const rec={requestId:d.requestId,email:email_(d.email),phone:i56Phone_(d.phone),name:txt_(d.name,100,true),education:one_(d.education,I56_EDUCATION_),industry:one_(d.industry,['Any',...INTERNSHIP_CATALOGUE_.sectors]),message:txt_(d.message,1000,true)};
 const prior=lookupRows_('InternshipEnquiries','requestId',rec.requestId)[0];if(prior){if(Object.keys(rec).some(k=>rec[k]!==prior[k]))authError_('CONFLICT','Request reference already used.');return {ok:true,reference:prior.requestId,duplicate:true};}
 const now=Date.now(),all=rows_('InternshipEnquiries'),recent=all.filter(r=>Date.parse(r.created)>now-3600000);
 if(recent.length>=60||all.filter(r=>Date.parse(r.created)>now-86400000).length>=300||recent.filter(r=>r.email===rec.email||r.phone.replace(/\D/g,'')===rec.phone.replace(/\D/g,'')).length>=5)throw Error('Enquiry limit reached. Try again later.');
 add_('InternshipEnquiries',{...rec,status:'New',created:now_(),updated:now_()});return {ok:true,reference:rec.requestId};
}
function i56AdminEnquiries_(){return rows_('InternshipEnquiries').sort((a,b)=>b.created.localeCompare(a.created)).map(clean_);}
function i56AdminEnquiryStatus_(c){const d=c.d,r=lookupRows_('InternshipEnquiries','id',Number(d.id))[0];if(!r)throw Error('Enquiry not found');if(r.status!==d.expectedStatus)authError_('CONFLICT','Status changed. Reload before saving.');write_('InternshipEnquiries',{...r,status:one_(d.status,['New','Contacted','Closed']),updated:now_()});return {ok:true};}
function i56AdminBootstrap_(c){return {me:i56PublicUser_(c.u,{}),catalogue:INTERNSHIP_CATALOGUE_,candidates:i56AdminCandidates_(),applications:i56AdminApplications_(),enquiries:i56AdminEnquiries_(),jobs:i56Jobs_()};}
function upgradeV56(){return upgradeV45();}
function checkInternshipsV56(){return reportCheck_('Internship readiness',()=>{const tables=tableCheck_(readConfig_(),['InternshipProfiles','InternshipPosts','InternshipApplications','InternshipEnquiries']);const routes=Object.keys(routeRegistry_()).filter(k=>k.includes('/api/internships/'));return {ok:Object.values(tables).every(Boolean)&&routes.length===19,internshipRelease:INTERNSHIP_RELEASE,tables,routes:routes.length,roleTemplates:INTERNSHIP_CATALOGUE_.roles.length-1};});}
