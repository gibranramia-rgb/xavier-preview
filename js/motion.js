/* The Xavier. Motion, the suite explorer and form wiring.
   Scroll concept: the lights come on. The hero's windows light up, as a clip on larger screens
   and a fade on phones. Rooms open quickly as you reach them, and the suites and the form never wait. */

(function () {
  'use strict';

  /* The head's safety net strips .js if this file has not run within a few seconds (a CDN
     that stalls holds every deferred script behind it). If it does turn up late, put the
     scripted page back: everything below works from .js. */
  document.documentElement.classList.add('js', 'motion-ready');
  document.documentElement.classList.remove('no-motion');

  /* ------------------------------------------------------------------
     Where a viewing request goes, the same way The Fleming's form works:
     1. EMAIL_ENDPOINT: FormSubmit emails it to AFO and sends the visitor a
        confirmation. Free, no account. The first request triggers one email to
        AFO with an "Activate Form" button; until that is clicked nothing arrives.
     2. FORM_ENDPOINT (optional): a Google Apps Script web app that also saves each
        request as a row in a Google Sheet AFO owns. Leave it empty to skip it.
        Setup is at the top of apps-script/Code.gs.
     Either one landing counts as sent. If both fail, the visitor is told to call
     or text, and nothing is lost silently.
  ------------------------------------------------------------------ */
  var EMAIL_ENDPOINT = '';
  var FORM_ENDPOINT = '';

  var LEASING_EMAIL = 'afoproperties@gmail.com';

  var verifyMode = window.location.search.indexOf('verify') !== -1;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = window.matchMedia('(max-width: 760px)').matches;
  var still = verifyMode || reduced;

  /* ---------------- sticky header ---------------- */

  var head = document.querySelector('.site-head');
  var hero = document.querySelector('.hero');
  /* the night sections under the hero: over these the header goes dark with them, instead of
     laying a pale frosted band across the night that reads as a grey stripe */
  var nights = Array.prototype.slice.call(document.querySelectorAll('.on-dark:not(.hero)'));
  function setHead() {
    if (!head || !hero) return;
    /* solid before the slogan slides under the menu, so the links stay readable */
    var word = hero.querySelector('.hero-body');
    var limit = (word ? word.getBoundingClientRect().top + window.scrollY : hero.offsetHeight) - head.offsetHeight - 10;
    head.classList.toggle('is-solid', window.scrollY > limit);
    head.classList.toggle('has-left', window.scrollY > 24);
    var probe = head.getBoundingClientRect().bottom / 2;
    var dark = nights.some(function (s) {
      var r = s.getBoundingClientRect();
      return r.top <= probe && r.bottom > probe;
    });
    head.classList.toggle('on-night', dark);
  }
  var headQueued = false;
  function queueHead() {
    if (headQueued) return;
    headQueued = true;
    requestAnimationFrame(function () { headQueued = false; setHead(); });
  }
  setHead();
  window.addEventListener('scroll', queueHead, { passive: true });
  window.addEventListener('resize', queueHead, { passive: true });

  /* phones: the header steps aside on the way down, and the bar steps aside at the form */
  var phone = window.matchMedia('(max-width: 760px)');
  var lastY = window.scrollY;
  var quietUntil = 0;
  window.addEventListener('scroll', function () {
    if (!head) return;
    var y = window.scrollY;
    var moved = y - lastY;
    if (Math.abs(moved) < 6) return;
    lastY = y;
    if (head.classList.contains('menu-open')) return;
    var down = moved > 0 && y > window.innerHeight * 0.6;
    head.classList.toggle('is-tucked', phone.matches && down && Date.now() > quietUntil);
  }, { passive: true });

  /* phones: the Menu button and its sheet. Registered before the page-wide anchor handler
     further down, so a tap on a section closes the sheet (and gives the page its scroll back)
     before that handler starts the jump. */
  var menuBtn = document.querySelector('.head-menu');
  var sheet = document.getElementById('menu-sheet');
  function setMenu(open) {
    if (!menuBtn || !sheet || !head) return;
    document.documentElement.classList.toggle('menu-open', open);
    head.classList.toggle('menu-open', open);
    head.classList.remove('is-tucked');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.querySelector('span').textContent = open ? 'Close' : 'Menu';
    /* while the sheet is open, the page and the call bar behind it are out of reach */
    var main = document.getElementById('main');
    var foot = document.querySelector('footer');
    var bar = document.querySelector('.action-bar');
    [main, foot, bar].forEach(function (el) { if (el) el.inert = open; });
  }
  if (menuBtn && sheet) {
    menuBtn.addEventListener('click', function () {
      setMenu(!head.classList.contains('menu-open'));
    });
    sheet.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    var brandLink = head.querySelector('.brand');
    if (brandLink) brandLink.addEventListener('click', function () { setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (!head.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { setMenu(false); menuBtn.focus(); return; }
      /* Tab cycles between the Menu button and the links in the sheet, and nothing else */
      if (e.key !== 'Tab') return;
      var stops = [menuBtn].concat(Array.prototype.slice.call(sheet.querySelectorAll('a')));
      var at = stops.indexOf(document.activeElement);
      if (e.shiftKey && at <= 0) { e.preventDefault(); stops[stops.length - 1].focus(); }
      else if (!e.shiftKey && (at === stops.length - 1 || at === -1)) { e.preventDefault(); stops[0].focus(); }
    });
    phone.addEventListener('change', function (e) { if (!e.matches) setMenu(false); });
  }

  var bar = document.querySelector('.action-bar');
  var formSection = document.getElementById('enquire');
  if (bar && formSection && window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      bar.classList.toggle('is-away', e.isIntersecting || e.boundingClientRect.bottom < 0);
    }, { rootMargin: '0px 0px -20% 0px' }).observe(formSection);
  }

  /* ---------------- the windows come on ---------------- */

  (function heroClip() {
    var root = document.documentElement;
    var video = document.getElementById('hero-video');
    if (!video || !hero) return;
    var lit = hero.querySelector('.h-lit');
    if (!root.classList.contains('will-dusk')) {
      video.remove();
      if (root.classList.contains('will-fade')) {
        /* phones: both stills decoded, a moment of dusk, then the dark one fades away */
        var dark = hero.querySelector('.h-dark');
        var both = Promise.all([lit, dark].map(function (im) { return im && im.decode ? im.decode().catch(function () {}) : null; }));
        var cutoff = new Promise(function (res) { window.setTimeout(res, 3000); });
        Promise.race([both, cutoff]).then(function () {
          window.setTimeout(function () { root.classList.remove('will-fade'); }, 500);
        });
      }
      return;
    }

    var settled = false;
    function finish() {
      if (settled) return;
      settled = true;
      /* the video holds its last frame until the still is decoded, so nothing flashes */
      var ready = lit && lit.decode ? lit.decode().catch(function () {}) : Promise.resolve();
      ready.then(function () {
        root.classList.remove('will-dusk');
        requestAnimationFrame(function () {
          requestAnimationFrame(function () { hero.classList.remove('is-playing'); });
        });
      });
    }
    var giveUp = window.setTimeout(finish, 4000);
    video.addEventListener('playing', function () {
      /* too late: the page has already gone to the lit still, so the clip must not play
         over it and take the windows dark again */
      if (settled) { video.pause(); return; }
      window.clearTimeout(giveUp);
      hero.classList.add('is-playing');
    });
    video.addEventListener('ended', finish);
    video.addEventListener('error', finish);
    video.src = video.getAttribute('data-src');
    var attempt = video.play();
    if (attempt && attempt.catch) attempt.catch(finish);
  })();

  /* ---------------- the statement ----------------
     One sentence, split into words so each can come up on its own. The last few words
     (data-lit says how many) land in the amber, so the sentence finishes on the fact
     that sells the building. Without JS the CSS leaves every word at full opacity. */

  /* `statement`, not `say`: the form below has a function called say(), and a variable of
     the same name in this scope replaced it, so every form message threw instead of showing */
  var statement = document.querySelector('.say');
  if (statement) {
    var lit = parseInt(statement.getAttribute('data-lit'), 10) || 0;
    var words = statement.textContent.trim().split(/\s+/);
    statement.textContent = '';
    words.forEach(function (w, i) {
      var span = document.createElement('span');
      span.className = 'w' + (i >= words.length - lit ? ' lit' : '');
      span.textContent = w;
      statement.appendChild(span);
      if (i < words.length - 1) statement.appendChild(document.createTextNode(' '));
    });
  }

  /* ---------------- reveals ---------------- */

  var risers = Array.prototype.slice.call(document.querySelectorAll('.rise, .open'));

  function revealAll() {
    risers.forEach(function (el) { el.classList.add('is-in'); });
  }

  if (still || !window.gsap || !window.ScrollTrigger) {
    revealAll();
  } else {
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll('.rise').forEach(function (el) {
      gsap.to(el, {
        opacity: 1, y: 0, duration: 0.5, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 94%', once: true },
        onComplete: function () { gsap.set(el, { clearProps: 'transform,opacity' }); el.classList.add('is-in'); }
      });
    });

    document.querySelectorAll('.open').forEach(function (el) {
      gsap.to(el, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 96%', once: true },
        onComplete: function () { el.classList.add('is-in'); gsap.set(el, { clearProps: 'clipPath' }); }
      });
    });

    /* the one scrubbed moment on the page: the sentence lights up as you read it */
    if (statement) {
      gsap.to(statement.querySelectorAll('.w'), {
        opacity: 1, ease: 'none', stagger: 1,
        scrollTrigger: {
          trigger: statement,
          start: 'top 78%',
          end: 'bottom 62%',
          scrub: 0.6
        }
      });
    }
  }
  if ((still || !window.gsap || !window.ScrollTrigger) && statement) statement.classList.add('is-in');

  /* ---------------- smooth scroll ---------------- */

  var lenis = null;
  if (!still && !narrow && window.Lenis) {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
  }

  /* ---------------- horizontal tracks, without the scroll trap ----------------
     A sideways scroller inside a Lenis page is a trap if you hand Lenis
     `data-lenis-prevent`: Lenis then ignores EVERY wheel event over the element,
     vertical included, so the page dead-stops under the cursor. These tracks are
     full width, so that killed scrolling across most of the viewport.

     Instead, read the axis. Sideways intent drives the track and stops there;
     anything else is left alone and bubbles up to Lenis, which scrolls the page.
     At either end of the track the page takes over again, so you are never stuck. */

  /* The Questions track reads the axis itself: see the wheel handler in the carousel block
     at the foot of this file. */

  function goTo(target) {
    var offset = head ? -head.offsetHeight : 0;
    /* a jump to a section keeps the header in place, so the section lands under it */
    quietUntil = Date.now() + 1800;
    if (head) head.classList.remove('is-tucked');
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(target, { offset: offset });
    } else {
      var y = target.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      goTo(target);
      if (history.replaceState) history.replaceState(null, '', id);
      /* Preventing the default jump also kept focus where it was, so a keyboard user who
         took the skip link was still standing on it. Hand focus to the section, without a
         second scroll fighting the smooth one. */
      if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });
    });
  });

  /* ---------------- suite explorer ----------------
     One accordion in two shapes (see the CSS for the long version). Stacked and opened by
     tap everywhere; from 900px with a real pointer the open layout stands beside the other
     three. Both open on click and hold that state: side by side, one card is always open. */

  var typesRow = document.querySelector('.types-grid');
  var cards = typesRow ? Array.prototype.slice.call(typesRow.querySelectorAll('.type-card')) : [];

  function refresh() {
    if (lenis) lenis.resize();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }

  /* From 900px with a real pointer the open card stands beside the list of the others. */
  var sideways = window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');

  /* Opening a bar pushes everything under it down the page. If the bar you tapped was near
     the bottom of the screen its contents open off-screen, so bring the bar up under the
     header and let the body unfold into the space below it. */
  /* `top` is where the bar will sit once the card above it has finished closing, measured
     before the animation starts (see the click handler). Measuring it live, mid-collapse,
     read the old position, and the page scrolled 600-1,400px past the bar. */
  function bringUp(top) {
    if (sideways.matches) return;
    var rest = head ? head.offsetHeight + 12 : 12;
    if (top >= rest && top < window.innerHeight * 0.45) return;
    var y = top + window.pageYOffset - rest;
    if (lenis) lenis.scrollTo(y); else window.scrollTo({ top: y, behavior: still ? 'auto' : 'smooth' });
  }

  function setOpen(card, open) {
    card.classList.toggle('is-open', open);
    var spine = card.querySelector('.tc-spine');
    if (spine) spine.setAttribute('aria-expanded', String(open));
    var inner = card.querySelector('.tc-inner');
    /* a closed card's links are hidden, so they must not take Tab either; the spine is
       what a keyboard opens it with */
    if (inner) inner.inert = !open;
  }

  /* side by side there is always exactly one card open: the one already open, else the first */
  function ensureOne() {
    if (!sideways.matches || !cards.length) return;
    var shown = cards.filter(function (c) { return c.classList.contains('is-open'); })[0] || cards[0];
    cards.forEach(function (c) { setOpen(c, c === shown); });
  }

  /* Side by side, the change reads as one move to the left: the row you clicked heads for the
     open place, the old plan clears, the new one settles in behind it, and the rows that
     are left slide to make room for the one coming back. The page is put in its final state
     first and only drawn from the old one, so a second click part way through is safe. */
  var EASE = 'cubic-bezier(0.22, 0.68, 0.24, 1)';
  var moves = [], ghosts = [];
  function settle() {
    moves.forEach(function (m) { m.cancel(); });
    ghosts.forEach(function (g) { g.remove(); });
    moves = []; ghosts = [];
  }
  function move(el, frames, ms, delay) {
    if (!el) return null;
    var m = el.animate(frames, { duration: ms, delay: delay || 0, easing: EASE, fill: 'backwards' });
    moves.push(m);
    return m;
  }
  function ghostOf(el) {
    var g = el.cloneNode(true);
    g.classList.add('tc-ghost');
    g.setAttribute('aria-hidden', 'true');
    g.removeAttribute('id'); g.removeAttribute('aria-controls');
    g.inert = true;
    Array.prototype.forEach.call(g.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
    ghosts.push(g);
    return g;
  }
  function leave(g, frames) {
    var m = g.animate(frames, { duration: 170, easing: 'ease-out', fill: 'forwards' });
    moves.push(m);
    m.onfinish = function () { g.remove(); };
  }
  function swapTo(card) {
    settle();
    var prev = cards.filter(function (c) { return c.classList.contains('is-open'); })[0];
    var show = function () { cards.forEach(function (c) { setOpen(c, c === card); }); };
    if (still || !prev || !card.animate) { show(); return; }

    var was = cards.map(function (c) { return c.getBoundingClientRect(); });
    var from = was[cards.indexOf(card)];
    var oldList = prev.querySelector('.suite-list');
    var scrolled = oldList ? oldList.scrollTop : 0;
    var oldBody = ghostOf(prev.querySelector('.tc-inner'));
    var oldRow = ghostOf(card.querySelector('.tc-spine'));
    show();

    /* leaving: the old layout fades where it stood, the clicked row moves off to the left */
    var grid = typesRow.getBoundingClientRect();
    oldRow.style.left = (from.left - grid.left) + 'px';
    oldRow.style.top = (from.top - grid.top) + 'px';
    oldRow.style.width = from.width + 'px';
    oldRow.style.height = from.height + 'px';
    card.appendChild(oldBody);
    typesRow.appendChild(oldRow);
    var ghostList = oldBody.querySelector('.suite-list');
    if (ghostList) ghostList.scrollTop = scrolled;
    leave(oldBody, [{ opacity: 1 }, { opacity: 0 }]);
    leave(oldRow, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-36px)' }]);

    /* arriving: the plan, then the text in reading order. The plate and the button are the
       same in every layout, so they hold still and the panel never blinks. */
    var list = card.querySelector('.suite-list');
    if (list) list.scrollTop = 0;
    move(card.querySelector('.fp'), [{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }], 620, 140);
    ['.tc-head', '.tc-desc', '.suite-list', '.tc-chips', '.tc-note'].forEach(function (q, i) {
      move(card.querySelector(q), [{ opacity: 0, transform: 'translateX(20px)' }, { opacity: 1, transform: 'none' }], 520, 150 + i * 45);
    });

    /* the list: rows that moved slide, and the one coming back fades into its place */
    var filled = false;
    cards.forEach(function (c, i) {
      if (c === card) return;
      var now = c.getBoundingClientRect();
      if (c === prev) { filled = Math.abs(now.top - from.top) < 2; return; }
      var dy = was[i].top - now.top;
      if (Math.abs(dy) > 1) move(c, [{ transform: 'translateY(' + dy + 'px)', zIndex: 1 }, { transform: 'none', zIndex: 1 }], 560);
    });
    if (!filled) move(prev, [{ opacity: 0 }, { opacity: 1 }], 420, 160);
    Array.prototype.forEach.call(prev.querySelector('.tc-spine').children, function (n) {
      move(n, [{ opacity: 0, transform: 'translateX(-20px)' }, { opacity: 1, transform: 'none' }], 520, 180);
    });
  }

  cards.forEach(function (card) {
    var spine = card.querySelector('.tc-spine');
    if (spine) spine.addEventListener('click', function () {
      if (sideways.matches) {
        /* clicking the open card keeps it open; clicking another moves the opening there */
        if (card.classList.contains('is-open')) return;
        swapTo(card);
        return;
      }
      var open = !card.classList.contains('is-open');
      /* Where will this bar land? Lay the accordion out in its final state with transitions
         off, read the bar's position, then put it back and let it animate from there. */
      var land = 0;
      if (open) {
        var prev = cards.filter(function (c) { return c.classList.contains('is-open'); });
        cards.forEach(function (c) { c.style.transition = 'none'; c.classList.toggle('is-open', c === card); });
        land = card.getBoundingClientRect().top;
        cards.forEach(function (c) { c.classList.toggle('is-open', prev.indexOf(c) !== -1); });
        void typesRow.offsetHeight;
        cards.forEach(function (c) { c.style.transition = ''; });
      }
      /* one at a time: that is what makes it an accordion rather than four drawers */
      cards.forEach(function (other) { if (other !== card) setOpen(other, false); });
      setOpen(card, open);
      refresh();
      if (open) bringUp(land);
    });

    /* the page is a different length once the bar has finished moving */
    card.addEventListener('transitionend', function (e) {
      if (e.target === card && e.propertyName === 'grid-template-rows') refresh();
    });

    /* Side by side the open card has a fixed height and the Den's list is seventeen
       rows, so the list scrolls inside it. Lenis listens on the window, so without this the
       wheel over the list scrolls the page instead. Handled by capability rather than with
       a blanket data-lenis-prevent: the list takes the event only while it still has
       somewhere to go in that direction, and hands the page straight back at either end. */
    var list = card.querySelector('.tc-more .suite-list');
    if (list) list.addEventListener('wheel', function (e) {
      if (!sideways.matches) return;
      var room = list.scrollHeight - list.clientHeight;
      if (room < 2) return;
      var up = e.deltaY < 0 && list.scrollTop > 0;
      var down = e.deltaY > 0 && list.scrollTop < room - 1;
      if (!up && !down) return;
      list.scrollTop += e.deltaY;
      e.preventDefault();
      e.stopPropagation();
    }, { passive: false });
  });

  /* the open card carries across a change of shape; side by side, one is always open */
  if (sideways.addEventListener) sideways.addEventListener('change', function () {
    settle();
    ensureOne();
    refresh();
  });
  cards.forEach(function (c) { setOpen(c, c.classList.contains('is-open')); });
  ensureOne();

  /* a click anywhere on a suite's line opens its cut sheet, the same as its number does */
  Array.prototype.slice.call(document.querySelectorAll('.suite-list tbody tr')).forEach(function (row) {
    row.addEventListener('click', function (e) {
      if (row.classList.contains('is-taken') || e.target.closest('a')) return;
      var link = row.querySelector('th a');
      if (link) window.open(link.href, '_blank', 'noopener');
    });
  });

  /* signed suites: list their numbers in data-taken on the suites section */
  (function markTaken() {
    var section = document.getElementById('suites');
    var taken = section ? (section.getAttribute('data-taken') || '').split(/[\s,]+/).filter(Boolean) : [];
    if (!taken.length) return;
    cards.forEach(function (card) {
      var rows = Array.prototype.slice.call(card.querySelectorAll('tr[data-no]'));
      if (!rows.length) return;
      var left = 0;
      rows.forEach(function (row) {
        if (taken.indexOf(row.getAttribute('data-no')) === -1) { left++; return; }
        row.classList.add('is-taken');
        row.lastElementChild.textContent = 'Taken';
      });
      if (left === rows.length) return;
      var count = card.querySelector('.tc-count');
      if (count) count.textContent = left;
      var spineCount = card.querySelector('.tc-spine-count');
      if (spineCount) spineCount.textContent = left ? left + ' left' : 'All taken';
    });
  })();


  /* ---------------- the form ---------------- */

  var form = document.getElementById('enquiry-form');
  var msg = document.getElementById('form-msg');
  var done = document.getElementById('form-done');
  if (!form || !msg) return;

  /* each layout's button selects that layout in the form */
  document.querySelectorAll('[data-suite]').forEach(function (a) {
    a.addEventListener('click', function () {
      var select = form.elements['suite_type'];
      if (select) select.value = a.getAttribute('data-suite');
    });
  });

  /* spam guard: people never fill the hidden "hp_check" field and take more than
     a few seconds to fill in the form; bots usually do one or the other. The field used to
     be called "website", which browser autofill will happily fill in for a real person,
     whose enquiry was then thanked and thrown away. */
  var formOpenedAt = Date.now();
  var MIN_FILL_MS = 3000;
  var sending = false;

  function say(text) {
    msg.textContent = text;
    msg.hidden = false;
  }

  /* one @, something either side, a dot in the domain, no spaces */
  var EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

  function collect() {
    var data = {};
    ['name', 'email', 'phone', 'suite_type', 'move_in', 'occupants', 'notes'].forEach(function (k) {
      var el = form.elements[k];
      data[k] = el ? String(el.value || '').trim() : '';
    });
    data.parking = form.elements['parking'] && form.elements['parking'].checked ? 'Yes' : 'No';
    data.storage = form.elements['storage'] && form.elements['storage'].checked ? 'Yes' : 'No';
    data.hp_check = form.elements['hp_check'] ? String(form.elements['hp_check'].value || '') : '';
    data.elapsed_ms = String(Date.now() - formOpenedAt);
    data.submitted_at = new Date().toISOString();
    data.page = window.location.href;
    return data;
  }

  function mailtoFallback(data) {
    var lines = [
      'Name: ' + data.name,
      'Phone: ' + data.phone,
      'Email: ' + data.email,
      'Suite type: ' + data.suite_type,
      'Move in: ' + data.move_in,
      'People: ' + data.occupants,
      'Parking: ' + data.parking,
      'Storage unit: ' + data.storage,
      '',
      data.notes
    ].join('\n');
    window.location.href = 'mailto:' + LEASING_EMAIL +
      '?subject=' + encodeURIComponent('Viewing request, The Xavier') +
      '&body=' + encodeURIComponent(lines);
    say('Opening your email so you can send this to AFO Properties. If nothing happens, call or text 902.818.6982.');
  }

  function showDone() {
    form.hidden = true;
    if (done) {
      done.hidden = false;
      var h = done.querySelector('h3');
      if (h) h.focus({ preventScroll: true });
      /* bring the thank-you into view below the header; a bare focus() let Safari park the
         heading under the floating header on phones */
      goTo(done);
    }
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var labels = { name: 'your name', phone: 'a phone number', email: 'your email' };
    var required = ['name', 'phone', 'email'];
    required.forEach(function (k) { form.elements[k].removeAttribute('aria-invalid'); });
    for (var i = 0; i < required.length; i++) {
      var el = form.elements[required[i]];
      if (!el.value.trim()) {
        el.setAttribute('aria-invalid', 'true');
        say('Please add ' + labels[required[i]] + ' so AFO can get back to you.');
        el.focus();
        return;
      }
    }
    var email = form.elements['email'];
    if (!EMAIL_RE.test(email.value.trim())) {
      email.setAttribute('aria-invalid', 'true');
      say('That email address does not look right. Please check it.');
      email.focus();
      return;
    }

    var data = collect();
    var button = form.querySelector('button[type="submit"]');

    /* a bot: thank it and send nothing */
    if (data.hp_check || Number(data.elapsed_ms) < MIN_FILL_MS) {
      form.reset();
      showDone();
      return;
    }

    if (!EMAIL_ENDPOINT && !FORM_ENDPOINT) {
      showDone();
      return;
    }

    if (sending) return;
    sending = true;
    if (button) { button.disabled = true; button.textContent = 'Sending…'; }
    msg.hidden = true;

    Promise.all([toEmail(data), toSheet(data)].map(function (p) {
      return p.then(function () { return true; }, function () { return false; });
    })).then(function (landed) {
      if (landed.indexOf(true) !== -1) {
        form.reset();
        showDone();
      } else {
        say('That did not send. Try again, or call or text 902.818.6982.');
        msg.focus();
      }
      sending = false;
      if (button) { button.disabled = false; button.textContent = 'Book a viewing'; }
    });
  });

  /* gives up after 15 seconds, so a hung service cannot leave the button on "Sending…" */
  function post(url, init) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : null;
    if (ctl) init.signal = ctl.signal;
    return fetch(url, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (timer) clearTimeout(timer);
        return { ok: r.ok, json: j };
      });
    }, function (err) { if (timer) clearTimeout(timer); throw err; });
  }

  /* FormSubmit: AFO gets a table of the answers, with Reply going straight to the visitor,
     and the visitor gets a short confirmation. It answers 200 with success "false" until
     the address is activated, so only success "true" counts. */
  function toEmail(d) {
    if (!EMAIL_ENDPOINT) return Promise.reject(new Error('no email'));
    var payload = {
      _subject: 'Viewing request, The Xavier: ' + d.name,
      _template: 'table',
      _captcha: 'false',
      _replyto: d.email,
      _autoresponse: 'Thanks for getting in touch about The Xavier at 7 Charles Street. ' +
        'AFO Properties has your viewing request and will be in touch soon. ' +
        'If you would rather talk now, call or text 902.818.6982.',
      Name: d.name,
      Phone: d.phone,
      email: d.email,
      'Suite type': d.suite_type || 'Not sure yet',
      'Move in': d.move_in || 'Not sure yet',
      People: d.occupants || 'Not sure yet',
      Parking: d.parking,
      'Storage unit': d.storage,
      Message: d.notes || '-'
    };
    return post(EMAIL_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      var ok = r.json && (r.json.success === true || r.json.success === 'true');
      if (!r.ok || !ok) throw new Error(r.json && r.json.message || 'not sent');
    });
  }

  /* Apps Script answers 200 even when it refuses a submission, so the status alone says
     nothing. Only a reply that reads {"ok": true} counts as saved. */
  function toSheet(d) {
    if (!FORM_ENDPOINT) return Promise.reject(new Error('no sheet'));
    var body = new URLSearchParams();
    Object.keys(d).forEach(function (k) { body.append(k, d[k]); });
    return post(FORM_ENDPOINT, { method: 'POST', body: body }).then(function (r) {
      if (!r.ok || !r.json || r.json.ok !== true) throw new Error('not saved');
    });
  }
})();

