import type Hls from "hls.js";

export function attachSource(video: HTMLVideoElement, url: string, ready: (kind: string) => void, fail: (detail: string) => void) {
  let hls: Hls | undefined;
  let retries = 0;
  let retryTimer: number | undefined;
  let parsed = false;
  let closed = false;
  let kind = "mp4";

  function dispose() {
    if (closed) return;
    closed = true;
    window.clearTimeout(retryTimer);
    video.removeEventListener("loadedmetadata", onLoadedMetadata);
    video.removeEventListener("error", onError);
    hls?.destroy();
    video.pause();
    video.removeAttribute("src");
    video.load();
  }

  function onError() {
    if (closed) return;
    const code = video.error?.code ?? "?";
    dispose();
    fail(`${kind} · MEDIA_ERR_${code}`);
  }

  function onLoadedMetadata() {
    if (closed) return;
    ready(kind);
  }

  function fatal(detail: string) {
    if (closed) return;
    dispose();
    fail(detail);
  }

  async function attach() {
    const mp4 = new URL(url, document.baseURI).pathname.toLowerCase().endsWith(".mp4");
    if (mp4 || video.canPlayType("application/vnd.apple.mpegurl")) {
      kind = mp4 ? "mp4" : "native-hls";
      video.addEventListener("error", onError);
      if (!mp4) video.addEventListener("loadedmetadata", onLoadedMetadata, { once: true });
      video.src = url;
      video.load();
      if (mp4) ready(kind);
      else void video.play().catch(reason => {
        if (closed) return;
        const name = reason?.name;
        if (name === "AbortError") return;
        fatal(`${kind} · ${name ?? "play-error"}`);
      });
      return;
    }

    kind = "hls";
    const { default: Hls } = await import("hls.js");
    if (closed) return;
    if (!Hls.isSupported()) return fatal("hls · unsupported");
    const engine = new Hls({ enableWorker: true, backBufferLength: 30, maxBufferLength: 30 });
    hls = engine;
    engine.once(Hls.Events.MANIFEST_PARSED, () => {
      if (closed) return;
      parsed = true;
      ready(kind);
    });
    engine.on(Hls.Events.ERROR, (_, error) => {
      if (!error.fatal || closed) return;
      if (++retries > 2) return fatal(`hls · ${error.details}`);
      if (error.type === Hls.ErrorTypes.NETWORK_ERROR) {
        window.clearTimeout(retryTimer);
        retryTimer = window.setTimeout(() => {
          if (closed) return;
          if (!parsed) engine.loadSource(url);
          engine.startLoad();
        }, retries * 750);
      } else if (error.type === Hls.ErrorTypes.MEDIA_ERROR) {
        engine.recoverMediaError();
      } else fatal(`hls · ${error.details}`);
    });
    engine.loadSource(url);
    engine.attachMedia(video);
  }
  void attach().catch(() => fatal("hls · attach-error"));
  return dispose;
}