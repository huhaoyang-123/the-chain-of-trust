const preferenceKey = 'chain-of-trust.music';

export function installMusic(track, toggle, start) {
  let enabled = true;
  try {
    enabled = localStorage.getItem(preferenceKey) !== 'off';
  } catch {
    // When storage is unavailable, keep the preference for this page only.
  }

  track.volume = .45;

  function showPreference() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? '音乐：开' : '音乐：关';
  }

  function play() {
    if (enabled && track.paused) track.play().catch(() => {
      // Playback can be interrupted by a toggle or blocked by the browser.
    });
  }

  start.addEventListener('click', play);
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    showPreference();
    try {
      localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    } catch {
      // Keep the in-memory preference.
    }
    if (enabled) play();
    else track.pause();
  });
  showPreference();
}
