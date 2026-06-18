'use strict';

const POINTS_PER_Q = 20;
const TIMER_SEC    = 20;
const HISTORY_KEY  = 'news-quiz-history';

let allWeeks      = [];
let questions     = [];
let currentIdx    = 0;
let score         = 0;
let results       = [];
let timerInterval = null;
let timeLeft      = TIMER_SEC;
let answered      = false;
let activeWeek    = null;

// ── LocalStorage ───────────────────────────────────────────────────────────────

function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch { return []; }
}

function saveRecord(record) {
  const history = getHistory();
  const idx = history.findIndex(r => r.week === record.week);
  if (idx >= 0) history[idx] = record;
  else history.unshift(record);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function getWeekRecord(week) {
  return getHistory().find(r => r.week === week) || null;
}

// ── Load ───────────────────────────────────────────────────────────────────────

async function loadIndex() {
  try {
    const res = await fetch('data/index.json');
    const data = await res.json();
    allWeeks = data.weeks || [];
    renderHome();
  } catch {
    document.getElementById('week-list').innerHTML =
      '<p style="color:var(--muted);font-size:0.85rem;padding:16px">載入失敗，請重整頁面</p>';
  }
}

async function loadWeek(weekMeta) {
  const res = await fetch(`data/${weekMeta.file}`);
  const data = await res.json();
  questions  = data.questions || [];
  activeWeek = weekMeta;
}

// ── Home ───────────────────────────────────────────────────────────────────────

function renderHome() {
  const history   = getHistory();
  const completed = history.length;

  const statsEl = document.getElementById('personal-stats');
  const histBtn = document.getElementById('btn-history');

  if (completed > 0) {
    const best  = Math.max(...history.map(r => r.score));
    const total = history.reduce((s, r) => s + r.score, 0);
    statsEl.innerHTML = `
      <div class="stat-item">
        <span class="stat-val">${completed}</span>
        <span class="stat-lbl">週完成</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <span class="stat-val">${best}</span>
        <span class="stat-lbl">最高分</span>
      </div>
      <div class="stat-divider"></div>
      <div class="stat-item">
        <span class="stat-val">${total}</span>
        <span class="stat-lbl">累積分數</span>
      </div>
    `;
    statsEl.style.display = 'flex';
    histBtn.style.display = 'flex';
  } else {
    statsEl.style.display = 'none';
    histBtn.style.display = 'none';
  }

  const listEl = document.getElementById('week-list');
  listEl.innerHTML = '';

  for (const [i, w] of allWeeks.entries()) {
    const rec     = getWeekRecord(w.week);
    const isLatest = i === 0;
    const card    = document.createElement('div');
    card.className = 'week-row' + (rec ? ' done' : '') + (isLatest ? ' latest' : '');

    const d = new Date(w.date);
    const dateStr = `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`;

    card.innerHTML = `
      <div class="week-row-info">
        <div class="week-row-label">
          ${isLatest ? '<span class="latest-tag">本週最新</span>' : ''}
          ${w.label}
        </div>
        <div class="week-row-date">${dateStr}</div>
      </div>
      <div class="week-row-right">
        ${rec
          ? `<span class="week-score-tag">${rec.score} 分</span><span class="week-check">✅</span>`
          : `<span class="week-badge">${isLatest ? '立即挑戰 →' : '挑戰 →'}</span>`
        }
      </div>
    `;
    card.addEventListener('click', async () => {
      card.style.opacity = '0.6';
      await loadWeek(w);
      card.style.opacity = '';
      startQuiz();
    });
    listEl.appendChild(card);
  }
}

document.getElementById('btn-history').addEventListener('click', () => {
  renderHistory();
  showScreen('screen-history');
});

// ── Start ──────────────────────────────────────────────────────────────────────

function startQuiz() {
  if (!questions.length) return;
  currentIdx = 0;
  score      = 0;
  results    = [];
  showScreen('screen-quiz');
  showQuestion();
}

// ── Question ───────────────────────────────────────────────────────────────────

function showQuestion() {
  const q  = questions[currentIdx];
  answered = false;

  document.getElementById('q-idx').textContent   = currentIdx + 1;
  document.getElementById('q-total').textContent = questions.length;
  document.getElementById('q-cat').textContent   = q.category;
  document.getElementById('q-num').textContent   = `Q${q.id}`;
  document.getElementById('q-text').textContent  = q.question;

  const pct = (currentIdx / questions.length) * 100;
  document.getElementById('prog-fill').style.width = pct + '%';

  renderOptions(q);
  document.getElementById('explain-panel').classList.remove('visible');
  startTimer();
}

function renderOptions(q) {
  const area   = document.getElementById('answer-area');
  const labels = ['A', 'B', 'C', 'D'];

  const grid = document.createElement('div');
  grid.className = 'options-grid';

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className     = 'option-btn';
    btn.dataset.value = labels[i];
    btn.innerHTML     = `<span class="opt-label">${labels[i]}</span><span>${opt}</span>`;
    btn.addEventListener('click', () => {
      if (answered) return;
      grid.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      confirmBtn.classList.add('ready');
      confirmBtn.disabled = false;
    });
    grid.appendChild(btn);
  });

  const confirmBtn = document.createElement('button');
  confirmBtn.className   = 'btn-confirm';
  confirmBtn.textContent = '確認答案';
  confirmBtn.disabled    = true;
  confirmBtn.addEventListener('click', () => {
    const sel = grid.querySelector('.option-btn.selected');
    if (!sel) return;
    submitAnswer(q, grid, sel.dataset.value);
  });

  area.innerHTML = '';
  area.appendChild(grid);
  area.appendChild(confirmBtn);
}

