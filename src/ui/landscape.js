// Only manage fullscreen sessions opened from the game's own start button.
export function phoneLandscape(exitButton) {
  const root = document.documentElement;
  const orientation = screen.orientation;
  let session;

  function release() {
    if (!session) return;
    const requestedLock = session.requestedLock;
    session = null;
    exitButton.hidden = true;
    if (!requestedLock) return;
    try {
      orientation.unlock();
    } catch {
      // Some browsers already release the lock when fullscreen ends.
    }
  }

  async function leave() {
    if (!session) return;
    release();
    if (document.fullscreenElement === root) {
      await document.exitFullscreen().catch(() => {});
    }
  }

  async function enter() {
    if (session || document.fullscreenElement || !document.fullscreenEnabled ||
        !root.requestFullscreen || !orientation?.lock || !orientation.unlock ||
        !matchMedia('(pointer: coarse) and (hover: none)').matches ||
        Math.min(screen.width, screen.height) > 600) return;

    const request = { requestedLock: false };
    session = request;
    try {
      await root.requestFullscreen();
      // The player may already have gone back to the cover.
      if (session !== request) {
        if (!session && document.fullscreenElement === root) await document.exitFullscreen();
        return;
      }
      if (document.fullscreenElement !== root) return release();
      exitButton.hidden = false;
      request.requestedLock = true;
      await orientation.lock('landscape');
    } catch {
      // Fullscreen or orientation may be denied, even when both APIs exist.
      if (session === request) await leave();
    }
  }

  exitButton.addEventListener('click', leave);
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement !== root) release();
  });
  return { enter, leave };
}
