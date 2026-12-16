(() => {
  'use strict';

  const trigger = document.querySelector('[data-clank]');
  if (!trigger) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'clank-game';
  dialog.setAttribute('aria-labelledby', 'clank-title');
  dialog.setAttribute('aria-describedby', 'clank-rules');
  dialog.innerHTML = `
    <div class="clank-head">
      <h2 id="clank-title">Clank!</h2>
      <button type="button" class="clank-close" aria-label="Close game">×</button>
    </div>
    <div class="clank-grip"><img src="/grip.svg" width="600" height="200" alt="A human and a robot shake hands"></div>
    <div class="clank-panel">
      <div class="clank-scores">
        <span>Streak <b class="clank-score">0</b></span>
        <span>Best <b class="clank-best">0</b></span>
      </div>
      <p id="clank-rules">Tap Clank! or press Space when the pin is in the yellow.</p>
      <div class="clank-track" aria-hidden="true">
        <div class="clank-zone"></div>
        <div class="clank-pin"></div>
      </div>
      <p class="clank-status" role="status" aria-atomic="true"></p>
      <button type="button" class="clank-hit" aria-keyshortcuts="Space" autofocus>Clank!</button>
    </div>`;
  document.body.append(dialog);
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.hidden = false;

  const hit = dialog.querySelector('.clank-hit');
  const pin = dialog.querySelector('.clank-pin');
  const zone = dialog.querySelector('.clank-zone');
  const score = dialog.querySelector('.clank-score');
  const record = dialog.querySelector('.clank-best');
  const status = dialog.querySelector('.clank-status');
  const grip = dialog.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'clankerware.clank.best';
  let best = 0;
  try {
    const saved = Number(localStorage.getItem(key));
    if (Number.isSafeInteger(saved) && saved > 0) best = saved;
  } catch { /* Storage is optional. */ }
  record.textContent = best;

  let streak, start, crossing, width, position, frame;
  let playing = false;

  function move(now) {
    const phase = Math.max(0, now - start) / crossing % 2;
    position = Math.abs(phase - 1);
    if (streak % 2 === 0) position = 1 - position;
    pin.style.left = `${position * 100}%`;
    frame = requestAnimationFrame(move);
  }

  function round() {
    cancelAnimationFrame(frame);
    score.textContent = streak;
    width = Math.max(0.14, 0.32 - streak * 0.018);
    zone.style.width = `${width * 100}%`;
    crossing = Math.max(720, 1600 - streak * 85) * (reduced.matches ? 1.4 : 1);
    start = performance.now();
    move(start);
  }

  function play() {
    playing = true;
    streak = 0;
    hit.textContent = 'Clank!';
    status.textContent = 'Go for a streak!';
    round();
  }

  function attempt() {
    if (!playing) return play();
    // Judge the last rendered pin, not where it might be on the next frame.
    const offset = Math.abs(position - 0.5);
    if (offset > width / 2) {
      playing = false;
      cancelAnimationFrame(frame);
      status.textContent = `Missed! Streak: ${streak}.`;
      hit.textContent = 'Play again';
      return;
    }

    streak++;
    if (streak > best) {
      best = streak;
      record.textContent = best;
      try { localStorage.setItem(key, String(best)); } catch { /* Keep the in-memory best. */ }
    }
    status.textContent = `${offset < width / 8 ? 'Perfect!' : 'Clank!'} Streak: ${streak}`;
    if (!reduced.matches) {
      grip.animate([{ transform: 'scale(1.12) rotate(-2deg)' }, { transform: 'none' }],
        { duration: 220, easing: 'ease-out' });
    }
    round();
  }

  trigger.addEventListener('click', () => {
    dialog.showModal();
    play();
    hit.focus({ preventScroll: true });
  });
  hit.addEventListener('click', attempt);
  dialog.addEventListener('keydown', event => {
    if (event.key !== ' ' || event.target.closest('.clank-close')) return;
    event.preventDefault();
    if (!event.repeat) attempt();
  });
  dialog.querySelector('.clank-close').addEventListener('click', () => dialog.close());
  // Escape uses the dialog's native close behavior.
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    cancelAnimationFrame(frame);
    trigger.focus({ preventScroll: true });
  });
})();
