import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import type { PageBackdropMode } from '../../services/PreferencesService';

const AMBIENT_HOST_ID = 'fmp-ambient-host';

const ensureAmbientHost = (): HTMLElement | null => {
    if (typeof document === 'undefined' || !document.body) return null;
    const existing = document.getElementById(AMBIENT_HOST_ID);
    if (existing) {
        if (document.body.firstElementChild !== existing) {
            document.body.prepend(existing);
        }
        return existing;
    }
    const host = document.createElement('div');
    host.id = AMBIENT_HOST_ID;
    document.body.prepend(host);
    return host;
};

interface AmbientBackdropProps {
    mode: PageBackdropMode;
    screenEffects: boolean;
}

interface Particle {
    kind: 'bokeh' | 'mote';
    x: number;
    y: number;
    radius: number;
    speedY: number;
    swayAmp: number;
    swayFreq: number;
    twinkleFreq: number;
    phase: number;
    alpha: number;
}

const BOKEH_COUNT = 10;
const MOTE_COUNT = 32;

const createParticle = (
    kind: 'bokeh' | 'mote',
    width: number,
    height: number,
    randomY: boolean
): Particle =>
    kind === 'bokeh'
        ? {
              kind,
              x: Math.random() * width,
              y: randomY ? Math.random() * height : height + Math.random() * 60,
              radius: 14 + Math.random() * 18,
              speedY: 0.08 + Math.random() * 0.14,
              swayAmp: 0.18 + Math.random() * 0.35,
              swayFreq: 0.00035 + Math.random() * 0.00045,
              twinkleFreq: 0.0008 + Math.random() * 0.0008,
              phase: Math.random() * Math.PI * 2,
              alpha: 0.14 + Math.random() * 0.1,
          }
        : {
              kind,
              x: Math.random() * width,
              y: randomY ? Math.random() * height : height + Math.random() * 40,
              radius: 1.8 + Math.random() * 2.0,
              speedY: 0.22 + Math.random() * 0.36,
              swayAmp: 0.3 + Math.random() * 0.6,
              swayFreq: 0.0006 + Math.random() * 0.0009,
              twinkleFreq: 0.0018 + Math.random() * 0.0022,
              phase: Math.random() * Math.PI * 2,
              alpha: 0.36 + Math.random() * 0.4,
          };

const readAccentRgb = (): string => {
    const raw = getComputedStyle(document.documentElement)
        .getPropertyValue('--ytm-focus-accent-rgb')
        .trim();
    return raw || '255, 77, 94';
};

const AmbientBackdrop: React.FC<AmbientBackdropProps> = ({ mode, screenEffects }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [host] = useState<HTMLElement | null>(() => ensureAmbientHost());

    useEffect(() => {
        if (host && !host.isConnected && document.body) {
            document.body.prepend(host);
        }
        return () => {
            host?.remove();
        };
    }, [host]);

    useEffect(() => {
        if (!screenEffects) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.max(1, Math.floor(width * dpr));
            canvas.height = Math.max(1, Math.floor(height * dpr));
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        const particles: Particle[] = [
            ...Array.from({ length: BOKEH_COUNT }, () => createParticle('bokeh', width, height, true)),
            ...Array.from({ length: MOTE_COUNT }, () => createParticle('mote', width, height, true)),
        ];

        let accentRgb = readAccentRgb();
        let lastColorRead = performance.now();
        let rafId: number | null = null;

        const shouldPauseLoop = () =>
            document.hidden || document.documentElement.classList.contains('fmp-focus-open');

        const drawFrame = (now: number) => {
            if (shouldPauseLoop()) {
                rafId = null;
                return;
            }

            if (now - lastColorRead > 1000) {
                accentRgb = readAccentRgb();
                lastColorRead = now;
            }

            const isPlaying = document.documentElement.classList.contains('fmp-is-playing');
            const speedFactor = isPlaying ? 1 : 0.38;

            ctx.clearRect(0, 0, width, height);

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.y -= p.speedY * speedFactor;
                p.x += Math.sin(now * p.swayFreq + p.phase) * p.swayAmp * speedFactor;

                if (p.y < -p.radius * 2 - 20) {
                    particles[i] = createParticle(p.kind, width, height, false);
                    continue;
                }
                if (p.x < -p.radius) p.x = width + p.radius;
                if (p.x > width + p.radius) p.x = -p.radius;

                const twinkle = 0.72 + 0.28 * Math.sin(now * p.twinkleFreq + p.phase);
                const alpha = p.alpha * twinkle * (isPlaying ? 1 : 0.8);

                if (p.kind === 'bokeh') {
                    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
                    grad.addColorStop(0, `rgba(${accentRgb}, ${alpha})`);
                    grad.addColorStop(0.55, `rgba(${accentRgb}, ${alpha * 0.35})`);
                    grad.addColorStop(1, `rgba(${accentRgb}, 0)`);
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    ctx.fillStyle = grad;
                    ctx.fill();
                } else {
                    const glowR = p.radius * 2.6;
                    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
                    grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha * 0.95)})`);
                    grad.addColorStop(0.35, `rgba(${accentRgb}, ${alpha * 0.85})`);
                    grad.addColorStop(1, `rgba(${accentRgb}, 0)`);
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
                    ctx.fillStyle = grad;
                    ctx.fill();
                }
            }

            rafId = requestAnimationFrame(drawFrame);
        };

        const ensureLoop = () => {
            if (rafId === null && !shouldPauseLoop()) {
                rafId = requestAnimationFrame(drawFrame);
            }
        };

        const classObserver = new MutationObserver(ensureLoop);
        classObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        });

        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('visibilitychange', ensureLoop);
        ensureLoop();

        return () => {
            if (rafId !== null) cancelAnimationFrame(rafId);
            classObserver.disconnect();
            window.removeEventListener('resize', resize);
            document.removeEventListener('visibilitychange', ensureLoop);
        };
    }, [screenEffects]);

    if ((mode === 'off' && !screenEffects) || !host) {
        return null;
    }

    return ReactDOM.createPortal(
        <div
            id="fmp-ambient-canvas"
            className={`fmp-ambient-mode-${mode} ${screenEffects ? 'fmp-effects-on' : ''}`}
            aria-hidden="true"
        >
            {mode === 'aurora' && (
                <>
                    <div className="fmp-ambient-aurora-art" />
                    <div className="fmp-ambient-orb orb-1" />
                    <div className="fmp-ambient-orb orb-2" />
                    <div className="fmp-ambient-orb orb-3" />
                    <div className="fmp-ambient-orb orb-4" />
                </>
            )}

            {mode === 'cover' && <div className="fmp-ambient-cover" />}

            {mode !== 'off' && <div className="fmp-ambient-vignette" />}

            {screenEffects && (
                <>
                    <div className="fmp-ambient-ribbon" />
                    <div className="fmp-ambient-grain" />
                    <canvas ref={canvasRef} className="fmp-ambient-particles" />
                </>
            )}
        </div>,
        host
    );
};

export default AmbientBackdrop;
