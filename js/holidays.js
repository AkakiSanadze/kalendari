/* ============================================================
   საქართველოს კალენდარი და უქმეები — ლოგიკური ბირთვი
   სუფთა ES6, ნულოვანი დამოკიდებულება. მუშაობს ბრაუზერშიც და Node-შიც.
   ============================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Holidays = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- დამხმარე თარიღების ფუნქციები (UTC — TZ-სთვის იმუნური) ---------- */

  function iso(y, m, d) {
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  // ISO → კვირის დღე (0=კვირა ... 6=შაბათი)
  function weekdayOf(isoStr) {
    const p = isoStr.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  }
  function addDays(isoStr, n) {
    const p = isoStr.split('-').map(Number);
    const dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
    return iso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  /* ---------- მართლმადიდებლური აღდგომა (იულიანური პასქალია) ----------
     Meeus/Jones/Butcher-ის იულიანური ვარიანტი; იულიანური → გრიგორიანული
     გადაყვანა დინამიკური ოფსეტით: +13 დღე (1900–2099), +14 დღე (2100–2199).
     მუშაობს ნებისმიერი წლისთვის. აბრუნებს ISO სტრიქონს. */
  function orthodoxEaster(year) {
    if (year < 1583) throw new Error('აღდგომა გამოითვლება 1583 წლიდან (გრიგორიანული კალენდარი)');
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31); // 3 = მარტი, 4 = აპრილი (იულიანური)
    const day = ((d + e + 114) % 31) + 1;
    const offset = year >= 2100 ? 14 : 13; // საუკუნის გადასვლა: 2100-დან ოფსეტი +14 ხდება
    const greg = new Date(Date.UTC(year, month - 1, day + offset));
    return iso(greg.getUTCFullYear(), greg.getUTCMonth() + 1, greg.getUTCDate());
  }

  /* ---------- ოფიციალური უძრავი უქმეები (შრომის კოდექსი, მუხლი 30) ---------- */
  const FIXED = [
    { m: 1, d: 1,  name: 'ახალი წელი', short: 'ახალი წელი (I)',
      desc: 'წლის პირველი დღე. შრომის კოდექსით ახალი წლის სადღესასწაულო დღეებად 1–2 იანვარია განსაზღვრული.' },
    { m: 1, d: 2,  name: 'ბედობა', short: 'ახალი წელი (II)',
      desc: 'ახალი წლის მეორე დღე — ბედობა. ტრადიციით, ამ დღის როგორ გატარება წელიწადის მსვლელობას განაზღვრავს.' },
    { m: 1, d: 7,  name: 'შობა', short: 'შობა',
      desc: 'უფლისა ჩვენისა იესო ქრისტეს შობა. საქართველო შობას იულიანური კალენდრით, 7 იანვარს ზეიმობს.' },
    { m: 1, d: 19, name: 'ნათლისღება', short: 'ნათლისღება',
      desc: 'უფლის გაცხადების დღე (ნათლისღება). ტრადიციულად წყალს ჯვარი უკურთხებენ და მასობრივი ნათლობები ტარდება.' },
    { m: 3, d: 3,  name: 'დედის დღე', short: 'დედის დღე',
      desc: 'დედის დღე 1991 წელს, პრეზიდენტ ზვიად გამსახურდიას ინიციატივით დაწესდა და მარტში აღინიშნება.' },
    { m: 3, d: 8,  name: 'ქალთა საერთაშორისო დღე', short: '8 მარტი',
      desc: 'ქალთა საერთაშორისო სოლიდარობისა და თანასწორობის დღე, რომელიც საქართველოში ოფიციალური უქმეა.' },
    { m: 4, d: 9,  name: 'ეროვნული ერთიანობის დღე', short: '9 აპრილი',
      desc: 'საქართველოს სახელმწიფოებრივი დამოუკიდებლობის აღდგენის აქტის მიღების და 1989 წლის 9 აპრილის ტრაგედიის მსხვერპლთა ხსენების დღე.' },
    { m: 5, d: 9,  name: 'ფაშიზმზე გამარჯვების დღე', short: '9 მაისი',
      desc: 'მეორე მსოფლიო ომში ფაშიზმზე გამარჯვების დღე. ამ ომში ასობით ათასი ქართველი მონაწილეობდა.' },
    { m: 5, d: 12, name: 'წმინდა ანდრია პირველწოდებულის ხსენების დღე', short: 'ანდრიაობა',
      desc: 'საქართველოს ეკლესიის დამაარსებლის, წმინდა ანდრია მოციქულის ხსენებისა და ღვთისმშობლისადმი საქართველოს წილხვდომილობის დღე — „იმედის დღე“.' },
    { m: 5, d: 17, name: 'ოჯახის სიწმინდისა და მშობლების პატივისცემის დღე', short: 'ოჯახის დღე',
      desc: 'ოჯახის სიწმინდისა და მშობლების პატივისცემის დღე — შრომის კოდექსში 2024 წელს დაემატა და პირველად 2025 წელს აღინიშნა.' },
    { m: 5, d: 26, name: 'საქართველოს დამოუკიდებლობის დღე', short: 'დამოუკიდებლობის დღე',
      desc: '1918 წელს საქართველოს დამოუკიდებლობის გამოცხადების საპატიო დღე — ეროვნული ზეიმი სამხედრო აღლუმით.' },
    { m: 8, d: 28, name: 'მარიამობა', short: 'მარიამობა',
      desc: 'ყოვლადწმინდა ღვთისმშობლის მიძინების დღე — ეკლესიის ერთ-ერთი უდიდესი დღესასწაული.' },
    { m: 10, d: 14, name: 'სვეტიცხოვლობა (მცხეთობა)', short: 'სვეტიცხოვლობა',
      desc: 'მცხეთობა — კვართის დღესასწაული, რომელიც სვეტიცხოველში დაცული უფლის კვართთან არის დაკავშირებული.' },
    { m: 11, d: 23, name: 'გიორგობა', short: 'გიორგობა',
      desc: 'წმინდა გიორგის — საქართველოს მფარველის — ხსენების დღე და ერთ-ერთი უდიდესი სახალხო ზეიმი.' }
  ];

  /* ---------- საეკლესიო/სახალხო არაოფიციალური დღეები (Toggle-ით) ---------- */
  const CULTURAL_FIXED = [
    { m: 1, d: 27, name: 'ნინოობა', short: 'ნინოობა',
      desc: 'წმინდა ნინოს, საქართველოს განმანათლებლის ხსენების დღე — არაოფიციალური, საეკლესიო დღესასწაული.' },
    { m: 5, d: 14, name: 'დედოფალ თამარის ხსენების დღე', short: 'თამარობა',
      desc: 'წმინდა დედოფალ თამარ მეფის ხსენების დღე — არაოფიციალური საეკლესიო დღესასწაული.' },
    { m: 12, d: 17, name: 'ბარბარობა', short: 'ბარბარობა',
      desc: 'წმინდა ბარბარეს ხსენების დღე — სახალხო დღესასწაული, რომელსაც „აზრობას“ უკავშირებენ.' }
  ];

  /* ---------- უქმეების წელიწადი ერთად ---------- */
  function getHolidays(year, opts) {
    const includeCultural = !!(opts && opts.includeCultural);
    const byDate = new Map();

    function push(dateIso, entry, type) {
      if (!byDate.has(dateIso)) byDate.set(dateIso, { date: dateIso, entries: [] });
      const bucket = byDate.get(dateIso);
      // ოფიციალური ყოველთვის წინ — დუბლიკატი იმავე სახელით არ ემატება
      if (!bucket.entries.some(function (e) { return e.name === entry.name; })) {
        bucket.entries.push({ name: entry.name, short: entry.short, desc: entry.desc, type: type });
      }
      bucket.entries.sort(function (a, b) {
        const rank = { official: 0, cultural: 1 };
        return (rank[a.type] ?? 2) - (rank[b.type] ?? 2);
      });
    }

    // უძრავი ოფიციალური
    FIXED.forEach(function (f) { push(iso(year, f.m, f.d), f, 'official'); });

    // მოძრავი — აღდგომიდან გამომდინარე
    const easter = orthodoxEaster(year);
    push(addDays(easter, -2), {
      name: 'დიდი პარასკევი', short: 'დიდი პარასკევი',
      desc: 'ქრისტეს ჯვარცმის ხსენების დღე — აღდგომამდე ორი დღით, მგლოვიარე განწყობის ოფიციალური უქმე.'
    }, 'official');
    push(addDays(easter, -1), {
      name: 'დიდი შაბათი', short: 'დიდი შაბათი',
      desc: 'დიდი შაბათი — ქრისტეს დაკრძალვისა და საფლავთან ლოცვის დღე, აღდგომის წინა დღე.'
    }, 'official');
    push(easter, {
      name: 'ბრწყინვალე აღდგომა', short: 'აღდგომა',
      desc: 'უფლისა ჩვენისა იესო ქრისტეს აღდგომა — ქრისტიანობის უმთავრესი დღესასწაული, მართლმადიდებლური პასქალიით გამოთვლილი.'
    }, 'official');
    push(addDays(easter, 1), {
      name: 'მიცვალებულთა მოხსენიების დღე', short: 'შვიდობის ორშაბათი',
      desc: 'აღდგომის მეორე დღე — ორშაბათი, როდესაც მთელი საქართველო ახლობლების საფლავებზე მიდის.'
    }, 'official');

    // არაოფიციალური საეკლესიო/სახალხო
    if (includeCultural) {
      CULTURAL_FIXED.forEach(function (f) { push(iso(year, f.m, f.d), f, 'cultural'); });
      // თბილისობა — ოქტომბრის ბოლო შაბათი
      const wdOct31 = weekdayOf(iso(year, 10, 31)); // 0=კვი ... 6=შაბათი
      const lastSat = 31 - ((wdOct31 + 1) % 7);
      push(iso(year, 10, lastSat), {
        name: 'თბილისობა', short: 'თბილისობა',
        desc: 'თბილისის დღესასწაული — აღინიშნება ოქტომბრის ბოლო შაბათ-კვირას, ქალაქის დაარსების საპატივსაცემოდ.'
      }, 'cultural');
    }

    // ერთჯერადი უქმეები მთავრობის დადგენილებით — data/extra-holidays.json-იდან
    if (opts && Array.isArray(opts.extras)) {
      opts.extras.forEach(function (x) {
        if (!x || typeof x.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x.date)) return;
        if (Number(x.date.slice(0, 4)) !== year) return;
        push(x.date, {
          name: x.name || 'დადგენილებით გამოცხადებული უქმე',
          short: x.short || x.name || 'ერთჯერადი უქმე',
          desc: x.desc || 'საქართველოს მთავრობის შესაბამისი დადგენილებით ერთჯერადად გამოცხადებული უქმე დღე.'
        }, x.type === 'official' ? 'official' : 'cultural');
      });
    }

    return Array.from(byDate.values()).sort(function (a, b) {
      return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    });
  }

  /* ---------- გრძელი უქმეები (შვებულების ოპტიმიზატორი) ----------
     პოულობს ორივე ტიპის ბლოკს:
     • ბუნებრივი — უქმე ორშაბათს/პარასკევს, თავისთავად ეკვრის შაბათ-კვირას;
     • Bridge — უქმე სამშაბათს/ხუთშაბათს, სადაც 1–2 დღის შვებულებით
       gap-ის გადახტომით 4-დღიანი დასვენება გამოდის. */
  function getLongWeekends(year, opts) {
    const includeCultural = !!(opts && opts.includeCultural);
    const holidays = getHolidays(year, { includeCultural: includeCultural, extras: opts && opts.extras })
      .filter(function (h) { return h.entries.some(function (e) { return e.type === 'official'; }); });
    const holSet = new Set(holidays.map(function (h) { return h.date; }));

    function isFree(isoStr) {
      const wd = weekdayOf(isoStr);
      return wd === 0 || wd === 6 || holSet.has(isoStr);
    }

    // ბლოკის გაფართოება ერთი მიმართულებით: თავისუფალი დღეები უწყვეტად,
    // ხოლო 1–2-დღიანი სამუშაო gap (ზედიზედაც კი) გადაიხტება, თუ მის მიღმა
    // კვლავ თავისუფალი დღეა — სწორედ ასე იპოვნება სამშაბათის/ხუთშაბათის უქმეები.
    function expand(fromIso, dir, gaps) {
      let cur = fromIso;
      while (true) {
        let probe = cur, wcount = 0;
        while (wcount <= (2 - gaps.length)) {
          probe = addDays(probe, dir);
          if (isFree(probe)) break;
          wcount++;
        }
        if (isFree(probe)) {
          let g = addDays(cur, dir);
          while (g !== probe) { gaps.push(g); g = addDays(g, dir); }
          cur = probe;
          continue;
        }
        break;
      }
      return cur;
    }

    const covered = new Set();
    const out = [];
    holidays.forEach(function (h) {
      if (covered.has(h.date)) return;
      const gaps = [];
      const start = expand(h.date, -1, gaps);
      const end = expand(h.date, 1, gaps);
      // ბლოკში შვებულების საჭირო დღეები (სამუშაო დღეები ბლოკის შიგნით)
      const leave = [];
      let cur = start;
      while (cur <= end) {
        const wd = weekdayOf(cur);
        if (!holSet.has(cur) && wd !== 0 && wd !== 6) leave.push(cur);
        cur = addDays(cur, 1);
      }
      const total = Math.round(
        (Date.UTC(+end.slice(0, 4), +end.slice(5, 7) - 1, +end.slice(8, 10)) -
         Date.UTC(+start.slice(0, 4), +start.slice(5, 7) - 1, +start.slice(8, 10))) / 86400000) + 1;
      // სუფთა შემთხვევები: 4+ დღე 1–2 შვებულებით, ან 3+ დღე საერთოდ შვებულების გარეშე
      if ((total >= 4 && leave.length >= 1 && leave.length <= 2) ||
          (total >= 3 && leave.length === 0)) {
        let c = start;
        while (c <= end) { covered.add(c); c = addDays(c, 1); }
        // ანქორ უქმის კვირის დღე — bridge-ის ბეჯისთვის (სამშ/ხუთშ = 1 დღის შვებულება)
        const holInBlock = holidays.filter(function (x) { return x.date >= start && x.date <= end; })
          .map(function (x) { return x.date; })
          .filter(function (d) { const w = weekdayOf(d); return w !== 0 && w !== 6; });
        const anchorDate = holInBlock[0] || h.date;
        out.push({ start: start, end: end, totalDays: total, leaveDates: leave,
                   leaveCount: leave.length,
                   anchorDate: anchorDate,
                   anchorWeekday: weekdayOf(anchorDate),
                   names: holidays.filter(function (x) { return x.date >= start && x.date <= end; })
                     .flatMap(function (x) { return x.entries.map(function (e) { return e.short; }); }) });
      }
    });
    out.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    return out;
  }

  /* ---------- .ics გენერაცია ---------- */
  function toICS(items, calName) {
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0',
      'PRODID:-//Sakartvelos Kalendari//KA', 'CALSCALE:GREGORIAN'];
    if (calName) lines.push('X-WR-CALNAME:' + calName);
    items.forEach(function (it) {
      const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + it.date + '-' + Math.abs(hash(it.date + it.title)) + '@kalendari.ge');
      lines.push('DTSTAMP:' + stamp);
      lines.push('DTSTART;VALUE=DATE:' + it.date.replace(/-/g, ''));
      const endExclusive = addDays(it.date, (it.days || 1));
      lines.push('DTEND;VALUE=DATE:' + endExclusive.replace(/-/g, ''));
      lines.push('SUMMARY:' + it.title);
      if (it.desc) lines.push('DESCRIPTION:' + it.desc.replace(/\r?\n/g, ' '));
      lines.push('TRANSP:TRANSPARENT');
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n') + '\r\n';
  }

  function hash(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; }
    return h;
  }

  return {
    orthodoxEaster: orthodoxEaster,
    getHolidays: getHolidays,
    getLongWeekends: getLongWeekends,
    toICS: toICS,
    weekdayOf: weekdayOf,
    addDays: addDays,
    FIXED: FIXED,
    CULTURAL_FIXED: CULTURAL_FIXED
  };
});
