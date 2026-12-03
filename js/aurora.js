const VERTEX_SRC = `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAGMENT_SRC = `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uSkyPulse;
  uniform float uAuroraAlpha;
  uniform float uAuroraSpread;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  // Evaluate a single silk aurora ribbon
  vec3 evalSilkRibbon(
    vec2 uv,
    float t,
    float baseY,
    float amp1,
    float amp2,
    float freq1,
    float freq2,
    float speed,
    float phase,
    float thickness,
    float openFactor,
    float xAspect,
    vec3 colCore,
    vec3 colEdge
  ) {
    float x = (uv.x - 0.5) * xAspect + 0.5;

    float wave =
      sin(x * freq1 + t * speed + phase) * amp1 +
      cos(x * freq2 - t * speed * 0.75 + phase * 1.25) * amp2;

    float centerY = baseY + wave;

    float pinch = 0.76 + 0.24 * sin(x * 3.6 - t * speed * 0.65 + phase * 1.7);
    float localThick = max(0.008, thickness * pinch * mix(1.18, 1.0, xAspect) * mix(0.28, 1.0, openFactor));

    float dy = (uv.y - centerY) / localThick;

    float core = exp(-(dy * dy) * 3.4);
    float midGlow = exp(-(dy * dy) * 0.92) * 0.44;

    float sheen = 0.84 + 0.16 * sin(dy * 3.2 + x * 4.5 - t * 0.6 + phase);
    float flowBright = 0.86 + 0.14 * cos(x * 5.2 + t * speed * 1.1 + phase);

    float edgeFactor = smoothstep(0.0, 1.35, abs(dy));
    vec3 col = mix(colCore, colEdge, edgeFactor);

    return col * (core + midGlow) * sheen * flowBright;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution.xy;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    float px = (uv.x - 0.5) * min(aspect, 1.85);

    vec3 skyZenith = vec3(0.005, 0.018, 0.082);
    vec3 skyUpper  = vec3(0.012, 0.048, 0.175);
    vec3 skyLower  = vec3(0.024, 0.095, 0.285);
    vec3 skyHoriz  = vec3(0.016, 0.065, 0.200);

    vec3 sky = mix(skyHoriz, skyLower, smoothstep(0.0, 0.20, uv.y));
    sky = mix(sky, skyUpper, smoothstep(0.20, 0.66, uv.y));
    sky = mix(sky, skyZenith, smoothstep(0.66, 1.0, uv.y));

    if (uSkyPulse > 0.004) {
      float dCenter = length(vec2(px * 0.7, (uv.y - 0.53) * 1.1));
      float glow = exp(-dCenter * dCenter * 2.0) * 0.14 * uSkyPulse;
      sky += vec3(0.06, 0.25, 0.62) * glow;
    }

    vec3 aurora = vec3(0.0);
    if (uAuroraAlpha > 0.003) {
      float t = uTime;
      float spread = clamp(uAuroraSpread, 0.0, 1.0);
      float xAspect = clamp(uResolution.x / max(1.0, uResolution.y * 0.95), 0.58, 1.0);

      float coreOpen = smoothstep(0.0, 0.72, spread);
      float veilOpen = smoothstep(0.18, 1.0, spread);
      float outerOpen = smoothstep(0.32, 1.0, spread);

      aurora += evalSilkRibbon(
        uv, t,
        0.53, 0.068, 0.036, 4.4, 2.6, 0.28, 0.3,
        0.048, coreOpen, xAspect,
        vec3(0.54, 1.00, 1.00),
        vec3(0.14, 0.78, 0.98)
      ) * 0.94;

      aurora += evalSilkRibbon(
        uv, t,
        0.535, 0.066, 0.034, 4.4, 2.6, 0.28, 0.38,
        0.022, coreOpen, xAspect,
        vec3(0.84, 1.00, 1.00),
        vec3(0.32, 0.92, 1.00)
      ) * 0.66;

      aurora += evalSilkRibbon(
        uv, t,
        0.60, 0.082, 0.038, 3.8, 5.2, -0.22, 1.6,
        0.092, veilOpen, xAspect,
        vec3(0.18, 0.86, 0.88),
        vec3(0.06, 0.46, 0.74)
      ) * 0.48 * veilOpen;

      aurora += evalSilkRibbon(
        uv, t,
        0.482, 0.062, 0.034, 4.9, 3.1, 0.24, 2.8,
        0.082, veilOpen, xAspect,
        vec3(0.18, 0.64, 1.00),
        vec3(0.12, 0.32, 0.86)
      ) * 0.58 * veilOpen;

      aurora += evalSilkRibbon(
        uv, t,
        0.648, 0.072, 0.032, 3.3, 4.6, 0.17, 4.2,
        0.108, outerOpen, xAspect,
        vec3(0.10, 0.72, 0.84),
        vec3(0.05, 0.28, 0.64)
      ) * 0.34 * outerOpen;

      aurora += evalSilkRibbon(
        uv, t,
        0.422, 0.058, 0.028, 4.1, 2.4, -0.19, 5.1,
        0.086, outerOpen, xAspect,
        vec3(0.14, 0.44, 0.96),
        vec3(0.08, 0.20, 0.66)
      ) * 0.40 * outerOpen;

      float distX = abs(uv.x - 0.5);
      float sCurve = smoothstep(0.0, 1.0, spread);
      float halfSpan = mix(0.08, 0.78, sCurve);
      float feather = mix(0.14, 0.24, sCurve);
      float horizEnv = 1.0 - smoothstep(halfSpan - feather, halfSpan + feather, distX);

      float frontDist = (distX - halfSpan * 0.82) / 0.095;
      float frontCrest = exp(-(frontDist * frontDist)) * sin(sCurve * 3.14159) * 0.42;
      aurora *= (1.0 + frontCrest);

      float topSafe = 1.0 - smoothstep(0.76, 0.94, uv.y);

      aurora *= horizEnv * topSafe * uAuroraAlpha;

      float ambDist = (uv.y - 0.53) / 0.27;
      float ambMask = exp(-(ambDist * ambDist)) * horizEnv * uAuroraAlpha;
      sky += vec3(0.02, 0.12, 0.20) * ambMask * 0.44;
    }

    vec3 col = sky + aurora;
    col = 1.0 - exp(-col * 1.24);

    float dither = (hash21(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) / 255.0;
    col = clamp(col + dither, 0.0, 1.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Compute aurora ribbon vertical position shared with text morph
export function evalAuroraLayerY(layerIndex, u, height, time, width = height) {
  const xAspect = Math.max(0.58, Math.min(1.0, width / Math.max(1.0, height * 0.95)));
  const x = (u - 0.5) * xAspect + 0.5;
  let baseY = 0.53;
  let wave = 0;
  if (layerIndex === 0) {
    baseY = 0.53;
    wave =
      Math.sin(x * 4.4 + time * 0.28 + 0.3) * 0.068 +
      Math.cos(x * 2.6 - time * 0.21 + 0.375) * 0.036;
  } else if (layerIndex === 1) {
    baseY = 0.60;
    wave =
      Math.sin(x * 3.8 - time * 0.22 + 1.6) * 0.082 +
      Math.cos(x * 5.2 + time * 0.165 + 2.0) * 0.038;
  } else {
    baseY = 0.482;
    wave =
      Math.sin(x * 4.9 + time * 0.24 + 2.8) * 0.062 +
      Math.cos(x * 3.1 - time * 0.18 + 3.5) * 0.034;
  }
  return (1.0 - (baseY + wave)) * height;
}

let gl = null;
let program = null;
let uniforms = null;
let fallbackCtx = null;
let targetCanvas = null;
let renderW = 1;
let renderH = 1;

function compileShader(context, type, source) {
  const shader = context.createShader(type);
  if (!shader) return null;
  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    context.deleteShader(shader);
    return null;
  }
  return shader;
}

// Initialize WebGL aurora context and shader program
export function initAurora(canvas) {
  targetCanvas = canvas;
  if (!canvas) return false;

  const opts = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance"
  };

  gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
  if (!gl) {
    fallbackCtx = canvas.getContext("2d", { alpha: false });
    return false;
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SRC);
  if (!vs || !fs) {
    gl = null;
    fallbackCtx = canvas.getContext("2d", { alpha: false });
    return false;
  }

  program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl = null;
    fallbackCtx = canvas.getContext("2d", { alpha: false });
    return false;
  }

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  gl.useProgram(program);
  uniforms = {
    uResolution: gl.getUniformLocation(program, "uResolution"),
    uTime: gl.getUniformLocation(program, "uTime"),
    uSkyPulse: gl.getUniformLocation(program, "uSkyPulse"),
    uAuroraAlpha: gl.getUniformLocation(program, "uAuroraAlpha"),
    uAuroraSpread: gl.getUniformLocation(program, "uAuroraSpread")
  };

  return true;
}

