export type LiquidTextRenderer = {
  setActive: (active: boolean) => void;
  destroy: () => void;
};

const vertexSource = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = (a_position + 1.0) * 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const fragmentSource = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_text;
uniform vec2 u_pointer;
uniform vec2 u_velocity;
uniform float u_energy;
uniform float u_time;
uniform float u_aspect;
void main() {
  vec2 delta = v_uv - u_pointer;
  vec2 metric = vec2(delta.x * u_aspect, delta.y);
  float distanceToPointer = length(metric);
  float influence = exp(-distanceToPointer * distanceToPointer * 36.0);
  float wave = sin(distanceToPointer * 66.0 - u_time * 8.5) * exp(-distanceToPointer * 9.5);
  vec2 radial = normalize(metric + vec2(0.00001));
  vec2 radialOffset = vec2(radial.x / u_aspect, radial.y) * wave * influence * u_energy * 0.035;
  vec2 flowOffset = u_velocity * influence * u_energy * 0.01;
  vec2 samplePoint = clamp(v_uv + radialOffset - flowOffset, 0.001, 0.999);
  gl_FragColor = texture2D(u_text, samplePoint);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createLiquidTextRenderer(canvas: HTMLCanvasElement, host: HTMLElement, heading: HTMLElement): LiquidTextRenderer | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) return null;

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const quad = gl.createBuffer();
  const texture = gl.createTexture();
  if (!quad || !texture) {
    if (quad) gl.deleteBuffer(quad);
    if (texture) gl.deleteTexture(texture);
    gl.deleteProgram(program);
    return null;
  }

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);

  const uniforms = {
    text: gl.getUniformLocation(program, "u_text"),
    pointer: gl.getUniformLocation(program, "u_pointer"),
    velocity: gl.getUniformLocation(program, "u_velocity"),
    energy: gl.getUniformLocation(program, "u_energy"),
    time: gl.getUniformLocation(program, "u_time"),
    aspect: gl.getUniformLocation(program, "u_aspect"),
  };
  gl.uniform1i(uniforms.text, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const textureCanvas = document.createElement("canvas");
  const context = textureCanvas.getContext("2d");
  if (!context) {
    gl.deleteTexture(texture);
    gl.deleteBuffer(quad);
    gl.deleteProgram(program);
    return null;
  }
  let active = false;
  let destroyed = false;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let energy = 0;
  let pointer = { x: 0.5, y: 0.5 };
  let velocity = { x: 0, y: 0 };
  let velocityTarget = { x: 0, y: 0 };
  let lastPointer: { x: number; y: number; time: number } | null = null;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;

  const drawText = () => {
    const bounds = host.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const backingWidth = Math.max(1, Math.round(width * pixelRatio));
    const backingHeight = Math.max(1, Math.round(height * pixelRatio));
    canvas.width = backingWidth;
    canvas.height = backingHeight;
    textureCanvas.width = backingWidth;
    textureCanvas.height = backingHeight;
    gl.viewport(0, 0, backingWidth, backingHeight);

    const style = window.getComputedStyle(heading);
    const cssSize = Number.parseFloat(style.fontSize) || 100;
    const lines = Array.from(heading.querySelectorAll<HTMLElement>("span"));
    const lineTexts = lines.length ? lines : [heading];
    const measured = lineTexts.map((line) => {
      const lineStyle = window.getComputedStyle(line);
      context.font = `${lineStyle.fontStyle} ${lineStyle.fontWeight} ${cssSize * pixelRatio}px ${lineStyle.fontFamily}`;
      const offset = Number.parseFloat(lineStyle.marginLeft) || 0;
      const letterSpacing = Number.parseFloat(lineStyle.letterSpacing) || 0;
      const text = line.textContent ?? "";
      const advance = context.measureText(text).width + Math.max(0, text.length - 1) * letterSpacing * pixelRatio;
      return { text, color: lineStyle.color, font: context.font, width: advance, offset, letterSpacing };
    });
    const widest = Math.max(...measured.map((line) => line.width + line.offset * pixelRatio), 1);
    const fit = Math.min(1, (width * pixelRatio * 0.97) / widest);
    const fontSize = cssSize * pixelRatio * fit;
    const styleLineHeight = Number.parseFloat(style.lineHeight);
    const lineHeight = Number.isFinite(styleLineHeight) ? styleLineHeight * pixelRatio * fit : fontSize * 0.78;
    context.clearRect(0, 0, backingWidth, backingHeight);
    context.textBaseline = "alphabetic";
    measured.forEach((line, index) => {
      context.font = line.font.replace(`${cssSize * pixelRatio}px`, `${fontSize}px`);
      const spacedContext = context as CanvasRenderingContext2D & { letterSpacing?: string };
      if ("letterSpacing" in spacedContext) spacedContext.letterSpacing = `${line.letterSpacing * pixelRatio * fit}px`;
      context.fillStyle = line.color;
      context.fillText(line.text, (1 + line.offset) * pixelRatio, (fontSize * 0.7) + index * lineHeight);
    });
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textureCanvas);
    gl.uniform1f(uniforms.aspect, width / height);
    draw();
  };

  const draw = () => {
    if (destroyed) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  const stopFrame = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const tick = (now: number) => {
    frame = 0;
    if (!active || destroyed) return;
    const delta = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 0.016;
    previousTime = now;
    elapsed += delta;
    energy *= Math.exp(-delta * 2.25);
    velocity.x += (velocityTarget.x - velocity.x) * Math.min(1, delta * 10);
    velocity.y += (velocityTarget.y - velocity.y) * Math.min(1, delta * 10);
    velocityTarget.x *= Math.exp(-delta * 7);
    velocityTarget.y *= Math.exp(-delta * 7);
    gl.uniform2f(uniforms.pointer, pointer.x, pointer.y);
    gl.uniform2f(uniforms.velocity, velocity.x, velocity.y);
    gl.uniform1f(uniforms.energy, energy);
    gl.uniform1f(uniforms.time, elapsed);
    draw();
    if (energy > 0.006 || Math.abs(velocity.x) + Math.abs(velocity.y) > 0.0001) frame = requestAnimationFrame(tick);
    else previousTime = 0;
  };

  const requestFrame = () => {
    if (active && !frame && !destroyed) frame = requestAnimationFrame(tick);
  };

  const handleMove = (event: PointerEvent) => {
    if (!active || event.pointerType === "touch") return;
    const rect = host.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height));
    const now = performance.now();
    if (lastPointer) {
      const elapsedMs = Math.max(8, now - lastPointer.time);
      velocityTarget.x = Math.max(-1.2, Math.min(1.2, (x - lastPointer.x) / (elapsedMs / 1000)));
      velocityTarget.y = Math.max(-1.2, Math.min(1.2, (y - lastPointer.y) / (elapsedMs / 1000)));
      const speed = Math.hypot(x - lastPointer.x, y - lastPointer.y) * 900 / elapsedMs;
      energy = Math.max(energy, Math.min(0.95, 0.24 + speed * 0.065));
    } else {
      energy = Math.max(energy, 0.28);
    }
    lastPointer = { x, y, time: now };
    pointer = { x, y };
    requestFrame();
  };

  const handleLeave = () => {
    lastPointer = null;
    velocityTarget = { x: 0, y: 0 };
    requestFrame();
  };

  const resizeObserver = new ResizeObserver(drawText);
  resizeObserver.observe(host);
  drawText();

  return {
    setActive(nextActive) {
      if (active === nextActive || destroyed) return;
      active = nextActive;
      if (active) {
        host.addEventListener("pointermove", handleMove, { passive: true });
        host.addEventListener("pointerleave", handleLeave, { passive: true });
        draw();
      } else {
        host.removeEventListener("pointermove", handleMove);
        host.removeEventListener("pointerleave", handleLeave);
        stopFrame();
        energy = 0;
        velocity = { x: 0, y: 0 };
        velocityTarget = { x: 0, y: 0 };
        lastPointer = null;
        draw();
      }
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopFrame();
      resizeObserver.disconnect();
      host.removeEventListener("pointermove", handleMove);
      host.removeEventListener("pointerleave", handleLeave);
      gl.deleteTexture(texture);
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      const lose = gl.getExtension("WEBGL_lose_context");
      lose?.loseContext();
    },
  };
}
