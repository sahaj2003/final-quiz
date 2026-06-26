/* ==========================================================================
   admin.js
   Password-gated admin panel: question CRUD, quiz settings, leaderboard
   management, CSV export, JSON import/export.
   ========================================================================== */

(function () {
  const loginScreen = document.getElementById("loginScreen");
  const dashboard = document.getElementById("dashboard");
  const adminPasswordInput = document.getElementById("adminPassword");
  const loginBtn = document.getElementById("loginBtn");
  const loginError = document.getElementById("loginError");
  const toast = document.getElementById("toast");

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2200);
  }

  /* ---------------- Login gate ---------------- */
  function tryLogin() {
    const settings = nqGetSettings();
    if (adminPasswordInput.value === settings.adminPassword) {
      sessionStorage.setItem(NQ_STORAGE_KEYS.adminAuth, "1");
      loginScreen.style.display = "none";
      dashboard.style.display = "block";
      renderAll();
    } else {
      loginError.textContent = "Incorrect password. Please try again.";
    }
  }
  loginBtn.addEventListener("click", tryLogin);
  adminPasswordInput.addEventListener("keydown", (e) => { if (e.key === "Enter") tryLogin(); });

  if (sessionStorage.getItem(NQ_STORAGE_KEYS.adminAuth) === "1") {
    loginScreen.style.display = "none";
    dashboard.style.display = "block";
    renderAll();
  }

  document.getElementById("logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem(NQ_STORAGE_KEYS.adminAuth);
    window.location.reload();
  });

  /* ---------------- Tabs ---------------- */
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  function renderAll() {
    renderQuestionsTable();
    loadSettingsForm();
    renderAdminLeaderboard();
  }

  /* ---------------- Questions CRUD ---------------- */
  const questionsBody = document.getElementById("questionsBody");
  const qModal = document.getElementById("qModal");
  const qModalTitle = document.getElementById("qModalTitle");
  const formQuestionText = document.getElementById("formQuestionText");
  const optInputs = document.querySelectorAll(".opt-input");
  let editingId = null;

  function renderQuestionsTable() {
    const list = nqGetQuestions();
    document.getElementById("qCount").textContent = list.length;
    questionsBody.innerHTML = list.map((q, i) => `
      <tr data-id="${q.id}">
        <td>${i + 1}</td>
        <td>${nqEscapeHtml(q.question)}</td>
        <td class="q-options-mini">${q.options.map((o, idx) =>
            idx === q.correctIndex ? `<span class="ok">✓ ${nqEscapeHtml(o)}</span>` : nqEscapeHtml(o)
          ).join("<br>")}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn edit-btn">✏️</button>
            <button class="icon-btn delete-btn">🗑️</button>
          </div>
        </td>
      </tr>
    `).join("");

    questionsBody.querySelectorAll(".edit-btn").forEach(btn => {
      btn.addEventListener("click", (e) => openEditModal(e.target.closest("tr").dataset.id));
    });
    questionsBody.querySelectorAll(".delete-btn").forEach(btn => {
      btn.addEventListener("click", (e) => deleteQuestion(e.target.closest("tr").dataset.id));
    });
  }

  function openAddModal() {
    editingId = null;
    qModalTitle.textContent = "Add Question";
    formQuestionText.value = "";
    optInputs.forEach(inp => inp.value = "");
    document.querySelectorAll('input[name="correctOpt"]').forEach(r => r.checked = false);
    qModal.classList.add("open");
  }

  function openEditModal(id) {
    const list = nqGetQuestions();
    const q = list.find(item => item.id === id);
    if (!q) return;
    editingId = id;
    qModalTitle.textContent = "Edit Question";
    formQuestionText.value = q.question;
    optInputs.forEach(inp => { inp.value = q.options[Number(inp.dataset.idx)] || ""; });
    document.querySelectorAll('input[name="correctOpt"]').forEach(r => {
      r.checked = Number(r.value) === q.correctIndex;
    });
    qModal.classList.add("open");
  }

  function deleteQuestion(id) {
    if (!confirm("Delete this question? This cannot be undone.")) return;
    const list = nqGetQuestions().filter(q => q.id !== id);
    nqSaveQuestions(list);
    renderQuestionsTable();
    showToast("Question deleted.");
  }

  document.getElementById("addQuestionBtn").addEventListener("click", openAddModal);
  document.getElementById("qModalClose").addEventListener("click", () => qModal.classList.remove("open"));
  qModal.addEventListener("click", (e) => { if (e.target === qModal) qModal.classList.remove("open"); });

  document.getElementById("saveQuestionBtn").addEventListener("click", () => {
    const text = formQuestionText.value.trim();
    const options = Array.from(optInputs).map(inp => inp.value.trim());
    const correctRadio = document.querySelector('input[name="correctOpt"]:checked');

    if (!text || options.some(o => !o) || !correctRadio) {
      showToast("Please fill in the question, all 4 options, and mark the correct answer.");
      return;
    }

    const list = nqGetQuestions();
    const correctIndex = Number(correctRadio.value);

    if (editingId) {
      const idx = list.findIndex(q => q.id === editingId);
      if (idx > -1) list[idx] = { id: editingId, question: text, options, correctIndex };
    } else {
      list.push({ id: "q_" + Date.now(), question: text, options, correctIndex });
    }
    nqSaveQuestions(list);
    qModal.classList.remove("open");
    renderQuestionsTable();
    showToast(editingId ? "Question updated." : "Question added.");
  });

  document.getElementById("exportQuestionsBtn").addEventListener("click", () => {
    downloadFile("nirankari-questions.json", JSON.stringify(nqGetQuestions(), null, 2), "application/json");
  });

  document.getElementById("importFile").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (!Array.isArray(imported)) throw new Error("not an array");
        const valid = imported.every(q => q.question && Array.isArray(q.options) && q.options.length === 4 && typeof q.correctIndex === "number");
        if (!valid) throw new Error("invalid shape");
        const withIds = imported.map((q, i) => ({ id: q.id || "imp_" + Date.now() + "_" + i, question: q.question, options: q.options, correctIndex: q.correctIndex }));
        if (confirm(`Import ${withIds.length} question(s)? Click OK to ADD to the existing bank, or Cancel to REPLACE it entirely.`)) {
          nqSaveQuestions(nqGetQuestions().concat(withIds));
        } else {
          nqSaveQuestions(withIds);
        }
        renderQuestionsTable();
        showToast("Questions imported.");
      } catch (err) {
        showToast("Import failed — please check the JSON format.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  /* ---------------- Settings ---------------- */
  const settingTimer = document.getElementById("settingTimer");
  const settingTotal = document.getElementById("settingTotal");
  const settingShuffle = document.getElementById("settingShuffle");
  const settingSound = document.getElementById("settingSound");

  function loadSettingsForm() {
    const s = nqGetSettings();
    settingTimer.value = s.timePerQuestion;
    settingTotal.value = s.totalQuestions;
    settingShuffle.checked = s.shuffleQuestions;
    settingSound.checked = s.soundEnabled;
  }

  document.getElementById("saveSettingsBtn").addEventListener("click", () => {
    const s = nqGetSettings();
    s.timePerQuestion = Math.max(5, Math.min(120, Number(settingTimer.value) || 15));
    s.totalQuestions = Math.max(1, Math.min(50, Number(settingTotal.value) || 10));
    s.shuffleQuestions = settingShuffle.checked;
    s.soundEnabled = settingSound.checked;
    nqSaveSettings(s);
    showToast("Settings saved.");
  });

  document.getElementById("changePasswordBtn").addEventListener("click", () => {
    const newPass = document.getElementById("newPassword").value.trim();
    if (!newPass) { showToast("Please enter a new password."); return; }
    const s = nqGetSettings();
    s.adminPassword = newPass;
    nqSaveSettings(s);
    document.getElementById("newPassword").value = "";
    showToast("Admin password updated.");
  });

  /* ---------------- Leaderboard ---------------- */
  function renderAdminLeaderboard() {
    nqRenderLeaderboard(document.getElementById("adminLbContainer"));
  }

  document.getElementById("resetLeaderboardBtn").addEventListener("click", () => {
    if (!confirm("Reset the entire leaderboard? This cannot be undone.")) return;
    nqClearLeaderboard();
    renderAdminLeaderboard();
    showToast("Leaderboard reset.");
  });

  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    downloadFile("nirankari-leaderboard.csv", nqLeaderboardToCSV(), "text/csv");
  });

  /* ---------------- Helpers ---------------- */
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
})();
