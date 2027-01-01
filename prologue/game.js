/* ==========================================================================
   RUM ROAD PROLOGUE: game engine
   Reads CONFIG, SKILLS, CLUES, ITEMS, LOCS and STORY from story.js.

   PACING RULES (handled here, configured in story.js)
   - The player has CONFIG.visitsBeforeNight "stops" (full choices).
   - Going to a location from Main Street spends one stop.
   - At a location (a node with home:true) the player may take up to
     CONFIG.maxSub actions (choices marked sub:true). After that, they must
     leave, or spend another stop to stay and take maxSub more.
   - A choice marked free:true never counts and stays available at the cap.
   - Any choice with an id and once:true disappears after it is taken.
   ========================================================================== */
(function () {
  'use strict';
  const SAVE_KEY = 'rumroad_prologue_v3';
  const $ = id => document.getElementById(id);
  let S = null;          // game state

  /* ---------------------------------------------------------- utilities */
  const d100 = () => Math.floor(Math.random() * 100) + 1;
  function rollDice(spec) {             // '1d3', '2', 2
    if (typeof spec === 'number') return spec;
    const m = String(spec).match(/^(\d+)d(\d+)$/);
    if (!m) return parseInt(spec, 10) || 0;
    let t = 0; for (let i = 0; i < +m[1]; i++) t += Math.floor(Math.random() * +m[2]) + 1;
    return t;
  }
  // The IM Fell English font draws a straight " as a closing quote, so convert to curly quotes.
  function smart(t) {
    t = String(t); let out = '', prev = '';                 // prev = last real character (ignores _ and * markup)
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      const opening = prev === '' || /[\s(\[{\u2014\u2013\u201C\u2018]/.test(prev);
      if (c === '"') out += opening ? '\u201C' : '\u201D';
      else if (c === "'") out += opening ? '\u2018' : '\u2019';
      else out += c;
      if (c !== '_' && c !== '*') prev = c;
    }
    return out;
  }
  function esc(t) { return smart(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function fmtText(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])_(.+?)_(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>');
  }

  /* -------------------------------------------------------------- state */
  function newState() {
    return {
      node: 'title', pregen: null, san: CONFIG.startSan, cash: CONFIG.startCash,
      clues: [], items: [], flags: {}, visited: [],
      stops: 0,          // full choices spent so far
      here: null,        // id of the location the player is at (null = street)
      subs: 0,           // actions taken during the current stop
      notes: [], rolls: [], fresh: []
    };
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
  function load() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null;
      const s = JSON.parse(raw); return (s && STORY.nodes[s.node]) ? s : null; } catch (e) { return null; }
  }
  function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

  /* ---------------------------------------------------------- requirements */
  function meets(req, s) {
    if (!req) return true;
    if (req.who && ![].concat(req.who).includes(s.pregen)) return false;
    if (req.clue && !s.clues.includes(req.clue)) return false;
    if (req.notClue && s.clues.includes(req.notClue)) return false;
    if (req.item && !s.items.includes(req.item)) return false;
    if (req.flag && !s.flags[req.flag]) return false;
    if (req.notFlag && s.flags[req.notFlag]) return false;
    if (req.visited && !s.visited.includes(req.visited)) return false;
    if (req.notVisited && s.visited.includes(req.notVisited)) return false;
    if (req.cash && s.cash < req.cash) return false;
    return true;
  }
  function rawChoices(node, s) {
    return typeof node.choices === 'function' ? node.choices(s) : (node.choices || []);
  }
  function isAvailable(c, s) {
    if (c.id && c.once && s.flags['done_' + c.id]) return false;   // already done: gone for good
    return meets(c.requires, s);
  }
  // Does a location still have at least one action the player could take?
  function locHasContent(home) {
    const n = STORY.nodes[home]; if (!n) return false;
    return rawChoices(n, S).some(c => c.sub && isAvailable(c, S));
  }
  window.locHasContent = locHasContent;
  function atCap(node) {
    return !!(node.home && S.here === node.home && S.subs >= CONFIG.maxSub);
  }

  /* -------------------------------------------------------------- effects */
  function changeSan(n, out) {
    const before = S.san;
    S.san = Math.max(0, Math.min(CONFIG.maxSan, S.san + n));
    if (S.san !== before) {
      out.push({ type: 'san', text: 'Sanity ' + (n > 0 ? '+' : '') + (S.san - before) + '  (now ' + S.san + ')' });
      flash('stat-san', n > 0 ? 'flash-up' : 'flash-down');
    }
  }
  function changeCash(n, out, label) {
    S.cash = Math.max(0, S.cash + n);
    out.push({ type: 'cash', text: (label ? label + ': ' : '') + (n < 0 ? '-' : '+') + fmt(Math.abs(n)) + '  (now ' + fmt(S.cash) + ')' });
    flash('stat-cash', n > 0 ? 'flash-up' : 'flash-down');
  }
  function applyEffects(list, out) {
    (list || []).forEach(e => {
      if (e.arrive) {                       // go to a location: spends a stop
        S.stops++; S.here = e.arrive; S.subs = 0;
        if (!S.visited.includes(e.arrive)) S.visited.push(e.arrive);
      }
      if (e.stay) { S.stops++; S.subs = 0; }   // spend another stop at the same place
      if (e.pregen) S.pregen = e.pregen;
      if (e.san) changeSan(e.san, out);
      if (e.cash) changeCash(e.cash, out);
      if (e.clue && !S.clues.includes(e.clue)) {
        S.clues.push(e.clue); S.fresh.push(e.clue);
        out.push({ type: 'clue', text: 'New clue: ' + CLUES[e.clue].t });
      }
      if (e.item && !S.items.includes(e.item)) {
        S.items.push(e.item); S.fresh.push('item:' + e.item);
        out.push({ type: 'item', text: 'Added to belongings: ' + ITEMS[e.item].t });
      }
      if (e.dropItem) { S.items = S.items.filter(i => i !== e.dropItem); out.push({ type: 'item', text: 'Gave up: ' + ITEMS[e.dropItem].t }); }
      if (e.flag) S.flags[e.flag] = true;
      if (e.visit && !S.visited.includes(e.visit)) S.visited.push(e.visit);
      if (e.note) out.push({ type: 'text', text: e.note });
    });
  }
  function flash(id, cls) {
    const el = $(id); if (!el) return;
    el.classList.remove('flash-up', 'flash-down'); void el.offsetWidth; el.classList.add(cls);
  }

  /* ------------------------------------------------------------ dice rolls */
  function skillCheck(skill, hard) {
    const own = S.pregen && PREGENS[S.pregen].skills[skill];
    const base = own || SKILLS[skill] || 50, target = hard ? Math.floor(base / 2) : base;
    const die = d100(); const ok = die <= target;
    return { kind: 'skill', skill, target, hard: !!hard, die, ok, extreme: die <= Math.floor(target / 5) };
  }
  function sanCheckRoll(def, out) {
    const die = d100(), ok = die <= S.san;
    const loss = rollDice(ok ? (def.pass || 0) : (def.fail || 0));
    const r = { kind: 'san', target: S.san, die, ok, loss };
    if (loss) changeSan(-loss, out);
    if (!ok && def.note) out.push({ type: 'san', text: def.note });
    return r;
  }

  /* -------------------------------------------------------------- scenes */
  function enter(id, keep) {
    let node = STORY.nodes[id];
    if (!node) { console.error('Missing node', id); return; }
    if (node.hub) { S.here = null; S.subs = 0; }        // back on the street
    // redirects (may bounce the player to another scene)
    if (node.redirect) { const r = node.redirect(S); if (r && r !== id) return enter(r, keep); }
    S.node = id;
    S.notes = []; S.rolls = []; S.fresh = [];
    if (keep) { S.notes = keep.notes.slice(); S.rolls = keep.rolls.slice(); S.fresh = keep.fresh.slice(); }
    applyEffects(node.effects, S.notes);
    if (node.sanCheck) S.rolls.push(sanCheckRoll(node.sanCheck, S.notes));
    save(); render(true);
  }

  function choose(choice) {
    const notes = [], rolls = [];
    const fresh = [];
    if (choice.restart) { startOver(true); return; }
    if (choice.disabled) return;
    if (choice.cost) {
      changeCash(-choice.cost, notes);
    }
    if (choice.id && choice.once) S.flags['done_' + choice.id] = true;
    if (choice.sub) S.subs++;                           // one of this stop's actions used
    applyEffects(choice.effects, notes);
    let target = choice.goto;
    if (choice.check) {
      const r = skillCheck(choice.check.skill, choice.check.hard);
      rolls.push(r);
      target = r.ok ? choice.check.pass : choice.check.fail;
    }
    enter(target, { notes, rolls, fresh });
  }

  /* -------------------------------------------------------------- render */
  function timeLabel(node) {
    if (node.time) return node.time;
    const idx = S.here ? S.stops - 1 : S.stops;
    return ['Dusk', 'Dusk deepening', 'Lamplight', 'Night'][Math.max(0, Math.min(idx, 3))];
  }
  function choiceList(node) {
    const list = rawChoices(node, S).filter(c => isAvailable(c, S));
    if (!atCap(node)) return list;
    // Out of actions at this stop: only free choices, staying (another stop), or leaving.
    const out = list.filter(c => c.free);
    if (S.stops < CONFIG.visitsBeforeNight && list.some(c => c.sub)) {
      out.push({
        label: 'Stay a while longer and look into two more things here',
        goto: S.node, effects: [{ stay: true }],
        tag: 'spends stop ' + (S.stops + 1) + ' of ' + CONFIG.visitsBeforeNight
      });
    }
    out.push({ label: 'Back to the street', goto: 'hub' });
    return out;
  }
  function rollHtml(r) {
    const res = r.ok ? '<b class="ok">' + (r.extreme ? 'Extreme success' : 'Success') + '</b>' : '<b class="bad">Failure</b>';
    if (r.kind === 'san') {
      return 'Sanity roll (' + r.target + '): <span class="die">' + r.die + '</span> ' + res + (r.loss ? ' &mdash; lose ' + r.loss + ' SAN' : ' &mdash; you hold steady');
    }
    return esc(r.skill) + (r.hard ? ' (hard)' : '') + ' ' + r.target + ': <span class="die">' + r.die + '</span> ' + res;
  }

  function render(scrollTop) {
    const node = STORY.nodes[S.node];
    $('location').textContent = smart(node.location || '');
    $('title').textContent = smart(node.title || '');
    $('time-val').textContent = timeLabel(node);

    // status
    $('san-val').textContent = S.san;
    $('san-bar').style.width = Math.round(100 * S.san / CONFIG.maxSan) + '%';
    $('stat-san').classList.toggle('low', S.san <= 40);
    $('cash-val').textContent = fmt(S.cash);

    // stop / action budget (only while the player is at a location)
    const bud = $('budget');
    if (S.here) {
      const left = Math.max(0, CONFIG.maxSub - S.subs);
      bud.hidden = false;
      bud.textContent = 'Stop ' + S.stops + ' of ' + CONFIG.visitsBeforeNight + '  \u00b7  ' +
        (left === 0 ? 'no time left here' : left + (left === 1 ? ' action' : ' actions') + ' left here');
    } else { bud.hidden = true; bud.textContent = ''; }

    // rolls
    const rb = $('roll');
    if (S.rolls.length) { rb.hidden = false; rb.innerHTML = S.rolls.map(rollHtml).join('<br>'); } else { rb.hidden = true; rb.innerHTML = ''; }

    // text
    const paras = typeof node.text === 'function' ? node.text(S) : node.text;
    let html = paras.map(p => {
      let cls = '';
      if (p[0] === '>') { cls = 'read'; p = p.slice(1); }
      else if (p[0] === '!') { cls = 'note'; p = p.slice(1); }
      return '<p class="' + cls + '">' + fmtText(p) + '</p>';
    }).join('');
    if (atCap(node)) html += '<p class="note">That is all the time you have for here. Move on, or spend another stop to stay.</p>';
    $('text').innerHTML = html;

    // notes (clue found, sanity lost ...)
    $('notes').innerHTML = S.notes.map(n => '<div class="line ' + n.type + '">' + esc(n.text) + '</div>').join('');

    // end-of-prologue summary
    const sm = $('summary');
    if (node.end) {
      const total = clueTotal(), n = S.clues.length;
      const rank = n >= 7 ? 'Sharp-eyed. You missed very little.' : n >= 5 ? 'Observant. The town has told you a good deal.' : n >= 3 ? 'Careful. There is more to find.' : 'Green. Divide Junction kept most of its secrets.';
      sm.hidden = false;
      sm.innerHTML = '<h3>End of the Prologue</h3>' + '<div><b>' + esc(who()) + '</b></div>' +
        '<div>Clues: <b>' + n + ' / ' + total + '</b> &nbsp; Sanity: <b>' + S.san + ' / ' + CONFIG.maxSan + '</b> &nbsp; Cash: <b>' + fmt(S.cash) + '</b></div>' +
        '<div style="margin-top:6px"><em>' + esc(rank) + '</em></div>' +
        (n ? '<ul>' + S.clues.map(c => '<li>' + esc(CLUES[c].t) + '</li>').join('') + '</ul>' : '');
      sm.innerHTML += '<div class="sum-actions"><button type="button" class="btn-small" id="sum-copy">Copy summary</button> ' +
        '<button type="button" class="btn-small" id="sum-save">Save as text file</button> <span id="sum-msg" class="sum-msg"></span></div>';
      $('sum-copy').addEventListener('click', copySummary);
      $('sum-save').addEventListener('click', saveSummary);
    } else { sm.hidden = true; sm.innerHTML = ''; }

    // choices
    const nav = $('choices'); nav.innerHTML = '';
    choiceList(node).forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'choice'; b.type = 'button';
      const afford = !c.cost || S.cash >= c.cost;
      const off = c.disabled || !afford;
      b.disabled = off;
      let html = '<span class="key">' + (i + 1) + '.</span><span class="body">' + fmtText(c.label) + '</span>';
      if (c.check) html += '<span class="tag roll">' + esc(c.check.skill) + (c.check.hard ? ' (hard)' : '') + '</span>';
      if (c.cost) html += '<span class="tag cost">' + fmt(c.cost) + '</span>';
      if (c.requires && c.requires.who) html += '<span class="tag new">' + esc(PREGENS[S.pregen].role) + '</span>';
      if (c.tag) html += '<span class="tag' + (/notebook|belongings/.test(c.tag) ? ' new' : '') + '">' + esc(c.tag) + '</span>';
      b.innerHTML = html;
      if (!off) b.addEventListener('click', () => choose(c));
      nav.appendChild(b);
    });

    renderNotebook();
    if (scrollTop) { const p = $('page'); window.scrollTo({ top: Math.max(0, p.offsetTop - 70), behavior: 'smooth' }); }
  }


  /* ------------------------------------------------ end-of-prologue summary export */
  function summaryText() {
    const total = clueTotal();
    const L = ['RUM ROAD: END OF THE PROLOGUE', 'Divide Junction, Wednesday, September 8, 1920', who(), '',
      'Clues: ' + S.clues.length + ' / ' + total + '   Sanity: ' + S.san + ' / ' + CONFIG.maxSan + '   Cash: ' + fmt(S.cash), '', 'CLUES'];
    if (!S.clues.length) L.push('(none)');
    S.clues.forEach(id => { const c = CLUES[id]; L.push('- ' + c.t + ' [' + c.w + ']', '  ' + c.d); });
    L.push('', 'BELONGINGS');
    if (!S.items.length) L.push('(none)');
    S.items.forEach(id => { const it = ITEMS[id]; L.push('- ' + it.t + ': ' + it.d); });
    return smart(L.join('\n'));
  }
  function sumMsg(t) { const m = $('sum-msg'); if (m) m.textContent = t; }
  function copySummary() {
    const text = summaryText();
    const fallback = () => {
      try {
        const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); document.body.removeChild(ta);
        sumMsg(ok ? 'Copied.' : 'Copy failed. Use Save instead.');
      } catch (e) { sumMsg('Copy failed. Use Save instead.'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => sumMsg('Copied.'), fallback);
    else fallback();
  }
  function saveSummary() {
    try {
      const blob = new Blob([summaryText()], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = 'rum-road-prologue-summary.txt';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      sumMsg('Saved.');
    } catch (e) { sumMsg('Save failed. Use Copy instead.'); }
  }

  // clues this investigator could find
  function clueTotal() { return Object.keys(CLUES).filter(id => !CLUES[id].who || CLUES[id].who === S.pregen).length; }
  function who() { return S.pregen ? smart(PREGENS[S.pregen].name + ', ' + PREGENS[S.pregen].role) : ''; }

  function renderNotebook() {
    const n = S.clues.length;
    $('clue-count').textContent = n;
    $('nb-clue-n').textContent = '(' + n + ')';
    const cl = $('nb-clues');
    if (!n) cl.innerHTML = '<li class="empty">Nothing yet.</li>';
    else cl.innerHTML = S.clues.map(id => {
      const c = CLUES[id];
      return '<li class="' + (S.fresh.includes(id) ? 'fresh' : '') + '"><span class="t">' + esc(c.t) + '</span>' + esc(c.d) + '<span class="w">' + esc(c.w) + '</span></li>';
    }).join('');
    const il = $('nb-items');
    il.innerHTML = S.items.length ? S.items.map(id => {
      const it = ITEMS[id];
      return '<li class="' + (S.fresh.includes('item:' + id) ? 'fresh' : '') + '"><span class="t">' + esc(it.t) + '</span>' + esc(it.d) + '</li>';
    }).join('') : '<li class="empty">Only what you carried off the train.</li>';
    const v = S.stops;
    $('nb-progress').textContent = (who() ? who() + '. ' : '') + (v >= CONFIG.visitsBeforeNight
      ? 'Stops made: ' + v + ' of ' + CONFIG.visitsBeforeNight + '. Night has fallen.'
      : 'Stops made: ' + v + ' of ' + CONFIG.visitsBeforeNight + '. Each stop has time for ' + CONFIG.maxSub + ' things.');
    if (S.fresh.some(f => !f.startsWith('item:'))) { const b = $('clue-count'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }

  /* ------------------------------------------------------------ controls */
  function startOver(skipConfirm) {
    if (!skipConfirm && !confirm('Start the prologue over? Your progress will be lost.')) return;
    wipe(); S = newState(); enter('title');
  }
  function toggleNotebook(open) {
    const isOpen = typeof open === 'boolean' ? open : !document.body.classList.contains('nb-open');
    document.body.classList.toggle('nb-open', isOpen);
    $('notebook-toggle').setAttribute('aria-expanded', String(isOpen));
  }
  function init() {
    $('restart').addEventListener('click', () => startOver(false));
    $('notebook-toggle').addEventListener('click', () => toggleNotebook());
    $('notebook-close').addEventListener('click', () => toggleNotebook(false));
    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key)) {
        const btns = $('choices').querySelectorAll('.choice');
        const b = btns[+e.key - 1]; if (b && !b.disabled) b.click();
      } else if (e.key === 'n' || e.key === 'N') toggleNotebook();
    });
    const saved = load();
    if (saved) { S = saved; render(false); }
    else { S = newState(); enter('title'); }
  }
  document.addEventListener('DOMContentLoaded', init);
})();
