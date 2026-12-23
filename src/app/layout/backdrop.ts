import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';

interface Ember {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  phase: number;
  sprite: number;
}

function glowSprite(document: Document, inner: string, outer: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 248, 225, 1)');
  gradient.addColorStop(0.18, inner);
  gradient.addColorStop(0.45, outer);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

/** Fixed atmospheric layers: grace light, drifting fog, film grain, vignette and rising embers. */
@Component({
  selector: 'er-backdrop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    <div class="light"></div>
    <div class="fog fog--a"></div>
    <div class="fog fog--b"></div>
    <canvas #embers class="embers"></canvas>
    <div class="grain"></div>
    <div class="vignette"></div>
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      overflow: hidden;
    }
    :host > * {
      position: absolute;
      inset: 0;
    }
    .light {
      background:
        radial-gradient(40% 55% at 50% -8%, rgba(247, 222, 160, 0.16), transparent 70%),
        conic-gradient(from 180deg at 50% -10%, transparent 160deg, rgba(247, 222, 160, 0.05) 175deg, transparent 182deg, rgba(247, 222, 160, 0.04) 190deg, transparent 200deg);
      animation: flicker 9s infinite;
    }
    .fog {
      inset: -20% -30%;
      opacity: 0.5;
      filter: blur(40px);
      animation: drift 38s ease-in-out infinite alternate;
    }
    .fog--a {
      background:
        radial-gradient(30% 22% at 25% 75%, rgba(120, 110, 95, 0.14), transparent 70%),
        radial-gradient(35% 25% at 80% 85%, rgba(90, 80, 70, 0.16), transparent 70%);
    }
    .fog--b {
      background:
        radial-gradient(28% 20% at 60% 65%, rgba(140, 60, 40, 0.08), transparent 70%),
        radial-gradient(30% 18% at 10% 40%, rgba(110, 100, 85, 0.08), transparent 70%);
      animation-duration: 52s;
      animation-direction: alternate-reverse;
    }
    .embers {
      width: 100%;
      height: 100%;
    }
    .grain {
      opacity: 0.07;
      mix-blend-mode: overlay;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    }
    .vignette {
      background: radial-gradient(130% 100% at 50% 40%, transparent 55%, rgba(0, 0, 0, 0.7));
    }
  `,
})
export class Backdrop {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('embers');
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => this.startEmbers());
  }

  private startEmbers(): void {
    const view = this.document.defaultView;
    const canvas = this.canvas().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!view || !ctx || view.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const sprites = [
      glowSprite(this.document, 'rgba(255, 196, 110, 0.9)', 'rgba(255, 120, 40, 0.25)'),
      glowSprite(this.document, 'rgba(247, 222, 160, 0.85)', 'rgba(221, 185, 111, 0.2)'),
    ];
    const embers: Ember[] = [];
    let width = 0;
    let height = 0;
    let target = 0;
    let frame = 0;

    const spawn = (anywhere: boolean): Ember => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : height + 12,
      r: 0.5 + Math.random() * 1.7,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -(0.18 + Math.random() * 0.55),
      life: 0,
      max: 500 + Math.random() * 700,
      phase: Math.random() * Math.PI * 2,
      sprite: Math.random() < 0.65 ? 0 : 1,
    });

    const resize = () => {
      const dpr = Math.min(view.devicePixelRatio || 1, 1.5);
      width = view.innerWidth;
      height = view.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      target = Math.round(Math.min(70, (width * height) / 24000));
      while (embers.length < target) embers.push(spawn(true));
      embers.length = Math.min(embers.length, target);
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        e.life++;
        e.x += e.vx + Math.sin(e.life / 70 + e.phase) * 0.28;
        e.y += e.vy;
        const t = e.life / e.max;
        const fade = Math.min(t * 6, 1) * Math.min((1 - t) * 3, 1);
        const flicker = 0.75 + Math.sin(e.life / 9 + e.phase * 3) * 0.25;
        ctx.globalAlpha = Math.max(fade * flicker, 0) * 0.85;
        const size = e.r * 9;
        ctx.drawImage(sprites[e.sprite], e.x - size / 2, e.y - size / 2, size, size);
        if (e.y < -20 || e.life >= e.max) embers[i] = spawn(false);
      }
      frame = view.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      view.cancelAnimationFrame(frame);
      if (!this.document.hidden) frame = view.requestAnimationFrame(tick);
    };

    resize();
    frame = view.requestAnimationFrame(tick);
    view.addEventListener('resize', resize, { passive: true });
    this.document.addEventListener('visibilitychange', onVisibility);
    this.destroyRef.onDestroy(() => {
      view.cancelAnimationFrame(frame);
      view.removeEventListener('resize', resize);
      this.document.removeEventListener('visibilitychange', onVisibility);
    });
  }
}
