'use strict';

// (A) Saudi Arabia region-locked calendar & labor day-count engine (R130/R196).
const LAW_META = Object.freeze({
  region: 'SA',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'KACST (Umm al-Qura Calendar) & Saudi MHRSD (Labor Law Royal Decree M/51)',
  officialUrl: 'https://www.hrsd.gov.sa/'
});

const MS_PER_DAY = 86_400_000;
const HIJRI_AVG_DAYS = 354.37;
const GREG_AVG_DAYS = 365.25;

// Official KACST / ICU Umm al-Qura 12-bit month-length masks for 1318 AH – 1500 AH (183 years).
// Bit m (0..11) = 1 indicates 30 days, 0 indicates 29 days. Epoch: 1318-01-01 AH = 1900-04-30 CE.
const UMQ_START_YEAR = 1318;
const UMQ_END_YEAR = 1500;
const UMQ_EPOCH_DAY = -25448; // Date.UTC(1900, 3, 30) / MS_PER_DAY
const UMQ_HEX =
  '56db5a752f25e8ad16a56ab56b4da9b92b2564ba9b35a6d95d4da5d4aa955369752f46e96d46a953525d4bd9ba3b4b69b2aa' +
  '554ada5d2da6d9eaae94d2ac564aea6d56ad55d4aa9352ba5b53a6b5ea9d52d29a554ad56daea6e4ed1da2aaa95a2da5b9bb' +
  '27646c95552ab4dbaba5b4da9d52aa592d26d8ed2daad5aa5a4b4979372b6975d69d52c9592b25b4db9d55d2da5d4aa9554d' +
  'aad3aabd2bc4b89a9552d5adb6a6d4dc9d92aa69562ae56d36ab55aaa94d49d95d2ba5b55aad55a9a92e26e55dada6d46a5b' +
  '27a4d4ad56db5a754f49e92d26a563566b5baab92b2568ba9b55aada5b4da9b52a9a536276575af26d46a95552ad4bd9ba57' +
  '4b69b52a9552da5d4daad96b2e95e2ac9692eaad56ad65d4a';

const UMQ_MASKS = [];
const UMQ_YEAR_START_DAYS = [UMQ_EPOCH_DAY];
{
  let cursor = UMQ_EPOCH_DAY;
  for (let i = 0; i < UMQ_HEX.length; i += 3) {
    const mask = parseInt(UMQ_HEX.slice(i, i + 3), 16);
    UMQ_MASKS.push(mask);
    let days = 0;
    for (let m = 0; m < 12; m++) days += (mask & (1 << m)) ? 30 : 29;
    cursor += days;
    UMQ_YEAR_START_DAYS.push(cursor);
  }
}
const UMQ_END_DAY = UMQ_YEAR_START_DAYS[UMQ_YEAR_START_DAYS.length - 1];

const HIJRI_MONTHS_EN = Object.freeze([
  'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani',
  'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', 'Shaban',
  'Ramadan', 'Shawwal', 'Dhu al-Qadah', 'Dhu al-Hijjah'
]);

const HIJRI_MONTHS_AR = Object.freeze([
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر',
  'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان',
  'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
]);

const GREG_MONTHS_EN = Object.freeze([
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]);

const GREG_MONTHS_AR = Object.freeze([
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
]);

const WEEKDAYS_EN = Object.freeze([
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
]);

const WEEKDAYS_AR = Object.freeze([
  'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'
]);

function isLawReviewDue(now = new Date()) {
  const parts = String(LAW_META.reviewDue).split('-').map(Number);
  if (parts.length !== 3 || parts.some(n => !Number.isInteger(n))) return false;
  const dueDay = Date.UTC(parts[0], parts[1] - 1, parts[2]) / MS_PER_DAY;
  const curDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / MS_PER_DAY;
  return curDay > dueDay;
}

