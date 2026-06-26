/* ==========================================================================
   script.js
   Shared logic for index.html (welcome), quiz.html, and result.html.
   Each block below detects whether its page elements exist before running,
   so this one file can be safely included on every page.
   ========================================================================== */

/* -------------------------------------------------------------------------
   Floating particles (ambient background, all pages)
   ------------------------------------------------------------------------- */
(function initParticles() {
  const field = document.getElementById("particles");
  if (!field) return;
  const COUNT = 22;
  for (let i = 0; i < COUNT; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const size = 4 + Math.random() * 10;
    p.style.width = size + "px";
    p.style.height = size + "px";
    p.style.left = Math.random() * 100 + "%";
    p.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
    const duration = 10 + Math.random() * 14;
    p.style.animationDuration = duration + "s";
    p.style.animationDelay = (-Math.random() * duration) + "s";
    field.appendChild(p);
  }
})();

/* -------------------------------------------------------------------------
   Tiny synthesized sound effects (Web Audio API — no mp3 assets needed,
   keeps the kiosk build fully offline with zero external files).
   ------------------------------------------------------------------------- */
const NQSound = (function () {
  let ctx = null;
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }
  function tone(freq, duration, type, gainStart) {
    const settings = nqGetSettings();
    if (!settings.soundEnabled) return;
    try {
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      gain.gain.value = gainStart || 0.18;
      osc.connect(gain).connect(ac.destination);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
      osc.start();
      osc.stop(ac.currentTime + duration);
    } catch (e) { /* audio unavailable — ignore silently */ }
  }
  return {
    correct() { tone(880, 0.18, "sine"); setTimeout(() => tone(1175, 0.22, "sine"), 100); },
    wrong() { tone(220, 0.3, "sawtooth", 0.12); },
    tick() { tone(1500, 0.05, "square", 0.05); },
    finish() {
      [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.25, "triangle"), i * 120));
    },
    click() { tone(700, 0.08, "sine", 0.08); }
  };
})();

/* -------------------------------------------------------------------------
   Button ripple effect (delegated, all pages)
   ------------------------------------------------------------------------- */
document.addEventListener("click", function (e) {
  const btn = e.target.closest(".btn, .opt-btn, .tab-btn");
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  const ripple = document.createElement("span");
  const size = Math.max(rect.width, rect.height);
  ripple.className = "ripple";
  ripple.style.width = ripple.style.height = size + "px";
  ripple.style.left = (e.clientX - rect.left - size / 2) + "px";
  ripple.style.top = (e.clientY - rect.top - size / 2) + "px";
  btn.style.position = btn.style.position || "relative";
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 650);
});

/* ==========================================================================
   WELCOME SCREEN (index.html)
   ========================================================================== */
(function initWelcome() {
  const startBtn = document.getElementById("startBtn");
  if (!startBtn) return;

  const nameInput = document.getElementById("visitorName");
  const nameError = document.getElementById("nameError");
  const lbModal = document.getElementById("lbModal");
  const lbContainer = document.getElementById("lbContainer");

  // Pre-fill last used name for convenience at a kiosk.
  const savedName = localStorage.getItem(NQ_STORAGE_KEYS.visitorName);
  if (savedName) nameInput.value = "";

  startBtn.addEventListener("click", () => {
    const name = nameInput.value.trim();
    if (!name) {
      nameError.textContent = "Please enter your name to begin the quest.";
      nameInput.focus();
      return;
    }
    nameError.textContent = "";
    localStorage.setItem(NQ_STORAGE_KEYS.visitorName, name);
    localStorage.removeItem(NQ_STORAGE_KEYS.lastResult);
    NQSound.click();
    setTimeout(() => { window.location.href = "quiz.html"; }, 180);
  });

  nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") startBtn.click();
  });

  document.getElementById("openLeaderboard").addEventListener("click", () => {
    nqRenderLeaderboard(lbContainer);
    lbModal.classList.add("open");
  });
  document.getElementById("closeLeaderboard").addEventListener("click", () => {
    lbModal.classList.remove("open");
  });
  lbModal.addEventListener("click", (e) => {
    if (e.target === lbModal) lbModal.classList.remove("open");
  });

  document.getElementById("openAdmin").addEventListener("click", () => {
    window.location.href = "admin.html";
  });
})();

