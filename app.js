(function () {
  'use strict';
  var view = document.getElementById('view');
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function toAr(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }


  var ICO = {
    books: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 4.5h9.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5Z"/><path d="M5 17h12.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
    narr: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M12 8.6v3.2M12 11.8 6.8 15.6M12 11.8l5.2 3.8"/></svg>',
    learn: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5-2-5.5L4.5 11 10 9Z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20 14.5A8 8 0 0 1 9.5 4 8.2 8.2 0 1 0 20 14.5Z"/></svg>',
    spark: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/></svg>',
    terms: '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 5.5h7v14H4zM13 5.5h7v14h-7z"/><path d="M6.5 9h2M15.5 9h2"/></svg>'
  };
  function ico(k) { return '<span class="ic">' + (ICO[k] || ICO.learn) + '</span>'; }

  var cache = {};
  function getJSON(u) {
    if (!cache[u]) cache[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); })
      .catch(function (e) { delete cache[u]; throw e; });
    return cache[u];
  }
  var META = null;
  function meta() { if (!META) META = getJSON('books.json'); return META; }
  function bookData(slug) { return getJSON('' + slug + '.json'); }

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[\u061F\u060C\u061B:؛.,،\-–—()\[\]{}"«»\u201c\u201d]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function prefixOf(slug) { return slug.slice(0, 2); }
  function slugFromId(id) { var p = id.slice(0, 2); var m = { bu: 'bukhari', mu: 'muslim', ab: 'abudawud', ti: 'tirmidhi', na: 'nasai', ib: 'ibnmajah' }; return m[p] || ''; }

  var toastEl = document.getElementById('toast'), toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2100);
  }

  var BM = { get: function () { try { return JSON.parse(localStorage.getItem('hd_bm') || '[]'); } catch (e) { return []; } },
    set: function (a) { try { localStorage.setItem('hd_bm', JSON.stringify(a.slice(-200))); } catch (e) {} },
    has: function (id) { return BM.get().indexOf(id) > -1; },
    toggle: function (id) { var a = BM.get(), i = a.indexOf(id); if (i > -1) a.splice(i, 1); else a.push(id); BM.set(a); return i === -1; } };

  function mount(html) { view.innerHTML = html; view.classList.remove('fade'); void view.offsetWidth; view.classList.add('fade'); }
  function loading(label) { mount('<div class="empty"><b>' + esc(label || 'جارٍ التحميل…') + '</b><span class="muted">لحظات</span></div>'); }
  function fail(msg) { mount('<div class="empty"><b>تعذّر تحميل البيانات</b><span class="muted">' + esc(msg || '') + '</span></div>'); }

  function setNav(key) {
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-nav') === key); });
  }

  /* ---------- chain renderers ---------- */
  function isnaHTML(ch) {
    if (!ch || !ch.length) return '<span class="muted" style="font-size:13px">لم يُستخرج السند لهذا النص تلقائيًا — النص كامل في الأصل.</span>';
    var parts = ch.map(function (n) {
      return '<a class="n" href="#narrator/' + encodeURIComponent(n) + '">' + esc(n) + '</a>';
    });
    parts.push('<span class="n pp">النبي ﷺ</span>');
    return parts.join('<span class="arw">عن</span>');
  }
  function vchainHTML(ch) {
    var seq = ['النبي ﷺ'].concat(ch.slice().reverse());
    return seq.map(function (n, i) {
      var isP = i === 0;
      var inner = isP ? '<span class="pill" style="cursor:default">النبي ﷺ</span>'
        : '<a class="pill" href="#narrator/' + encodeURIComponent(n) + '">' + esc(n) + '</a>';
      return '<div class="node' + (isP ? ' prophet' : '') + '" style="animation-delay:' + (i * 90) + 'ms">' +
        '<span class="link-line"></span><span class="dot"></span>' + inner + '</div>';
    }).join('');
  }

  /* ---------- views ---------- */
  async function home() {
    loading('نجهّز الصفحة');
    var m, hero;
    try { m = await meta(); hero = await getJSON('hero.json'); } catch (e) { return fail(e.message); }
    var s = hero.stats;
    var html = '' +
      '<section class="hero">' +
        '<div>' +
          '<div class="eyebrow">منصة عامر كريم · AMER</div>' +
          '<h1>من النبي <span class="saw">ﷺ</span> <span class="accent">إلى كتابك</span></h1>' +
          '<p class="lead">افتح أي حديث من الكتب الستة، وشاهد رواته واحدًا واحدًا، واقرأ نصّه كاملًا، وتحقّق من حديث سمعته: هل ورد في كتبنا؟</p>' +
          '<div class="hero-actions">' +
            '<a class="btn primary" href="#books">ابدأ من الكتب الستة</a>' +
            '<a class="btn ghost" href="#check">تحقّق من حديث</a>' +
            '<a class="btn ghost" href="#hadith/' + hero.id + '">حديث السند الكامل</a>' +
          '</div>' +
          '<div class="stats">' +
            '<div class="stat"><b>' + toAr(s.hadith) + '</b><span>حديث في المختارات</span></div>' +
            '<div class="stat"><b>' + toAr(s.books) + '</b><span>كتب</span></div>' +
            '<div class="stat"><b>' + toAr(s.chapters) + '</b><span>بابًا</span></div>' +
            '<div class="stat"><b>' + toAr(s.narr) + '</b><span>راويًا</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="chain-card">' +
          '<div class="chain-cap"><span>سند حديث ١ في صحيح البخاري</span><span>' + toAr(hero.ch.length + 1) + ' رواة</span></div>' +
          '<div class="chain">' + vchainHTML(hero.ch) + '</div>' +
          '<div style="margin-top:14px;font-family:var(--serif);font-size:15px;color:var(--pearl2);line-height:1.9">' +
            '«إنّما الأعمالُ بالنيات…» <a href="#hadith/' + hero.id + '" style="color:var(--burg3)">اقرأ الحديث كاملًا ←</a>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="sect">' +
        '<div class="sect-head"><div><div class="eyebrow">أبواب المنصة</div><h2>أربعة أبواب تقودك إلى الحديث</h2></div></div>' +
        '<div class="grid g4">' +
          card('#books', 'books', 'الكتب الستة', 'النصوص بالتشكيل، والأبواب، وسند كل حديث راويًا راويًا.') +
          card('#check', 'check', 'تحقّق من حديث', 'الصق نصًّا سمعته، وانظر هل ورد في الكتب الستة وفي أيّها.') +
          card('#narrators', 'narr', 'الرواة', 'من روى عن من: شبكة الرواة كما تظهر في أسانيد هذه المختارات.') +
          card('#learn', 'learn', 'تعلّم', 'وِرد يومي، ومصطلحات الحديث، واختبر نفسك في الأسانيد.') +
        '</div>' +
      '</section>' +

      '<section class="sect"><div id="today"></div></section>' +

      '<section class="sect">' +
        '<div class="sect-head"><div><div class="eyebrow">كيف تقرأ الصفحة</div><h2>ثلاث خطوات من السند إلى المعنى</h2></div></div>' +
        '<div class="grid g3">' +
          '<div class="card"><div class="card-ico">١</div><h3>ابدأ من آخر السند</h3><p>آخر اسم في السند صحابي سمع النبي ﷺ مباشرة، ومن فوقه طبقة بعد طبقة حتى يُدوَّن الحديث في الكتاب.</p></div>' +
          '<div class="card"><div class="card-ico">٢</div><h3>اقرأ المتن</h3><p>المتن هو كلام النبي ﷺ بعد انتهاء أسماء الرواة. في صفحة كل حديث نفصل لك السند عن المتن.</p></div>' +
          '<div class="card"><div class="card-ico">٣</div><h3>ارجع إلى الكتاب</h3><p>كل حديث هنا مذكور برقمه في كتابه وبابه، فتعود إليه في نسخته المطبوعة أو المرقمنة.</p></div>' +
        '</div>' +
      '</section>' +

      '<section class="sect"><div class="about-hero card" style="padding:28px">' +
        '<img class="about-photo" src="assets/amer.jpg" alt="عامر كريم" width="180" height="180" loading="lazy">' +
        '<div><div class="eyebrow">صاحب المنصة</div><h2 style="margin:8px 0 6px">عامر كريم أحمد</h2>' +
        '<p class="lead" style="margin-top:6px">طالب مصري، بيبني أدوات عربية تنفع الناس: من التسبيح إلى تعلم الإنجليزية، وهذا الباب عن الحديث النبوي.</p>' +
        '<div class="actions"><a class="btn ghost sm" href="#about">عن المنصة والمصادر</a><a class="btn primary sm" href="#wird">وِردي اليوم</a></div></div>' +
      '</div></section>';

    mount(html);
    loadToday();
  }
  function card(href, icoKey, title, text) {
    return '<a class="card" href="' + href + '"><div class="card-ico">' + ico(icoKey) + '</div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></a>';
  }
  async function loadToday() {
    var box = document.getElementById('today');
    if (!box) return;
    try {
      var w = await getJSON('wird.json');
      var i = dayIndex(w.length), h = w[i];
      box.innerHTML = '<div class="sect-head"><div><div class="eyebrow">وِرد اليوم</div><h2>حديث اليوم</h2></div><a class="btn ghost sm" href="#wird">كل الأوراد</a></div>' +
        '<div class="wird-hero"><div class="hd-ref"><span class="tag bu">' + esc(h.bt) + '</span><span>حديث ' + toAr(h.n) + '</span></div>' +
        '<div class="matn">' + esc(h.m) + '</div>' +
        '<div class="actions"><a class="btn primary sm" href="#hadith/' + h.i + '">افتح الحديث وسنده</a></div></div>';
    } catch (e) { box.innerHTML = ''; }
  }
  function dayIndex(n) {
    var now = new Date();
    var start = new Date(now.getFullYear(), 0, 0);
    var d = Math.floor((now - start) / 86400000);
    return ((d % n) + n) % n;
  }

  async function books() {
    loading();
    var m;
    try { m = await meta(); } catch (e) { return fail(e.message); }
    var cards = m.books.map(function (b, i) {
      var pct = Math.max(4, Math.round(b.kept / b.total * 100));
      return '<a class="card book" href="#book/' + b.slug + '">' +
        '<div class="num">الكتاب ' + toAr(i + 1) + '</div>' +
        '<h3>' + esc(b.title) + '</h3>' +
        '<div class="au">' + esc(b.author) + '</div>' +
        '<div class="meta"><span><b>' + toAr(b.kept) + '</b> من ' + toAr(b.total) + ' حديثًا</span><span><b>' + toAr(b.chapters.length) + '</b> بابًا</span></div>' +
        '</a>';
    }).join('');
    mount('<div class="eyebrow">الأحاديث</div><h1>الكتب الستة</h1>' +
      '<p class="lead">النصوص بالتشكيل، والأبواب، وسند كل حديث. اختر كتابًا لتبدأ القراءة.</p>' +
      '<div class="grid g3" style="margin-top:26px">' + cards + '</div>' +
      '<div class="note" style="margin-top:34px">المختارات تضم ' + toAr(m.totalHadith) + ' حديثًا موزّعة على الكتب الستة، مأخوذة من النسخ المرقمنة للنصوص، ومرقّمة بأرقامها في كتبها. الباقي في الكتب الأصلية أضعاف ذلك.</div>');
  }

  async function book(slug, chap) {
    loading();
    var m, d;
    try { m = await meta(); d = await bookData(slug); } catch (e) { return fail(e.message); }
    var b = m.books.filter(function (x) { return x.slug === slug; })[0];
    if (!b) return fail('كتاب غير معروف');
    var cur = chap ? parseInt(chap, 10) : 0;
    var list = d.hadiths.filter(function (h) { return !cur || h.c === cur; });
    var state = { n: 30 };
    var chName = function (id) { var c = b.chapters.filter(function (x) { return x.id === id; })[0]; return c ? c.name : 'باب'; };

    function rows() {
      return list.slice(0, state.n).map(function (h) {
        return '<a class="hrow" href="#hadith/' + h.id + '">' +
          '<div class="top"><span>' + esc(chName(h.c)) + '</span><span>حديث ' + toAr(h.n) + '</span></div>' +
          '<div class="matn">' + esc(h.m) + '</div>' +
          (h.ch.length ? '<div class="snad">' + esc(h.ch.slice(-3).join(' عن ')) + ' عن النبي ﷺ</div>' : '') +
          '</a>';
      }).join('');
    }
    var side = '<a href="#book/' + slug + '" class="' + (!cur ? 'on' : '') + '">كل الأبواب <span>' + toAr(d.hadiths.length) + '</span></a>' +
      b.chapters.map(function (c) {
        return '<a href="#book/' + slug + '/' + c.id + '" class="' + (cur === c.id ? 'on' : '') + '">' + esc(c.name) + ' <span>' + toAr(c.n) + '</span></a>';
      }).join('');

    mount('<div class="hd-head"><div class="hd-ref"><a href="#books" style="color:var(--pearl3)">الكتب الستة</a><span>/</span><span>' + esc(b.title) + '</span></div>' +
      '<h1>' + esc(b.title) + '</h1><p class="lead" style="margin-top:8px">' + esc(b.author) + ' — ' + toAr(list.length) + ' حديثًا في هذه القائمة.</p></div>' +
      '<div class="split"><aside class="side">' + side + '</aside><div id="hlist">' + rows() + '</div></div>' +
      (list.length > state.n ? '<div style="text-align:center;margin-top:18px"><button class="btn ghost" id="more">المزيد من الأحاديث</button></div>' : ''));

    var more = document.getElementById('more');
    if (more) more.addEventListener('click', function () {
      state.n += 30;
      document.getElementById('hlist').innerHTML = rows();
      if (state.n >= list.length) more.remove();
    });
  }

  async function hadith(id) {
    loading();
    var slug = slugFromId(id);
    var d, m;
    try { d = await bookData(slug); m = await meta(); } catch (e) { return fail(e.message); }
    var idx = -1;
    d.hadiths.forEach(function (h, i) { if (h.id === id) idx = i; });
    if (idx < 0) return fail('الحديث غير موجود في هذه المختارات');
    var h = d.hadiths[idx], b = m.books.filter(function (x) { return x.slug === slug; })[0];
    var c = b.chapters.filter(function (x) { return x.id === h.c; })[0];
    var prev = d.hadiths[idx - 1], next = d.hadiths[idx + 1];
    var saved = BM.has(h.id);

    mount('<div class="hd-head">' +
        '<div class="hd-ref"><a href="#books" style="color:var(--pearl3)">الكتب الستة</a><span>/</span>' +
        '<a href="#book/' + slug + '" style="color:var(--pearl3)">' + esc(b.title) + '</a><span>/</span><span>حديث ' + toAr(h.n) + '</span></div>' +
        '<h1 style="font-size:clamp(26px,3.2vw,38px)">' + esc(c ? c.name : 'باب') + '</h1>' +
        '<div class="hd-ref" style="margin-top:12px"><span class="tag bu">' + esc(b.title) + '</span><span class="tag">رقم ' + toAr(h.n) + '</span>' +
        '<span class="tag em">' + toAr(h.ch.length + 1) + ' في السند</span></div>' +
      '</div>' +
      '<div class="matn-box"><div class="matn">' + esc(h.m) + '</div>' +
        '<details style="margin-top:20px"><summary style="cursor:pointer;font-size:13.5px;color:var(--pearl3)">النص كاملًا بالسند كما في الكتاب</summary>' +
        '<div class="full">' + esc(h.t) + '</div></details>' +
      '</div>' +
      '<section class="sect"><div class="eyebrow">السند</div><h2 style="font-size:24px;margin:6px 0 14px">من نقله إلى الكتاب</h2>' +
        '<div class="isnad-row">' + isnaHTML(h.ch) + '</div></section>' +
      '<div class="actions">' +
        '<button class="btn primary sm" id="bm">' + (saved ? '★ محفوظ' : '☆ احفظ الحديث') + '</button>' +
        '<button class="btn ghost sm" id="cp">نسخ الرابط</button>' +
        '<button class="btn ghost sm" id="ct">نسخ النص</button>' +
        (prev ? '<a class="btn ghost sm" href="#hadith/' + prev.id + '">السابق</a>' : '') +
        (next ? '<a class="btn ghost sm" href="#hadith/' + next.id + '">التالي</a>' : '') +
      '</div>');

    document.getElementById('bm').addEventListener('click', function () {
      var on = BM.toggle(h.id); this.textContent = on ? '★ محفوظ' : '☆ احفظ الحديث'; toast(on ? 'أُضيف إلى محفوظاتك' : 'أُزيل من المحفوظات');
    });
    document.getElementById('cp').addEventListener('click', function () { copy(location.href, 'نُسخ رابط الحديث'); });
    document.getElementById('ct').addEventListener('click', function () { copy(h.t + '\n— ' + b.title + '، حديث ' + h.n, 'نُسخ نص الحديث'); });
  }
  function copy(text, msg) {
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast(msg); }, function () { toast('تعذّر النسخ'); });
    else toast('النسخ غير متاح');
  }

  async function check(q) {
    var q0 = q ? decodeURIComponent(q) : '';
    mount('<div class="eyebrow">الأحاديث</div><h1>تحقّق من حديث</h1>' +
      '<p class="lead">الصق نصًّا سمعته أو قرأته، ونبحث عنه في ' + 'الكتب الستة' + ' بالمختارات المرقمنة. النتيجة تعني: وُجد نصٌّ مطابق أو قريب، أو لم يُوجد.</p>' +
      '<div class="toolbar"><div class="field"><span class="muted">' + ico('check') + '</span><textarea id="q" rows="3" placeholder="مثال: إنما الأعمال بالنيات">' + esc(q0) + '</textarea></div></div>' +
      '<div class="actions" style="margin-top:0"><button class="btn primary" id="go">ابحث في الكتب</button><button class="btn ghost" id="clr">مسح</button></div>' +
      '<div id="res" style="margin-top:26px"></div>');
    var ta = document.getElementById('q');
    var run = function () { doCheck(ta.value); };
    document.getElementById('go').addEventListener('click', run);
    document.getElementById('clr').addEventListener('click', function () { ta.value = ''; document.getElementById('res').innerHTML = ''; ta.focus(); });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(); } });
    if (q0) run();
  }
  var SEARCH = null;
  async function doCheck(text) {
    var res = document.getElementById('res');
    var nq = norm(text);
    if (nq.length < 4) { res.innerHTML = '<div class="note">اكتب أربع كلمات أو أكثر لنبحث بجدوى.</div>'; return; }
    res.innerHTML = '<div class="empty"><b>نبحث…</b><span class="muted">نحمّل فهرس الأحاديث أول مرة فقط</span></div>';
    var idx, m;
    try { idx = SEARCH || (SEARCH = await getJSON('search2%20(2).json')); m = await meta(); } catch (e) { return res.innerHTML = '<div class="note">تعذّر تحميل الفهرس.</div>'; }
    var words = nq.split(' ').filter(function (w) { return w.length > 2; });
    var hits = [];
    for (var i = 0; i < idx.length; i++) {
      var s = idx[i].s, score = 0, ok = true;
      for (var j = 0; j < words.length; j++) { if (s.indexOf(words[j]) > -1) score++; else { ok = false; break; } }
      if (ok && score) hits.push({ h: idx[i], score: score });
    }
    hits.sort(function (a, b) { return b.score - a.score || a.h.s.length - b.h.s.length; });
    var top = hits.slice(0, 30);
    var bname = function (slug) { var b = m.books.filter(function (x) { return x.slug === slug; })[0]; return b ? b.title : slug; };
    if (!top.length) {
      res.innerHTML = '<div class="empty"><b>لم نجد هذا النص في المختارات</b><span class="muted">جرّب كلمات أقل أو صياغة أقرب. وعدم الوجود هنا لا يعني الحكم على الحديث؛ فالمختارات ليست كل الكتب.</span></div>';
      return;
    }
    res.innerHTML = '<div class="hd-ref" style="margin-bottom:14px"><span class="tag em">' + toAr(hits.length) + ' نتيجة</span><span>الأقرب أولًا</span></div>' +
      top.map(function (x) {
        var h = x.h;
        return '<a class="hrow" href="#hadith/' + h.i + '"><div class="top"><span>' + esc(bname(h.b)) + '</span><span>حديث ' + toAr(h.n) + '</span></div>' +
          '<div class="matn" style="font-family:var(--ui);font-size:14.5px;line-height:1.9;color:var(--pearl2)">' + esc(h.s.slice(0, 220)) + '…</div></a>';
      }).join('');
  }

  var NARR = null;
  async function narrators(q) {
    loading();
    var list;
    try { list = NARR || (NARR = await getJSON('narrators.json')); } catch (e) { return fail(e.message); }
    var q0 = q ? decodeURIComponent(q) : '';
    mount('<div class="eyebrow">الرواة</div><h1>الرواة في الأسانيد</h1>' +
      '<p class="lead">' + toAr(list.length) + ' راويًا ظهروا في أسانيد هذه المختارات. كل اسم هنا مأخوذ من نص السند، وله صفحة تجمع من روى عنهم ومن روى عنه.</p>' +
      '<div class="toolbar"><div class="field"><span class="muted">' + ico('check') + '</span><input id="nq" placeholder="ابحث باسم الراوي" value="' + esc(q0) + '"></div></div>' +
      '<div id="nres"></div>');
    var input = document.getElementById('nq');
    function draw() {
      var t = norm(input.value);
      var f = list.filter(function (n) { return !t || norm(n.name).indexOf(t) > -1; }).slice(0, 60);
      document.getElementById('nres').innerHTML = f.length ? '<div class="grid g3">' + f.map(function (n) {
        return '<a class="card ncard" href="#narrator/' + encodeURIComponent(n.name) + '"><div class="nm">' + esc(n.name) + '</div>' +
          '<div class="ct">' + toAr(n.count) + ' حديثًا في المختارات</div></a>';
      }).join('') + '</div>' : '<div class="empty"><b>لا نتيجة</b></div>';
    }
    input.addEventListener('input', draw);
    draw();
  }

  async function narrator(name) {
    loading();
    var list, n;
    try { list = NARR || (NARR = await getJSON('narrators.json')); } catch (e) { return fail(e.message); }
    var nm = decodeURIComponent(name);
    n = list.filter(function (x) { return x.name === nm; })[0];
    if (!n) return fail('الراوي غير موجود');
    var m = await meta();
    var bname = function (slug) { var b = m.books.filter(function (x) { return x.slug === slug; })[0]; return b ? b.title : slug; };
    var rel = function (arr) {
      return arr.length ? '<div class="rel">' + arr.map(function (p) {
        return '<a href="#narrator/' + encodeURIComponent(p[0]) + '">' + esc(p[0]) + ' <span style="color:var(--pearl3)">' + toAr(p[1]) + '</span></a>';
      }).join('') + '</div>' : '<span class="muted">لم يظهر في هذه المختارات</span>';
    };
    var hs = (n.h || []).slice(0, 20).map(function (id) {
      var slug = slugFromId(id);
      return '<a class="hrow" href="#hadith/' + id + '"><div class="top"><span>' + esc(bname(slug)) + '</span><span>حديث ' + toAr(id.slice(2)) + '</span></div>' +
        '<div class="snad" style="margin-top:0">افتح الحديث وسنده</div></a>';
    }).join('');
    mount('<div class="hd-head"><div class="hd-ref"><a href="#narrators" style="color:var(--pearl3)">الرواة</a><span>/</span><span>' + esc(n.name) + '</span></div>' +
        '<h1 style="font-family:var(--serif)">' + esc(n.name) + '</h1>' +
        '<div class="hd-ref" style="margin-top:10px"><span class="tag em">' + toAr(n.count) + ' حديثًا</span><span class="tag">من أسانيد المختارات</span></div></div>' +
      '<div class="grid g2">' +
        '<div class="card"><div class="k">يروي عنهم</div><h3 style="font-size:17px;margin:6px 0 12px">من فوقه في السند</h3>' + rel(n.up || []) + '</div>' +
        '<div class="card"><div class="k">يروي عنهم عنه</div><h3 style="font-size:17px;margin:6px 0 12px">من تحته في السند</h3>' + rel(n.down || []) + '</div>' +
      '</div>' +
      '<section class="sect"><div class="sect-head"><div><div class="eyebrow">أحاديثه</div><h2 style="font-size:24px">من الأحاديث التي مرّ فيها</h2></div></div>' +
      (hs || '<div class="empty"><b>لا أحاديث</b></div>') + '</section>' +
      '<div class="note" style="margin-top:22px">هذه الصفحة مبنية على مواضع الاسم في الأسانيد داخل المختارات، لا على ترجمة كاملة للراوي؛ فالأسماء قد تتشابه، والحكم على الراوي له كتبه.</div>');
  }

  var WIRD = null;
  async function wird() {
    loading();
    var w, i = 0;
    try { w = WIRD || (WIRD = await getJSON('wird.json')); } catch (e) { return fail(e.message); }
    i = dayIndex(w.length);
    var h = w[i];
    var draw = function (h) {
      document.getElementById('wbox').innerHTML = '<div class="hd-ref"><span class="tag bu">' + esc(h.bt) + '</span><span>حديث ' + toAr(h.n) + '</span></div>' +
        '<div class="matn">' + esc(h.m) + '</div>' +
        '<div class="actions"><a class="btn primary sm" href="#hadith/' + h.i + '">افتح الحديث وسنده</a>' +
        '<button class="btn ghost sm" id="wr">وِرد آخر</button><button class="btn ghost sm" id="wc">نسخ</button></div>';
      document.getElementById('wr').addEventListener('click', function () { draw(w[Math.floor(Math.random() * w.length)]); });
      document.getElementById('wc').addEventListener('click', function () { copy(h.t, 'نُسخ الوِرد'); });
    };
    mount('<div class="eyebrow">تعلّم</div><h1>وِردي</h1>' +
      '<p class="lead">حديث واحد كل يوم، على قدر وقتك. عُد غدًا فتجده غيره.</p>' +
      '<div class="wird-hero" id="wbox" style="margin-top:24px"></div>' +
      '<div class="grid g3" style="margin-top:30px">' +
        '<a class="card" href="#quiz"><div class="card-ico">' + ico('spark') + '</div><h3>اختبر نفسك</h3><p>من أي كتاب هذا الحديث؟ ومن رواه؟ وأكمل السند.</p></a>' +
        '<a class="card" href="#learn"><div class="card-ico">' + ico('terms') + '</div><h3>مصطلحات الحديث</h3><p>السند والمتن والصحيح والحسن… بلغة سهلة.</p></a>' +
        '<a class="card" href="#check"><div class="card-ico">' + ico('check') + '</div><h3>تحقّق من حديث</h3><p>سمعت نصًّا؟ ابحث عنه في الكتب الستة.</p></a>' +
      '</div>');
    draw(h);
  }

  var QZ = null, qi = 0, score = 0, answered = false;
  async function quiz() {
    loading();
    try { QZ = QZ || await getJSON('quiz2%20(3).json'); } catch (e) { return fail(e.message); }
    qi = 0; score = 0; qstep();
  }
  function qstep() {
    if (qi >= QZ.length) {
      return mount('<div class="eyebrow">تعلّم</div><h1>انتهى الاختبار</h1>' +
        '<div class="qcard" style="margin-top:22px;text-align:center"><div style="font-family:var(--serif);font-size:44px">' + toAr(score) + ' / ' + toAr(QZ.length) + '</div>' +
        '<p class="lead" style="margin:10px auto">نتيجتك في هذا الدور. جرّب دورًا آخر بأسئلة مختلفة.</p>' +
        '<div class="actions" style="justify-content:center"><button class="btn primary" id="again">دور جديد</button><a class="btn ghost" href="#learn">رجوع</a></div></div>');
    }
    var q = QZ[qi]; answered = false;
    mount('<div class="eyebrow">تعلّم · اختبر نفسك</div><h1 style="font-size:32px">اختبر نفسك في الحديث</h1>' +
      '<div class="qcard" style="margin-top:22px">' +
        '<div class="hd-ref"><span class="tag">سؤال ' + toAr(qi + 1) + ' من ' + toAr(QZ.length) + '</span><span class="tag em">' + toAr(score) + ' إجابة صحيحة</span></div>' +
        '<h3 style="margin:10px 0 0">' + esc(q.q) + '</h3>' +
        '<div class="qtext">' + esc(q.text) + '</div>' +
        '<div class="opts">' + q.opts.map(function (o, i) { return '<button class="opt" data-i="' + i + '">' + esc(o) + '</button>'; }).join('') + '</div>' +
        '<div class="qprog"><i style="width:' + Math.round(qi / QZ.length * 100) + '%"></i></div>' +
        '<div id="qafter" style="margin-top:18px"></div>' +
      '</div>');
    var again = document.getElementById('again');
    if (again) again.addEventListener('click', function () { qi = 0; score = 0; qstep(); });
    document.querySelectorAll('.opt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (answered) return; answered = true;
        var i = +b.getAttribute('data-i'), right = i === q.a;
        if (right) score++;
        document.querySelectorAll('.opt').forEach(function (x, j) {
          if (j === q.a) x.classList.add('right');
          else if (j === i) x.classList.add('wrong');
        });
        document.getElementById('qafter').innerHTML = '<div class="actions"><button class="btn primary sm" id="nx">' + (qi + 1 >= QZ.length ? 'النتيجة' : 'السؤال التالي') + '</button>' +
          '<a class="btn ghost sm" href="#hadith/' + q.ref + '">افتح الحديث</a></div>' +
          '<div class="note" style="margin-top:14px">' + (right ? 'إجابة صحيحة.' : 'الإجابة الصحيحة: ' + esc(q.opts[q.a])) + '</div>';
        document.getElementById('nx').addEventListener('click', function () { qi++; qstep(); });
      });
    });
  }

  var TERMS = [
    ['السند', 'سلسلة الرواة الموصلة إلى المتن، وهي الطريق التي وصل بها الحديث إلينا.'],
    ['المتن', 'كلام النبي ﷺ الذي ينتهي إليه السند، وهو المقصود من الحديث.'],
    ['الإسناد', 'نسبة الحديث إلى قائله بسلسلة الرواة، ويُطلق أيضًا على السند نفسه.'],
    ['الصحيح', 'ما اتصل سنده بنقل العدل الضابط عن مثله إلى منتهاه، بلا شذوذ ولا علة قادحة.'],
    ['الحسن', 'كالصحيح لكن يخفّ ضبط بعض رواته، فيبقى مقبولًا.'],
    ['الضعيف', 'ما لم يجتمع فيه شرط الصحيح ولا الحسن، لفقد اتصال أو عدالة أو ضبط.'],
    ['الموضوع', 'المكذوب على النبي ﷺ، وهو شرّ ما يُروى ولا يجوز نسبته إليه.'],
    ['المتواتر', 'ما رواه جمع كثير في كل طبقة يستحيل تواطؤهم على الكذب.'],
    ['الآحاد', 'ما لم يبلغ حدّ التواتر، ويفيد الظن ويُعمل به في الأحكام.'],
    ['المرفوع', 'ما أُضيف إلى النبي ﷺ قولًا أو فعلًا أو تقريرًا.'],
    ['الموقوف', 'ما أُضيف إلى الصحابي من قول أو فعل.'],
    ['المقطوع', 'ما أُضيف إلى التابعي ومن بعده.'],
    ['الجرح والتعديل', 'علم يُبحث فيه عن أحوال الرواة: من تُقبل روايته ومن تُردّ ولماذا.'],
    ['العِلّة', 'سبب خفيّ يقدح في صحة الحديث مع أن ظاهره السلامة.']
  ];
  function learn() {
    var bm = BM.get();
    mount('<div class="eyebrow">تعلّم</div><h1>تعلّم الحديث</h1>' +
      '<p class="lead">ثلاثة أبواب قصيرة: وِرد يومي، ومصطلحات الحديث، واختبار في الأسانيد.</p>' +
      '<div class="grid g3" style="margin-top:26px">' +
        '<a class="card" href="#wird"><div class="card-ico">' + ico('moon') + '</div><h3>وِردي</h3><p>حديث واحد كل يوم، على قدر وقتك.</p></a>' +
        '<a class="card" href="#quiz"><div class="card-ico">' + ico('spark') + '</div><h3>اختبر نفسك</h3><p>أسئلة مولّدة من نصوص الأحاديث وأسانيدها.</p></a>' +
        '<a class="card" href="#check"><div class="card-ico">' + ico('check') + '</div><h3>تحقّق من حديث</h3><p>هل هذا النص في الكتب الستة؟</p></a>' +
      '</div>' +
      '<section class="sect"><div class="sect-head"><div><div class="eyebrow">مصطلحات الحديث</div><h2>' + toAr(TERMS.length) + ' مصطلحًا بشرح قصير</h2></div></div>' +
      '<div class="grid g2">' + TERMS.map(function (t) {
        return '<div class="card"><h3 style="font-size:19px;margin-bottom:6px">' + esc(t[0]) + '</h3><p>' + esc(t[1]) + '</p></div>';
      }).join('') + '</div></section>' +
      (bm.length ? '<section class="sect"><div class="sect-head"><div><div class="eyebrow">محفوظاتي</div><h2 style="font-size:24px">' + toAr(bm.length) + ' حديثًا حفظتها</h2></div></div>' +
        '<div class="grid g3">' + bm.slice(-12).reverse().map(function (id) {
          return '<a class="card ncard" href="#hadith/' + id + '"><div class="nm">' + esc(id.toUpperCase()) + '</div><div class="ct">افتح الحديث</div></a>';
        }).join('') + '</div></section>' : ''));
  }

  async function about() {
    var m;
    try { m = await meta(); } catch (e) { return fail(e.message); }
    mount('<div class="eyebrow">عن المنصة</div><h1>حَديثي</h1>' +
      '<p class="lead">منصة شخصية لقراءة حديث النبي ﷺ من الكتب الستة، ومشاهدة سنده راويًا راويًا، والتحقّق من نصّ حديث.</p>' +
      '<div class="about-hero card" style="margin-top:26px;padding:26px">' +
        '<img class="about-photo" src="assets/amer.jpg" alt="عامر كريم" width="180" height="180">' +
        '<div><div class="eyebrow">صاحب المنصة</div><h2 style="margin:8px 0 4px">عامر كريم أحمد</h2>' +
        '<p style="color:var(--pearl2);margin:6px 0 0">Eng. Amer Karim — طالب ومطوّر مصري. هذه المنصة واحدة من مشاريعه: أدوات عربية بسيطة تعمل على الهاتف بلا تعقيد.</p>' +
        '<div class="actions"><a class="btn ghost sm" href="#books">تصفّح الكتب</a><a class="btn ghost sm" href="#wird">وِردي</a></div></div>' +
      '</div>' +
      '<section class="sect"><div class="sect-head"><div><div class="eyebrow">المصادر</div><h2 style="font-size:26px">من أين جاءت النصوص</h2></div></div>' +
      '<div class="card"><dl class="kv">' +
        m.books.map(function (b) {
          return '<dt>' + esc(b.title) + '</dt><dd>' + esc(b.author) + ' — ' + toAr(b.kept) + ' حديثًا في المختارات من ' + toAr(b.total) + ' في النسخة المرقمنة.</dd>';
        }).join('') +
      '</dl></div></section>' +
      '<section class="sect"><div class="note">' +
        '<b>تنبيه لازم:</b> هذه منصة قراءة وعرض، لا مرجع فتوى ولا حكم على الأحاديث. النصوص منقولة من نسخ مرقمنة للكتب الستة، وقد يقع في الترقيم أو في استخراج السند خطأ آلي. ' +
        'ولا تعتمد على الموقع في تصحيح حديث أو تضعيفه؛ فمرجع ذلك كلام أهل العلم وكتبهم. ' +
        'والأسماء في صفحة الرواة مأخوذة من مواضعها في الأسانيد، وقد يشتبه اسم بغيره، فارجع إلى كتب الرجال.' +
      '</div></section>' +
      '<section class="sect"><div class="sect-head"><div><div class="eyebrow">كيف بُني</div><h2 style="font-size:26px">عمل يدوي وبيانات مفتوحة</h2></div></div>' +
      '<div class="grid g2">' +
        '<div class="card"><h3 style="font-size:18px">البيانات</h3><p>نصوص الكتب الستة وأبوابها من نسخ مرقمنة متاحة للعامة، ثم اخترنا ' + toAr(m.totalHadith) + ' حديثًا موزّعة على الأبواب، واستخرجنا السند من نص كل حديث آليًا.</p></div>' +
        '<div class="card"><h3 style="font-size:18px">الواجهة</h3><p>صفحات ثابتة سريعة، بلا حساب ولا تتبّع، تعمل على الهاتف. الهوية البصرية: عقيق داكن، وعنّابي، ولؤلؤي، وزمرّدي.</p></div>' +
      '</div></section>');
  }

  /* ---------- router ---------- */
  var ROUTES = { home: home, books: books, book: book, hadith: hadith, check: check, narrators: narrators,
    narrator: narrator, wird: wird, quiz: quiz, learn: learn, about: about };

  function route() {
    var raw = location.hash.replace(/^#/, '') || 'home';
    var parts = raw.split('/');
    var name = parts[0] || 'home';
    var fn = ROUTES[name] || home;
    setNav(name === 'book' || name === 'hadith' ? 'books' : (name === 'narrator' ? 'narrators' : (name === 'wird' || name === 'quiz' ? 'learn' : name)));
    try { fn(parts[1], parts[2]); } catch (e) { fail(e.message); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
