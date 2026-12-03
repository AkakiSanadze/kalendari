#!/usr/bin/env node
/* ავტომატური ტესტი: აღდგომის ალგორითმი, ოფიციალური სია, დუბლიკატები, გრძელი უქმეები */
'use strict';
const H = require('../js/holidays.js');

let passed = 0, failed = 0;
function eq(actual, expected, label) {
  if (actual === expected) { passed++; console.log('  ✓ ' + label); }
  else { failed++; console.error('  ✗ ' + label + '\n    მოსალოდნელი: ' + expected + '\n    მიღებული:  ' + actual); }
}
function ok(cond, label) { eq(!!cond, true, label); }

/* 1) მართლმადიდებლური აღდგომა — ცნობილი ზუსტი თარიღები (გრიგორიანული) */
console.log('\n[1] აღდგომის ალგორითმი (2024–2035):');
const KNOWN = {
  2024: '2024-05-05', 2025: '2025-04-20', 2026: '2026-04-12', 2027: '2027-05-02',
  2028: '2028-04-16', 2029: '2029-04-08', 2030: '2030-04-28', 2031: '2031-04-13',
  2032: '2032-05-02', 2033: '2033-04-24', 2034: '2034-04-09', 2035: '2035-04-29'
};
for (const [y, d] of Object.entries(KNOWN)) {
  eq(H.orthodoxEaster(Number(y)), d, y + ' წლის აღდგომა = ' + d);
}

/* 2) ოფიციალური სიის სისრულე — ყოველგვარი წლისთვის 17 უნიკალური თარიღი
      (14 უძრავი + 4 მოძრავი = 18 ჩანაწერი; დუბლიკატების შემთხვევაში ნაკლები) */
console.log('\n[2] ოფიციალური უქმეების რაოდენობა:');
for (const y of [2024, 2025, 2026, 2027, 2030, 2035]) {
  const hs = H.getHolidays(y, { includeCultural: false });
  const dates = new Set(hs.map(h => h.date));
  ok(dates.size >= 17 && dates.size <= 18, y + ': ' + dates.size + ' უნიკალური თარიღი (17–18)');
  const officialCount = hs.reduce((n, h) => n + h.entries.filter(e => e.type === 'official').length, 0);
  eq(officialCount, 18, y + ': 18 ოფიციალური ჩანაწერი (14 უძრავი + 4 მოძრავი)');
}

/* 3) დუბლიკატების არარსებობა + გაერთიანება ერთ თარიღში */
console.log('\n[3] დუბლიკატები:');
for (const y of [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035]) {
  const hs = H.getHolidays(y, { includeCultural: true });
  const dates = hs.map(h => h.date);
  eq(new Set(dates).size, dates.length, y + ': თარიღები უნიკალურია (' + dates.length + ' ჩანაწერი)');
}

/* 4) კონკრეტული შემოწმება: ცნობილი თარიღები სწორად ბრუნდება */
console.log('\n[4] კონკრეტული თარიღები:');
function has(hs, date, namePart) {
  return hs.find(h => h.date === date && h.entries.some(e => e.name.includes(namePart)));
}
let hs2026 = H.getHolidays(2026, { includeCultural: true });
ok(has(hs2026, '2026-01-07', 'შობა'), '2026: შობა 7 იანვარს');
ok(has(hs2026, '2026-04-12', 'აღდგომა'), '2026: აღდგომა 12 აპრილს');
ok(has(hs2026, '2026-04-10', 'პარასკევი'), '2026: დიდი პარასკევი 10 აპრილს');
ok(has(hs2026, '2026-04-13', 'მიცვალებულთა'), '2026: მიცვალებულთა მოხსენიება 13 აპრილს');
ok(has(hs2026, '2026-11-23', 'გიორგობა'), '2026: გიორგობა 23 ნოემბერს');
ok(has(hs2026, '2026-05-17', 'ოჯახის'), '2026: ოჯახის სიწმინდის დღე 17 მაისს');
ok(has(hs2026, '2026-12-17', 'ბარბარობა'), '2026: ბარბარობა (cultural) 17 დეკემბერს');
ok(has(hs2026, '2026-01-27', 'ნინოობა'), '2026: ნინოობა (cultural) 27 იანვარს');
// თბილისობა = ოქტომბრის ბოლო შაბათი; 2026-10-31 შაბათია
eq(H.weekdayOf('2026-10-31'), 6, '2026-10-31 შაბათია');
ok(has(hs2026, '2026-10-31', 'თბილისობა'), '2026: თბილისობა 31 ოქტომბერს (ბოლო შაბათი)');

/* 5) კვირის დღეების სისწორე (Date-ის სანიტარული შემოწმება) */
console.log('\n[5] კვირის დღეები:');
eq(H.weekdayOf('2026-12-03'), 4, '2026-12-03 = ხუთშაბათი');
eq(H.weekdayOf('2027-01-01'), 5, '2027-01-01 = პარასკევი');

/* 6) გრძელი უქმეები — 2027: 1–2 იანვარი პარასკევ-შაბათს; ბლოკი 1–3 იანვარი */
console.log('\n[6] გრძელი უქმეები (2027):');
const lw27 = H.getLongWeekends(2027, { includeCultural: false });
const ny = lw27.find(w => w.start === '2027-01-01');
ok(ny, '2027: ახალი წლის ბლოკი არსებობს');
if (ny) {
  eq(ny.end, '2027-01-03', '2027: ახალი წლის ბლოკი 1–3 იანვარია');
  eq(ny.leaveCount, 0, '2027: ახალი წლის ბლოკს შვებულება არ სჭირდება');
}
ok(lw27.every(w => (w.leaveCount === 0 ? w.totalDays >= 3 : w.totalDays >= 4) && w.leaveCount <= 2),
   '2027: ბლოკები სწორი პროპორციით (0 შვებ. → 3+ დღე, 1–2 შვებ. → 4+ დღე)');

/* 7) .ics სინტაქსი */
console.log('\n[7] ICS ფორმატი:');
const ics = H.toICS([{ date: '2026-12-03', title: 'ტესტი', desc: 'აღწერა', days: 1 }]);
ok(ics.startsWith('BEGIN:VCALENDAR'), 'ICS: VCALENDAR იწყება სწორად');
ok(ics.includes('DTSTART;VALUE=DATE:20261203'), 'ICS: DTSTART სწორი ფორმატით');
ok(ics.includes('DTEND;VALUE=DATE:20261204'), 'ICS: DTEND შემდეგ დღეზე');
ok(ics.trim().endsWith('END:VCALENDAR'), 'ICS: VCALENDAR სწორად იხურება');

/* 8) მოძრავი და უძრავის შეჯამება — ხელოვნური შემთხვევა:
      2034 წელს აღდგომა 9 აპრილს ცდება? — არა (9 აპრილი უძრავია),
      მაგრამ 2034-04-09 = აღდგომა! უნდა გაერთიანდეს ერთ თარიღში ორი აღწერით. */
console.log('\n[8] თარიღების შეჯამება (merge):');
const hs2034 = H.getHolidays(2034, { includeCultural: false });
const merged = hs2034.find(h => h.date === '2034-04-09');
ok(merged, '2034: 9 აპრილზე ჩანაწერი არსებობს');
if (merged) {
  eq(merged.entries.length, 2, '2034: 9 აპრილი = ერთიანობის დღე + აღდგომა (ორივე აღწერა ერთ თარიღში)');
}

console.log('\n========================================');
console.log('შედეგი: ' + passed + ' ✓ / ' + failed + ' ✗');
process.exit(failed > 0 ? 1 : 0);
