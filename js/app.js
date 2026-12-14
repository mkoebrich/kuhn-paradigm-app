/* Kuhn Paradigm — offline study notes. Plain JavaScript, no dependencies. */
(function () {
  'use strict';

  var APP_ID = 'kuhn-paradigm-app';
  var SCHEMA_VERSION = 1;
  var STORE_KEY = 'kuhn-paradigm.v1';

  // Reading order: intro, then ch00 … ch15. (The intro file is content/ch-intro.json.)
  var FILES = ['ch-intro.json', 'ch00.json', 'ch01.json', 'ch02.json', 'ch03.json', 'ch04.json',
    'ch05.json', 'ch06.json', 'ch07.json', 'ch08.json', 'ch09.json', 'ch10.json', 'ch11.json',
    'ch12.json', 'ch13.json', 'ch14.json', 'ch15.json'];

  var SIZES = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra large']];

  var chapters = [];   // loaded content, in reading order
  var byId = {};
  var mainEl = document.getElementById('main');
  var pagerEl = document.getElementById('pager');

  /* ---------- tiny DOM helper (never uses innerHTML) ---------- */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === false || v == null) return;
      if (k === 'text') n.textContent = v;
      else if (k === 'class') n.className = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }
  function str(v) { return typeof v === 'string' ? v.trim() : ''; }

  /* ---------- storage ---------- */
  var memory = null;
  function defaults() {
    return { v: 1, read: {}, bookmarks: {}, notes: {}, last: null, settings: { theme: 'auto', size: 'm' } };
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { /* storage blocked */ }
    var s = defaults();
    if (raw) {
      try {
        var p = JSON.parse(raw);
        ['read', 'bookmarks', 'notes'].forEach(function (k) { if (p && typeof p[k] === 'object' && p[k]) s[k] = p[k]; });
        if (p && typeof p.last === 'string') s.last = p.last;
        if (p && p.settings) {
          if (p.settings.theme === 'dark' || p.settings.theme === 'light') s.settings.theme = p.settings.theme;
          if (SIZES.some(function (z) { return z[0] === p.settings.size; })) s.settings.size = p.settings.size;
        }
      } catch (e) { /* corrupt data: start fresh */ }
    }
    return s;
  }
  var state = load();
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
    catch (e) { memory = state; return false; }
  }

  function applySettings() {
    var r = document.documentElement;
    if (state.settings.theme === 'auto') r.removeAttribute('data-theme');
    else r.setAttribute('data-theme', state.settings.theme);
    r.setAttribute('data-size', state.settings.size);
  }

  function bookmarksOf(id) { return Array.isArray(state.bookmarks[id]) ? state.bookmarks[id] : []; }
  function isRead(id) { return state.read[id] === true; }

  /* ---------- content loading ---------- */
  function loadContent() {
    return Promise.all(FILES.map(function (f) {
      return fetch('content/' + f).then(function (r) {
        if (!r.ok) throw new Error(f + ': HTTP ' + r.status);
        return r.json();
      }).catch(function (e) { throw new Error('Could not load content/' + f + ' (' + e.message + ')'); });
    })).then(function (list) {
      chapters = list;
      byId = {};
      list.forEach(function (c) { byId[c.id] = c; });
    });
  }

  function label(c) {
    if (c.id === 'intro') return 'Introduction';
    if (c.id === 'ch00') return 'Preface';
    return 'Chapter ' + c.number;
  }
  function shortLabel(c) {
    if (c.id === 'intro') return 'Intro';
    if (c.id === 'ch00') return 'Preface';
    return String(c.number);
  }

  /* ---------- routing ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    if (h === 'settings') return { name: 'settings' };
    var m = /^c\/([\w-]+)$/.exec(h);
    if (m && byId[m[1]]) return { name: 'chapter', id: m[1] };
    return { name: 'overview' };
  }
  function go(hash) { location.hash = hash; }
  function chapterHash(id) { return '#/c/' + id; }

  function render() {
    var r = route();
    document.getElementById('nav-contents').setAttribute('aria-current', r.name === 'overview' ? 'page' : 'false');
    document.getElementById('nav-settings').setAttribute('aria-current', r.name === 'settings' ? 'page' : 'false');
    mainEl.textContent = '';
    if (r.name === 'chapter') renderChapter(byId[r.id]);
    else if (r.name === 'settings') renderSettings();
    else renderOverview();
    window.scrollTo(0, 0);
    mainEl.focus({ preventScroll: true });
  }

  /* ---------- pager ---------- */
  function pager(prev, next, mid) {
    pagerEl.textContent = '';
    function btn(spec, fallbackText) {
      if (!spec) return el('span', { class: 'btn', 'aria-disabled': 'true', text: fallbackText });
      return el('a', { class: 'btn', href: spec.href, text: spec.text, 'aria-label': spec.aria });
    }
    pagerEl.appendChild(btn(prev, '← Back'));
    if (mid) pagerEl.appendChild(el('span', { class: 'mid', text: mid }));
    pagerEl.appendChild(btn(next, 'Next →'));
  }

  function continueId() {
    return state.last && byId[state.last] ? state.last : chapters[0].id;
  }

  /* ---------- overview ---------- */
  function renderOverview() {
    var total = chapters.length;
    var read = chapters.filter(function (c) { return isRead(c.id); }).length;
    var marked = chapters.filter(function (c) { return bookmarksOf(c.id).length; }).length;
    var pct = Math.round(read / total * 100);

    mainEl.appendChild(el('h1', { text: 'Kuhn Paradigm' }));
    mainEl.appendChild(el('p', { text: 'Study notes on Thomas Kuhn’s “The Structure of Scientific Revolutions”. Paraphrased, not quoted.' }));
    mainEl.appendChild(el('p', { class: 'progress-line', text: read + ' of ' + total + ' read · ' + marked + ' with bookmarks' }));
    mainEl.appendChild(el('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(read), 'aria-label': 'Reading progress' },
      [el('span', { style: 'width:' + pct + '%' })]));

    var ul = el('ul', { class: 'chapter-list' });
    chapters.forEach(function (c) {
      var bm = bookmarksOf(c.id).length;
      var st = [];
      if (isRead(c.id)) st.push('✓ read');
      if (bm) st.push('★ ' + bm);
      if (str(state.notes[c.id])) st.push('✎ note');
      ul.appendChild(el('li', { class: isRead(c.id) ? 'read' : '' }, [
        el('a', { href: chapterHash(c.id) }, [
          el('span', { class: 'num', text: shortLabel(c) }),
          el('span', { class: 'ttl', text: c.title }),
          el('span', { class: 'state', text: st.join(' · ') })
        ])
      ]));
    });
    mainEl.appendChild(ul);

    var cid = continueId();
    var started = !!state.last;
    pager(null, { href: chapterHash(cid), text: started ? 'Continue →' : 'Start →' }, null);
  }

  /* ---------- chapter ---------- */
  function renderChapter(c) {
    state.last = c.id; save();
    var i = chapters.indexOf(c);
    var prev = i > 0 ? chapters[i - 1] : null;
    var next = i < chapters.length - 1 ? chapters[i + 1] : null;

    mainEl.appendChild(el('p', { class: 'eyebrow', text: label(c) }));
    mainEl.appendChild(el('h1', { text: c.title }));
    if (str(c.sourceNote)) mainEl.appendChild(el('p', { class: 'source', text: c.sourceNote }));

    (Array.isArray(c.sections) ? c.sections : []).forEach(function (s, idx) {
      mainEl.appendChild(sectionCard(c, s, idx));
    });

    var concepts = (Array.isArray(c.concepts) ? c.concepts : []).filter(function (k) { return k && str(k.term); });
    if (concepts.length) {
      var box = el('section', { class: 'concepts', 'aria-labelledby': 'concepts-h' });
      box.appendChild(el('h2', { class: 'sec', id: 'concepts-h', text: 'Key concepts' }));
      concepts.forEach(function (k) { box.appendChild(conceptBox(k)); });
      mainEl.appendChild(box);
    }

    if (str(c.reflection)) mainEl.appendChild(reflectionBox(c));

    var readBtn = el('button', { type: 'button', 'aria-pressed': String(isRead(c.id)) });
    function paintRead() {
      readBtn.textContent = isRead(c.id) ? '✓ Marked as read (tap to undo)' : 'Mark as read';
      readBtn.setAttribute('aria-pressed', String(isRead(c.id)));
    }
    readBtn.addEventListener('click', function () {
      if (isRead(c.id)) delete state.read[c.id]; else state.read[c.id] = true;
      save(); paintRead();
    });
    paintRead();
    mainEl.appendChild(el('div', { class: 'row' }, [readBtn]));

    pager(
      { href: prev ? chapterHash(prev.id) : '#/', text: '← Back', aria: prev ? 'Back to ' + label(prev) : 'Back to contents' },
      { href: next ? chapterHash(next.id) : '#/', text: next ? 'Next →' : 'Done ✓', aria: next ? 'Next: ' + label(next) : 'Back to contents' },
      (i + 1) + ' / ' + chapters.length
    );
  }

  function sectionCard(c, s, idx) {
    var card = el('article', { class: 'card' });
    var bmBtn = el('button', { type: 'button', class: 'bm' });
    function paint() {
      var on = bookmarksOf(c.id).indexOf(idx) !== -1;
      bmBtn.textContent = on ? '★ Bookmarked' : '☆ Bookmark';
      bmBtn.setAttribute('aria-pressed', String(on));
      bmBtn.setAttribute('aria-label', (on ? 'Remove bookmark: ' : 'Bookmark: ') + str(s.heading));
    }
    bmBtn.addEventListener('click', function () {
      var list = bookmarksOf(c.id).slice();
      var p = list.indexOf(idx);
      if (p === -1) list.push(idx); else list.splice(p, 1);
      list.sort(function (a, b) { return a - b; });
      if (list.length) state.bookmarks[c.id] = list; else delete state.bookmarks[c.id];
      save(); paint();
    });
    paint();
    card.appendChild(el('div', { class: 'card-head' }, [el('h2', { text: str(s.heading) }), bmBtn]));
    (Array.isArray(s.body) ? s.body : []).forEach(function (p) {
      if (str(p)) card.appendChild(el('p', { text: p }));
    });
    (Array.isArray(s.callouts) ? s.callouts : []).forEach(function (co) {
      if (!co || !str(co.text)) return;
      var type = str(co.type).toLowerCase();
      var cls = { 'key idea': 'key-idea', 'think about it': 'think-about-it', 'word to know': 'word-to-know' }[type] || 'other';
      card.appendChild(el('aside', { class: 'callout ' + cls }, [
        el('span', { class: 'label', text: type || 'note' }),
        el('p', { text: co.text })
      ]));
    });
    return card;
  }

  function splitLinks(s) {
    return str(s).split(/\s*\|\s*|\s*\n\s*/).map(function (u) { return u.trim(); })
      .filter(function (u) { return /^https?:\/\/\S+$/i.test(u); });
  }

  function conceptBox(k) {
    var body = el('div', { class: 'body' });
    if (str(k.shortDefinition)) body.appendChild(el('p', { text: k.shortDefinition }));
    if (str(k.today)) {
      body.appendChild(el('span', { class: 'field', text: 'Today' }));
      body.appendChild(el('p', { text: k.today }));
    }
    var links = splitLinks(k.notes);
    if (links.length) {
      body.appendChild(el('span', { class: 'field', text: 'Sources' }));
      var ul = el('ul', { class: 'sources' });
      links.forEach(function (u) {
        ul.appendChild(el('li', null, [el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u })]));
      });
      body.appendChild(ul);
    }
    return el('details', { class: 'concept' }, [el('summary', { text: k.term }), body]);
  }

  function reflectionBox(c) {
    var ta = el('textarea', { id: 'note-' + c.id, 'aria-describedby': 'note-hint', placeholder: 'Write your notes here…', rows: '6' });
    ta.value = typeof state.notes[c.id] === 'string' ? state.notes[c.id] : '';
    var hint = el('p', { class: 'hint', id: 'note-hint', text: 'Notes are saved on this device only.' });
    var timer = null;
    function commit() {
      clearTimeout(timer);
      var v = ta.value;
      if (v.trim()) state.notes[c.id] = v; else delete state.notes[c.id];
      hint.textContent = save() ? 'Saved on this device.' : 'Could not save: browser storage is unavailable.';
    }
    ta.addEventListener('input', function () { hint.textContent = 'Typing…'; clearTimeout(timer); timer = setTimeout(commit, 600); });
    ta.addEventListener('blur', commit);
    window.addEventListener('hashchange', commit, { once: true });
    return el('section', { class: 'reflection', 'aria-labelledby': 'refl-h' }, [
      el('h2', { id: 'refl-h', text: 'Reflection' }),
      el('p', { text: c.reflection }),
      el('label', { class: 'sr', for: 'note-' + c.id, text: 'Your notes for ' + c.title }),
      ta, hint
    ]);
  }

  /* ---------- export ---------- */
  function buildExport() {
    return {
      app: APP_ID,
      version: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      chapters: chapters.map(function (c) {
        var secs = Array.isArray(c.sections) ? c.sections : [];
        return {
          id: c.id,
          title: c.title,
          notes: typeof state.notes[c.id] === 'string' ? state.notes[c.id] : '',
          bookmarks: bookmarksOf(c.id).filter(function (i) { return secs[i]; })
            .map(function (i) { return { index: i, heading: str(secs[i].heading) }; }),
          read: isRead(c.id)
        };
      })
    };
  }
  function buildText() {
    var d = buildExport();
    var out = ['Kuhn Paradigm — my notes', 'Exported: ' + d.exportedAt, ''];
    var any = false;
    d.chapters.forEach(function (c) {
      if (!c.notes.trim() && !c.bookmarks.length) return;
      any = true;
      out.push('=== ' + c.title + ' ===');
      if (c.read) out.push('[read]');
      if (c.bookmarks.length) out.push('Bookmarks: ' + c.bookmarks.map(function (b) { return b.heading; }).join('; '));
      if (c.notes.trim()) { out.push(''); out.push(c.notes.trim()); }
      out.push('');
    });
    if (!any) out.push('(No notes or bookmarks yet.)');
    return out.join('\n');
  }
  function download(name, mime, text) {
    var blob = new Blob([text], { type: mime + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function stamp() { return new Date().toISOString().slice(0, 10); }

  /* ---------- settings ---------- */
  function renderSettings() {
    mainEl.appendChild(el('h1', { text: 'Settings' }));

    var themeRow = el('div', { class: 'row' });
    [['auto', 'Automatic (follows iPhone)'], ['light', 'Light'], ['dark', 'Dark']].forEach(function (t) {
      themeRow.appendChild(el('button', { type: 'button', 'aria-pressed': String(state.settings.theme === t[0]), text: t[1], onclick: function () {
        state.settings.theme = t[0]; save(); applySettings(); render();
      } }));
    });
    mainEl.appendChild(el('section', { class: 'setting' }, [el('h2', { text: 'Theme' }), themeRow]));

    var sizeRow = el('div', { class: 'row' });
    SIZES.forEach(function (z) {
      sizeRow.appendChild(el('button', { type: 'button', 'aria-pressed': String(state.settings.size === z[0]), text: z[1], onclick: function () {
        state.settings.size = z[0]; save(); applySettings(); render();
      } }));
    });
    mainEl.appendChild(el('section', { class: 'setting' }, [
      el('h2', { text: 'Text size' }), sizeRow,
      el('p', { class: 'preview', text: 'Normal science is research firmly based on past achievements. This is how your text looks.' })
    ]));

    var status = el('p', { class: 'hint', role: 'status', text: '' });
    mainEl.appendChild(el('section', { class: 'setting' }, [
      el('h2', { text: 'Export' }),
      el('p', { text: 'Download your notes, bookmarks and reading progress.' }),
      el('div', { class: 'row' }, [
        el('button', { type: 'button', text: 'Export notes (.txt)', onclick: function () {
          download('kuhn-notes-' + stamp() + '.txt', 'text/plain', buildText()); status.textContent = 'Downloaded .txt file.';
        } }),
        el('button', { type: 'button', text: 'Export data (.json)', onclick: function () {
          download('kuhn-export-' + stamp() + '.json', 'application/json', JSON.stringify(buildExport(), null, 2)); status.textContent = 'Downloaded .json file.';
        } })
      ]),
      status
    ]));

    var rs = el('p', { class: 'hint', role: 'status', text: '' });
    mainEl.appendChild(el('section', { class: 'setting' }, [
      el('h2', { text: 'Reset' }),
      el('p', { text: 'Deletes all notes, bookmarks and progress on this device. Export first if unsure.' }),
      el('div', { class: 'row' }, [el('button', { type: 'button', text: 'Delete all my data', onclick: function () {
        if (!window.confirm('Delete all notes, bookmarks and reading progress on this device?')) return;
        var s = state.settings;
        state = defaults(); state.settings = s; save(); rs.textContent = 'All data deleted.';
      } })]), rs
    ]));

    pager({ href: '#/', text: '← Back', aria: 'Back to contents' }, { href: chapterHash(continueId()), text: 'Next →', aria: 'Continue reading' }, null);
  }

  /* ---------- service worker ---------- */
  function registerSW() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('service-worker.js').catch(function () { /* offline cache optional */ });
    }
  }

  /* ---------- start ---------- */
  applySettings();
  window.addEventListener('hashchange', function () { if (chapters.length) render(); });
  loadContent().then(function () { render(); registerSW(); }).catch(function (e) {
    mainEl.textContent = '';
    mainEl.appendChild(el('div', { class: 'error', role: 'alert' }, [
      el('p', { text: 'The content could not be loaded.' }),
      el('p', { text: e.message }),
      el('button', { type: 'button', text: 'Try again', onclick: function () { location.reload(); } })
    ]));
  });
})();