function isValidGregorian(y, m, d) {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 622 || y > 2600 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function gregorianToUtcDay(y, m, d) {
  if (!isValidGregorian(y, m, d)) return null;
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

function parseIsoDateToUtcDay(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return null;
  return gregorianToUtcDay(Number(m[1]), Number(m[2]), Number(m[3]));
}

function utcDayToGregorian(day) {
  const dt = new Date(day * MS_PER_DAY);
  const year = dt.getUTCFullYear();
  const month = dt.getUTCMonth() + 1;
  const date = dt.getUTCDate();
  const weekday = dt.getUTCDay();
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
  return { year, month, day: date, weekday, iso };
}

function isTabularIslamicLeap(hy) {
  return ((11 * hy + 14) % 30) < 11;
}

function hijriMonthLength(hy, hm) {
  if (!Number.isInteger(hy) || !Number.isInteger(hm) || hm < 1 || hm > 12) return 30;
  if (hy >= UMQ_START_YEAR && hy <= UMQ_END_YEAR) {
    const mask = UMQ_MASKS[hy - UMQ_START_YEAR];
    return (mask & (1 << (hm - 1))) ? 30 : 29;
  }
  if (hm === 12) return isTabularIslamicLeap(hy) ? 30 : 29;
  return (hm % 2 === 1) ? 30 : 29;
}

function hijriYearLength(hy) {
  let total = 0;
  for (let m = 1; m <= 12; m++) total += hijriMonthLength(hy, m);
  return total;
}

// Tabular fallback epoch: JD 1948439.5 = 622-07-16 Julian = -492148 UTC day (approx)
// Exact UTC day of 1318-01-01 tabular vs UMQ aligns cleanly via arithmetic conversion below.
function tabularHijriToJd(hy, hm, hd) {
  return hd + Math.ceil(29.5 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + 1948439 - 1;
}

function jdToTabularHijri(jd) {
  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const rem = l - 10631 * n + 354;
  const j = Math.floor((10985 - rem) / 5316) * Math.floor((50 * rem) / 17719) +
            Math.floor(rem / 5670) * Math.floor((43 * rem) / 15238);
  const rem2 = rem - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
               Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * rem2) / 709);
  const day = rem2 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month, day };
}

function hijriToUtcDay(hy, hm, hd) {
  if (!Number.isInteger(hy) || !Number.isInteger(hm) || !Number.isInteger(hd)) return null;
  if (hy < 1 || hy > 2000 || hm < 1 || hm > 12) return null;
  const maxD = hijriMonthLength(hy, hm);
  if (hd < 1 || hd > maxD) return null;

  if (hy >= UMQ_START_YEAR && hy <= UMQ_END_YEAR) {
    const idx = hy - UMQ_START_YEAR;
    let day = UMQ_YEAR_START_DAYS[idx];
    const mask = UMQ_MASKS[idx];
    for (let m = 1; m < hm; m++) {
      day += (mask & (1 << (m - 1))) ? 30 : 29;
    }
    return { day: day + (hd - 1), source: 'umalqura', monthLength: maxD };
  }

  const jd = tabularHijriToJd(hy, hm, hd);
  const utcDay = jd - 2440588;
  return { day: utcDay, source: 'tabular', monthLength: maxD };
}

function utcDayToHijri(day) {
  if (!Number.isInteger(day)) return null;
  const weekday = ((day + 4) % 7 + 7) % 7; // 1970-01-01 (day 0) was Thursday (4)

  if (day >= UMQ_EPOCH_DAY && day < UMQ_END_DAY) {
    let lo = 0;
    let hi = UMQ_MASKS.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (UMQ_YEAR_START_DAYS[mid] <= day) {
        if (day < UMQ_YEAR_START_DAYS[mid + 1]) { lo = mid; break; }
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    const year = UMQ_START_YEAR + lo;
    const mask = UMQ_MASKS[lo];
    let offset = day - UMQ_YEAR_START_DAYS[lo];
    let month = 1;
    let monthLength = 29;
    for (let m = 1; m <= 12; m++) {
      const len = (mask & (1 << (m - 1))) ? 30 : 29;
      if (offset < len) {
        month = m;
        monthLength = len;
        break;
      }
      offset -= len;
    }
    const d = offset + 1;
    const yearLength = UMQ_YEAR_START_DAYS[lo + 1] - UMQ_YEAR_START_DAYS[lo];
    const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { year, month, day: d, monthLength, yearLength, weekday, iso, source: 'umalqura' };
  }

  const jd = day + 2440588;
  const tab = jdToTabularHijri(jd);
  const monthLength = hijriMonthLength(tab.year, tab.month);
  const yearLength = hijriYearLength(tab.year);
  const iso = `${String(tab.year).padStart(4, '0')}-${String(tab.month).padStart(2, '0')}-${String(tab.day).padStart(2, '0')}`;
  return { ...tab, monthLength, yearLength, weekday, iso, source: 'tabular' };
}

function normalizeDigits(raw) {
  return String(raw ?? '')
    .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0))
    .replace(/[\u066B]/g, '.')
    .replace(/[\u066C\s,]/g, '');
}

