/* ============================================================
   საქართველოს კალენდარი — ინტერფეისის ლოგიკა (Vanilla ES6+)
   ============================================================ */
(function () {
  'use strict';

  const H = window.Holidays;

  /* ---------- ქართული დასახელებები ---------- */
  const KA_MONTHS = ['იანვარი','თებერვალი','მარტი','აპრილი','მაისი','ივნისი','ივლისი','აგვისტო','სექტემბერი','ოქტომბერი','ნოემბერი','დეკემბერი'];
  const KA_DOW = ['ორშ','სამ','ოთხ','ხუთ','პარ','შაბ','კვი'];
  const KA_DOW_FULL = ['ორშაბათი','სამშაბათი','ოთხშაბათი','ხუთშაბათი','პარასკევი','შაბათი','კვირა'];
  const GEN_MONTHS = ['იანვარს','თებერვალს','მარტს','აპრილს','მაისს','ივნისს','ივლისს','აგვისტოს','სექტემბერს','ოქტომბერს','ნოემბერს','დეკემბერს'];

  /* ---------- მდგომარეობა ---------- */
  const todayISO = (() => {
    const n = new Date();
    return H.addDays(n.getFullYear() + '-01-01', dayOfYear(n));
    function dayOfYear(d) {
      const start = Date.UTC(d.getFullYear(), 0, 1);
      const cur = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      return Math.round((cur - start) / 86400000);
    }
  })();

  const state = {
    year: (() => {
      // URL პარამეტრი ?year=YYYY — კონკრეტული წლის ბმულის გასაზიარებლად
      const p = new URLSearchParams(location.search);
      const y = parseInt(p.get('year'), 10);
      return (y >= 2000 && y <= 2199) ? y : Number(todayISO.slice(0, 4));
    })(),
    view: 'year',
    month: Number(todayISO.slice(5, 7)) - 1,
    cultural: localStorage.getItem('kalendari-cultural') === '1',
    filter: 'all',
    extras: [] // data/extra-holidays.json — ერთჯერადი უქმეები მთავრობის დადგენილებით
  };

  /* ---------- DOM ---------- */
  const $ = (id) => document.getElementById(id);
  const el = {
    yPrev: $('yPrev'), yNow: $('yNow'), yNext: $('yNext'), yToday: $('yToday'),
    quickYears: $('quickYears'),
    yearBanner: $('yearBanner'), yearBannerText: $('yearBannerText'), yearBannerBtn: $('yearBannerBtn'),
    themeBtn: $('themeBtn'),
    hName: $('hName'), hSub: $('hSub'), hDays: $('hDays'), hDaysUnit: $('hDaysUnit'),
    hDate: $('hDate'), hWeekday: $('hWeekday'), hLen: $('hLen'), hIcs: $('hIcs'),
    vYear: $('vYear'), vMonth: $('vMonth'), culToggle: $('culToggle'),
    monthNav: $('monthNav'), mPrev: $('mPrev'), mNext: $('mNext'), mLbl: $('mLbl'),
    yearSection: $('yearSection'), yearGrid: $('yearGrid'), yearTitle: $('yearTitle'),
    monthSection: $('monthSection'), monthGrid: $('monthGrid'),
    bridgeGrid: $('bridgeGrid'), bridgeHint: $('bridgeHint'),
    listRows: $('listRows'), listTitle: $('listTitle'),
    overlay: $('overlay'), mdClose: $('mdClose'), mdKicker: $('mdKicker'),
    mdTitle: $('mdTitle'), mdDate: $('mdDate'), mdDesc: $('mdDesc'), mdIcs: $('mdIcs'),
    footYear: $('footYear')
  };

  /* ---------- დამხმარე ---------- */
  const monIndex = (iso) => (H.weekdayOf(iso) + 6) % 7; // 0=ორშაბათი
  const diffDays = (a, b) => Math.round(
    (Date.UTC(+b.slice(0,4), +b.slice(5,7)-1, +b.slice(8,10)) -
     Date.UTC(+a.slice(0,4), +a.slice(5,7)-1, +a.slice(8,10))) / 86400000);

  function holidaysOf(year) {
    return H.getHolidays(year, { includeCultural: state.cultural, extras: state.extras });
  }
  function holidayMap(year) {
    const m = new Map();
    holidaysOf(year).forEach(h => m.set(h.date, h));
    return m;
  }
  function isWeekend(iso) { return H.weekdayOf(iso) === 0 || H.weekdayOf(iso) === 6; }

  function primaryEntry(h) {
    return h.entries[0];
  }
  function humanDate(iso, withYear) {
    const y = +iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10);
    return d + ' ' + KA_MONTHS[m - 1] + (withYear ? ', ' + y : '');
  }

  /* ---------- თემა ---------- */
  function applyTheme(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    el.themeBtn.textContent = mode === 'dark' ? '☀' : '☾';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#09090B' : '#DC2626');
  }
  function initTheme() {
    const saved = localStorage.getItem('kalendari-theme');
    const sys = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    applyTheme(saved === 'dark' || saved === 'light' ? saved : sys);
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem('kalendari-theme')) applyTheme(e.matches ? 'dark' : 'light');
    });
  }
  el.themeBtn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const next = cur === 'dark' ? 'light' : 'dark';
    localStorage.setItem('kalendari-theme', next);
    applyTheme(next);
  });

  /* ---------- .ics ჩამოტვირთვა ---------- */
  function downloadICS(items, filename, calName) {
    const blob = new Blob([H.toICS(items, calName)], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function icsForDate(h) {
    const official = h.entries.filter(e => e.type === 'official').length > 0;
    return [{
      date: h.date,
      days: spanOf(h.date, official ? holidayMap(+h.date.slice(0,4)) : null),
      title: h.entries.map(e => e.name).join(' · '),
      desc: h.entries.map(e => e.name + ': ' + e.desc).join(' ')
    }];
  }

  /* უქმის ხანგრძლივობა — მიმდევრობით ოფიციალური დღეები (მაგ. 1–2 იანვარი) */
  function spanOf(dateIso, map) {
    if (!map) return 1;
    let days = 1, cur = dateIso;
    while (true) {
      const nxt = H.addDays(cur, 1);
      const nh = map.get(nxt);
      const curH = map.get(cur);
      const curOff = curH && curH.entries.some(e => e.type === 'official');
      const nxtOff = nh && nh.entries.some(e => e.type === 'official');
      if (curOff && nxtOff) { days++; cur = nxt; } else break;
    }
    return days;
  }

  /* ---------- წლის მიწურულის ჭკვიანი ბანერი ---------- */
  function renderBanner() {
    const offs = holidaysOf(state.year).filter(h => h.entries.some(e => e.type === 'official'));
    const last = offs.length ? offs[offs.length - 1].date : null;
    const show = last !== null && last < todayISO;
    el.yearBanner.hidden = !show;
    if (show) {
      el.yearBannerText.textContent =
        state.year + ' წლის ყველა ოფიციალური უქმე დასრულდა — მომდევნო უქმე ' + (state.year + 1) + ' წელსაა.';
      el.yearBannerBtn.textContent = (state.year + 1) + ' წლის კალენდარი →';
      el.yearBannerBtn.onclick = () => { state.year++; renderAll(); };
    }
  }

  /* ---------- წლების სწრაფი გადამრთველი (ახლა · +1 · +2) ---------- */
  function renderQuickYears() {
    const cur = Number(todayISO.slice(0, 4));
    const q = el.quickYears;
    q.innerHTML = '';
    [cur, cur + 1, cur + 2].forEach((y, i) => {
      const b = document.createElement('button');
      b.textContent = y;
      b.setAttribute('aria-label', (i === 0 ? 'მიმდინარე' : '+' + i) + ' წელი ' + y);
      if (i === 0) b.classList.add('qcur'); // მობილურზე იმალება — სტეპერში უკვე ჩანს
      b.classList.toggle('on', y === state.year);
      b.addEventListener('click', () => { state.year = y; renderAll(); });
      q.appendChild(b);
    });
  }

  /* ---------- URL სინქრონი (?year=) ---------- */
  function updateURL() {
    const cur = Number(todayISO.slice(0, 4));
    const url = new URL(location.href);
    if (state.year === cur) url.searchParams.delete('year');
    else url.searchParams.set('year', String(state.year));
    history.replaceState(null, '', url);
  }

  /* ---------- Hero ---------- */
  function nextHoliday() {
    let y = state.year, tries = 0;
    while (tries < 5) {
      const found = holidaysOf(y).find(h =>
        h.date >= todayISO && h.entries.some(e => e.type === 'official'));
      if (found) return found;
      y++; tries++;
    }
    return null;
  }
  function renderHero() {
    const h = nextHoliday();
    if (!h) return;
    const y = +h.date.slice(0, 4);
    const map = holidayMap(y);
    const entry = h.entries.find(e => e.type === 'official') || h.entries[0];
    const span = spanOf(h.date, map);
    const days = diffDays(todayISO, h.date);

    el.hName.textContent = h.entries.map(e => e.name).join(' · ');
    el.hDays.textContent = days;
    el.hDaysUnit.textContent = days === 1 ? 'დღე' : 'დღე';
    el.hDate.textContent = humanDate(h.date, true) + (span > 1 ? ' – ' + humanDate(H.addDays(h.date, span - 1), false) : '');
    el.hWeekday.textContent = KA_DOW_FULL[monIndex(h.date)];
    el.hLen.textContent = span === 1 ? '1 დღე' : span + ' დღე';
    el.hSub.textContent = entry.desc;

    el.hIcs.onclick = () => downloadICS(icsForDate(h),
      'uqmeebi-' + h.date + '.ics', 'საქართველოს უქმეები');
  }

  /* ---------- წლიური მიმოხილვა ---------- */
  function renderYear() {
    el.yearTitle.textContent = state.year;
    el.yNow.textContent = state.year;
    el.footYear.textContent = state.year;
    const map = holidayMap(state.year);
    const grid = el.yearGrid;
    grid.innerHTML = '';

    for (let m = 0; m < 12; m++) {
      const box = document.createElement('article');
      box.className = 'mini';
      const count = holidaysOf(state.year).filter(h => +h.date.slice(5, 7) === m + 1 &&
        h.entries.some(e => e.type === 'official')).length;
      box.innerHTML = '<h3>' + KA_MONTHS[m] + ' <span class="c">' + (count || '') + '</span></h3>';

      const g = document.createElement('div');
      g.className = 'g';
      const daysInMonth = new Date(Date.UTC(state.year, m + 1, 0)).getUTCDate();
      const lead = monIndex(state.year + '-' + String(m + 1).padStart(2, '0') + '-01');
      for (let i = 0; i < lead; i++) g.appendChild(document.createElement('i'));
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = state.year + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        const i = document.createElement('i');
        i.textContent = d;
        const h = map.get(iso);
        const wd = monIndex(iso);
        if (h) {
          const official = h.entries.some(e => e.type === 'official');
          i.classList.add(official ? 'hol' : 'holc');
          i.title = h.entries.map(e => e.name).join(' · ');
          i.tabIndex = 0;
          i.setAttribute('role', 'button');
          i.setAttribute('aria-label', d + ' ' + KA_MONTHS[m] + ': ' + i.title);
          i.addEventListener('click', () => openModal(h));
          i.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openModal(h); } });
        } else if (wd >= 5) {
          i.classList.add('we');
        }
        if (iso === todayISO) i.classList.add('today');
        g.appendChild(i);
      }
      box.appendChild(g);
      grid.appendChild(box);
    }
  }

  /* ---------- თვის დეტალური ხედვა ---------- */
  function renderMonth() {
    const m = state.month;
    el.mLbl.textContent = KA_MONTHS[m] + ' ' + state.year;
    const map = holidayMap(state.year);
    const grid = el.monthGrid;
    grid.innerHTML = '';

    KA_DOW.forEach(d => {
      const c = document.createElement('div');
      c.className = 'dow';
      c.textContent = d;
      grid.appendChild(c);
    });

    const daysInMonth = new Date(Date.UTC(state.year, m + 1, 0)).getUTCDate();
    const lead = monIndex(state.year + '-' + String(m + 1).padStart(2, '0') + '-01');
    for (let i = 0; i < lead; i++) {
      const c = document.createElement('div');
      c.className = 'day';
      grid.appendChild(c);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = state.year + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      const c = document.createElement('div');
      c.className = 'day';
      c.innerHTML = '<span class="n">' + d + '</span>';
      const h = map.get(iso);
      const wd = monIndex(iso);
      if (h) {
        const official = h.entries.some(e => e.type === 'official');
        c.classList.add(official ? 'hol' : 'cul');
        const main = h.entries[0];
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = main.short;
        c.appendChild(tag);
        c.title = h.entries.map(e => e.name).join(' · ');
        c.tabIndex = 0;
        c.setAttribute('role', 'button');
        c.setAttribute('aria-label', d + ' ' + KA_MONTHS[m] + ': ' + c.title);
        c.addEventListener('click', () => openModal(h));
        c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openModal(h); } });
      } else if (wd >= 5) {
        c.classList.add('we');
      }
      if (iso === todayISO) c.classList.add('today');
      grid.appendChild(c);
    }
  }

  /* ---------- გრძელი უქმეები ---------- */
  function renderBridge() {
    const lw = H.getLongWeekends(state.year, { includeCultural: false, extras: state.extras });
    el.bridgeGrid.innerHTML = '';
    el.bridgeHint.textContent = lw.length
      ? '1–2 შვებულება = 4-დღიანი დასვენება · ' + lw.length + ' შესაძლებლობა ' + state.year + ' წელს'
      : state.year + ' წელში შესაძლებლობა ვერ მოიძებნა';

    lw.forEach(w => {
      const card = document.createElement('article');
      card.className = 'bcard';
      // ბეჯი 1: ბლოკის ტიპი — ბუნებრივი (ორშ/პარ) ან bridge (სამშ/ხუთშ)
      const wdMon = (w.anchorWeekday + 6) % 7; // 0=ორშაბათი ... 6=კვირა
      let kindCls = 'natural', kindTxt;
      if (w.leaveCount === 0) { kindCls = 'free'; kindTxt = 'თავისთავად'; }
      else if (wdMon === 0 || wdMon === 4) { kindTxt = 'ბუნებრივი · ' + KA_DOW_FULL[wdMon]; }
      else { kindCls = 'bridge'; kindTxt = 'Bridge · ' + KA_DOW_FULL[wdMon]; }
      // ბეჯი 2: შვებულება
      const leaveTxt = w.leaveCount === 0
        ? 'შვებულება არ სჭირდება'
        : w.leaveCount + ' შვებულება: ' + w.leaveDates.map(d => humanDate(d, false)).join(', ');
      card.innerHTML =
        '<div class="top"><span class="gain">' + w.totalDays + ' დღე</span>' +
        '<span class="rng">' + humanDate(w.start, false) + ' – ' + humanDate(w.end, false) + '</span></div>' +
        '<h3>' + w.names.join(' · ') + '</h3>' +
        '<p>' + (w.leaveCount === 0
          ? 'უქმე და შაბათ-კვირა თავისთავად იკრიბება — არაფრის გაკეთება არ მოგიწევთ.'
          : 'აიღეთ ' + w.leaveCount + '-დღიანი შვებულება და მიიღეთ ' + w.totalDays + ' დღიანი დასვენება.') + '</p>' +
        '<div class="pills"><span class="pill ' + kindCls + '">' + kindTxt + '</span>' +
        '<span class="pill">' + leaveTxt + '</span></div>';
      el.bridgeGrid.appendChild(card);
    });
  }

  /* ---------- სია + ფილტრი ---------- */
  function renderList() {
    const titles = { all: 'ყველა უქმე', future: 'მომავალი უქმეები', weekend: 'შაბათ-კვირას დამთხვეული', weekday: 'სამუშაო დღეს დამთხვეული' };
    el.listTitle.textContent = titles[state.filter] + ' · ' + state.year;

    const map = holidayMap(state.year);
    const rows = holidaysOf(state.year).filter(h => {
      const official = h.entries.some(e => e.type === 'official');
      if (!official) return false; // სიაში ოფიციალური — არაოფიციალური კალენდარში ჩანს
      const wd = monIndex(h.date);
      if (state.filter === 'future') return h.date >= todayISO;
      if (state.filter === 'weekend') return wd >= 5;
      if (state.filter === 'weekday') return wd < 5;
      return true;
    });

    el.listRows.innerHTML = '';
    if (!rows.length) {
      el.listRows.innerHTML = '<p style="color:var(--ink-mute);padding:24px 0">ამ ფილტრით ჩანაწერი არ მოიძებნა.</p>';
      return;
    }
    rows.forEach(h => {
      const span = spanOf(h.date, map);
      const official = h.entries.some(e => e.type === 'official');
      const div = document.createElement('div');
      div.className = 'row' + (official ? '' : ' cul') + (h.date < todayISO ? ' past' : '');
      const wdTxt = span > 1
        ? KA_DOW_FULL[monIndex(h.date)] + ' · ' + KA_DOW_FULL[monIndex(H.addDays(h.date, span - 1))]
        : KA_DOW_FULL[monIndex(h.date)];
      const nm = h.entries.map(e => e.name).join(' · ');
      const badge = !official ? '' : '<small>' + (span > 1 ? span + ' დღე · ' : '') + wdTxt + '</small>';
      div.innerHTML =
        '<span class="d">' + humanDate(h.date, false) + (span > 1 ? '–' + H.addDays(h.date, span - 1).slice(8, 10) : '') + '</span>' +
        '<span class="wd">' + KA_DOW_FULL[monIndex(h.date)] + '</span>' +
        '<span class="nm">' + nm + badge + '</span>' +
        '<button class="icsb" aria-label="ICS გადმოწერა">.ics</button>';
      div.querySelector('.icsb').addEventListener('click', () =>
        downloadICS(icsForDate(h), 'uqmeebi-' + h.date + '.ics'));
      el.listRows.appendChild(div);
    });
  }

  /* ---------- მოდალი ---------- */
  let modalFor = null;
  function openModal(h) {
    modalFor = h;
    const official = h.entries.some(e => e.type === 'official');
    el.mdKicker.textContent = official ? 'ოფიციალური უქმე' : 'არაოფიციალური დღესასწაული';
    el.mdTitle.textContent = h.entries.map(e => e.name).join(' · ');
    el.mdDate.textContent = humanDate(h.date, true) + ' · ' + KA_DOW_FULL[monIndex(h.date)];
    el.mdDesc.textContent = h.entries.map(e => e.desc).join(' ');
    el.mdIcs.textContent = official ? 'კალენდარში დამატება (.ics)' : 'დამატება .ics-ად (არაოფიციალური)';
    el.overlay.classList.add('open');
    el.mdClose.focus();
  }
  function closeModal() {
    el.overlay.classList.remove('open');
    modalFor = null;
  }
  el.mdClose.addEventListener('click', closeModal);
  el.overlay.addEventListener('click', (e) => { if (e.target === el.overlay) closeModal(); });
  el.mdIcs.addEventListener('click', () => { if (modalFor) downloadICS(icsForDate(modalFor), 'uqmeebi-' + modalFor.date + '.ics'); });

  /* ---------- ხედვის გადართვა ---------- */
  function setView(v) {
    state.view = v;
    el.vYear.classList.toggle('on', v === 'year');
    el.vMonth.classList.toggle('on', v === 'month');
    el.yearSection.hidden = v !== 'year';
    el.monthSection.hidden = v !== 'month';
    el.monthNav.hidden = v !== 'month';
    if (v === 'month') renderMonth();
  }
  el.vYear.addEventListener('click', () => setView('year'));
  el.vMonth.addEventListener('click', () => setView('month'));

  /* ---------- წლების/თვეების ნავიგაცია ---------- */
  function go(delta) {
    if (state.view === 'month') {
      let m = state.month + delta;
      if (m < 0) { m = 11; state.year--; }
      if (m > 11) { m = 0; state.year++; }
      state.month = m;
      renderAll();
    } else {
      state.year += delta;
      renderAll();
    }
  }
  el.yPrev.addEventListener('click', () => { state.year--; renderAll(); });
  el.yNext.addEventListener('click', () => { state.year++; renderAll(); });
  el.yToday.addEventListener('click', () => {
    state.year = Number(todayISO.slice(0, 4));
    state.month = Number(todayISO.slice(5, 7)) - 1;
    renderAll();
  });
  el.mPrev.addEventListener('click', () => go(-1));
  el.mNext.addEventListener('click', () => go(1));

  /* ---------- კულტურული Toggle ---------- */
  function renderCulToggle() {
    el.culToggle.setAttribute('aria-checked', state.cultural ? 'true' : 'false');
    el.culToggle.classList.toggle('on', state.cultural);
  }
  el.culToggle.addEventListener('click', () => {
    state.cultural = !state.cultural;
    localStorage.setItem('kalendari-cultural', state.cultural ? '1' : '0');
    renderCulToggle();
    renderAll();
  });

  /* ---------- ფილტრის ღილაკები ---------- */
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filter = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('on', b === btn));
      renderList();
    });
  });

  /* ---------- კლავიატურა ---------- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeModal(); return; }
    if (el.overlay.classList.contains('open')) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  });

  /* ---------- რენდერი ---------- */
  function renderAll() {
    renderHero();
    renderQuickYears();
    renderYear();
    renderMonth();
    renderBridge();
    renderList();
    renderBanner();
    updateURL();
  }

  initTheme();
  renderCulToggle();
  renderAll();

  /* extra-holidays.json — ერთჯერადი უქმეები; ჩატვირთვის შემდეგ ხელახლა რენდერდება.
     ფაილის არარსებობა/შეცდომა არ ტეხავს აპლიკაციას. */
  fetch('/data/extra-holidays.json')
    .then(r => (r.ok ? r.json() : null))
    .then(j => {
      if (j && Array.isArray(j.holidays)) {
        state.extras = j.holidays;
        renderAll();
      }
    })
    .catch(() => { /* extra უქმეების გარეშე გავაგრძელებთ */ });
})();
