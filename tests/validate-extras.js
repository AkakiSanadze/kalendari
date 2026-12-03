#!/usr/bin/env node
/* extra-holidays.json ვალიდატორი — GitHub Actions და ლოკალური გამოყენებისთვის */
'use strict';
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'data', 'extra-holidays.json');
let errors = 0;

function fail(msg) { console.error('  ✗ ' + msg); errors++; }
function ok(msg) { console.log('  ✓ ' + msg); }

let json;
try {
  json = JSON.parse(fs.readFileSync(file, 'utf8'));
  ok('JSON სინტაქსი სწორია');
} catch (e) {
  fail('JSON არ იკითხება: ' + e.message);
  process.exit(1);
}

if (!Array.isArray(json.holidays)) {
  fail('"holidays" ველი მასივი უნდა იყოს');
} else {
  ok('holidays მასივი: ' + json.holidays.length + ' ჩანაწერი');
  const seen = new Set();
  json.holidays.forEach((h, i) => {
    const n = 'ჩანაწერი #' + (i + 1);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(h.date || '')) fail(n + ': date არასწორი ფორმატია (უნდა იყოს YYYY-MM-DD): ' + JSON.stringify(h.date));
    if (!h.name || typeof h.name !== 'string') fail(n + ': name აუცილებელია');
    if (h.type && !['official', 'cultural'].includes(h.type)) fail(n + ': type უნდა იყოს "official" ან "cultural": ' + h.type);
    if (seen.has(h.date + '|' + (h.name || ''))) fail(n + ': დუბლიკატი (' + h.date + ')');
    seen.add(h.date + '|' + (h.name || ''));
    // რეალური თარიღის გადამოწმება (მაგ. 2026-02-30 არასწორია)
    if (/^\d{4}-\d{2}-\d{2}$/.test(h.date || '')) {
      const [y, m, d] = h.date.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) fail(n + ': არარეალური თარიღი: ' + h.date);
    }
  });
}

if (errors > 0) {
  console.error('\nვალიდაცია ჩავარდა: ' + errors + ' შეცდომა');
  process.exit(1);
}
console.log('\nextra-holidays.json ვალიდურია ✓');
