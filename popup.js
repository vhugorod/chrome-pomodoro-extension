function send(msg) {
  return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
}

function pad(n){ return n.toString().padStart(2, '0'); }

async function render() {
  const s = await send({ type: 'STATE_GET' });
  const timeEl = document.getElementById('time');
  const modeEl = document.getElementById('mode');
  const cyclesInfo = document.getElementById('cyclesInfo');

  if (s.running) {
    const remaining = Math.max(0, s.endTime - Date.now());
    const sec = Math.round(remaining / 1000);
    timeEl.textContent = `${pad(Math.floor(sec/60))}:${pad(sec%60)}`;
  } else {
    // if paused, endTime stores remaining ms; otherwise show default for mode
    let remaining = 0;
    if (typeof s.endTime === 'number' && s.endTime < 1000*60*200) {
      remaining = s.endTime;
    } else {
      const min = s.mode === 'break' ? s.breakMinutes : (s.mode === 'long-break' ? s.longBreakMinutes : s.workMinutes);
      remaining = min * 60 * 1000;
    }
    const sec = Math.round(remaining / 1000);
    timeEl.textContent = `${pad(Math.floor(sec/60))}:${pad(sec%60)}`;
  }

  let label = 'Idle';
  if (s.mode === 'work') label = 'Focus';
  if (s.mode === 'break') label = 'Break';
  if (s.mode === 'long-break') label = 'Long Break';
  modeEl.textContent = `${label} — ${s.running ? 'running' : 'paused'}`;

  document.getElementById('work').value = s.workMinutes;
  document.getElementById('break').value = s.breakMinutes;
  document.getElementById('longBreak').value = s.longBreakMinutes;
  document.getElementById('cycles').value = s.cyclesUntilLongBreak;
  cyclesInfo.textContent = `Cycles completed: ${s.cyclesCompleted}`;
}

document.getElementById('start').addEventListener('click', async () => {
  await send({ type: 'START' }); render();
});
document.getElementById('pause').addEventListener('click', async () => {
  await send({ type: 'PAUSE' }); render();
});
document.getElementById('resume').addEventListener('click', async () => {
  await send({ type: 'RESUME' }); render();
});
document.getElementById('reset').addEventListener('click', async () => {
  await send({ type: 'RESET' }); render();
});
document.getElementById('save').addEventListener('click', async () => {
  const workMinutes = Number(document.getElementById('work').value || 25);
  const breakMinutes = Number(document.getElementById('break').value || 5);
  const longBreakMinutes = Number(document.getElementById('longBreak').value || 15);
  const cyclesUntilLongBreak = Number(document.getElementById('cycles').value || 4);
  await send({ type: 'SAVE_SETTINGS', payload: { workMinutes, breakMinutes, longBreakMinutes, cyclesUntilLongBreak } });
  render();
});
document.getElementById('startBreak').addEventListener('click', async () => {
  await send({ type: 'START_BREAK' }); render();
});

// live ticking
setInterval(render, 1000);
render();