function submitAnswer(q, grid, chosen) {
  stopTimer();
  answered = true;

  const correct = chosen === q.answer;
  if (correct) score += POINTS_PER_Q;

  grid.querySelectorAll('.option-btn').forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.value === q.answer)  btn.classList.add('correct');
    else if (btn.dataset.value === chosen) btn.classList.add('wrong');
  });

  results.push({ question: q.question, category: q.category, correct });
  showExplanation(correct, q.explanation);
}

// ── Explanation ────────────────────────────────────────────────────────────────

function showExplanation(correct, text) {
  const head = document.getElementById('explain-head');
  head.textContent = correct ? '✅ 答對了！' : '❌ 答錯了！';
  head.className   = correct ? 'explain-head correct-head' : 'explain-head wrong-head';

  document.getElementById('explain-body').textContent = text;

  const isLast = currentIdx === questions.length - 1;
  document.getElementById('btn-next').textContent = isLast ? '查看結果 →' : '下一題 →';

  document.getElementById('explain-panel').classList.add('visible');
}

document.getElementById('btn-next').addEventListener('click', () => {
  currentIdx++;
  if (currentIdx < questions.length) showQuestion();
  else showResult();
});

// ── Timer ──────────────────────────────────────────────────────────────────────

function startTimer() {
  timeLeft = TIMER_SEC;
  updateTimerUI();
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerUI();
    if (timeLeft <= 0) { stopTimer(); timeoutAnswer(); }
  }, 1000);
}

function stopTimer() { clearInterval(timerInterval); }

function updateTimerUI() {
  document.getElementById('timer-num').textContent = timeLeft;
  const ring = document.getElementById('t-ring');
  ring.style.strokeDasharray = `${(timeLeft / TIMER_SEC) * 100} 100`;
  ring.classList.toggle('warn',   timeLeft <= 10 && timeLeft > 5);
  ring.classList.toggle('danger', timeLeft <= 5);
}

function timeoutAnswer() {
  if (answered) return;
  answered = true;
  const q = questions[currentIdx];

  document.querySelectorAll('#answer-area .option-btn').forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.value === q.answer) btn.classList.add('correct');
  });
  document.querySelector('#answer-area .btn-confirm').disabled = true;

  results.push({ question: q.question, category: q.category, correct: false });
  showExplanation(false, `⏰ 時間到！${q.explanation}`);
}

// ── Result ─────────────────────────────────────────────────────────────────────

const GRADES = [
  [100, '🏆', '完全解毒！資訊免疫力滿點'],
  [80,  '🌟', '優秀！假訊息在你面前無所遁形'],
  [60,  '📚', '不錯！繼續保持閱讀好習慣'],
  [40,  '📰', '加油！假訊息正在趁隙而入'],
  [0,   '💡', '需要補強！本週解毒不完全'],
];

function currentGrade() {
  const pct = Math.round((score / (questions.length * POINTS_PER_Q)) * 100);
  return GRADES.find(([min]) => pct >= min);
}

function showResult() {
  showScreen('screen-result');

  const total        = questions.length * POINTS_PER_Q;
  const pct          = Math.round((score / total) * 100);
  const g            = currentGrade();
  const correctCount = results.filter(r => r.correct).length;

  saveRecord({
    week:    activeWeek.week,
    label:   activeWeek.label,
    score,
    total,
    correct: correctCount,
    date:    new Date().toISOString(),
    results,
  });

  document.getElementById('result-week').textContent  = activeWeek.label;
  document.getElementById('result-emoji').textContent = g[1];
  document.getElementById('grade-text').textContent   = g[2];

  const el = document.getElementById('score-num');
  let n = 0;
  const step = setInterval(() => {
    n = Math.min(n + 2, score);
    el.textContent = n;
    if (n >= score) clearInterval(step);
  }, 16);

  setTimeout(() => {
    document.getElementById('immunity-fill').style.width = pct + '%';
  }, 100);

  const list = document.getElementById('result-list');
  list.innerHTML = '';
  results.forEach((r, i) => {
    const div     = document.createElement('div');
    div.className = 'result-item';
    const preview = r.question.length > 32 ? r.question.slice(0, 32) + '…' : r.question;
    div.innerHTML = `
      <span class="result-icon">${r.correct ? '✅' : '❌'}</span>
      <span class="result-q">Q${i + 1}｜${r.category}｜${preview}</span>
      <span class="result-pts ${r.correct ? 'got' : 'miss'}">${r.correct ? '+20' : '0'}</span>`;
    list.appendChild(div);
  });

  document.getElementById('btn-view-history').style.display = 'block';
}