/* ==========================================================================
   QUIZ SCREEN (quiz.html)
   ========================================================================== */
(function initQuiz() {
  const qText = document.getElementById("qText");
  if (!qText) return;

  const settings = nqGetSettings();
  const questions = nqBuildQuizSet();
  const visitorName = localStorage.getItem(NQ_STORAGE_KEYS.visitorName) || "Guest";

  document.getElementById("qVisitor").textContent = visitorName;

  let currentIndex = 0;
  let score = 0;
  let answered = false;
  let timeLeft = settings.timePerQuestion;
  let timerInterval = null;
  const quizStartTime = Date.now();
  const perQuestionTimes = [];
  let questionStartTime = Date.now();

  const optionsWrap = document.getElementById("optionsWrap");
  const qCounter = document.getElementById("qCounter");
  const progressFill = document.getElementById("progressFill");
  const scorePill = document.getElementById("scorePill");
  const feedbackBanner = document.getElementById("feedbackBanner");
  const timerWrap = document.getElementById("timerWrap");
  const timerBar = document.getElementById("timerBar");
  const timerNum = document.getElementById("timerNum");

  const RADIUS = 34;
  const CIRC = 2 * Math.PI * RADIUS;
  timerBar.style.strokeDasharray = CIRC;

  const LETTERS = ["A", "B", "C", "D"];

  function renderQuestion() {
    answered = false;
    questionStartTime = Date.now();
    const q = questions[currentIndex];

    qCounter.textContent = `Question ${currentIndex + 1} of ${questions.length}`;
    progressFill.style.width = `${(currentIndex / questions.length) * 100}%`;
    qText.textContent = q.question;

    optionsWrap.innerHTML = "";
    q.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.className = "opt-btn";
      btn.innerHTML = `<span class="opt-letter">${LETTERS[idx]}</span><span>${nqEscapeHtml(opt)}</span>`;
      btn.addEventListener("click", () => selectAnswer(idx, btn));
      optionsWrap.appendChild(btn);
    });

    feedbackBanner.className = "feedback-banner";
    feedbackBanner.textContent = "";

    document.getElementById("quizCard").classList.remove("fade-up");
    requestAnimationFrame(() => document.getElementById("quizCard").classList.add("fade-up"));

    startTimer();
  }

  function startTimer() {
    clearInterval(timerInterval);
    timeLeft = settings.timePerQuestion;
    updateTimerUI();
    timerWrap.classList.remove("urgent");
    timerInterval = setInterval(() => {
      timeLeft--;
      updateTimerUI();
      if (timeLeft <= 5) { timerWrap.classList.add("urgent"); NQSound.tick(); }
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        if (!answered) selectAnswer(-1, null); // time's up, no answer
      }
    }, 1000);
  }

  function updateTimerUI() {
    timerNum.textContent = Math.max(timeLeft, 0);
    const fraction = Math.max(timeLeft, 0) / settings.timePerQuestion;
    timerBar.style.strokeDashoffset = CIRC * (1 - fraction);
  }

  function selectAnswer(idx, btnEl) {
    if (answered) return;
    answered = true;
    clearInterval(timerInterval);

    const q = questions[currentIndex];
    const allBtns = optionsWrap.querySelectorAll(".opt-btn");
    perQuestionTimes.push((Date.now() - questionStartTime) / 1000);

    allBtns.forEach((b, i) => {
      b.disabled = true;
      if (i === q.correctIndex) b.classList.add("correct");
      if (i === idx && idx !== q.correctIndex) b.classList.add("wrong");
      if (i !== idx && i !== q.correctIndex) b.classList.add("dim");
    });

    if (idx === q.correctIndex) {
      score++;
      scorePill.textContent = `Score: ${score}`;
      feedbackBanner.classList.add("correct");
      feedbackBanner.textContent = "✅ Correct! Well done.";
      NQSound.correct();
    } else if (idx === -1) {
      feedbackBanner.classList.add("wrong");
      feedbackBanner.textContent = "⏱ Time's up!";
      NQSound.wrong();
    } else {
      feedbackBanner.classList.add("wrong");
      feedbackBanner.textContent = "❌ Not quite.";
      NQSound.wrong();
    }
    feedbackBanner.classList.add("show");

    setTimeout(() => {
      currentIndex++;
      if (currentIndex < questions.length) {
        renderQuestion();
      } else {
        finishQuiz();
      }
    }, 1400);
  }

  function finishQuiz() {
    progressFill.style.width = "100%";
    const totalTime = (Date.now() - quizStartTime) / 1000;
    NQSound.finish();
    const result = {
      name: visitorName,
      score: score,
      total: questions.length,
      timeTaken: totalTime,
      date: new Date().toISOString()
    };
    localStorage.setItem(NQ_STORAGE_KEYS.lastResult, JSON.stringify(result));
    setTimeout(() => { window.location.href = "result.html"; }, 500);
  }

  renderQuestion();
})();

