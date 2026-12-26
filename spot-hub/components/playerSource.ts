import Hls from "hls.js";

export function attachSource(video: HTMLVideoElement, url: string, ready: () => void, fail: () => void) {
  let hls: Hls | undefined;
  let retries = 0;
  let retryTimer: number | undefined;
  let parsed = false;
  let closed = false;

  function dispose() {
    if (closed) return;
    closed = true;
    window.clearTimeout(retryTimer);
    video.removeEventListener("loadedmetadata", ready);
    video.removeEventListener("error", fatal);
    hls?.destroy();
    video.pause();
    video.removeAttribute("src");
    video.load();
  }

  function fatal() {
    if (closed) return;
    dispose();
    fail();
  }

  try {
    const mp4 = new URL(url).pathname.toLowerCase().endsWith(".mp4");
    if (!mp4 && Hls.isSupported()) {
      const engine = new Hls({ enableWorker: true, backBufferLength: 30, maxBufferLength: 30 });
      hls = engine;
      engine.once(Hls.Events.MANIFEST_PARSED, () => {
        parsed = true;
        ready();
      });
      engine.on(Hls.Events.ERROR, (_, error) => {
        if (!error.fatal || closed) return;
        if (++retries > 2) return fatal();
        if (error.type === Hls.ErrorTypes.NETWORK_ERROR) {
          window.clearTimeout(retryTimer);
          retryTimer = window.setTimeout(() => {
            if (!parsed) engine.loadSource(url);
            engine.startLoad();
          }, retries * 750);
        } else if (error.type === Hls.ErrorTypes.MEDIA_ERROR) {
          engine.recoverMediaError();
        } else fatal();
      });
      engine.loadSource(url);
      engine.attachMedia(video);
    } else if (mp4 || video.canPlayType("application/vnd.apple.mpegurl")) {
      video.addEventListener("error", fatal);
      if (!mp4) video.addEventListener("loadedmetadata", ready, { once: true });
      video.src = url;
      if (mp4) ready();
      else void video.play().catch(() => undefined);
    } else fatal();
  } catch {
    fatal();
  }
  return dispose;
}