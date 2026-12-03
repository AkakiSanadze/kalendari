/* ============================================================
   /api/holidays — Agent-Ready JSON/ICS endpoint (Vercel Function)
   Zero-dependency: იყენებს იმავე ბირთვს, რასაც ბრაუზერი (js/holidays.js).
   პარამეტრები:
     year     — წელი (2000–2199; ნაგულისხმევი — მიმდინარე UTC წელი)
     cultural — 1/true → ემატება არაოფიციალური საეკლესიო/სახალხო დღეები
     extras   — 1/true → შედის data/extra-holidays.json-ის ჩანაწერებიც
     format   — json (ნაგულისხმევი) | ics
   ============================================================ */
const H = require('../js/holidays.js');
const fs = require('fs');
const path = require('path');

function loadExtras() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '..', 'data', 'extra-holidays.json'), 'utf8');
    const j = JSON.parse(raw);
    return Array.isArray(j.holidays) ? j.holidays : [];
  } catch (e) {
    return [];
  }
}

function truthy(v) { return v === '1' || v === 'true'; }

module.exports = async function (req, res) {
  const url = new URL(req.url, 'http://localhost');
  const cors = { 'Access-Control-Allow-Origin': '*' };
  const base = { ...cors, 'X-Content-Type-Options': 'nosniff' };

  if (url.pathname.replace(/\/$/, '') !== '/api/holidays') {
    res.writeHead(404, { ...base, 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Not found — use /api/holidays' }));
    return;
  }

  const yearParam = url.searchParams.get('year');
  const year = yearParam === null ? new Date().getUTCFullYear() : parseInt(yearParam, 10);
  if (yearParam !== null && (!(year >= 2000 && year <= 2199) || String(year) !== yearParam)) {
    res.writeHead(400, { ...base, 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({
      error: 'Invalid year — 2000–2199 range, digits only',
      error_ka: 'არასწორი წელი — მხოლოდ ციფრები, 2000–2199 დიაპაზონი'
    }));
    return;
  }

  const includeCultural = truthy(url.searchParams.get('cultural'));
  const useExtras = truthy(url.searchParams.get('extras'));
  const extras = useExtras ? loadExtras() : [];
  const opts = { includeCultural, extras };

  const holidays = H.getHolidays(year, opts);
  const easter = H.orthodoxEaster(year);
  const format = (url.searchParams.get('format') || 'json').toLowerCase();

  if (format === 'ics') {
    const items = holidays
      .filter(h => h.entries.some(e => e.type === 'official'))
      .map(h => ({
        date: h.date,
        days: h.entries.some(e => e.type === 'official') ? 1 : 1,
        title: h.entries.map(e => e.name).join(' · '),
        desc: h.entries.map(e => e.name + ': ' + e.desc).join(' ')
      }));
    const body = H.toICS(items, 'Sakartvelos Uqmeebi ' + year);
    res.writeHead(200, {
      ...base,
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="uqmeebi-' + year + '.ics"',
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800'
    });
    res.end(body);
    return;
  }

  const body = {
    source: 'საქართველოს შრომის კოდექსი, მუხლი 30 · Labor Code of Georgia, Article 30',
    year: year,
    easter: easter,
    cultural_included: includeCultural,
    extras_included: useExtras,
    count: holidays.length,
    holidays: holidays,
    long_weekends: H.getLongWeekends(year, opts)
  };
  res.writeHead(200, {
    ...base,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800'
  });
  res.end(JSON.stringify(body, null, 2));
};
