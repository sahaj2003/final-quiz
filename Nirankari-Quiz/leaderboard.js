/* ==========================================================================
   leaderboard.js
   Local-storage backed leaderboard: sorted by highest score, then by
   fastest completion time. Provides rendering helpers shared by the
   welcome screen, result screen and admin panel.
   ========================================================================== */

function nqGetLeaderboard() {
  try {
    const raw = localStorage.getItem(NQ_STORAGE_KEYS.leaderboard);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* ignore corrupt data */ }
  return [];
}

function nqSaveLeaderboard(list) {
  localStorage.setItem(NQ_STORAGE_KEYS.leaderboard, JSON.stringify(list));
}

function nqAddLeaderboardEntry(entry) {
  const list = nqGetLeaderboard();
  list.push(entry);
  nqSaveLeaderboard(list);
  return nqSortLeaderboard(list);
}

function nqSortLeaderboard(list) {
  return list.slice().sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.timeTaken - b.timeTaken;
  });
}

function nqClearLeaderboard() {
  nqSaveLeaderboard([]);
}

function nqFormatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.round(totalSeconds % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const NQ_MEDALS = ["🥇", "🥈", "🥉"];

/** Render a leaderboard table into a container element. */
function nqRenderLeaderboard(container, opts) {
  opts = opts || {};
  const limit = opts.limit || 100;
  const highlightName = opts.highlightName || null;
  const sorted = nqSortLeaderboard(nqGetLeaderboard()).slice(0, limit);

  if (sorted.length === 0) {
    container.innerHTML = `<div class="lb-empty muted">No scores yet — be the first to finish the quest!</div>`;
    return;
  }

  const rows = sorted.map((entry, i) => {
    const rank = i + 1;
    const medal = NQ_MEDALS[i] || rank;
    const isHighlight = highlightName && entry.name === highlightName.name &&
      entry.score === highlightName.score && entry.timeTaken === highlightName.timeTaken;
    return `
      <div class="lb-row ${rank <= 3 ? "lb-top lb-top-" + rank : ""} ${isHighlight ? "lb-highlight" : ""}">
        <span class="lb-rank">${medal}</span>
        <span class="lb-name">${nqEscapeHtml(entry.name)}</span>
        <span class="lb-score">${entry.score}/${entry.total}</span>
        <span class="lb-time">${nqFormatTime(entry.timeTaken)}</span>
      </div>`;
  }).join("");

  container.innerHTML = `
    <div class="lb-row lb-head">
      <span class="lb-rank">#</span>
      <span class="lb-name">Name</span>
      <span class="lb-score">Score</span>
      <span class="lb-time">Time</span>
    </div>
    ${rows}`;
}

function nqEscapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = String(str);
  return div.innerHTML;
}

function nqLeaderboardToCSV() {
  const sorted = nqSortLeaderboard(nqGetLeaderboard());
  const header = "Rank,Name,Score,Total,Time Taken (s),Date";
  const rows = sorted.map((e, i) =>
    [i + 1, `"${String(e.name).replace(/"/g, '""')}"`, e.score, e.total, Math.round(e.timeTaken), e.date || ""].join(",")
  );
  return [header, ...rows].join("\n");
}
