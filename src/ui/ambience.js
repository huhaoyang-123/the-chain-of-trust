import rain from '../assets/spring-rain.mp3';
import cicadas from '../assets/summer-cicadas.mp3';
import wind from '../assets/autumn-wind.mp3';
import snow from '../assets/winter-snow.mp3';

const entrances = { 2: rain, 3: cicadas, 4: wind, 5: snow };

export function installAmbience(toggle) {
  const cue = new Audio();
  cue.volume = .55;
  let previousChapter;
  let atEntrance = false;
  toggle.addEventListener('click', () => cue.pause());

  return function setScene(chapter, entrance) {
    if (chapter !== previousChapter) cue.pause();
    const entered = chapter !== previousChapter || !atEntrance;
    previousChapter = chapter;
    atEntrance = entrance;
    if (!entered || !entrance || !cue.paused || !entrances[chapter] || toggle.getAttribute('aria-pressed') !== 'true') return;
    cue.src = entrances[chapter];
    cue.play().catch(() => {
      // Navigation or browser playback settings may interrupt the cue.
    });
  };
}