export function resizeAurora(width, height) {
  if (!targetCanvas) return;
  const shaderDpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderW = Math.max(1, Math.floor(width * shaderDpr));
  renderH = Math.max(1, Math.floor(height * shaderDpr));
  targetCanvas.width = renderW;
  targetCanvas.height = renderH;
  targetCanvas.style.width = `${width}px`;
  targetCanvas.style.height = `${height}px`;

  if (gl) {
    gl.viewport(0, 0, renderW, renderH);
  }
}

// Render aurora sky frame
export function renderAurora(time, skyPulse, auroraAlpha, auroraSpread) {
  if (gl && program && uniforms) {
    gl.useProgram(program);
    gl.uniform2f(uniforms.uResolution, renderW, renderH);
    gl.uniform1f(uniforms.uTime, time);
    gl.uniform1f(uniforms.uSkyPulse, skyPulse);
    gl.uniform1f(uniforms.uAuroraAlpha, auroraAlpha);
    gl.uniform1f(uniforms.uAuroraSpread, auroraSpread);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return;
  }

  if (!fallbackCtx) return;
  const ctx = fallbackCtx;
  const grad = ctx.createLinearGradient(0, 0, 0, renderH);
  grad.addColorStop(0.0, "#010618");
  grad.addColorStop(0.42, "#031032");
  grad.addColorStop(0.85, "#061c52");
  grad.addColorStop(1.0, "#04143a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, renderW, renderH);
}
