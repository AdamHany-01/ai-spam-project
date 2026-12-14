/* Spam Filter Lab — the two interactions.
   Task 1: the rule inspector and the cutoff slider.
   Task 2: the tiny word-scoring model that "trains" on the four labelled emails.
   Adam: you never need to edit this file. */

(function () {
  'use strict';

  var REDUCED = typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     Shared data: the four emails used on both pages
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
        { hit: false, found: 'the link is 56 characters, not a shortener' }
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
        { hit: true,  found: 'SchoolPage.example is 13 characters' }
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
     The tiny model for Task 2 (pure, so it can be tested)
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
    var used = [];
    tokenize(text).forEach(function (t) {
      if (index[t]) { score += index[t]; used.push(t); }
    });
    return { score: score, verdict: score > 0 ? 'spam' : 'inbox', used: used };
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      EMAILS: EMAILS, EXAMPLES: EXAMPLES, scoreOf: scoreOf,
      tokenize: tokenize, buildModel: buildModel, classify: classify
    };
  }
  if (typeof document === 'undefined') return;

  /* =========================================================
     Reveal panels as they scroll into view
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
     Task 1: the stage (gate + piles)
     ========================================================= */

  var field = document.getElementById('field');
  if (field) {
    var gate = document.getElementById('gate');
    var gateValue = document.getElementById('gate-value');
    var inboxBody = field.querySelector('[data-pile="inbox"]');
    var spamBody = field.querySelector('[data-pile="spam"]');
    var summary = document.getElementById('cutoff-summary');
    var cutoff = 2;
    var cards = {};

    function buildCard(id) {
      var e = EMAILS[id];
      var card = document.createElement('article');
      card.className = 'card';
      card.innerHTML = '<p class="c-subject"></p><p class="c-from"></p>' +
        '<div class="c-foot"><span class="c-score"></span>' +
        '<span class="chip" data-verdict></span><span class="c-wrong">wrong</span></div>';
      card.querySelector('.c-subject').textContent = e.subject;
      card.querySelector('.c-from').textContent = e.from;
      card.querySelector('.c-score').textContent = 'score ' + scoreOf(id);
      card.addEventListener('pointermove', function (ev) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((ev.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((ev.clientY - r.top) / r.height * 100) + '%');
      });
      return card;
    }

    Object.keys(EMAILS).forEach(function (id) { cards[id] = buildCard(id); });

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
      cutoff = Math.min(4, Math.max(1, n));
      gateValue.textContent = cutoff;
      gate.setAttribute('aria-valuenow', String(cutoff));
      gate.setAttribute('aria-valuetext', 'Cutoff ' + cutoff);
      gate.style.setProperty('--p', String((4 - cutoff) / 3));
      gate.style.setProperty('--q', String((cutoff - 1) / 3));
      place(animate);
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

    if (!REDUCED) {
      var k = 0;
      Object.keys(cards).forEach(function (id) {
        var c = cards[id];
        c.style.opacity = '0';
        c.style.transform = 'translateY(10px)';
        setTimeout(function () {
          c.style.transition = 'opacity .4s ease, transform .5s cubic-bezier(.2,1.12,.32,1)';
          c.style.opacity = '1';
          c.style.transform = '';
        }, 140 + (k++) * 110);
      });
    }
  }

  /* =========================================================
     Task 2: train the model
     ========================================================= */

  var trainBtn = document.getElementById('train-btn');
  if (trainBtn) {
    var resetBtn = document.getElementById('reset-btn');
    var statusEl = document.getElementById('train-status');
    var stepEl = document.getElementById('train-step');
    var barEl = document.getElementById('train-progress');
    var weightsEl = document.getElementById('weights');
    var resultsEl = document.getElementById('results');
    var caveatEl = document.getElementById('train-caveat');

    var weights = buildModel(EXAMPLES);
    var predictions = EXAMPLES.map(function (ex) {
      var out = classify(ex.text + ' ' + ex.subject, weights);
      return {
        id: ex.id, subject: ex.subject, score: out.score,
        verdict: out.verdict, truth: ex.label, correct: out.verdict === ex.label
      };
    });
    var maxAbs = predictions.reduce(function (m, p) { return Math.max(m, Math.abs(p.score)); }, 1);

    var tTimers = [];
    function tLater(fn, ms) {
      if (REDUCED) { fn(); return; }
      tTimers.push(setTimeout(fn, ms));
    }
    function tClear() { tTimers.forEach(clearTimeout); tTimers = []; }

    function reset() {
      tClear();
      weightsEl.innerHTML = '';
      resultsEl.innerHTML = '';
      barEl.style.width = '0%';
      stepEl.textContent = 'Press train and the model reads the four labels.';
      statusEl.textContent = 'Not trained yet.';
      caveatEl.hidden = true;
      trainBtn.disabled = false;
      resetBtn.hidden = true;
    }

    function showWeights() {
      weightsEl.innerHTML = '';
      weights.slice(0, 14).forEach(function (w, i) {
        var chip = document.createElement('span');
        chip.className = 'wchip ' + (w.weight > 0 ? 'up' : 'down');
        chip.textContent = (w.word.length > 14 ? w.word.slice(0, 12) + '…' : w.word) +
          ' ' + (w.weight > 0 ? '+' : '−') + Math.abs(w.weight);
        chip.title = w.word;
        weightsEl.appendChild(chip);
        tLater(function () { chip.classList.add('in'); }, 40 * i);
      });
    }

    function showResults() {
      resultsEl.innerHTML = '';
      predictions.forEach(function (p, i) {
        var row = document.createElement('div');
        row.className = 'result';
        var width = Math.round((Math.abs(p.score) / maxAbs) * 100);
        row.innerHTML =
          '<div><p class="r-subject"></p><div class="bar"><i class="' +
          (p.verdict === 'spam' ? 'pos' : 'neg') + '"></i></div></div>' +
          '<span class="sc">' + (p.score > 0 ? '+' : '') + p.score + '</span>' +
          '<span class="chip chip--' + p.verdict + '">' +
          (p.verdict === 'spam' ? 'Spam' : 'Not spam') + '</span>';
        row.querySelector('.r-subject').textContent = p.subject;
        resultsEl.appendChild(row);
        tLater(function () {
          row.classList.add('on');
          row.querySelector('.bar i').style.width = width + '%';
        }, 200 * i);
      });
    }

    trainBtn.addEventListener('click', function () {
      tClear();
      trainBtn.disabled = true;
      resetBtn.hidden = false;
      weightsEl.innerHTML = '';
      resultsEl.innerHTML = '';
      barEl.style.width = '0%';
      caveatEl.hidden = true;

      tLater(function () {
        barEl.style.width = '15%';
        stepEl.textContent = 'Reading the four labels: spam, spam, not spam, not spam.';
        statusEl.textContent = 'Training…';
      }, 0);
      tLater(function () {
        barEl.style.width = '45%';
        stepEl.textContent = 'Counting every word in the spam emails and in the inbox emails.';
      }, 700);
      tLater(function () {
        barEl.style.width = '72%';
        stepEl.textContent = 'Scoring the words: a word that only shows up in spam gets a plus, a word that only shows up in normal email gets a minus.';
        showWeights();
      }, 1400);
      tLater(function () {
        barEl.style.width = '100%';
        stepEl.textContent = 'Now the model reads the same four emails and guesses.';
        showResults();
      }, 2200);
      tLater(function () {
        var right = predictions.filter(function (p) { return p.correct; }).length;
        stepEl.textContent = 'Trained. ' + right + ' of 4 emails classified correctly.';
        statusEl.textContent = 'Trained on 4 examples.';
        caveatEl.hidden = false;
      }, 3100);
    });

    resetBtn.addEventListener('click', reset);
    reset();
  }

})();
