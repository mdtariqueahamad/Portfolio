/* ============================================
   PURE WHITE POINT PORTRAIT RENDERER
   Plots 210,000 silver-white points (~65% brightness)
   of the mirrored subject from photo.png.
   Supports cursor scatter on hover and upward scatter
   transition on scroll.
   ============================================ */

(function () {
    'use strict';

    const POINT_COUNT = 210000;
    const SAMPLE_SIZE = 360;

    const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
    const lerp = (a, b, t) => a + (b - a) * t;

    function mulberry32(seed) {
        let a = seed >>> 0;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function buildWhitePointCloud(img, maskImg, maxPoints) {
        const W = SAMPLE_SIZE;
        const H = SAMPLE_SIZE;
        const count = maxPoints || POINT_COUNT;

        const imgCanvas = document.createElement('canvas');
        imgCanvas.width = W;
        imgCanvas.height = H;
        const imgCtx = imgCanvas.getContext('2d', { willReadFrequently: true });

        // Mirror horizontally so subject faces toward the hero text
        imgCtx.save();
        imgCtx.translate(W, 0);
        imgCtx.scale(-1, 1);
        imgCtx.drawImage(img, 0, 0, W, H);
        imgCtx.restore();

        const imgData = imgCtx.getImageData(0, 0, W, H).data;

        let maskData = null;
        if (maskImg) {
            const maskCanvas = document.createElement('canvas');
            maskCanvas.width = W;
            maskCanvas.height = H;
            const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
            maskCtx.save();
            maskCtx.translate(W, 0);
            maskCtx.scale(-1, 1);
            maskCtx.drawImage(maskImg, 0, 0, W, H);
            maskCtx.restore();
            maskData = maskCtx.getImageData(0, 0, W, H).data;
        }

        const totalPixels = W * H;
        const lum = new Float32Array(totalPixels);
        for (let i = 0; i < totalPixels; i++) {
            const idx = i * 4;
            lum[i] = (0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2]) / 255;
        }

        const cdf = new Float64Array(totalPixels);
        let runningSum = 0;

        for (let py = 0; py < H; py++) {
            const yn = py / (H - 1);
            const bottomFade = Math.min(1, Math.max(0, (0.98 - yn) / 0.16));
            const faceWeight = yn < 0.68 ? 1.0 : 0.52 + 0.48 * bottomFade;

            for (let px = 0; px < W; px++) {
                const i = py * W + px;
                const xn = px / (W - 1);
                const maskVal = maskData ? maskData[i * 4] / 255 : 1.0;

                const lumL = lum[py * W + Math.max(0, px - 1)];
                const lumR = lum[py * W + Math.min(W - 1, px + 1)];
                const lumU = lum[Math.max(0, py - 1) * W + px];
                const lumD = lum[Math.min(H - 1, py + 1) * W + px];
                const edge = Math.min(1.0, Math.hypot(lumR - lumL, lumD - lumU) * 5.0);

                const l = lum[i];
                // Gentle mid-shadow lift + under-eye fill so dark eye-socket shadows stay evenly stippled
                const dxEye = (xn - 0.57) / 0.055;
                const dyEye = (yn - 0.375) / 0.032;
                const underEye = Math.exp(-(dxEye * dxEye + dyEye * dyEye));
                let lAdj = l + 0.18 * l * (1.0 - l);
                if (l > 0.15) {
                    lAdj = Math.min(1.0, lAdj + 0.09 * underEye);
                }
                const w = maskVal * bottomFade * faceWeight * (0.018 + 0.90 * Math.pow(lAdj, 2.05) + 0.20 * edge * Math.sqrt(l));
                runningSum += w;
                cdf[i] = runningSum;
            }
        }

        const positions = new Float32Array(count * 2);
        const rands = new Float32Array(count * 3);
        const rng = mulberry32(42071);

        for (let p = 0; p < count; p++) {
            const target = rng() * runningSum;

            let lo = 0;
            let hi = totalPixels - 1;
            while (lo < hi) {
                const mid = (lo + hi) >>> 1;
                if (cdf[mid] < target) {
                    lo = mid + 1;
                } else {
                    hi = mid;
                }
            }

            const py = Math.floor(lo / W) + (rng() - 0.5) * 0.92;
            const px = (lo % W) + (rng() - 0.5) * 0.92;

            const u = (px / (W - 1)) * 2.0 - 1.0;
            const v = 1.0 - (py / (H - 1)) * 2.0;

            const p2 = p * 2;
            positions[p2] = u;
            positions[p2 + 1] = v;

            const p3 = p * 3;
            rands[p3] = rng() * 2.0 - 1.0;      // random X scatter dir [-1, 1]
            rands[p3 + 1] = rng() * 2.0 - 1.0;  // random Y scatter dir [-1, 1]
            rands[p3 + 2] = rng();              // speed / stagger seed [0, 1]
        }

        return { positions, rands };
    }

    function createShader(gl, type, src) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    function createProgram(gl, vsSrc, fsSrc) {
        const vs = createShader(gl, gl.VERTEX_SHADER, vsSrc);
        const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSrc);
        if (!vs || !fs) return null;
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            gl.deleteProgram(prog);
            return null;
        }
        return prog;
    }

    class ScatterPortrait3D {
        constructor(options) {
            this.canvas = options.canvas;
            this.imageSrc = options.imageSrc || 'photo.png';
            this.positions = null;
            this.rands = null;
            this.gl = null;
            this.ctx2d = null;
            this.width = 720;
            this.height = 900;
            this.dpr = 1;
            this.hasSized = false;
            this.canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
            this.isCompact = window.innerWidth <= 960 || !this.canHover;
            this.maxPoints = this.isCompact ? 65000 : POINT_COUNT;

            // Cursor hover scatter state
            this.pointerX = 0;
            this.pointerY = 0;
            this.targetPointerX = 0;
            this.targetPointerY = 0;
            this.pointerActive = 0;
            this.targetPointerActive = 0;

            // Scroll scatter-upward state (0 = intact, 1 = scattered upward)
            this.scrollProgress = 0;

            // Wormhole intro state (0 = collapsed in <MTA/> center, 1 = plotted)
            this.introProgress = options.startCollapsed ? 0 : 1;
            this.introStart = null;
            this.introDuration = 1450;
            this.introRunning = false;

            this.startTime = performance.now();
            this.rafId = null;
            this.init();
        }

        init() {
            this.resize();
            window.addEventListener('resize', () => {
                this.resize();
                this.requestDraw();
            });

            this.bindPointerEvents();

            this.loadImageAndMask((img, maskImg) => {
                const cloud = buildWhitePointCloud(img, maskImg, this.maxPoints);
                this.positions = cloud.positions;
                this.rands = cloud.rands;
                if (!this.initWebGL()) {
                    this.ctx2d = this.canvas.getContext('2d');
                }
                if (this.pendingIntroStart) {
                    this.pendingIntroStart = false;
                    this.introStart = performance.now();
                    this.introRunning = true;
                }
                this.requestDraw();
            });
        }

        bindPointerEvents() {
            if (!this.canHover) return;

            const onMove = (e) => {
                if (e.pointerType && e.pointerType !== 'mouse') return;
                if (this.scrollProgress > 0.85 || window.scrollY > window.innerHeight) {
                    if (this.targetPointerActive !== 0) {
                        this.targetPointerActive = 0;
                        this.requestDraw();
                    }
                    return;
                }
                const rect = this.canvas.getBoundingClientRect();
                if (
                    e.clientX >= rect.left - 40 &&
                    e.clientX <= rect.right + 40 &&
                    e.clientY >= rect.top &&
                    e.clientY <= rect.bottom
                ) {
                    const nx = ((e.clientX - rect.left) / rect.width) * 2.0 - 1.0;
                    const ny = 1.0 - ((e.clientY - rect.top) / rect.height) * 2.0;
                    this.targetPointerX = nx;
                    this.targetPointerY = ny;
                    this.targetPointerActive = 1.0;
                } else {
                    this.targetPointerActive = 0.0;
                }
                this.requestDraw();
            };

            const onLeave = () => {
                this.targetPointerActive = 0.0;
                this.requestDraw();
            };

            window.addEventListener('pointermove', onMove, { passive: true });
            document.addEventListener('mouseleave', onLeave);
        }

        startIntro(onComplete) {
            this.onIntroComplete = onComplete;
            this.introProgress = 0;
            if (!this.positions) {
                this.pendingIntroStart = true;
                return;
            }
            this.introRunning = true;
            this.introStart = performance.now();
            this.requestDraw();
        }

        setScrollProgress(p) {
            const next = clamp(p, 0, 1);
            if (Math.abs(next - this.scrollProgress) < 0.001) return;
            const wasHidden = this.scrollProgress >= 0.99;
            this.scrollProgress = next;
            if (wasHidden && next >= 0.99) return;
            this.requestDraw();
        }

        requestDraw() {
            if (this.rafId) return;
            const tick = () => {
                this.rafId = null;

                // Advance GPU wormhole intro burst → portrait plot
                if (this.introRunning) {
                    const elapsed = performance.now() - this.introStart;
                    const raw = clamp(elapsed / this.introDuration, 0, 1);
                    this.introProgress = raw;
                    if (raw >= 1) {
                        this.introRunning = false;
                        this.introProgress = 1;
                        if (typeof this.onIntroComplete === 'function') {
                            const cb = this.onIntroComplete;
                            this.onIntroComplete = null;
                            cb();
                        }
                    }
                }

                // Silky spring glide on hover and gentle settle on release
                this.pointerX = lerp(this.pointerX, this.targetPointerX, 0.14);
                this.pointerY = lerp(this.pointerY, this.targetPointerY, 0.14);
                const ease = this.targetPointerActive > this.pointerActive ? 0.14 : 0.07;
                this.pointerActive = lerp(this.pointerActive, this.targetPointerActive, ease);

                this.draw();

                const stillAnimating =
                    this.introRunning ||
                    this.pointerActive > 0.004 ||
                    Math.abs(this.pointerActive - this.targetPointerActive) > 0.004;

                if (stillAnimating) {
                    this.rafId = requestAnimationFrame(tick);
                }
            };
            this.rafId = requestAnimationFrame(tick);
        }

        loadImageAndMask(cb) {
            const loadImg = (src, onDone) => {
                const image = new Image();
                image.onload = () => onDone(image);
                image.onerror = () => onDone(null);
                image.src = src;
            };

            const loadMaskThenFinish = (photoImg) => {
                if (window.__PHOTO_MASK_DATA_URI__) {
                    loadImg(window.__PHOTO_MASK_DATA_URI__, (maskImg) => cb(photoImg, maskImg));
                } else {
                    cb(photoImg, null);
                }
            };

            loadImg(this.imageSrc, (img) => {
                if (!img) {
                    if (window.__PHOTO_FALLBACK_DATA_URI__) {
                        loadImg(window.__PHOTO_FALLBACK_DATA_URI__, loadMaskThenFinish);
                    }
                    return;
                }
                try {
                    const test = document.createElement('canvas');
                    test.width = 4;
                    test.height = 4;
                    const tctx = test.getContext('2d');
                    tctx.drawImage(img, 0, 0, 4, 4);
                    tctx.getImageData(0, 0, 1, 1);
                    loadMaskThenFinish(img);
                } catch (err) {
                    if (window.__PHOTO_FALLBACK_DATA_URI__) {
                        loadImg(window.__PHOTO_FALLBACK_DATA_URI__, loadMaskThenFinish);
                    }
                }
            });
        }

        resize() {
            const parent = this.canvas.parentElement;
            const rect = parent.getBoundingClientRect();
            const nextWidth = Math.max(240, Math.round(rect.width));
            const nextHeight = Math.max(240, Math.round(rect.height));

            // Ignore small mobile browser URL-bar height shifts while scrolling
            if (
                this.hasSized &&
                !this.canHover &&
                nextWidth === this.width &&
                Math.abs(nextHeight - this.height) < 120
            ) {
                return;
            }

            this.hasSized = true;
            this.dpr = Math.min(window.devicePixelRatio || 1, this.isCompact ? 1.25 : 1.5);
            this.width = nextWidth;
            this.height = nextHeight;
            this.canvas.width = Math.round(this.width * this.dpr);
            this.canvas.height = Math.round(this.height * this.dpr);
            if (this.gl) {
                this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
            }
        }

        initWebGL() {
            const gl = this.canvas.getContext('webgl', {
                alpha: true,
                antialias: false,
                powerPreference: this.isCompact ? 'default' : 'high-performance'
            });
            if (!gl) return false;
            this.gl = gl;

            const vsSrc = `
                attribute vec2 aPos;
                attribute vec3 aRand;

                uniform vec2 uScale;
                uniform vec2 uOffset;
                uniform vec2 uResolution;
                uniform vec2 uPointer;
                uniform float uPointerActive;
                uniform float uScroll;
                uniform float uIntro;
                uniform float uTime;
                uniform float uPointSize;

                varying float vAlpha;
                varying float vLift;
                varying float vHalo;
                varying vec2 vModelPos;

                void main() {
                    vec2 ndc = aPos * uScale + uOffset;
                    vec2 halfRes = uResolution * 0.5;
                    vec2 pxPos = ndc * halfRes;

                    // Subtle studio falloff matching warm right-side rim & deep left shadow
                    float bottomFade = smoothstep(-1.0, -0.64, aPos.y);
                    float keyBias = mix(0.58, 0.90, smoothstep(-0.85, 0.68, aPos.x));
                    float alpha = keyBias * (0.28 + 0.72 * bottomFade);
                    float lift = 0.0;

                    // Tiny fraction (~4%) form a delicate luminous rim/depth dusting
                    float halo = smoothstep(0.955, 0.995, aRand.z);
                    alpha *= mix(1.0, 0.78, halo);

                    // Wormhole burst: particles erupt from <MTA/> center (0,0) in a spiral vortex and plot the portrait
                    if (uIntro < 0.999) {
                        float delay = aRand.z * 0.42;
                        float localT = clamp((uIntro - delay) / (1.0 - delay), 0.0, 1.0);
                        // Quintic ease-out for crisp burst & magnetic lock-in
                        float inv = 1.0 - localT;
                        float ease = 1.0 - inv * inv * inv * inv;

                        float swirl = (1.0 - ease) * (3.2 + aRand.y * 4.5) * (aRand.x > 0.0 ? 1.0 : -1.0);
                        float cs = cos(swirl);
                        float sn = sin(swirl);
                        vec2 target = pxPos;
                        // Slight radial slingshot before settling onto exact pixel coordinate
                        float burstScale = ease + sin(localT * 3.14159265) * 0.14 * (1.0 - ease);
                        vec2 spiral = vec2(target.x * cs - target.y * sn, target.x * sn + target.y * cs);
                        pxPos = spiral * burstScale;

                        alpha *= smoothstep(0.0, 0.16, localT);
                        lift = max(lift, (1.0 - ease) * 0.92);
                    }

                    // Smooth radial parting + delicate curl swirl around cursor (no harsh hole)
                    if (uPointerActive > 0.002) {
                        vec2 cursorPx = uPointer * halfRes;
                        vec2 diff = pxPos - cursorPx;
                        float d2 = dot(diff, diff);
                        float sigma = 48.0;
                        float influence = exp(-d2 / (2.0 * sigma * sigma)) * uPointerActive;

                        if (influence > 0.002) {
                            float dist = sqrt(d2 + 9.0);
                            vec2 radial = diff / dist;
                            vec2 tangent = vec2(-radial.y, radial.x);
                            float swirlSign = aRand.x > 0.0 ? 1.0 : -1.0;
                            float ring = smoothstep(0.0, 18.0, dist) * influence;

                            vec2 offset = radial * (ring * (14.0 + aRand.z * 16.0));
                            offset += tangent * (ring * 9.0 * swirlSign * (0.4 + 0.6 * aRand.y));
                            offset += vec2(
                                cos(uTime * 1.6 + aRand.y * 12.566),
                                sin(uTime * 1.8 + aRand.z * 18.849)
                            ) * (1.8 * influence);

                            pxPos += offset;
                            lift = clamp(influence * (0.55 + 0.45 * aRand.z), 0.0, 1.0);
                            alpha *= mix(1.0, 0.86 + 0.14 * aRand.z, ring * 0.4);
                        }
                    }

                    // Smooth upward dispersion on scroll out of hero
                    if (uScroll > 0.001) {
                        float sp = clamp(uScroll * (0.9 + aRand.z * 0.42), 0.0, 1.0);
                        float ease = sp * sp * (3.0 - 2.0 * sp);
                        pxPos.y += ease * (uResolution.y * (0.34 + aRand.z * 0.48));
                        pxPos.x += ease * aRand.x * (uResolution.x * 0.16);
                        alpha *= (1.0 - smoothstep(0.28, 0.96, uScroll + aRand.z * 0.1));
                    }

                    gl_Position = vec4(pxPos / halfRes, 0.0, 1.0);
                    gl_PointSize = uPointSize + halo * 0.35 + lift * 0.35;
                    vAlpha = alpha;
                    vLift = lift;
                    vHalo = halo;
                    vModelPos = aPos;
                }
            `;

            const fsSrc = `
                precision mediump float;
                varying float vAlpha;
                varying float vLift;
                varying float vHalo;
                varying vec2 vModelPos;
                void main() {
                    if (vAlpha <= 0.01) discard;
                    // Crisp solid-core dot with subtle velvet rim (never dims tiny dots)
                    vec2 c = gl_PointCoord - vec2(0.5);
                    float r2 = dot(c, c);
                    if (r2 > 0.25) discard;
                    float edge = smoothstep(0.25, 0.16, r2);

                    // Clean sculptural monochrome silver-bone stipple with a subtle warm rim whisper
                    float rimLight = smoothstep(0.05, 0.78, vModelPos.x) * smoothstep(-0.48, 0.74, vModelPos.y);
                    float coolShadow = smoothstep(0.15, -0.82, vModelPos.x);

                    vec3 bone = vec3(0.93, 0.92, 0.89);
                    vec3 shadow = vec3(0.68, 0.70, 0.73);
                    vec3 warmRim = vec3(0.97, 0.92, 0.83);

                    vec3 col = mix(bone, shadow, coolShadow * 0.28);
                    col = mix(col, warmRim, rimLight * 0.26);
                    col = mix(col, vec3(0.98, 0.95, 0.88), max(vLift * 0.25, vHalo * 0.16));

                    gl_FragColor = vec4(col, vAlpha * edge);
                }
            `;

            this.prog = createProgram(gl, vsSrc, fsSrc);
            if (!this.prog) return false;

            this.posBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
            gl.bufferData(gl.ARRAY_BUFFER, this.positions, gl.STATIC_DRAW);

            this.randBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, this.randBuf);
            gl.bufferData(gl.ARRAY_BUFFER, this.rands, gl.STATIC_DRAW);

            this.loc = {
                aPos: gl.getAttribLocation(this.prog, 'aPos'),
                aRand: gl.getAttribLocation(this.prog, 'aRand'),
                uScale: gl.getUniformLocation(this.prog, 'uScale'),
                uOffset: gl.getUniformLocation(this.prog, 'uOffset'),
                uResolution: gl.getUniformLocation(this.prog, 'uResolution'),
                uPointer: gl.getUniformLocation(this.prog, 'uPointer'),
                uPointerActive: gl.getUniformLocation(this.prog, 'uPointerActive'),
                uScroll: gl.getUniformLocation(this.prog, 'uScroll'),
                uIntro: gl.getUniformLocation(this.prog, 'uIntro'),
                uTime: gl.getUniformLocation(this.prog, 'uTime'),
                uPointSize: gl.getUniformLocation(this.prog, 'uPointSize')
            };

            gl.viewport(0, 0, this.canvas.width, this.canvas.height);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.clearColor(0, 0, 0, 0);
            return true;
        }

        draw() {
            if (!this.positions) return;
            if (this.scrollProgress >= 0.99 && this.gl) {
                this.gl.clear(this.gl.COLOR_BUFFER_BIT);
                return;
            }

            const isDesktopWide = window.innerWidth > 960;
            const aspect = this.width / Math.max(1, this.height);
            let sizePx, offsetX, offsetY;

            if (isDesktopWide) {
                sizePx = Math.min(this.height * 1.12, this.width * 0.64);
                offsetX = clamp(0.38 + (aspect - 1.38) * 0.09, 0.32, 0.54);
                offsetY = -0.06;
            } else if (window.innerWidth <= 767) {
                // Phone poster layout: frame portrait cleanly in the upper half above hero text
                sizePx = Math.min(this.width * 0.94, this.height * 0.54);
                offsetX = 0.0;
                offsetY = 0.26;
            } else {
                // Tablet portrait layout
                sizePx = Math.min(this.width * 0.92, this.height * 0.72);
                offsetX = 0.0;
                offsetY = 0.18;
            }

            const scaleX = sizePx / this.width;
            const scaleY = sizePx / this.height;

            // Scale drawn point count with rendered portrait area so mobile matches desktop density
            const actualCount = this.positions.length / 2;
            const densityScale = clamp((sizePx * sizePx) / (700 * 700), 0.28, 1.0);
            const drawCount = Math.min(actualCount, Math.round(POINT_COUNT * densityScale));

            if (this.gl) {
                const gl = this.gl;
                gl.clear(gl.COLOR_BUFFER_BIT);
                gl.useProgram(this.prog);
                gl.uniform2f(this.loc.uScale, scaleX, scaleY);
                gl.uniform2f(this.loc.uOffset, offsetX, offsetY);
                gl.uniform2f(this.loc.uResolution, this.width, this.height);
                gl.uniform2f(this.loc.uPointer, this.pointerX, this.pointerY);
                gl.uniform1f(this.loc.uPointerActive, this.pointerActive);
                gl.uniform1f(this.loc.uScroll, this.scrollProgress);
                gl.uniform1f(this.loc.uIntro, this.introProgress);
                gl.uniform1f(this.loc.uTime, (performance.now() - this.startTime) * 0.001);
                const ptSize = isDesktopWide
                    ? Math.max(1.0, Math.min(this.dpr, 1.45))
                    : Math.max(1.0, Math.min(this.dpr * 0.62, 1.15));
                gl.uniform1f(this.loc.uPointSize, ptSize);

                gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
                gl.enableVertexAttribArray(this.loc.aPos);
                gl.vertexAttribPointer(this.loc.aPos, 2, gl.FLOAT, false, 0, 0);

                gl.bindBuffer(gl.ARRAY_BUFFER, this.randBuf);
                gl.enableVertexAttribArray(this.loc.aRand);
                gl.vertexAttribPointer(this.loc.aRand, 3, gl.FLOAT, false, 0, 0);

                gl.drawArrays(gl.POINTS, 0, drawCount);
                gl.disableVertexAttribArray(this.loc.aPos);
                gl.disableVertexAttribArray(this.loc.aRand);
            } else if (this.ctx2d) {
                const ctx = this.ctx2d;
                const w = this.canvas.width;
                const h = this.canvas.height;
                ctx.clearRect(0, 0, w, h);
                const alpha = 0.65 * (1 - clamp(this.scrollProgress, 0, 1));
                if (alpha <= 0.01) return;
                ctx.fillStyle = `rgba(217, 219, 224, ${alpha.toFixed(3)})`;
                const dot = Math.max(1, Math.round(this.dpr * 0.9));
                for (let i = 0; i < drawCount; i++) {
                    const u = this.positions[i * 2];
                    const v = this.positions[i * 2 + 1];
                    const ndcX = u * scaleX + offsetX;
                    const ndcY = v * scaleY + offsetY;
                    const sx = (ndcX * 0.5 + 0.5) * w;
                    const sy = (0.5 - ndcY * 0.5) * h - this.scrollProgress * h * 0.6;
                    ctx.fillRect(sx, sy, dot, dot);
                }
            }
        }
    }

    window.ScatterPortrait3D = ScatterPortrait3D;
})();
