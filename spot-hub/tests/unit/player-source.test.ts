import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { attachSource } from "@/components/playerSource";

const url = "/stream/index.m3u8";
const ready = vi.fn();
const fail = vi.fn();
const imported = vi.fn();
const constructed = vi.fn();
const supported = vi.fn();
type Failure = { type: string; details: string; fatal: boolean };

class Engine {
  static isSupported = supported;
  static Events = { MANIFEST_PARSED: "parsed", ERROR: "error" };
  static ErrorTypes = { NETWORK_ERROR: "network", MEDIA_ERROR: "media" };
  once = vi.fn<(event: string, callback: () => void) => void>();
  on = vi.fn<(event: string, callback: (event: string, error: Failure) => void) => void>();
  loadSource = vi.fn();
  attachMedia = vi.fn();
  startLoad = vi.fn();
  recoverMediaError = vi.fn();
  destroy = vi.fn();

  constructor(options: unknown) {
    constructed(options, this);
  }

  parsed() {
    expect(this.once.mock.calls[0][0]).toBe("parsed");
    this.once.mock.calls[0][1]();
  }

  error(type: string, fatal = true) {
    expect(this.on.mock.calls[0][0]).toBe("error");
    this.on.mock.calls[0][1]("error", { type, details: "diagnostic", fatal });
  }
}

class Video extends EventTarget {
  src = "";
  error: { code: number } | null = null;
  canPlayType = vi.fn(() => "probably");
  load = vi.fn();
  play = vi.fn(async () => undefined);
  pause = vi.fn();
  removeAttribute = vi.fn();
}

let video: Video;
let dispose: (() => void) | undefined;

function attach(source = url) {
  dispose = attachSource(video as unknown as HTMLVideoElement, source, ready, fail);
  return dispose;
}

async function fallback(): Promise<Engine> {
  video.canPlayType.mockReturnValue("");
  attach();
  await vi.dynamicImportSettled();
  expect(constructed).toHaveBeenCalledTimes(1);
  return constructed.mock.calls[0][1];
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", { baseURI: "https://player.invalid/" });
  video = new Video();
  supported.mockReturnValue(true);
  vi.doMock("hls.js", () => {
    imported();
    return { default: Engine };
  });
});

afterEach(() => {
  dispose?.();
  dispose = undefined;
  vi.doUnmock("hls.js");
  vi.useRealTimers();
});

it.each(["probably", "maybe"])("natywny HLS (%s) pomija import i ładuje raz", async support => {
  video.canPlayType.mockReturnValue(support);
  attach();
  await vi.dynamicImportSettled();
  expect(video.canPlayType).toHaveBeenCalledWith("application/vnd.apple.mpegurl");
  expect(imported).not.toHaveBeenCalled();
  expect(video.src).toBe(url);
  expect(video.play).toHaveBeenCalledTimes(1);
  expect(ready).not.toHaveBeenCalled();
  video.dispatchEvent(new Event("loadedmetadata"));
  video.dispatchEvent(new Event("loadedmetadata"));
  expect(ready).toHaveBeenCalledExactlyOnceWith("native-hls");
  expect(video.load).toHaveBeenCalledTimes(1);
  expect(fail).not.toHaveBeenCalled();
});

it("AbortError nie zgłasza awarii ani nie resetuje źródła", async () => {
  video.play.mockRejectedValue(new DOMException("", "AbortError"));
  attach();
  await Promise.resolve();
  expect(fail).not.toHaveBeenCalled();
  expect(video.pause).not.toHaveBeenCalled();
  expect(video.load).toHaveBeenCalledTimes(1);
  video.dispatchEvent(new Event("loadedmetadata"));
  expect(ready).toHaveBeenCalledWith("native-hls");
});

it.each(["NotAllowedError", "NotSupportedError", undefined])("play: %s", async name => {
  video.play.mockRejectedValue({ name });
  attach();
  await Promise.resolve();
  expect(fail).toHaveBeenCalledExactlyOnceWith(`native-hls · ${name ?? "play-error"}`);
  expect(video.pause).toHaveBeenCalledTimes(1);
});

it.each([1, 2, 3, 4, null])("kod błędu media %s", code => {
  attach();
  video.error = code === null ? null : { code };
  video.dispatchEvent(new Event("error"));
  video.dispatchEvent(new Event("error"));
  expect(fail).toHaveBeenCalledExactlyOnceWith(`native-hls · MEDIA_ERR_${code ?? "?"}`);
});

it("przekazuje oryginalny kod nawet jeśli load czyści video.error", () => {
  video.load.mockImplementation(() => { video.error = null; });
  attach();
  video.error = { code: 3 };
  video.dispatchEvent(new Event("error"));
  expect(fail).toHaveBeenCalledExactlyOnceWith("native-hls · MEDIA_ERR_3");
});

