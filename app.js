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
     Task 1: inspector + cutoff
     ========================================================= */

  var stage = document.getElementById('stage');
  if (stage) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.mailcard'));
    var rulesEls = Array.prototype.slice.call(document.querySelectorAll('#rules .rule'));
    var scoreEl = document.getElementById('score');
    var scoreLine = document.querySelector('.scoreline .score');
    var stampEl = document.getElementById('stamp');
    var slider = document.getElementById('cutoff');
    var cutoffOut = document.getElementById('cutoff-out');
    var summaryEl = document.getElementById('cutoff-summary');
    var stageSubject = document.getElementById('stage-subject');
    var stageFrom = document.getElementById('stage-from');
    var stageContact = document.getElementById('stage-contact');
    var stageBody = document.getElementById('stage-body');

    var RULE_TEXT = [
      'Sender is not in your contacts',
      'Subject mentions a prize',
      'Link looks shortened'
    ];

    var timers = [];
    var selected = null;

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }
    function later(fn, ms) {
      if (REDUCED) { fn(); return; }
      timers.push(setTimeout(fn, ms));
    }

    function verdictFor(id, cutoff) {
      return scoreOf(id) >= cutoff ? 'spam' : 'inbox';
    }

    function setStamp(verdict, animate) {
      stampEl.textContent = verdict === 'spam' ? 'Spam' : 'Inbox';
      stampEl.className = 'stamp ' + verdict;
      if (!animate || REDUCED) {
        stampEl.classList.add('show');
        return;
      }
      void stampEl.offsetWidth;
      stampEl.classList.add('show');
    }

    function paintCards() {
      var cutoff = Number(slider.value);
      var right = 0;
      cards.forEach(function (card) {
        var id = card.getAttribute('data-email');
        var verdict = verdictFor(id, cutoff);
        var chip = card.querySelector('[data-verdict]');
        var wrong = card.querySelector('[data-wrong]');
        var isRight = verdict === EMAILS[id].truth;
        if (isRight) right += 1;

        var nextClass = 'chip chip--' + verdict;
        if (chip.textContent.toLowerCase() !== verdict) {
          chip.classList.remove('flip');
          void chip.offsetWidth;
          if (!REDUCED) chip.classList.add('flip');
        }
        chip.className = nextClass;
        chip.textContent = verdict === 'spam' ? 'Spam' : 'Inbox';
        wrong.hidden = isRight;
      });
      summaryEl.textContent = 'At cutoff ' + cutoff + ': ' + right + ' of 4 classified correctly.';
      if (selected) setStamp(verdictFor(selected, cutoff), true);
    }

    function runScan(id) {
      clearTimers();
      selected = id;
      var email = EMAILS[id];
      var cutoff = Number(slider.value);

      cards.forEach(function (c) {
        c.setAttribute('aria-pressed', String(c.getAttribute('data-email') === id));
      });

      stageSubject.textContent = email.subject;
      stageFrom.textContent = email.from;
      stageContact.textContent = email.contact;
      stageBody.textContent = email.body;

      rulesEls.forEach(function (el, i) {
        el.className = 'rule';
        el.querySelector('.rule-what').innerHTML =
          RULE_TEXT[i] + '<span class="rule-found">waiting</span>';
        el.querySelector('.rule-pts').textContent = '0';
      });
      scoreEl.textContent = '0';
      stampEl.className = 'stamp';
      stampEl.textContent = '';
      scoreLine.setAttribute('aria-label', 'Checking email ' + email.subject);

      stage.classList.remove('scanning');
      void stage.offsetWidth;
      if (!REDUCED) stage.classList.add('scanning');

      var running = 0;

      email.rules.forEach(function (rule, i) {
        later(function () {
          var el = rulesEls[i];
          el.classList.add('on', rule.hit ? 'hit' : 'miss');
          el.querySelector('.rule-found').textContent = rule.found;
          el.querySelector('.rule-pts').textContent = rule.hit ? '+1' : '0';
          if (rule.hit) {
            running += 1;
            scoreEl.textContent = String(running);
            scoreLine.classList.remove('tick');
            void scoreLine.offsetWidth;
            if (!REDUCED) scoreLine.classList.add('tick');
          }
        }, REDUCED ? 0 : 260 + i * 430);
      });

      later(function () {
        setStamp(verdictFor(id, cutoff), true);
        scoreLine.setAttribute('aria-label',
          'Score ' + scoreOf(id) + ' of 3. Cutoff ' + cutoff + '. Verdict: ' +
          (verdictFor(id, cutoff) === 'spam' ? 'spam' : 'inbox') + '.');
        stage.classList.remove('scanning');
      }, REDUCED ? 0 : 260 + email.rules.length * 430 + 120);
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        runScan(card.getAttribute('data-email'));
      });
    });

    slider.addEventListener('input', function () {
      cutoffOut.textContent = slider.value;
      paintCards();
    });

    cutoffOut.textContent = slider.value;
    paintCards();
    runScan('scam');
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
