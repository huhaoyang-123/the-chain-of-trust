const preferenceKey = 'chain-of-trust.sound';
const cues = {
  click: [[420, 270, 0, .055, .045, 'sine']],
  start: [[392, 392, 0, .16, .055, 'sine'], [587, 587, .075, .23, .065, 'sine']],
  goods: [[170, 85, 0, .11, .13, 'triangle'], [290, 190, .035, .065, .035, 'sine']],
  stone: [[125, 53, 0, .16, .15, 'triangle'], [750, 360, 0, .045, .05, 'triangle']],
  seal: [[185, 68, 0, .14, .14, 'triangle'], [480, 260, .035, .11, .04, 'triangle']],
  grind: [[265, 150, 0, .12, .06, 'triangle'], [315, 120, .065, .15, .06, 'triangle']],
  confirm: [[523, 523, 0, .18, .06, 'sine'], [784, 784, .07, .27, .075, 'sine']],
};

export function installSound(toggle, root) {
  let enabled = true;
  let context;
  let output;
  try {
    enabled = localStorage.getItem(preferenceKey) !== 'off';
  } catch {
    // The control still works for this session when storage is disabled.
  }

  function showPreference() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? '音效：开' : '音效：关';
    if (output) output.gain.value = enabled ? 1 : 0;
  }

  async function play(cue) {
    if (!enabled) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        output = context.createGain();
        output.connect(context.destination);
      }
      if (context.state !== 'running') await context.resume();
      if (!enabled || context.state !== 'running') return;
      const start = context.currentTime;
      for (const [from, to, delay, duration, volume, waveform] of cues[cue] ?? cues.click) {
        const time = start + delay;
        const tone = context.createOscillator();
        const envelope = context.createGain();
        tone.type = waveform;
        tone.frequency.setValueAtTime(from, time);
        tone.frequency.exponentialRampToValueAtTime(to, time + duration);
        envelope.gain.setValueAtTime(.001, time);
        envelope.gain.linearRampToValueAtTime(volume, time + .008);
        envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
        tone.connect(envelope);
        envelope.connect(output);
        tone.onended = () => {
          tone.disconnect();
          envelope.disconnect();
        };
        tone.start(time);
        tone.stop(time + duration);
      }
    } catch {
      // Audio may be unavailable under browser or device playback restrictions.
    }
  }

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    showPreference();
    try {
      localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    } catch {
      // Keep the in-memory preference.
    }
    if (enabled) play('click');
  });
  // Capture before chapter handlers replace their buttons in the DOM.
  root.addEventListener('click', event => {
    const control = event.target.closest('button, summary');
    if (!control || control === toggle || control.disabled) return;
    play(control.dataset.sound ?? 'click');
  }, { capture: true });
  showPreference();
}
