// background.js (Manifest V3, service worker)
const ALARM_NAME = 'pomodoro-finish';
const DEFAULTS = {
  workMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  cyclesUntilLongBreak: 4,
  mode: 'idle', // 'work' | 'break' | 'long-break' | 'idle'
  running: false,
  startTime: null,
  endTime: null,
  cyclesCompleted: 0,
};

async function getState() {
  const data = await chrome.storage.sync.get(DEFAULTS);
  return {...DEFAULTS, ...data};
}

async function setState(patch) {
  const next = {...await getState(), ...patch};
  await chrome.storage.sync.set(next);
  return next;
}

function minutesToMs(m) { return Math.round(m * 60 * 1000); }

async function scheduleEnd(endTime) {
  await chrome.alarms.create(ALARM_NAME, { when: endTime });
}

async function clearAlarm() {
  try { await chrome.alarms.clear(ALARM_NAME); } catch(e) {}
}

async function startTimer(mode) {
  const s = await getState();
  const now = Date.now();
  let durationMin = s.workMinutes;
  if (mode === 'break') durationMin = s.breakMinutes;
  if (mode === 'long-break') durationMin = s.longBreakMinutes;
  const endTime = now + minutesToMs(durationMin);
  await setState({ mode, running: true, startTime: now, endTime });
  await clearAlarm();
  await scheduleEnd(endTime);
}

async function pauseTimer() {
  const s = await getState();
  if (!s.running) return;
  const remaining = Math.max(0, s.endTime - Date.now());
  await setState({ running: false, mode: s.mode, startTime: null, endTime: remaining });
  await clearAlarm();
}

async function resumeTimer() {
  const s = await getState();
  if (s.running) return;
  // if paused, endTime is actually 'remaining ms'
  const remaining = typeof s.endTime === 'number' ? s.endTime : 0;
  const now = Date.now();
  const endTime = now + remaining;
  await setState({ running: true, startTime: now, endTime });
  await clearAlarm();
  await scheduleEnd(endTime);
}

async function resetTimer() {
  await clearAlarm();
  await setState({ ...DEFAULTS, // keep saved settings minutes and cycles config
    workMinutes: (await getState()).workMinutes,
    breakMinutes: (await getState()).breakMinutes,
    longBreakMinutes: (await getState()).longBreakMinutes,
    cyclesUntilLongBreak: (await getState()).cyclesUntilLongBreak,
  });
}

function notify(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title,
    message,
    silent: false
  });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    try {
      if (msg.type === 'STATE_GET') {
        sendResponse(await getState());
      } else if (msg.type === 'START') {
        await startTimer('work');
        sendResponse({ ok: true });
      } else if (msg.type === 'PAUSE') {
        await pauseTimer();
        sendResponse({ ok: true });
      } else if (msg.type === 'RESUME') {
        await resumeTimer();
        sendResponse({ ok: true });
      } else if (msg.type === 'RESET') {
        await resetTimer();
        sendResponse({ ok: true });
      } else if (msg.type === 'START_BREAK') {
        await startTimer('break');
        sendResponse({ ok: true });
      } else if (msg.type === 'SAVE_SETTINGS') {
        const { workMinutes, breakMinutes, longBreakMinutes, cyclesUntilLongBreak } = msg.payload;
        await setState({ workMinutes, breakMinutes, longBreakMinutes, cyclesUntilLongBreak });
        sendResponse({ ok: true });
      }
    } catch (e) {
      console.error(e);
      sendResponse({ ok: false, error: String(e) });
    }
  })();
  // keep message channel open for async
  return true;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  const s = await getState();
  if (!s.running) return;

  // Cycle switch
  let nextMode = 'break';
  let cyclesCompleted = s.cyclesCompleted;
  if (s.mode === 'work') {
    cyclesCompleted += 1;
    if (cyclesCompleted % s.cyclesUntilLongBreak === 0) {
      nextMode = 'long-break';
    } else {
      nextMode = 'break';
    }
    notify('Work session complete', 'Nice! Time for a break.');
  } else {
    nextMode = 'work';
    notify('Break finished', 'Back to focus!');
  }

  await setState({ running: false, mode: s.mode, cyclesCompleted });
  // Automatically start next session
  await startTimer(nextMode);
});

// Initialize defaults on install
chrome.runtime.onInstalled.addListener(async () => {
  await setState({});
});
