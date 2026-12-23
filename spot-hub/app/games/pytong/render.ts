import type { State } from "@/lib/pytong/engine";
import { skins, type Skin } from "@/lib/pytong/skins";

const images = new Map<string, HTMLImageElement>();
const angles = { U: -Math.PI / 2, D: Math.PI / 2, L: Math.PI, R: 0 };

export function preload(redraw: () => void) {
  const pending = new Set<HTMLImageElement>();
  for (const skin of skins) {
    for (const src of [skin.headImage, skin.bodyImage, skin.appleImage]) {
      if (!src) continue;
      let image = images.get(src);
      if (!image) {
        image = new Image();
        images.set(src, image);
        image.src = src;
      }
      if (!image.complete) {
        image.onerror = redraw;
        image.addEventListener("load", redraw);
        pending.add(image);
      }
    }
  }
  return () => pending.forEach(image => {
    image.removeEventListener("load", redraw);
    image.onerror = null;
  });
}

export function draw(canvas: HTMLCanvasElement, state: State, skin: Skin, mini = false) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { size, snake, apple, dir } = state;
  const unit = canvas.width / size;
  ctx.setTransform(unit, 0, 0, unit, 0, 0);
  ctx.clearRect(0, 0, size, size);
  if (!mini) {
    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#202024";
    for (let y = 0; y < size; y++) {
      for (let x = y % 2; x < size; x += 2) ctx.fillRect(x, y, 1, 1);
    }
  }

  function sprite(cell: number, src: string | null, scale: number, angle: number, fallback: () => void) {
    if (!ctx || cell < 0) return;
    ctx.save();
    ctx.translate(cell % size + 0.5, Math.floor(cell / size) + 0.5);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    const image = src && images.get(src);
    if (image && image.complete && image.naturalWidth) ctx.drawImage(image, -0.5, -0.5, 1, 1);
    else fallback();
    ctx.restore();
  }

  sprite(apple, skin.appleImage, skin.appleScale, 0, () => {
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
    sprite(snake[i], skin.bodyImage, 1, 0, () => {
      ctx.fillStyle = i % 2 ? skin.bodyColor : skin.bodyAccentColor;
      ctx.beginPath();
      ctx.roundRect(-0.46, -0.46, 0.92, 0.92, 0.24);
      ctx.fill();
    });
  }
  sprite(snake[0], skin.headImage, skin.headScale, skin.rotateHead ? angles[dir] : 0, () => {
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