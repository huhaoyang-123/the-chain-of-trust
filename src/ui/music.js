const preferenceKey = 'chain-of-trust.music';
const fadeDuration = 2400;

export function installMusic(main, finale, toggle) {
  const levels = new Map([[main, .45], [finale, .42]]);
  let enabled = true;
  let track;
  let frame;
  let revision = 0;
  try {
    enabled = localStorage.getItem(preferenceKey) !== 'off';
  } catch {
    // When storage is unavailable, keep the preference for this page only.
  }

  function showPreference() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? '音乐：开' : '音乐：关';
  }

  function stop(audio) {
    audio.pause();
    audio.currentTime = 0;
  }

  async function updatePlayback() {
    cancelAnimationFrame(frame);
    const request = ++revision;
    const outgoing = track === main ? finale : main;
    if (!enabled || !track) {
      for (const audio of levels.keys()) {
        if (audio === track) audio.pause();
        else stop(audio);
      }
      return;
    }

    const incoming = track;
    const crossfade = !outgoing.paused;
    if (incoming.paused) incoming.volume = crossfade ? 0 : levels.get(incoming);
    try {
      await incoming.play();
    } catch {
      // Keep the previous track audible if the browser blocks the new track.
      return;
    }
    if (request !== revision) return;
    if (!crossfade) return;

    const start = performance.now();
    const from = outgoing.volume;
    const to = incoming.volume;
    function fade(now) {
      const progress = Math.min(1, (now - start) / fadeDuration);
      const blend = (1 - Math.cos(Math.PI * progress)) / 2;
      outgoing.volume = from * (1 - blend);
      incoming.volume = to + (levels.get(incoming) - to) * blend;
      if (progress < 1) frame = requestAnimationFrame(fade);
      else stop(outgoing);
    }
    frame = requestAnimationFrame(fade);
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    showPreference();
    try {
      localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    } catch {
      // Keep the in-memory preference.
    }
    updatePlayback();
  });
  showPreference();
  return function setScene(inGame, inFinale) {
    const next = inGame ? (inFinale ? finale : main) : undefined;
    if (track === next) return;
    track = next;
    updatePlayback();
  };
}