/* ---------- questions carousel ----------
   Ported from The Fleming. The card at the track's left stop is the active one: it lifts to
   paper and opens its answer, so the section reads as a row of questions until you ask for
   one. Arrows, swipe, arrow keys and a click on a card all bring that card to the stop. */
(function () {
  var track = document.getElementById('qaTrack');
  if (!track) return;
  var cards = Array.prototype.slice.call(track.querySelectorAll('.qa-card'));
  if (!cards.length) return;

  /* this block is its own IIFE, so the page-wide `still` is not in scope here */
  var reduced = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)
             || location.search.indexOf('verify') > -1;
  var active = -1, tween = 0, raf = 0, settle = 0;

  function padL() { return parseFloat(getComputedStyle(track).paddingLeft) || 0; }
  function maxScroll() { return track.scrollWidth - track.clientWidth; }
  /* clamped, because the last card's snap point sits past the end of the track: its true
     start is 2840 where the track only scrolls to 2777. Clamping is what lets the final
     question be the active one, and it replaces the `target` timer that used to fake it. */
  function startOf(c) { return Math.min(c.offsetLeft - track.offsetLeft - padL(), maxScroll()); }

  /* Near the end of the track several cards clamp to the same scroll position (the track
     cannot scroll far enough to put the last few at the stop), so they tie. A tie goes to
     the card that is already active: otherwise clicking card 8 glided there, and the scroll
     that followed handed the active state straight back to card 7. */
  function nearest() {
    var best = 0, bd = Infinity;
    cards.forEach(function (c, i) {
      var d = Math.abs(startOf(c) - track.scrollLeft);
      if (d < bd) { bd = d; best = i; }
    });
    if (active > -1 && Math.abs(startOf(cards[active]) - track.scrollLeft) <= bd + 2) return active;
    return best;
  }
  function mark(i) {
    if (i === active) return;
    active = i;
    cards.forEach(function (c, n) { c.classList.toggle('is-active', n === i); });
  }

  /* `scroll-snap-type: x mandatory` cancels a native smooth scroll the instant it starts —
     the container re-snaps to where it already is, so `scrollTo({behavior: 'smooth'})` left
     scrollLeft sitting at 0 and the arrows, the arrow keys and a click on a card all did
     nothing visible at all. Measured on this track on 6 December 2026: an instant
     `scrollLeft = 600` landed at 568, the same call with `behavior: 'smooth'` landed at 0.
     So the tween is ours. Snap comes off for the length of it and goes back on the landing,
     which is itself a snap point, so restoring it moves nothing. */
  function glide(to) {
    var from = track.scrollLeft;
    to = Math.max(0, Math.min(to, maxScroll()));
    var dist = to - from;
    if (tween) { cancelAnimationFrame(tween); tween = 0; }
    if (reduced || Math.abs(dist) < 1) {
      track.style.scrollSnapType = '';
      track.scrollLeft = to;
      return;
    }
    track.style.scrollSnapType = 'none';
    var t0 = performance.now();
    var dur = Math.min(640, 240 + Math.abs(dist) * 0.34);
    tween = requestAnimationFrame(function step(now) {
      var p = Math.min(1, (now - t0) / dur);
      track.scrollLeft = from + dist * (1 - Math.pow(1 - p, 3));   /* out-cubic, like --ease */
      if (p < 1) { tween = requestAnimationFrame(step); return; }
      tween = 0;
      track.style.scrollSnapType = '';
    });
  }

  function goTo(i) {
    var c = cards[i];
    if (!c) return;
    mark(i);
    glide(c.offsetLeft - track.offsetLeft - padL());
  }

  track.addEventListener('scroll', function () {
    if (tween) return;                       /* our own tween already said which is active */
    clearTimeout(settle);
    settle = setTimeout(function () { mark(nearest()); }, 90);
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; mark(nearest()); });
  }, { passive: true });

  track.addEventListener('scrollend', function () { if (!tween) mark(nearest()); });

  /* Sideways wheel and trackpad. Up and down belong to the page (Lenis), so only an event
     that is mostly sideways is taken, and at either end of the track it is handed back.
     Leaving it to the browser did not work: with mandatory snap, a trackpad's stream of
     small deltas (15px at a time) snapped back to where it started after every step. So
     snap comes off while the fingers move, the track follows them one to one, and when
     they stop it glides to the nearest card, which puts snap back on. */
  var wheelEnd = 0;
  track.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    var max = maxScroll();
    var next = track.scrollLeft + e.deltaX;
    if (max <= 0 || (next < 0 && track.scrollLeft <= 0) || (next > max && track.scrollLeft >= max - 1)) return;
    e.preventDefault();
    e.stopPropagation();
    if (tween) { cancelAnimationFrame(tween); tween = 0; }
    track.style.scrollSnapType = 'none';
    track.scrollLeft = Math.max(0, Math.min(next, max));
    clearTimeout(wheelEnd);
    wheelEnd = setTimeout(function () { var i = nearest(); mark(i); goTo(i); }, 140);
  }, { passive: false });
  track.removeAttribute('data-lenis-prevent');

  function stepBy(d) { goTo(Math.min(cards.length - 1, Math.max(0, active + d))); }
  document.querySelectorAll('[data-qa-nav]').forEach(function (btn) {
    btn.addEventListener('click', function () { stepBy(btn.getAttribute('data-qa-nav') === 'next' ? 1 : -1); });
  });

  track.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    stepBy(e.key === 'ArrowRight' ? 1 : -1);
  });

  /* A swipe used to land as a click, so the track was made dead for 120ms after every
     scroll event (`.is-moving { pointer-events: none }`). Every new scroll event pushed that
     window out again, which also swallowed a real tap arriving just after a flick. Measuring
     the pointer is exact: a finger that travelled more than a few pixels was a drag. */
  var downX = 0;
  track.addEventListener('pointerdown', function (e) { downX = e.clientX; }, { passive: true });
  cards.forEach(function (c, i) {
    c.addEventListener('click', function (e) {
      if (Math.abs(e.clientX - downX) > 8) return;
      goTo(i);
    });
  });

  mark(0);
  window.addEventListener('resize', function () { if (!tween) mark(nearest()); });
})();
