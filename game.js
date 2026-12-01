let currentTask = 0;
let timeLeft = 60;
let timerInterval = null;
let answered = false;
let scores = JSON.parse(localStorage.getItem('mathGameScores')) || [0, 0, 0];
let teamNames = JSON.parse(localStorage.getItem('mathGameTeamNames')) || ["Электрики", "Сварочное производство", "Логисты"];

const teamProfessions = ["⚡ Электрики", "🔥 Сварочное производство", "📦 Логисты"];

function startGame() {
  currentTask = 0;
  updateTeamNamesOnBoard();
  showScreen('screen-game');
  updateScores();
  loadTask();
}

function updateTeamNamesOnBoard() {
  const nameElements = document.querySelectorAll('.team-name');
  if(nameElements.length >= 3) {
    nameElements[0].textContent = teamNames[0];
    nameElements[1].textContent = teamNames[1];
    nameElements[2].textContent = teamNames[2];
  }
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
  const taskBox = document.getElementById('taskBox');
  
  taskBox.classList.remove('psychic-mode', 'boss-mode');
  
  if (t.time === 20) {
    badge.innerHTML = '<span class="mode-badge boss">🔥 ФИНАЛЬНЫЙ БОСС · 20 СЕКУНД</span>';
    taskBox.classList.add('boss-mode');
  } else if (t.mode === 'psychic') {
    badge.innerHTML = '<span class="mode-badge psychic">🔮 ЭКСТРАСЕНС-РЕЖИМ · 10 СЕКУНД</span>';
    taskBox.classList.add('psychic-mode');
  } else {
    badge.innerHTML = '<span class="mode-badge logic">🧠 ЛОГИЧЕСКИЙ РАУНД · 60 СЕКУНД</span>';
  }

  document.getElementById('taskTitle').textContent = t.blockName || 'Задание';
  document.getElementById('taskText').textContent = t.title + '. ' + t.text;
  document.getElementById('visualArea').innerHTML = t.visual || '';

  // ПОДКЛЮЧАЕМ MATHJAX ДЛЯ ФОРМУЛ
  if (window.MathJax && window.MathJax.typesetPromise) {
      MathJax.typesetPromise([document.getElementById('taskText')]);
  }

  const exp = document.getElementById('explainBox');
  exp.classList.remove('show');
  exp.innerHTML = '<b>💡 Пояснение:</b> ' + (t.explain || t.hint || '');

  const ansBox = document.getElementById('answersArea');
  ansBox.innerHTML = '';
  t.answers.forEach((a, i) => {
    const btn = document.createElement('button');
    btn.className = 'btn answer' + (t.mode === 'psychic' ? ' psychic' : '');
    btn.textContent = String.fromCharCode(65 + i) + ') ' + a;
    
    // ВОЗВРАЩАЕМ КЛИК ДЛЯ ВЫБОРА ОТВЕТА
    btn.onclick = () => checkAnswer(i);
    
    ansBox.appendChild(btn);
  });

  timeLeft = t.time || (t.mode === 'psychic' ? 10 : 60);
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
  const warnTime = t.mode === 'psychic' ? (t.time ? 5 : 3) : 10;
  el.classList.toggle('warning', timeLeft <= warnTime);
}

function checkAnswer(idx) {
  if (answered) return; 
  answered = true;
  clearInterval(timerInterval); // Останавливаем таймер
  
  const t = window.TASKS[currentTask];
  const buttons = document.querySelectorAll('#answersArea .btn.answer');
  
  buttons.forEach((btn, i) => {
    btn.disabled = true; // Блокируем
    if (i === t.correct) {
      btn.classList.add('correct'); // Правильный зеленый
    } else if (i === idx) {
      btn.classList.add('wrong'); // Нажатый неправильный красный
    }
  });

  document.getElementById('explainBox').classList.add('show');
  document.getElementById('scoreBtn').style.display = 'inline-block';
}

// Эта функция срабатывает, если время вышло, а никто не ответил
function revealAnswer(selectedIdx) {
  answered = true;
  clearInterval(timerInterval);
  const t = window.TASKS[currentTask];
  const buttons = document.querySelectorAll('#answersArea .btn.answer');
  buttons.forEach((btn, i) => {
    btn.disabled = true;
    if (i === t.correct) btn.classList.add('correct');
  });
  document.getElementById('explainBox').classList.add('show');
  document.getElementById('scoreBtn').style.display = 'inline-block';
}

function showScoreAssign() { 
  showScreen('screen-score'); 
  const t = window.TASKS[currentTask];
  const buttons = document.querySelectorAll('#screen-score .btn.answer');
  
  buttons.forEach((btn, i) => {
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
  
  document.getElementById('nextBtn').style.display = 'inline-block';
  document.getElementById('scoreBtn').style.display = 'none';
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
  // Присуждение балла (1, 2, 3)
  if (document.getElementById('screen-score')?.classList.contains('active')) {
    if (e.key === '1') assignPoint(0);
    if (e.key === '2') assignPoint(1);
    if (e.key === '3') assignPoint(2);
  }
  
  // Выбор ответа клавишами A, B, C, D
  if (document.getElementById('screen-game')?.classList.contains('active') && !answered) {
    if (e.key.toLowerCase() === 'a' || e.key.toLowerCase() === 'ф') checkAnswer(0);
    if (e.key.toLowerCase() === 'b' || e.key.toLowerCase() === 'и') checkAnswer(1);
    if (e.key.toLowerCase() === 'c' || e.key.toLowerCase() === 'с') checkAnswer(2);
    if (e.key.toLowerCase() === 'd' || e.key.toLowerCase() === 'в') checkAnswer(3);
  }
});