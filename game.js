let currentTask = 0;
let timeLeft = 60;
let timerInterval = null;
let answered = false;
let scores = JSON.parse(localStorage.getItem('mathGameScores')) || [0, 0, 0];
let teamNames = JSON.parse(localStorage.getItem('mathGameTeamNames')) || ["Электрики", "Сварщики", "Логисты"];

const teamProfessions = ["⚡ Электрики", "🔥 Сварочное производство", "📦 Логисты"];

function startGame() {
  currentTask = 0;
  updateTeamNamesOnBoard(); // Обновляем имена при старте
  showScreen('screen-game');
  updateScores();
  loadTask();
}

function updateTeamNamesOnBoard() {
  // Обновляем HTML-элементы с именами команд
  document.querySelectorAll('.team-name')[0].textContent = teamNames[0];
  document.querySelectorAll('.team-name')[1].textContent = teamNames[1];
  document.querySelectorAll('.team-name')[2].textContent = teamNames[2];
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function loadTask() {
  const tasks = window.TASKS;
  if (currentTask >= tasks.length) { endBlock(); return; }
  const t = tasks[currentTask];
  answered = false;

  document.getElementById('progress').style.width = (currentTask / tasks.length * 100) + '%';

  const badge = document.getElementById('modeBadge');
  if (t.mode === 'psychic') {
    badge.innerHTML = '<span class="mode-badge psychic">🔮 ЭКСТРАСЕНС-РЕЖИМ · 10 СЕКУНД</span>';
    document.getElementById('taskBox').classList.add('psychic-mode');
  } else {
    badge.innerHTML = '<span class="mode-badge logic">🧠 ЛОГИЧЕСКИЙ РАУНД · 60 СЕКУНД</span>';
    document.getElementById('taskBox').classList.remove('psychic-mode');
  }

  document.getElementById('taskTitle').textContent = t.blockName || 'Задание';
  document.getElementById('taskText').textContent = t.title + '. ' + t.text;
  document.getElementById('visualArea').innerHTML = t.visual || '';

  const exp = document.getElementById('explainBox');
  exp.classList.remove('show');
  exp.innerHTML = '<b>💡 Пояснение:</b> ' + (t.explain || t.hint || '');

  const ansBox = document.getElementById('answersArea');
  ansBox.innerHTML = '';
  t.answers.forEach((a, i) => {
    const btn = document.createElement('button');
    btn.className = 'btn answer' + (t.mode === 'psychic' ? ' psychic' : '');
    btn.textContent = String.fromCharCode(65 + i) + ') ' + a;
    btn.onclick = () => checkAnswer(i);
    ansBox.appendChild(btn);
  });

  timeLeft = t.mode === 'psychic' ? 10 : 60;
  updateTimer();
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimer();
    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      if (!answered) revealAnswer(-1);
    }
  }, 1000);

  document.getElementById('nextBtn').style.display = 'none';
  document.getElementById('scoreBtn').style.display = 'inline-block';
}

function updateTimer() {
  const el = document.getElementById('timer');
  el.textContent = timeLeft;
  const t = window.TASKS[currentTask];
  el.classList.toggle('warning', timeLeft <= (t.mode === 'psychic' ? 3 : 10));
}

function checkAnswer(idx) {
  if (answered) return;
  answered = true;
  clearInterval(timerInterval);
  revealAnswer(idx);
}

function revealAnswer(selectedIdx) {
  answered = true;
  clearInterval(timerInterval);
  const t = window.TASKS[currentTask];
  const buttons = document.querySelectorAll('#answersArea .btn.answer');
  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === t.correct) btn.classList.add('correct');
    else if (i === selectedIdx) btn.classList.add('wrong');
  });
  document.getElementById('explainBox').classList.add('show');
  document.getElementById('scoreBtn').style.display = 'inline-block';
  document.getElementById('nextBtn').style.display = 'inline-block';
}

function showScoreAssign() { 
  showScreen('screen-score'); 
  const t = window.TASKS[currentTask];
  const buttons = document.querySelectorAll('#screen-score .btn.answer');
  
  buttons.forEach((btn, i) => {
    // Если это профессиональный блок
    if (t.blockName && (t.blockName.startsWith("⚡") || t.blockName.startsWith("🔥") || t.blockName.startsWith("📦"))) {
      if (t.blockName.startsWith(teamProfessions[i])) {
        btn.innerHTML = `${teamNames[i]} <small style="display:block; color:#22a745; font-weight:bold; font-size:0.8em;">(Своя задача: +2 балла)</small>`;
      } else {
        btn.innerHTML = `${teamNames[i]} <small style="display:block; color:#e03e3e; font-weight:normal; font-size:0.8em;">(Перехват: +1 балл)</small>`;
      }
    } else {
      btn.innerHTML = teamNames[i];
    }
  });
}

function assignPoint(teamIdx) {
  const t = window.TASKS[currentTask];
  let points = 1;

  if (t.blockName && t.blockName.startsWith(teamProfessions[teamIdx])) {
    points = 2;
  } else if (t.blockName && (t.blockName.startsWith("⚡") || t.blockName.startsWith("🔥") || t.blockName.startsWith("📦"))) {
    points = 1;
  }

  scores[teamIdx] += points;
  localStorage.setItem('mathGameScores', JSON.stringify(scores));
  updateScores();
  
  alert(`${teamNames[teamIdx]} получает ${points} балл(а)!`);

  showScreen('screen-game');
  nextTask();
}

function updateScores() {
  for (let i = 0; i < 3; i++) {
    const el = document.getElementById('score' + (i+1));
    if (el) el.textContent = scores[i];
  }
}

function nextTask() {
  currentTask++;
  if (currentTask >= window.TASKS.length) endBlock();
  else loadTask();
}

function endBlock() {
  clearInterval(timerInterval);
  document.getElementById('progress').style.width = '100%';
  window.location.href = 'index.html?menu=true';
}

document.addEventListener('keydown', (e) => {
  if (document.getElementById('screen-score')?.classList.contains('active')) {
    if (e.key === '1') assignPoint(0);
    if (e.key === '2') assignPoint(1);
    if (e.key === '3') assignPoint(2);
  }
});