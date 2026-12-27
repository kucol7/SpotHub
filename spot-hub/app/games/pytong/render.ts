import type { State } from "@/lib/pytong/engine";
import { skins, type Skin } from "@/lib/pytong/skins";

const images = new Map<string, HTMLImageElement>();
const headScale = 1.6;
const foodScale = 1.15;

export function preload(redraw: () => void) {
  const pending = new Set<HTMLImageElement>();
  for (const skin of skins) {
    for (const src of [skin.headSrc, skin.foodSrc]) {
      let image = images.get(src);
      if (!image) {
        image = new Image();
        images.set(src, image);
        image.src = src;
      }
      if (!image.complete) {
        image.addEventListener("error", redraw);
        image.addEventListener("load", redraw);
        pending.add(image);
      }
    }
  }
  return () => pending.forEach(image => {
    image.removeEventListener("load", redraw);
    image.removeEventListener("error", redraw);
  });
}

export function draw(canvas: HTMLCanvasElement, state: State, skin: Skin, lastHorizontalDir: Skin["defaultFacing"]) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { size, snake, apple } = state;
  const padding = Math.ceil((headScale - 1) * canvas.width / (2 * size)) + 2;
  const unit = (canvas.width - 2 * padding) / size;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(unit, 0, 0, unit, padding, padding);
  ctx.fillStyle = "#18181b";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#202024";
  for (let y = 0; y < size; y++) {
    for (let x = y % 2; x < size; x += 2) ctx.fillRect(x, y, 1, 1);
  }
  ctx.strokeStyle = "#3f3f46";
  ctx.lineWidth = 1 / unit;
  ctx.strokeRect(0, 0, size, size);

  function sprite(cell: number, src: string, scale: number, flip: boolean, fallback: () => void) {
    if (!ctx || cell < 0) return;
    ctx.save();
    ctx.translate(cell % size + 0.5, Math.floor(cell / size) + 0.5);
    const image = images.get(src);
    if (image?.complete && image.naturalWidth) {
      if (flip) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, -scale / 2, -scale / 2, scale, scale);
    } else fallback();
    ctx.restore();
  }

  sprite(apple, skin.foodSrc, foodScale, false, () => {
    ctx.scale(1.2, 1.2);
    ctx.fillStyle = skin.appleStemColor;
    ctx.beginPath();
    ctx.ellipse(0.1, -0.3, 0.18, 0.08, -0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skin.appleColor;
    for (const x of [-0.12, 0.12]) {
      ctx.beginPath();
      ctx.ellipse(x, 0.09, 0.24, 0.29, -x, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffffff99";
    ctx.beginPath();
    ctx.arc(-0.17, -0.06, 0.055, 0, Math.PI * 2);
    ctx.fill();
  });
  for (let i = snake.length - 1; i > 0; i--) {
    const cell = snake[i];
    ctx.fillStyle = i % 2 ? skin.bodyColor : skin.bodyAccentColor;
    ctx.beginPath();
    ctx.roundRect(cell % size + 0.04, Math.floor(cell / size) + 0.04, 0.92, 0.92, 0.24);
    ctx.fill();
  }
  sprite(snake[0], skin.headSrc, headScale, lastHorizontalDir !== skin.defaultFacing, () => {
    ctx.scale(lastHorizontalDir === "left" ? -1.2 : 1.2, 1.2);
    ctx.fillStyle = skin.headColor;
    ctx.beginPath();
    ctx.roundRect(-0.43, -0.43, 0.86, 0.86, 0.3);
    ctx.fill();
    for (const y of [-0.18, 0.18]) {
      ctx.fillStyle = skin.eyeColor;
      ctx.beginPath();
      ctx.arc(0.16, y, 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}