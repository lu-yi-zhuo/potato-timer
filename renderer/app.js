const CIRCLE_CIRCUMFERENCE = 565.48; // 2 * π * 90

let workMinutes = 25;
let breakMinutes = 5;
let timeLeft = workMinutes * 60;
let totalTime = workMinutes * 60;
let isRunning = false;
let isBreakMode = false;
let timerInterval = null;
let tomatoCount = 0;

const timerDisplay = document.getElementById('timer-display');
const statusText = document.getElementById('status-text');
const progressCircle = document.getElementById('progress-circle');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');
const workTimeInput = document.getElementById('work-time-input');
const breakTimeInput = document.getElementById('break-time-input');
const tomatoIcons = document.getElementById('tomato-icons');

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateDisplay() {
  timerDisplay.textContent = formatTime(timeLeft);

  const progress = 1 - (timeLeft / totalTime);
  const offset = CIRCLE_CIRCUMFERENCE * progress;
  progressCircle.style.strokeDashoffset = offset;
}

function updateTomatoIcons() {
  tomatoIcons.textContent = tomatoCount > 0
    ? '\u{1F345}'.repeat(Math.min(tomatoCount, 12))
    : '\u2014';
}

function startTimer() {
  if (isRunning) return;

  isRunning = true;
  btnStart.disabled = true;
  btnPause.disabled = false;
  workTimeInput.disabled = true;
  breakTimeInput.disabled = true;

  timerInterval = setInterval(() => {
    timeLeft--;
    updateDisplay();

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      isRunning = false;
      onTimerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  if (!isRunning) return;

  clearInterval(timerInterval);
  isRunning = false;
  btnStart.disabled = false;
  btnPause.disabled = true;
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  isBreakMode = false;

  workMinutes = parseInt(workTimeInput.value) || 25;
  breakMinutes = parseInt(breakTimeInput.value) || 5;

  timeLeft = workMinutes * 60;
  totalTime = workMinutes * 60;

  statusText.textContent = '\u5DE5\u4F5C\u65F6\u95F4';
  document.body.classList.remove('break-mode');

  btnStart.disabled = false;
  btnPause.disabled = true;
  workTimeInput.disabled = false;
  breakTimeInput.disabled = false;

  updateDisplay();
}

function onTimerComplete() {
  if (isBreakMode) {
    // 休息结束，切换到工作
    showNotification('\u4F11\u606F\u7ED3\u675F', '\u5F00\u59CB\u65B0\u7684\u5DE5\u4F5C\u65F6\u6BB5\u5427\uFF01');
    isBreakMode = false;
    workMinutes = parseInt(workTimeInput.value) || 25;
    timeLeft = workMinutes * 60;
    totalTime = workMinutes * 60;
    statusText.textContent = '\u5DE5\u4F5C\u65F6\u95F4';
    document.body.classList.remove('break-mode');
  } else {
    // 工作结束，切换到休息，计数+1
    tomatoCount++;
    updateTomatoIcons();
    showNotification('\u5DE5\u4F5C\u5B8C\u6210', '\u4F11\u606F\u4E00\u4E0B\u5427\uFF01');
    isBreakMode = true;
    breakMinutes = parseInt(breakTimeInput.value) || 5;
    timeLeft = breakMinutes * 60;
    totalTime = breakMinutes * 60;
    statusText.textContent = '\u4F11\u606F\u65F6\u95F4';
    document.body.classList.add('break-mode');
  }

  btnStart.disabled = false;
  btnPause.disabled = true;
  updateDisplay();
}

function showNotification(title, body) {
  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body });
        }
      });
    }
  }
}

// 时间输入变化时更新（仅在未运行时）
workTimeInput.addEventListener('change', () => {
  if (!isRunning && !isBreakMode) {
    workMinutes = parseInt(workTimeInput.value) || 25;
    timeLeft = workMinutes * 60;
    totalTime = workMinutes * 60;
    updateDisplay();
  }
});

breakTimeInput.addEventListener('change', () => {
  if (!isRunning && isBreakMode) {
    breakMinutes = parseInt(breakTimeInput.value) || 5;
    timeLeft = breakMinutes * 60;
    totalTime = breakMinutes * 60;
    updateDisplay();
  }
});

// 事件监听
btnStart.addEventListener('click', startTimer);
btnPause.addEventListener('click', pauseTimer);
btnReset.addEventListener('click', resetTimer);

// 初始化
updateDisplay();
updateTomatoIcons();

// 请求通知权限
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}
