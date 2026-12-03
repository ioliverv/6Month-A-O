// Pre-render radial bloom sprite
function createOpticalBloomSprite(r, g, b, coreWhite = 0.9, size = 128) {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const octx = off.getContext("2d");
  const half = size / 2;

  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, `rgba(255, 255, 255, ${coreWhite})`);
  grad.addColorStop(0.08, `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, 0.86)`);
  grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.44)`);
  grad.addColorStop(0.48, `rgba(${r}, ${g}, ${b}, 0.12)`);
  grad.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, 0.028)`);
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);

  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

export const BLOOM_SPRITES = {
  cyan: createOpticalBloomSprite(36, 198, 255, 0.98),
  magenta: createOpticalBloomSprite(255, 92, 188, 0.96),
  violet: createOpticalBloomSprite(178, 96, 255, 0.96),
  coral: createOpticalBloomSprite(255, 168, 86, 0.96),
  mint: createOpticalBloomSprite(58, 245, 198, 0.96),
  whiteBlue: createOpticalBloomSprite(175, 222, 255, 1.0)
};

export const DUST_RGB = [
  [82, 232, 255],
  [44, 152, 255],
  [255, 102, 196],
  [184, 112, 255],
  [78, 255, 196],
  [255, 214, 116]
];
