import { RefObject, useEffect, useRef } from 'react';

interface EdgeGlassWebGLProps {
  contentRef: RefObject<HTMLDivElement | null>;
  isTop: boolean;
}

const PASS1_VS = `
attribute vec2 aPos;
attribute vec2 aUv;
varying vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const PASS1_FS = `
precision mediump float;
uniform sampler2D uTex;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(uTex, vUv);
}
`;

const PASS2_VS = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Tasteful Erica Basile C1-continuous monotonic cylindrical glass lens
// with subtle optical Cauchy RGB dispersion (±4%) and progressive vertical softness.
const PASS2_FS = `
precision highp float;
uniform sampler2D uScene;
uniform float uIsTop;
uniform float uTexelY;
varying vec2 vUv;

vec4 sampleVBlur(vec2 uv, float spread) {
  vec4 c0 = texture2D(uScene, clamp(uv + vec2(0.0, -2.0 * spread), vec2(0.001), vec2(0.999)));
  vec4 c1 = texture2D(uScene, clamp(uv + vec2(0.0, -1.0 * spread), vec2(0.001), vec2(0.999)));
  vec4 c2 = texture2D(uScene, clamp(uv,                             vec2(0.001), vec2(0.999)));
  vec4 c3 = texture2D(uScene, clamp(uv + vec2(0.0,  1.0 * spread), vec2(0.001), vec2(0.999)));
  vec4 c4 = texture2D(uScene, clamp(uv + vec2(0.0,  2.0 * spread), vec2(0.001), vec2(0.999)));
  return c0 * 0.12 + c1 * 0.22 + c2 * 0.32 + c3 * 0.22 + c4 * 0.12;
}

