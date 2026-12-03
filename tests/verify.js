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

/* 9) მარადიულობა: აღდგომის ინვარიანტები 2024–2100 (ყოველთვის კვირაა და აპრ–მაისის ფარგლებში) */
console.log('\n[9] აღდგომის ინვარიანტები (2024–2100):');
let invFail = 0;
for (let y = 2024; y <= 2100; y++) {
  const e = H.orthodoxEaster(y);
  if (H.weekdayOf(e) !== 0) { invFail++; console.error('  ✗ ' + y + ': ' + e + ' არ არის კვირა!'); }
  const md = e.slice(5);
  if (md < '04-04' || md > '05-08') { invFail++; console.error('  ✗ ' + y + ': ' + e + ' ფარგლებს გარეთაა (4 აპრ – 8 მაი)'); }
}
eq(invFail, 0, '77 წლის ინვარიანტი: აღდგომა ყოველთვის კვირაა, 4 აპრ – 8 მაის ფარგლებში');
eq(H.orthodoxEaster(2100).slice(0, 4), '2100', '2100 წელიც ითვლება (+14 ოფსეტის ზონა)');

/* 10) extra-holidays (მთავრობის დადგენილებები) — merge და ვალიდაცია */
console.log('\n[10] extra-holidays merge:');
const extras = [
  { date: '2027-06-15', name: 'ტესტ-დადგენილება', desc: 'ტესტი', type: 'official' },
  { date: 'bad-date', name: 'გაფუჭებული', type: 'official' },       // უგულებელჰყოფა
  { date: '2030-01-03', name: 'სხვა წლის', type: 'official' }       // 2027-ში არ უნდა ჩანდეს
];
const hs27x = H.getHolidays(2027, { includeCultural: false, extras: extras });
ok(has(hs27x, '2027-06-15', 'ტესტ-დადგენილება'), '2027: extra official უქმე ჩანს (15 ივნისი)');
ok(!has(hs27x, '2030-01-03', 'სხვა წლის'), '2027: სხვა წლის extra არ ჩანს');
const hs30x = H.getHolidays(2030, { includeCultural: false, extras: extras });
ok(has(hs30x, '2030-01-03', 'სხვა წლის'), '2030: extra თარიღი სწორ წელს ჩანს');
// 2027-06-15 სამშაბათია → bridge ბლოკი უნდა იყოს
eq(H.weekdayOf('2027-06-15'), 2, '2027-06-15 სამშაბათია');
const lw27x = H.getLongWeekends(2027, { includeCultural: false, extras: extras });
const bridgeX = lw27x.find(w => w.leaveDates.includes('2027-06-14'));
ok(bridgeX, '2027: extra უქმეს bridge-ბლოკიც ითვლება (შვებ. 14 ივნისი)');
if (bridgeX) eq(bridgeX.leaveCount, 1, '2027: extra bridge ზუსტად 1 შვებულებას სთხოვს');

/* 11) Bridge-ლოგიკა: სამშაბათს/ხუთშაბათს დამთხვეული უქმეები */
console.log('\n[11] Bridge ბლოკები:');
// 2027-01-19 (ნათლისღება) სამშაბათია: შაბ16 + კვი17 + [ორშ18 შვებ.] + სამშ19
const epiph = lw27.find(w => w.anchorDate === '2027-01-19');
ok(epiph, '2027: ნათლისღების (სამშაბათი) bridge-ბლოკი იპოვნა');
if (epiph) {
  eq(epiph.start, '2027-01-16', '2027: bridge ბლოკი 16 იანვრიდან იწყება');
  eq(epiph.end, '2027-01-19', '2027: bridge ბლოკი 19 იანვრამდე');
  eq(epiph.leaveCount, 1, '2027: bridge 1 შვებულებას სთხოვს (18 იანვარი)');
  eq(epiph.anchorWeekday, 2, '2027: anchor სამშაბათია');
}
// 2027-05-12 (ანდრიაობა) ოთხშაბათია: შაბ8 + კვი9 + [ორშ10, სამშ11 შვებ.] + ოთხშ12
eq(H.weekdayOf('2027-05-12'), 3, '2027-05-12 ოთხშაბათია');
const andria = lw27.find(w => w.anchorDate === '2027-05-12');
ok(andria, '2027: ოთხშაბათის უქმის 2-შვებულებიანი ბლოკი იპოვნა');
if (andria) {
  eq(andria.leaveCount, 2, '2027: ოთხშაბათის ბლოკი 2 შვებულებას სთხოვს');
  eq(andria.totalDays, 5, '2027: ოთხშაბათის ბლოკი 5 დღეა');
}
ok(lw27.every(w => w.leaveCount <= 2 && w.totalDays >= 3), '2027: ყველა ბლოკი ლოგიკურ ფარგლებშია');

/* 12) მარადიულობა: არსად არ წერია ფიქსირებული „2026" ლიტერალი */
console.log('\n[12] ფიქსირებული წლის ლიტერალები:');
const fs = require('fs');
const path = require('path');
const filesToCheck = ['index.html', 'js/script.js', 'js/holidays.js', 'css/styles.css', 'vercel.json'];
let litFail = 0;
filesToCheck.forEach(f => {
  const txt = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  if (/2026/.test(txt)) { litFail++; console.error('  ✗ ' + f + ' შეიცავს „2026"-ს'); }
});
eq(litFail, 0, 'არცერთი ძირითადი ფაილი არ შეიცავს ფიქსირებულ წელს');

console.log('\n========================================');
console.log('შედეგი: ' + passed + ' ✓ / ' + failed + ' ✗');
process.exit(failed > 0 ? 1 : 0);