// Parse SAR string to exact integer Halalas (1 SAR = 100 Halalas).
function parseSarToHalalas(raw) {
  const cleaned = normalizeDigits(raw);
  if (!cleaned) return 0;
  if (!/^\d+(?:\.\d*)?$/.test(cleaned)) return null;
  const [whole, frac = ''] = cleaned.split('.');
  const halalaStr = (frac + '00').slice(0, 2);
  const val = Number(whole) * 100 + Number(halalaStr);
  if (!Number.isSafeInteger(val) || val > 10_000_000_00) return null;
  return val;
}

function formatHalalas(halalas, withSign = false) {
  const safe = Number.isFinite(halalas) ? Math.round(halalas) : 0;
  const neg = safe < 0;
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  const formattedWhole = whole.toLocaleString('en-US');
  const prefix = neg ? '−' : (withSign && safe > 0 ? '+' : '');
  return `${prefix}${formattedWhole}.${cents} SAR`;
}

function eosbAwardMonths(years) {
  if (years <= 0) return 0;
  if (years <= 5) return years * 0.5;
  return 2.5 + (years - 5);
}

function resignationTier(years) {
  if (years < 2) return { factor: 0, pct: 0, key: 'tierUnder2' };
  if (years < 5) return { factor: 1 / 3, pct: 33.33, key: 'tier2to5' };
  if (years < 10) return { factor: 2 / 3, pct: 66.67, key: 'tier5to10' };
  return { factor: 1, pct: 100, key: 'tier10plus' };
}