void main() {
  // WebGL vUv.y = 1.0 at top of strip, 0.0 at bottom of strip.
  // t = 0.0 at inner viewport seam, 1.0 at outer screen border.
  float t = uIsTop > 0.5 ? vUv.y : (1.0 - vUv.y);
  float dir = uIsTop > 0.5 ? -1.0 : 1.0;

  // Gentle monotonic C1 lens (p = 1.85): invisible at seam, graceful glass curve in outer ~45px
  float p = 1.85;
  float f = (1.0 - pow(max(0.0, 1.0 - t), p)) / p;
  float dy = (t - f) * 0.85;

  // Progressive vertical-only softness (crystal sharp at seam, silky at outer edge)
  float blurY = uTexelY * (0.35 + 2.0 * t * t);

  // Whisper-subtle optical dispersion (±4%: delicate 2-3px rim on high-contrast edges only)
  vec4 sR = sampleVBlur(vec2(vUv.x, vUv.y + dir * dy * 0.96), blurY);
  vec4 sG = sampleVBlur(vec2(vUv.x, vUv.y + dir * dy * 1.00), blurY);
  vec4 sB = sampleVBlur(vec2(vUv.x, vUv.y + dir * dy * 1.04), blurY);

  float a = max(sG.a, max(sR.a, sB.a));
  if (a < 0.004) discard;

  // Seamless feather into the sharp page interior
  float feather = smoothstep(0.0, 0.22, t);
  vec3 col = vec3(sR.r, sG.g, sB.b);
  gl_FragColor = vec4(col, a * feather);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function linkProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  if (!p) return null;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

function parseObjectPosition(val: string): [number, number] {
  const parts = val.trim().split(/\s+/);
  const toFrac = (tok: string | undefined, fallback: number): number => {
    if (!tok) return fallback;
    if (tok === 'left' || tok === 'top') return 0;
    if (tok === 'center') return 0.5;
    if (tok === 'right' || tok === 'bottom') return 1;
    if (tok.endsWith('%')) {
      const n = parseFloat(tok);
      return Number.isNaN(n) ? fallback : n / 100;
    }
    return fallback;
  };
  return [toFrac(parts[0], 0.5), toFrac(parts[1], 0.5)];
}

export function EdgeGlassWebGL({ contentRef, isTop }: EdgeGlassWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const prog1 = linkProgram(gl, PASS1_VS, PASS1_FS);
    const prog2 = linkProgram(gl, PASS2_VS, PASS2_FS);
    if (!prog1 || !prog2) return;

    const quadBuf = gl.createBuffer();
    const fsBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, fsBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const p1Pos = gl.getAttribLocation(prog1, 'aPos');
    const p1Uv = gl.getAttribLocation(prog1, 'aUv');
    const p1Tex = gl.getUniformLocation(prog1, 'uTex');

    const p2Pos = gl.getAttribLocation(prog2, 'aPos');
    const p2Scene = gl.getUniformLocation(prog2, 'uScene');
    const p2IsTop = gl.getUniformLocation(prog2, 'uIsTop');
    const p2TexelY = gl.getUniformLocation(prog2, 'uTexelY');

    // Offscreen FBO matching strip pixel size
    const fbo = gl.createFramebuffer();
    const fboTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const texCache = new WeakMap<HTMLImageElement, WebGLTexture>();
    const uploadedTextures: WebGLTexture[] = [];
    const quadData = new Float32Array(16);

    let fboW = 0;
    let fboH = 0;

    const ensureSize = (cssW: number, cssH: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(cssW * dpr));
      const h = Math.max(1, Math.round(cssH * dpr));
      if (w === fboW && h === fboH) return;
      fboW = w;
      fboH = h;
      canvas.width = w;
      canvas.height = h;
      gl.bindTexture(gl.TEXTURE_2D, fboTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        fboTex,
        0,
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const getTextureForImage = (img: HTMLImageElement): WebGLTexture | null => {
      const existing = texCache.get(img);
      if (existing) return existing;
      if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) return null;
      try {
        const tex = gl.createTexture();
        if (!tex) return null;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        texCache.set(img, tex);
        uploadedTextures.push(tex);
        return tex;
      } catch {
        return null;
      }
    };

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      const content = contentRef.current;
      if (!content) return;

      const stripRect = canvas.getBoundingClientRect();
      if (stripRect.width < 1 || stripRect.height < 1) return;
      ensureSize(stripRect.width, stripRect.height);

      // PASS 1: Render every intersecting gallery/card <img> into the strip FBO
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, fboW, fboH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND);

      const imgs = content.getElementsByTagName('img');
      let drewAny = false;

      gl.useProgram(prog1);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(p1Pos);
      gl.enableVertexAttribArray(p1Uv);
      gl.vertexAttribPointer(p1Pos, 2, gl.FLOAT, false, 16, 0);
      gl.vertexAttribPointer(p1Uv, 2, gl.FLOAT, false, 16, 8);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(p1Tex, 0);

      for (let i = 0; i < imgs.length; i++) {
        const img = imgs[i];
        // Skip tiny inline favicons/icons (< 48px)
        const box = (img.parentElement ?? img).getBoundingClientRect();
        if (box.width < 48 || box.height < 48) continue;
        // Skip if outside strip vertically or horizontally
        if (
          box.bottom <= stripRect.top ||
          box.top >= stripRect.bottom ||
          box.right <= stripRect.left ||
          box.left >= stripRect.right
        ) {
          continue;
        }

        const tex = getTextureForImage(img);
        if (!tex) continue;

        // Compute object-fit: cover UV window for the image box
        const natAspect = img.naturalWidth / img.naturalHeight;
        const boxAspect = box.width / box.height;
        const [posX, posY] = parseObjectPosition(
          img.style.objectPosition ||
            (img.closest('.detail-full-media, .detail-mat-frame, .project-card__media')
              ? 'center top'
              : 'center center'),
        );

        let uvW = 1;
        let uvH = 1;
        if (natAspect > boxAspect) {
          uvW = boxAspect / natAspect;
        } else {
          uvH = natAspect / boxAspect;
        }
        const uvX0 = (1 - uvW) * posX;
        const uvY0 = (1 - uvH) * posY;

        // Intersect container box with the strip rect in CSS px
        const clipL = Math.max(box.left, stripRect.left);
        const clipR = Math.min(box.right, stripRect.right);
        const clipT = Math.max(box.top, stripRect.top);
        const clipB = Math.min(box.bottom, stripRect.bottom);
        if (clipR <= clipL || clipB <= clipT) continue;

        // Normalized position inside container box (0..1)
        const fx0 = (clipL - box.left) / box.width;
        const fx1 = (clipR - box.left) / box.width;
        const fy0 = (clipT - box.top) / box.height;
        const fy1 = (clipB - box.top) / box.height;

        const u0 = uvX0 + fx0 * uvW;
        const u1 = uvX0 + fx1 * uvW;
        const v0 = uvY0 + fy0 * uvH;
        const v1 = uvY0 + fy1 * uvH;

        // Convert clipped rect to WebGL NDC (-1..+1; y = +1 is top of strip, -1 is bottom)
        const x0 = ((clipL - stripRect.left) / stripRect.width) * 2 - 1;
        const x1 = ((clipR - stripRect.left) / stripRect.width) * 2 - 1;
        const yTop = 1 - ((clipT - stripRect.top) / stripRect.height) * 2;
        const yBot = 1 - ((clipB - stripRect.top) / stripRect.height) * 2;

        // Triangle strip: BL, BR, TL, TR
        quadData[0] = x0; quadData[1] = yBot; quadData[2] = u0; quadData[3] = v1;
        quadData[4] = x1; quadData[5] = yBot; quadData[6] = u1; quadData[7] = v1;
        quadData[8] = x0; quadData[9] = yTop; quadData[10] = u0; quadData[11] = v0;
        quadData[12] = x1; quadData[13] = yTop; quadData[14] = u1; quadData[15] = v0;

        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        drewAny = true;
      }

      // PASS 2: Render the Erica Basile cylindrical glass shader to the visible canvas
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, fboW, fboH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (!drewAny) return;

      gl.useProgram(prog2);
      gl.bindBuffer(gl.ARRAY_BUFFER, fsBuf);
      gl.enableVertexAttribArray(p2Pos);
      gl.vertexAttribPointer(p2Pos, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, fboTex);
      gl.uniform1i(p2Scene, 0);
      gl.uniform1f(p2IsTop, isTop ? 1.0 : 0.0);
      gl.uniform1f(p2TexelY, 1.0 / fboH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      for (const t of uploadedTextures) gl.deleteTexture(t);
      gl.deleteTexture(fboTex);
      gl.deleteFramebuffer(fbo);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(fsBuf);
      gl.deleteProgram(prog1);
      gl.deleteProgram(prog2);
    };
  }, [contentRef, isTop]);

  return <canvas ref={canvasRef} className="edge-blur__webgl" aria-hidden="true" />;
}
