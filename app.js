/* Spam Filter Lab — the interactions for both pages.
   Task 1: the cutoff gate and the two piles.
   Task 2: the tiny word-scoring model that trains on the four labelled emails.
   Adam: you never need to edit this file. */

(function () {
  'use strict';

  var REDUCED = typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     The four emails used on both pages
     ========================================================= */

  var EMAILS = {
    scam: {
      subject: 'YOU WON IN OUR SHUFFLE!',
      from: 'definitlyNOT.a.scammer@example.com',
      contact: 'Not in your contacts',
      body: 'Dear customer, we would like to inform you that you won a free Macbook in our shuffle!\nopen this link to claim your gift: itsdefinitlynotascamwebsiteandwewontstealyourdata.example !!\n\nYour\'s, NOT a scammer :)',
      truth: 'spam',
      rules: [
        { hit: true,  found: 'definitlyNOT.a.scammer@example.com is unknown' },
        { hit: false, found: 'no prize word. It says won and gift' },
        { hit: false, found: 'the link is 57 characters, past the 20 cut' }
      ]
    },
    friend: {
      subject: 'I JUST WON A PRIZE AT SCHOOL!!',
      from: 'ibrahim.mohamed@example.com',
      contact: 'In your contacts',
      body: 'Hey Adam! I just won a prize at school!\nWe had a big event and after i participated i won a prize! Its still available for the whole week so hurry up and sign in!!!\nall details are in this link: SchoolPage.example',
      truth: 'inbox',
      rules: [
        { hit: false, found: 'Ibrahim is in your contacts' },
        { hit: true,  found: 'the subject says PRIZE' },
        { hit: true,  found: 'SchoolPage.example is 18 characters, under the 20 cut' }
      ]
    },
    spamA: {
      subject: 'You won a prize!',
      from: 'winner@prize-claim-desk.example',
      contact: 'Not in your contacts',
      body: 'Congratulations, you have won a prize in our weekly draw. Claim it here: bit.ly/claim-now',
      truth: 'spam',
      rules: [
        { hit: true, found: 'winner@prize-claim-desk.example is unknown' },
        { hit: true, found: 'the subject says prize' },
        { hit: true, found: 'bit.ly is a link shortener' }
      ]
    },
    legitB: {
      subject: 'Project deadline',
      from: 'ms.nour@school.example',
      contact: 'In your contacts',
      body: 'Adam, the programming project is due Sunday. Bring the flowchart printed.',
      truth: 'inbox',
      rules: [
        { hit: false, found: 'your teacher is in your contacts' },
        { hit: false, found: 'no prize word anywhere' },
        { hit: false, found: 'there is no link in this email' }
      ]
    }
  };

  function scoreOf(id) {
    return EMAILS[id].rules.reduce(function (n, r) { return n + (r.hit ? 1 : 0); }, 0);
  }

  /* =========================================================
     The tiny model (pure, so it can be tested)
     ========================================================= */

  var EXAMPLES = [
    { id: 'scam',    label: 'spam',  subject: 'YOU WON IN OUR SHUFFLE!',
      text: "Dear customer, we would like to inform you that you won a free Macbook in our shuffle! open this link to claim your gift: itsdefinitlynotascamwebsiteandwewontstealyourdata.example !! Your's, NOT a scammer :)" },
    { id: 'spamA',   label: 'spam',  subject: 'You won a prize!',
      text: 'Congratulations, you have won a prize in our weekly draw. Claim it here: bit.ly/claim-now' },
    { id: 'friend',  label: 'inbox', subject: 'I JUST WON A PRIZE AT SCHOOL!!',
      text: 'Hey Adam! I just won a prize at school! We had a big event and after i participated i won a prize! Its still available for the whole week so hurry up and sign in!!! all details are in this link: SchoolPage.example' },
    { id: 'legitB',  label: 'inbox', subject: 'Project deadline',
      text: 'Adam, the programming project is due Sunday. Bring the flowchart printed.' }
  ];

  var STOP = {};
  ('about above after again against almost alone along already also although always among another anything around because been before being below beside better between both bring cannot could does doing done down during each either enough even ever every from further have having here however into itself just keep less like made make many might more most much must never only other otherwise over same shall should since some still such take than that their them then there these they this those through under until upon very want well were what when where which while with within without would your yours yourself'
  ).split(' ').forEach(function (w) { STOP[w] = true; });

  function tokenize(text) {
    var seen = {};
    var out = [];
    text.toLowerCase().replace(/[^a-z]+/g, ' ').split(' ').forEach(function (w) {
      if (w.length < 4 || STOP[w] || seen[w]) return;
      seen[w] = true;
      out.push(w);
    });
    return out;
  }

  function buildModel(examples) {
    var counts = {};
    examples.forEach(function (ex) {
      tokenize(ex.text + ' ' + ex.subject).forEach(function (w) {
        var c = counts[w] || (counts[w] = { spam: 0, inbox: 0 });
        c[ex.label] += 1;
      });
    });
    var weights = [];
    Object.keys(counts).forEach(function (w) {
      var wgt = counts[w].spam - counts[w].inbox;
      if (wgt !== 0) weights.push({ word: w, weight: wgt });
    });
    weights.sort(function (a, b) {
      return Math.abs(b.weight) - Math.abs(a.weight) || (a.word < b.word ? -1 : 1);
    });
    return weights;
  }

  function classify(text, weights) {
    var index = {};
    weights.forEach(function (w) { index[w.word] = w.weight; });
    var score = 0;
    tokenize(text).forEach(function (t) { if (index[t]) score += index[t]; });
    return { score: score, verdict: score > 0 ? 'spam' : 'inbox' };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      EMAILS: EMAILS, EXAMPLES: EXAMPLES, scoreOf: scoreOf,
      tokenize: tokenize, buildModel: buildModel, classify: classify
    };
  }
  if (typeof document === 'undefined') return;

  /* =========================================================
     Sound: off unless the reader turns it on
     ========================================================= */

  var Sound = (function () {
    var on = false, ctx = null;
    try { on = window.localStorage.getItem('sfl-sound') === 'on'; } catch (e) {}
    function audio() {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      if (!ctx) ctx = new C();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(from, to, dur, type, vol) {
      if (!on) return;
      var a = audio();
      if (!a) return;
      var o = a.createOscillator(), g = a.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, a.currentTime);
      if (to) o.frequency.exponentialRampToValueAtTime(to, a.currentTime + dur);
      g.gain.setValueAtTime(0.0001, a.currentTime);
      g.gain.exponentialRampToValueAtTime(vol, a.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
      o.connect(g);
      g.connect(a.destination);
      o.start();
      o.stop(a.currentTime + dur + 0.03);
    }
    return {
      on: function () { return on; },
      toggle: function () {
        on = !on;
        try { window.localStorage.setItem('sfl-sound', on ? 'on' : 'off'); } catch (e) {}
        if (on) tone(760, 1180, 0.1, 'triangle', 0.07);
        return on;
      },
      click: function () { tone(1400, 1050, 0.05, 'square', 0.03); },
      thud: function () { tone(160, 58, 0.18, 'sine', 0.13); }
    };
  })();

  var soundBtn = document.getElementById('sound');
  if (soundBtn) {
    var paintSound = function () {
      var on = Sound.on();
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundBtn.title = on ? 'Sound is on' : 'Sound is off';
      soundBtn.querySelector('.sound-text').textContent = on ? 'Sound on' : 'Sound off';
      soundBtn.classList.toggle('is-on', on);
    };
    soundBtn.addEventListener('click', function () { Sound.toggle(); paintSound(); });
    paintSound();
  }

  /* =========================================================
     Panels reveal as they scroll in
     ========================================================= */

  var pending = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (REDUCED) {
    pending.forEach(function (el) { el.classList.add('in'); });
    pending = [];
  } else {
    var checkVisible = function () {
      var vh = window.innerHeight || 800;
      pending = pending.filter(function (el) {
        var box = el.getBoundingClientRect();
        if (box.top < vh * 0.94 && box.bottom > 0) {
          el.classList.add('in');
          return false;
        }
        return true;
      });
      if (!pending.length) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    };
    var queued = false;
    var onScroll = function () {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; checkVisible(); }, 80);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    checkVisible();
  }

  /* =========================================================
     Buttons that lean towards the pointer
     ========================================================= */

  Array.prototype.forEach.call(document.querySelectorAll('.btn, .jump, .next'), function (el) {
    el.classList.add('magnet');
    if (REDUCED) return;
    el.addEventListener('pointermove', function (ev) {
      var r = el.getBoundingClientRect();
      var dx = (ev.clientX - (r.left + r.width / 2)) * 0.14;
      var dy = (ev.clientY - (r.top + r.height / 2)) * 0.2;
      dx = Math.max(-6, Math.min(6, dx));
      dy = Math.max(-5, Math.min(5, dy));
      el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  });

  /* =========================================================
     One card, used by both pages
     ========================================================= */

  function makeCard(id, scoreLabel) {
    var e = EMAILS[id];
    var card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = '<p class="c-subject"></p><p class="c-from"></p>' +
      '<div class="c-foot"><span class="c-score"></span>' +
      '<span class="chip" data-verdict></span><span class="c-wrong">wrong</span></div>';
    card.querySelector('.c-subject').textContent = e.subject;
    card.querySelector('.c-from').textContent = e.from;
    card.querySelector('.c-score').textContent = scoreLabel;
    card.addEventListener('pointermove', function (ev) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((ev.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((ev.clientY - r.top) / r.height * 100) + '%');
    });
    return card;
  }

  function settle(card, delay) {
    /* cards appear in place: nothing to fade in, nothing to miss */
    return;
    if (REDUCED) return;
    card.style.opacity = '0';
    card.style.transform = 'translateY(10px)';
    setTimeout(function () {
      card.style.transition = 'opacity .4s ease, transform .55s cubic-bezier(.2,1.12,.32,1)';
      card.style.opacity = '1';
      card.style.transform = '';
    }, delay || 0);
  }

  /* =========================================================
     Task 1: the cutoff gate
     ========================================================= */

  var field = document.getElementById('field');
  var gate = document.getElementById('gate');
  if (field && gate) {
    var gateValue = document.getElementById('gate-value');
    var inboxBody = field.querySelector('[data-pile="inbox"]');
    var spamBody = field.querySelector('[data-pile="spam"]');
    var summary = document.getElementById('cutoff-summary');
    var cards = {};
    var cutoff = 2;

    Object.keys(EMAILS).forEach(function (id) {
      cards[id] = makeCard(id, 'score ' + scoreOf(id));
    });

    function verdictOf(id) { return scoreOf(id) >= cutoff ? 'spam' : 'inbox'; }

    function place(animate) {
      var first = {};
      Object.keys(cards).forEach(function (id) { first[id] = cards[id].getBoundingClientRect(); });

      var inbox = [], spam = [];
      Object.keys(EMAILS).forEach(function (id) {
        var v = verdictOf(id);
        (v === 'spam' ? spam : inbox).push(id);
        var chip = cards[id].querySelector('[data-verdict]');
        chip.textContent = v === 'spam' ? 'Spam' : 'Inbox';
        chip.className = 'chip chip--' + v;
        cards[id].classList.toggle('is-wrong', v !== EMAILS[id].truth);
      });
      inbox.sort(function (x, y) { return scoreOf(y) - scoreOf(x); });
      spam.sort(function (x, y) { return scoreOf(y) - scoreOf(x); });
      inbox.forEach(function (id) { inboxBody.appendChild(cards[id]); });
      spam.forEach(function (id) { spamBody.appendChild(cards[id]); });
      field.querySelector('[data-count="inbox"]').textContent = inbox.length;
      field.querySelector('[data-count="spam"]').textContent = spam.length;
      var gateIn = field.querySelector('[data-gate-count="inbox"]');
      var gateSpam = field.querySelector('[data-gate-count="spam"]');
      if (gateIn) gateIn.textContent = inbox.length;
      if (gateSpam) gateSpam.textContent = spam.length;

      var right = 0;
      Object.keys(EMAILS).forEach(function (id) { if (verdictOf(id) === EMAILS[id].truth) right += 1; });
      summary.textContent = 'At cutoff ' + cutoff + ': ' + right + ' of 4 classified correctly.';

      if (animate && !REDUCED) {
        Object.keys(cards).forEach(function (id) {
          var c = cards[id], f = first[id], l = c.getBoundingClientRect();
          var dx = f.left - l.left, dy = f.top - l.top;
          if (!dx && !dy) return;
          c.style.transition = 'none';
          c.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
          requestAnimationFrame(function () {
            c.style.transition = '';
            c.style.transform = '';
          });
        });
      }
    }

    function setCutoff(n, animate) {
      var before = {};
      Object.keys(EMAILS).forEach(function (id) { before[id] = verdictOf(id); });
      cutoff = Math.min(4, Math.max(1, n));
      gateValue.textContent = cutoff;
      gate.setAttribute('aria-valuenow', String(cutoff));
      gate.setAttribute('aria-valuetext', 'Cutoff ' + cutoff);
      gate.style.setProperty('--p', String((4 - cutoff) / 3));
      gate.style.setProperty('--q', String((cutoff - 1) / 3));
      place(animate);
      var moved = Object.keys(EMAILS).filter(function (id) { return before[id] !== verdictOf(id); });
      if (moved.length) {
        Sound.thud();
        moved.forEach(function (_, i) { setTimeout(Sound.click, 120 + i * 90); });
      }
    }

    gate.addEventListener('keydown', function (ev) {
      var k = ev.key;
      if (k === 'ArrowUp' || k === 'ArrowRight') { setCutoff(cutoff + 1, true); ev.preventDefault(); }
      else if (k === 'ArrowDown' || k === 'ArrowLeft') { setCutoff(cutoff - 1, true); ev.preventDefault(); }
      else if (k === 'Home') { setCutoff(1, true); ev.preventDefault(); }
      else if (k === 'End') { setCutoff(4, true); ev.preventDefault(); }
    });

    var rail = gate.querySelector('.gate-rail');
    var dragging = false;
    function fromPointer(ev) {
      var r = rail.getBoundingClientRect();
      var vertical = r.height > r.width;
      var t = vertical ? 1 - (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width;
      t = Math.min(1, Math.max(0, t));
      setCutoff(Math.round(1 + t * 3), true);
    }
    gate.addEventListener('pointerdown', function (ev) {
      dragging = true;
      gate.classList.add('dragging');
      if (gate.setPointerCapture) gate.setPointerCapture(ev.pointerId);
      fromPointer(ev);
      ev.preventDefault();
    });
    gate.addEventListener('pointermove', function (ev) { if (dragging) fromPointer(ev); });
    gate.addEventListener('pointerup', function () { dragging = false; gate.classList.remove('dragging'); });
    gate.addEventListener('pointercancel', function () { dragging = false; gate.classList.remove('dragging'); });

    setCutoff(2, false);
    var k = 0;
    Object.keys(cards).forEach(function (id) { settle(cards[id], 140 + (k++) * 110); });
  }

  /* =========================================================
     Task 2: train the model, then let it sort the same emails
     ========================================================= */

  var trainBtn = document.getElementById('train-btn');
  if (trainBtn) {
    var field2 = document.getElementById('field');
    var inbox2 = field2.querySelector('[data-pile="inbox"]');
    var spam2 = field2.querySelector('[data-pile="spam"]');
    var accEl = document.getElementById('train-acc');
    var stepEl = document.getElementById('train-step');
    var barEl = document.getElementById('train-progress');
    var weightsEl = document.getElementById('weights');
    var caveatEl = document.getElementById('train-caveat');
    var hintEl = document.getElementById('train-hint');

    var weights = buildModel(EXAMPLES);
    var preds = {};
    EXAMPLES.forEach(function (ex) {
      var out = classify(ex.text + ' ' + ex.subject, weights);
      preds[ex.id] = { score: out.score, verdict: out.verdict, truth: ex.label };
    });
    var modelCards = {};
    var timers = [];
    var trained = false;

    function later(fn, ms) {
      if (REDUCED) { fn(); return; }
      timers.push(setTimeout(fn, ms));
    }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    function reset() {
      clearTimers();
      trained = false;
      Object.keys(modelCards).forEach(function (id) { modelCards[id].remove(); });
      modelCards = {};
      inbox2.innerHTML = '';
      spam2.innerHTML = '';
      weightsEl.innerHTML = '';
      barEl.style.width = '0%';
      accEl.textContent = '0/4';
      stepEl.textContent = 'Press train and the model reads the four labels.';
      caveatEl.hidden = true;
      hintEl.textContent = 'press';
      trainBtn.disabled = false;
      trainBtn.textContent = 'Train';
      field2.querySelector('[data-count="inbox"]').textContent = '0';
      field2.querySelector('[data-count="spam"]').textContent = '0';
    }

    function sortModel() {
      var inbox = [], spam = [];
      Object.keys(preds).forEach(function (id) {
        var p = preds[id];
        (p.verdict === 'spam' ? spam : inbox).push(id);
        var chip = modelCards[id].querySelector('[data-verdict]');
        chip.textContent = p.verdict === 'spam' ? 'Spam' : 'Inbox';
        chip.className = 'chip chip--' + p.verdict;
        modelCards[id].classList.toggle('is-wrong', p.verdict !== p.truth);
      });
      var byScore = function (a, b) { return Math.abs(preds[b].score) - Math.abs(preds[a].score); };
      inbox.sort(byScore);
      spam.sort(byScore);
      inbox.forEach(function (id, i) {
        inbox2.appendChild(modelCards[id]);
        settle(modelCards[id], 80 + i * 150);
        setTimeout(Sound.thud, 90 + i * 150);
      });
      spam.forEach(function (id, i) {
        spam2.appendChild(modelCards[id]);
        settle(modelCards[id], 80 + i * 150);
        setTimeout(Sound.thud, 90 + i * 150);
      });
      field2.querySelector('[data-count="inbox"]').textContent = inbox.length;
      field2.querySelector('[data-count="spam"]').textContent = spam.length;
    }

    trainBtn.addEventListener('click', function () {
      if (trained) return;
      clearTimers();
      trained = true;
      trainBtn.disabled = true;
      trainBtn.textContent = 'Training';
      hintEl.textContent = 'working';

      Object.keys(EMAILS).forEach(function (id) {
        var p = preds[id];
        modelCards[id] = makeCard(id, 'model ' + (p.score > 0 ? '+' : '') + p.score);
      });

      later(function () {
        barEl.style.width = '15%';
        stepEl.textContent = 'Reading the four labels: spam, spam, not spam, not spam.';
      }, 0);
      later(function () {
        barEl.style.width = '45%';
        stepEl.textContent = 'Counting every word in the spam emails and in the inbox emails.';
      }, 700);
      later(function () {
        barEl.style.width = '72%';
        stepEl.textContent = 'Scoring the words: a word that only shows up in spam gets a plus, a word that only shows up in normal email gets a minus.';
        weightsEl.innerHTML = '';
        weights.slice(0, 14).forEach(function (w, i) {
          var chip = document.createElement('span');
          chip.className = 'wchip ' + (w.weight > 0 ? 'up' : 'down');
          chip.textContent = (w.word.length > 14 ? w.word.slice(0, 12) + '…' : w.word) +
            ' ' + (w.weight > 0 ? '+' : '−') + Math.abs(w.weight);
          chip.title = w.word;
          weightsEl.appendChild(chip);
          setTimeout(function () { chip.classList.add('in'); Sound.click(); }, 40 * i);
        });
      }, 1400);
      later(function () {
        barEl.style.width = '100%';
        stepEl.textContent = 'Now the model reads the same four emails and guesses.';
        sortModel();
      }, 2300);
      later(function () {
        var right = Object.keys(preds).filter(function (id) { return preds[id].verdict === preds[id].truth; }).length;
        accEl.textContent = right + '/4';
        stepEl.textContent = 'Trained. ' + right + ' of 4 emails classified correctly.';
        hintEl.textContent = '';
        caveatEl.hidden = false;
        trainBtn.textContent = 'Trained';
        Sound.thud();
      }, 3400);
    });
  }

  /* =========================================================
     The flowchart takes over as the reader scrolls
     ========================================================= */

  var flow = document.getElementById('flow');
  var diagram = document.getElementById('diagram');
  if (flow && diagram) {
    var steps = Array.prototype.slice.call(diagram.querySelectorAll('.step'));
    var wide = window.matchMedia('(min-width: 41rem)');
    var updateFlow = function () {
      if (!wide.matches) {
        steps.forEach(function (s) { s.classList.remove('is-active', 'is-past'); });
        return;
      }
      var box = flow.getBoundingClientRect();
      var room = flow.offsetHeight - window.innerHeight;
      var p = room > 0 ? Math.min(1, Math.max(0, -box.top / room)) : 0;
      var idx = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
      steps.forEach(function (s, i) {
        s.classList.toggle('is-active', i === idx);
        s.classList.toggle('is-past', i < idx);
      });
      diagram.style.setProperty('--flow-progress', String(p));
    };
    var flowQueued = false;
    var onFlowScroll = function () {
      if (flowQueued) return;
      flowQueued = true;
      setTimeout(function () { flowQueued = false; updateFlow(); }, 60);
    };
    window.addEventListener('scroll', onFlowScroll, { passive: true });
    window.addEventListener('resize', onFlowScroll);
    updateFlow();
  }

})();