/* ==========================================================================
   RESULT SCREEN (result.html)
   ========================================================================== */
(function initResult() {
  const resultName = document.getElementById("resultName");
  if (!resultName) return;

  const raw = localStorage.getItem(NQ_STORAGE_KEYS.lastResult);
  if (!raw) { window.location.href = "index.html"; return; }
  const result = JSON.parse(raw);

  resultName.textContent = result.name;
  document.getElementById("statScore").textContent = `${result.score}/${result.total}`;
  const pct = Math.round((result.score / result.total) * 100);
  document.getElementById("statPercent").textContent = `${pct}%`;
  document.getElementById("statTime").textContent = nqFormatTime(result.timeTaken);

  const motivationText = document.getElementById("motivationText");
  const trophyEmoji = document.getElementById("trophyEmoji");
  if (pct === 100) { motivationText.textContent = "Outstanding! A perfect score!"; trophyEmoji.textContent = "🏆"; }
  else if (pct >= 80) { motivationText.textContent = "Excellent performance!"; trophyEmoji.textContent = "🏆"; }
  else if (pct >= 60) { motivationText.textContent = "Great job — keep learning!"; trophyEmoji.textContent = "🎖️"; }
  else if (pct >= 40) { motivationText.textContent = "Good try — explore more next time!"; trophyEmoji.textContent = "🎗️"; }
  else { motivationText.textContent = "Thanks for playing — come learn more about the Mission!"; trophyEmoji.textContent = "🌟"; }

  // Save to leaderboard only once per result (guards against page refresh duplicates).
  const savedFlagKey = "NQ_RESULT_SAVED_" + result.date;
  if (!sessionStorage.getItem(savedFlagKey)) {
    nqAddLeaderboardEntry(result);
    sessionStorage.setItem(savedFlagKey, "1");
  }

  document.getElementById("playAgainBtn").addEventListener("click", () => {
    localStorage.removeItem(NQ_STORAGE_KEYS.lastResult);
    window.location.href = "index.html";
  });

  const lbSection = document.getElementById("lbSection");
  const lbContainer = document.getElementById("lbContainer");
  document.getElementById("viewLeaderboardBtn").addEventListener("click", () => {
    const isOpen = lbSection.style.display !== "none";
    if (isOpen) { lbSection.style.display = "none"; return; }
    nqRenderLeaderboard(lbContainer, { highlightName: result });
    lbSection.style.display = "block";
  });

  launchConfetti(pct);
})();

/* -------------------------------------------------------------------------
   Confetti celebration (canvas-based, result screen only)
   ------------------------------------------------------------------------- */
function launchConfetti(pct) {
  const canvas = document.getElementById("confettiCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  window.addEventListener("resize", resize);

  const colors = ["#f0b429", "#ffd97a", "#5fb6ff", "#ffffff", "#1f6feb"];
  const count = pct >= 60 ? 140 : 70;
  const pieces = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.5,
    w: 6 + Math.random() * 6,
    h: 10 + Math.random() * 8,
    color: colors[Math.floor(Math.random() * colors.length)],
    speed: 2 + Math.random() * 3,
    drift: Math.random() * 2 - 1,
    rotation: Math.random() * 360,
    rotSpeed: Math.random() * 8 - 4
  }));

  let frame = 0;
  const maxFrames = 360;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.y += p.speed;
      p.x += p.drift;
      p.rotation += p.rotSpeed;
      if (p.y > canvas.height + 20) { p.y = -20; p.x = Math.random() * canvas.width; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frame++;
    if (frame < maxFrames) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}