document.getElementById('btn-restart').addEventListener('click', () => {
  showScreen('screen-home');
  renderHome();
});

document.getElementById('btn-view-history').addEventListener('click', () => {
  renderHistory();
  showScreen('screen-history');
});

// ── History ────────────────────────────────────────────────────────────────────

function renderHistory() {
  const history = getHistory();
  if (!history.length) return;

  const completed = history.length;
  const best      = Math.max(...history.map(r => r.score));
  const avg       = Math.round(history.reduce((s, r) => s + r.score, 0) / completed);

  document.getElementById('hist-stats-bar').innerHTML = `
    <div class="hist-stat">
      <span class="hist-stat-val">${completed}</span>
      <span class="hist-stat-lbl">週完成</span>
    </div>
    <div class="stat-divider"></div>
    <div class="hist-stat">
      <span class="hist-stat-val">${best}</span>
      <span class="hist-stat-lbl">最高分</span>
    </div>
    <div class="stat-divider"></div>
    <div class="hist-stat">
      <span class="hist-stat-val">${avg}</span>
      <span class="hist-stat-lbl">平均分</span>
    </div>
  `;

  const list   = document.getElementById('hist-list');
  list.innerHTML = '';

  const sorted = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
  const topScore = best;

  sorted.forEach(r => {
    const d       = new Date(r.date);
    const dateStr = `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`;
    const g       = GRADES.find(([min]) => Math.round((r.score / r.total) * 100) >= min);
    const isTop   = r.score === topScore && completed > 1;
    const pct     = Math.round((r.score / r.total) * 100);

    const div = document.createElement('div');
    div.className = 'hist-item' + (isTop ? ' top' : '');
    div.innerHTML = `
      <div class="hist-emoji">${g ? g[1] : '📝'}</div>
      <div class="hist-info">
        <div class="hist-label">${r.label}${isTop ? ' <span class="top-tag">最高分</span>' : ''}</div>
        <div class="hist-meta">${dateStr}・答對 ${r.correct}/${r.results ? r.results.length : 5} 題</div>
        <div class="hist-bar-wrap">
          <div class="hist-bar"><div class="hist-bar-fill" style="width:${pct}%"></div></div>
        </div>
      </div>
      <div class="hist-score-col">
        <span class="hist-score">${r.score}</span>
        <span class="hist-denom">/100</span>
      </div>
    `;
    list.appendChild(div);
  });
}

document.getElementById('btn-back-home').addEventListener('click', () => {
  showScreen('screen-home');
  renderHome();
});

// ── Share ──────────────────────────────────────────────────────────────────────

function buildShareText() {
  const g    = currentGrade();
  const url  = window.location.href.split('?')[0];
  return (
    `🧪 時事解毒室｜天下雜誌 ${activeWeek?.label || ''}\n\n` +
    `我拿了 ${score}/100 分 ${g ? g[1] : ''}\n${g ? g[2] : ''}\n\n` +
    `每週五題，解開假訊息的毒 💉\n你解毒了嗎？來挑戰看看 👇\n${url}`
  );
}

async function doShare(text) {
  const url = window.location.href.split('?')[0];
  if (navigator.share) {
    try { await navigator.share({ title: '時事解毒室｜天下雜誌', text, url }); return; }
    catch { /* fallthrough */ }
  }
  await navigator.clipboard.writeText(text);
  showToast('✅ 已複製，貼給朋友吧！');
}

document.getElementById('btn-share').addEventListener('click', () => doShare(buildShareText()));

document.getElementById('btn-invite').addEventListener('click', () => {
  const url  = window.location.href.split('?')[0];
  const text = `🧪 時事解毒室｜天下雜誌\n\n每週五題時事測驗，保持閱讀、不受假訊息侵害 💉\n你解毒了嗎？👇\n${url}`;
  doShare(text);
});

// ── Toast ──────────────────────────────────────────────────────────────────────

let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

// ── Util ───────────────────────────────────────────────────────────────────────

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

loadIndex();
