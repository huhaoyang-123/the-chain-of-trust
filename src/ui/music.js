import spring from '../assets/season-spring.mp3';
import summer from '../assets/season-summer.mp3';
import autumn from '../assets/season-autumn.mp3';
import winter from '../assets/season-winter.mp3';

const transitions = { 2: spring, 3: summer, 4: autumn, 5: winter };
const preferenceKey = 'chain-of-trust.music';
const fadeDuration = 2400;

export function installMusic(main, finale, cue, toggle) {
  const levels = new Map([[main, .45], [finale, .42]]);
  const mixLevels = new Map(levels);
  cue.volume = .55;
  let duck = 1;
  let cueFrame;
  let cueRevision = 0;
  let previousChapter;
  let wasEntrance = false;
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

  function setLevel(audio, level) {
    mixLevels.set(audio, level);
    audio.volume = level * duck;
  }

  function setDuck(factor) {
    duck = factor;
    for (const [audio, level] of mixLevels) audio.volume = level * duck;
  }

  function stopCue() {
    cueRevision += 1;
    cue.pause();
    cancelAnimationFrame(cueFrame);
    if (duck !== 1) setDuck(1);
  }

  async function playCue(source) {
    const request = ++cueRevision;
    cue.src = source;
    try {
      await cue.play();
    } catch {
      return;
    }
    if (request !== cueRevision) return;
    function mixCue() {
      if (cue.paused) {
        setDuck(1);
        return;
      }
      const attack = Math.min(1, cue.currentTime / .22);
      const release = Number.isFinite(cue.duration) ? Math.min(1, (cue.duration - cue.currentTime) / .85) : 1;
      const amount = Math.max(0, Math.min(attack, release));
      setDuck(1 - .64 * amount);
      cueFrame = requestAnimationFrame(mixCue);
    }
    mixCue();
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
    if (incoming.paused) setLevel(incoming, crossfade ? 0 : levels.get(incoming));
    try {
      await incoming.play();
    } catch {
      // Keep the previous track audible if the browser blocks the new track.
      return;
    }
    if (request !== revision) return;
    if (!crossfade) return;

    const start = performance.now();
    const from = mixLevels.get(outgoing);
    const to = mixLevels.get(incoming);
    function fade(now) {
      const progress = Math.min(1, (now - start) / fadeDuration);
      const blend = (1 - Math.cos(Math.PI * progress)) / 2;
      setLevel(outgoing, from * (1 - blend));
      setLevel(incoming, to + (levels.get(incoming) - to) * blend);
      if (progress < 1) frame = requestAnimationFrame(fade);
      else stop(outgoing);
    }
    frame = requestAnimationFrame(fade);
  }

  cue.addEventListener('ended', () => { if (cue.ended) stopCue(); });
  cue.addEventListener('error', () => { if (cue.error) stopCue(); });
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    if (!enabled) stopCue();
    showPreference();
    try {
      localStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
    } catch {
      // Keep the in-memory preference.
    }
    updatePlayback();
  });
  showPreference();
  return function setScene(inGame, inFinale, chapter, entrance) {
    const chapterChanged = chapter !== previousChapter;
    const entering = entrance && (chapterChanged || !wasEntrance);
    if (chapterChanged || !inGame) stopCue();
    previousChapter = chapter;
    wasEntrance = entrance;

    const next = inGame ? (inFinale ? finale : main) : undefined;
    if (track !== next) {
      track = next;
      updatePlayback();
    }
    const source = transitions[chapter];
    if (enabled && entering && next === main && source && cue.paused) playCue(source);
  };
}
