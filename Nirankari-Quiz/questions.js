/* ==========================================================================
   questions.js
   Default question bank for Knowledge Quest 2026.
   The admin panel can add, edit, delete, or replace these — overrides are
   kept in localStorage under NQ_QUESTIONS and always take precedence.
   ========================================================================== */

const NQ_DEFAULT_QUESTIONS = [
  {
    id: "q1",
    question: "Who was the first woman in Sewadal?",
    options: [
      "Jagat Mata Budhwanti Ji",
      "Rajmata Kulwant Kaur Ji",
      "Pujya Mata Savinder Ji",
      "None of the above"
    ],
    correctIndex: 1
  },
  {
    id: "q2",
    question: "When will Sant Nirankari Mission complete 100 years?",
    options: ["2028", "2030", "2029", "2031"],
    correctIndex: 2
  },
  {
    id: "q3",
    question: "For what was Sant Nirankari Mission awarded a Guinness World Record?",
    options: ["NYS", "Cleanliness Drive", "Project Amrit", "Lighthouse"],
    correctIndex: 3
  },
  {
    id: "q4",
    question: "Which book was written on Baba Boota Singh Ji?",
    options: ["Divya Gatha", "Divya Diksha", "Darpan", "Guruhardev"],
    correctIndex: 0
  },
  {
    id: "q5",
    question: "Who gave us the Panch Pran?",
    options: [
      "Baba Sajan Singh Ji",
      "Baba Avtar Singh Ji",
      "Baba Gurbachan Singh Ji",
      "Baba Hardev Singh Ji"
    ],
    correctIndex: 0
  }
];

const NQ_STORAGE_KEYS = {
  questions: "NQ_QUESTIONS",
  settings: "NQ_SETTINGS",
  leaderboard: "NQ_LEADERBOARD",
  visitorName: "NQ_VISITOR_NAME",
  session: "NQ_SESSION",
  lastResult: "NQ_LAST_RESULT",
  adminAuth: "NQ_ADMIN_AUTH"
};

const NQ_DEFAULT_SETTINGS = {
  timePerQuestion: 15,
  totalQuestions: 10,
  shuffleQuestions: true,
  adminPassword: "nirankari2026",
  soundEnabled: true
};

/** Read the active question bank (admin overrides win, else defaults). */
function nqGetQuestions() {
  try {
    const raw = localStorage.getItem(NQ_STORAGE_KEYS.questions);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) { /* fall through to defaults */ }
  return NQ_DEFAULT_QUESTIONS;
}

function nqSaveQuestions(list) {
  localStorage.setItem(NQ_STORAGE_KEYS.questions, JSON.stringify(list));
}

function nqGetSettings() {
  try {
    const raw = localStorage.getItem(NQ_STORAGE_KEYS.settings);
    if (raw) return Object.assign({}, NQ_DEFAULT_SETTINGS, JSON.parse(raw));
  } catch (e) { /* ignore */ }
  return Object.assign({}, NQ_DEFAULT_SETTINGS);
}

function nqSaveSettings(settings) {
  localStorage.setItem(NQ_STORAGE_KEYS.settings, JSON.stringify(settings));
}

/** Fisher-Yates shuffle, returns a new array. */
function nqShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Build the question set for one quiz run, honoring settings. */
function nqBuildQuizSet() {
  const settings = nqGetSettings();
  let pool = nqGetQuestions();
  if (settings.shuffleQuestions) pool = nqShuffle(pool);
  const count = Math.min(settings.totalQuestions, pool.length);
  return pool.slice(0, count);
}