it.each(["/a.mp4", "/a.MP4?token=abc#t=1"])("MP4 %s jest gotowe bez play i HLS", async source => {
  attach(source);
  expect(ready).toHaveBeenCalledExactlyOnceWith("mp4");
  await vi.dynamicImportSettled();
  expect(imported).not.toHaveBeenCalled();
  expect(video.src).toBe(source);
  expect(video.load).toHaveBeenCalledTimes(1);
  expect(video.play).not.toHaveBeenCalled();
  video.error = { code: 4 };
  video.dispatchEvent(new Event("error"));
  expect(fail).toHaveBeenCalledExactlyOnceWith("mp4 · MEDIA_ERR_4");
});

it("dispose działa raz i ignoruje spóźnione zdarzenia oraz błąd play", async () => {
  const remove = vi.spyOn(video, "removeEventListener");
  video.play.mockRejectedValue(new Error());
  const close = attach();
  close();
  close();
  await Promise.resolve();
  video.dispatchEvent(new Event("loadedmetadata"));
  video.dispatchEvent(new Event("error"));
  expect(remove).toHaveBeenCalledWith("loadedmetadata", expect.any(Function));
  expect(remove).toHaveBeenCalledWith("error", expect.any(Function));
  expect(video.pause).toHaveBeenCalledTimes(1);
  expect(video.removeAttribute).toHaveBeenCalledExactlyOnceWith("src");
  expect(video.load).toHaveBeenCalledTimes(2);
  expect(ready).not.toHaveBeenCalled();
  expect(fail).not.toHaveBeenCalled();
});

it("HLS ładuje źródło i czeka na manifest", async () => {
  const engine = await fallback();
  expect(imported).toHaveBeenCalledTimes(1);
  expect(supported).toHaveBeenCalledTimes(1);
  expect(constructed.mock.calls[0][0]).toEqual({ enableWorker: true, backBufferLength: 30, maxBufferLength: 30 });
  expect(engine.loadSource).toHaveBeenCalledExactlyOnceWith(url);
  expect(engine.attachMedia).toHaveBeenCalledExactlyOnceWith(video);
  expect(ready).not.toHaveBeenCalled();
  engine.parsed();
  expect(ready).toHaveBeenCalledExactlyOnceWith("hls");
});

it("brak obsługi HLS", async () => {
  video.canPlayType.mockReturnValue("");
  supported.mockReturnValue(false);
  attach();
  await vi.dynamicImportSettled();
  expect(fail).toHaveBeenCalledExactlyOnceWith("hls · unsupported");
  expect(constructed).not.toHaveBeenCalled();
});

it("błąd dynamicznego importu", async () => {
  imported.mockImplementationOnce(() => { throw new Error("import"); });
  video.canPlayType.mockReturnValue("");
  attach();
  await vi.dynamicImportSettled();
  expect(fail).toHaveBeenCalledExactlyOnceWith("hls · attach-error");
});

it("zamknięcie przed końcem importu nie tworzy instancji", async () => {
  video.canPlayType.mockReturnValue("");
  const close = attach();
  close();
  await vi.dynamicImportSettled();
  expect(constructed).not.toHaveBeenCalled();
  expect(fail).not.toHaveBeenCalled();
});

it("ponawia po 750 i 1500 ms, trzeci błąd kończy odtwarzanie", async () => {
  const engine = await fallback();
  for (const attempt of [1, 2]) {
    engine.error("network");
    vi.advanceTimersByTime(attempt * 750 - 1);
    expect(engine.startLoad).toHaveBeenCalledTimes(attempt - 1);
    vi.advanceTimersByTime(1);
    expect(engine.startLoad).toHaveBeenCalledTimes(attempt);
    expect(engine.loadSource).toHaveBeenCalledTimes(attempt + 1);
    expect(fail).not.toHaveBeenCalled();
  }
  engine.error("network");
  expect(fail).toHaveBeenCalledExactlyOnceWith("hls · diagnostic");
  expect(engine.destroy).toHaveBeenCalledTimes(1);
});

it("po parsowaniu wznawia bez ponownego ładowania manifestu", async () => {
  const engine = await fallback();
  engine.parsed();
  engine.error("network");
  vi.advanceTimersByTime(750);
  expect(engine.loadSource).toHaveBeenCalledTimes(1);
  expect(engine.startLoad).toHaveBeenCalledTimes(1);
});

it("ignoruje błąd niefatalny, naprawia media i raportuje inne awarie", async () => {
  const engine = await fallback();
  engine.error("other", false);
  engine.error("media");
  expect(engine.recoverMediaError).toHaveBeenCalledTimes(1);
  expect(fail).not.toHaveBeenCalled();
  engine.error("other");
  expect(fail).toHaveBeenCalledExactlyOnceWith("hls · diagnostic");
});

it("zamyka HLS raz, anuluje timer i ignoruje późne zdarzenia", async () => {
  const engine = await fallback();
  engine.error("network");
  dispose?.();
  dispose?.();
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(750);
  engine.parsed();
  engine.error("other");
  expect(engine.destroy).toHaveBeenCalledTimes(1);
  expect(engine.startLoad).not.toHaveBeenCalled();
  expect(ready).not.toHaveBeenCalled();
  expect(fail).not.toHaveBeenCalled();
});