function addGregorianYearsUtcDay(startGreg, yearsToAdd) {
  const y = startGreg.year + yearsToAdd;
  const m = startGreg.month;
  const isLeap = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  const maxD = m === 2 ? (isLeap ? 29 : 28) : [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const d = Math.min(startGreg.day, maxD);
  return gregorianToUtcDay(y, m, d);
}

function addHijriYearsUtcDay(startHijri, yearsToAdd) {
  const y = startHijri.year + yearsToAdd;
  const m = startHijri.month;
  const maxD = hijriMonthLength(y, m);
  const d = Math.min(startHijri.day, maxD);
  return hijriToUtcDay(y, m, d).day;
}

function computeContractComparison({
  startIso,
  endIso,
  monthlyHalalas,
  reason = 'termination',
  hijriYearDays = HIJRI_AVG_DAYS,
  gregYearDays = GREG_AVG_DAYS,
  inclusiveEnd = false
}) {
  const startDay = parseIsoDateToUtcDay(startIso);
  const endDay = parseIsoDateToUtcDay(endIso);
  if (startDay === null || endDay === null) {
    return { valid: false, errorKey: 'errInvalidDate' };
  }
  const rawSpan = endDay - startDay;
  if (rawSpan < 0) {
    return { valid: false, errorKey: 'errEndBeforeStart' };
  }
  const elapsedDays = rawSpan + (inclusiveEnd ? 1 : 0);
  const safeMonthly = Math.max(0, Math.round(Number(monthlyHalalas) || 0));
  const safeHijriDiv = hijriYearDays > 0 ? hijriYearDays : HIJRI_AVG_DAYS;
  const safeGregDiv = gregYearDays > 0 ? gregYearDays : GREG_AVG_DAYS;

  const startGreg = utcDayToGregorian(startDay);
  const endGreg = utcDayToGregorian(endDay);
  const startHijri = utcDayToHijri(startDay);
  const endHijri = utcDayToHijri(endDay);

  const hijriYears = elapsedDays / safeHijriDiv;
  const gregYears = elapsedDays / safeGregDiv;
  const yearGap = hijriYears - gregYears;

  const hijriFullMonths = eosbAwardMonths(hijriYears);
  const gregFullMonths = eosbAwardMonths(gregYears);

  const isResign = reason === 'resignation';
  const hijriTier = isResign ? resignationTier(hijriYears) : { factor: 1, pct: 100, key: 'tierFull' };
  const gregTier = isResign ? resignationTier(gregYears) : { factor: 1, pct: 100, key: 'tierFull' };

  const hijriEosbHalalas = Math.round(safeMonthly * hijriFullMonths * hijriTier.factor);
  const gregEosbHalalas = Math.round(safeMonthly * gregFullMonths * gregTier.factor);
  const eosbDiffHalalas = hijriEosbHalalas - gregEosbHalalas;

  // Daily & 12-month annualized schedule comparison
  const annualBaseHalalas = safeMonthly * 12;
  const dailyGregHalalas = Math.round(annualBaseHalalas / safeGregDiv);
  const dailyHijriHalalas = Math.round(annualBaseHalalas / safeHijriDiv);
  const annualHijriOnGregHalalas = Math.round(annualBaseHalalas * (safeGregDiv / safeHijriDiv));
  const annualDiffHalalas = annualHijriOnGregHalalas - annualBaseHalalas;

  const milestones = [2, 5, 10].map(yr => {
    const hDay = addHijriYearsUtcDay(startHijri, yr);
    const gDay = addGregorianYearsUtcDay(startGreg, yr);
    return {
      years: yr,
      hijriTargetIso: utcDayToHijri(hDay).iso,
      hijriAsGregIso: utcDayToGregorian(hDay).iso,
      gregTargetIso: utcDayToGregorian(gDay).iso,
      daysEarlier: gDay - hDay
    };
  });

  const hasCliff = isResign && hijriTier.key !== gregTier.key;

  return {
    valid: true,
    elapsedDays,
    startGreg,
    endGreg,
    startHijri,
    endHijri,
    hijriYearDays: safeHijriDiv,
    gregYearDays: safeGregDiv,
    hijriYears,
    gregYears,
    yearGap,
    hijriTier,
    gregTier,
    hijriEosbHalalas,
    gregEosbHalalas,
    eosbDiffHalalas,
    dailyGregHalalas,
    dailyHijriHalalas,
    annualBaseHalalas,
    annualHijriOnGregHalalas,
    annualDiffHalalas,
    milestones,
    hasCliff
  };
}

function defaultState(today = new Date()) {
  const todayDay = Math.floor(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) / MS_PER_DAY);
  const gToday = utcDayToGregorian(todayDay);
  // Default realistic Saudi 5-year contract sample ending today
  const startDay = addGregorianYearsUtcDay(gToday, -5);
  const gStart = utcDayToGregorian(startDay);
  return {
    activeTab: 'converter',
    selectedDay: todayDay,
    startIso: gStart.iso,
    endIso: gToday.iso,
    monthlyWageStr: '10000',
    reason: 'termination',
    hijriYearDays: HIJRI_AVG_DAYS,
    gregYearDays: GREG_AVG_DAYS,
    inclusiveEnd: false
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    UMQ_START_YEAR,
    UMQ_END_YEAR,
    UMQ_EPOCH_DAY,
    UMQ_END_DAY,
    HIJRI_AVG_DAYS,
    GREG_AVG_DAYS,
    HIJRI_MONTHS_EN,
    HIJRI_MONTHS_AR,
    GREG_MONTHS_EN,
    GREG_MONTHS_AR,
    WEEKDAYS_EN,
    WEEKDAYS_AR,
    isLawReviewDue,
    isValidGregorian,
    gregorianToUtcDay,
    parseIsoDateToUtcDay,
    utcDayToGregorian,
    hijriMonthLength,
    hijriYearLength,
    hijriToUtcDay,
    utcDayToHijri,
    normalizeDigits,
    parseSarToHalalas,
    formatHalalas,
    eosbAwardMonths,
    resignationTier,
    computeContractComparison,
    defaultState
  };
}
