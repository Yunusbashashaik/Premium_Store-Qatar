import { useEffect, useRef } from "react";
import { normalizeSeasonalSettings, SPEED_FACTORS } from "@shared/seasonal.js";

const PROFILES = {
  spring: { count: 32, minSize: 7, maxSize: 13, minVelocity: 31, maxVelocity: 58, glyphs: ["🌸"] },
  summer: { count: 45, minSize: 1.5, maxSize: 4, minVelocity: 8, maxVelocity: 22 },
  autumn: { count: 26, minSize: 8, maxSize: 15, minVelocity: 31, maxVelocity: 58, glyphs: ["🍂", "🍁"] },
  winter: { count: 78, minSize: 1, maxSize: 4, minVelocity: 22, maxVelocity: 65 },
};
const random = (min, max) => min + Math.random() * (max - min);

function makeSprite(glyph) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext("2d");
  if (!ctx) return null;
  ctx.font = '48px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(glyph, 32, 33);
  return sprite;
}

export default function SeasonalEffect({ settings }) {
  const canvasRef = useRef(null);
  const { enabled, season, speed } = normalizeSeasonalSettings(settings);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const profile = PROFILES[season];
    const sprites = profile.glyphs?.map(makeSprite).filter(Boolean) || [];
    const factor = SPEED_FACTORS[speed];
    let width = 0;
    let height = 0;
    let particles = [];
    let frame = null;
    let previous = null;

    function spawn(initial = false) {
      const size = random(profile.minSize, profile.maxSize);
      return {
        x: random(-20, width + 20),
        y: initial ? random(-28, height + 28) : (season === "summer" ? height + 28 : -28),
        size,
        velocity: random(profile.minVelocity, profile.maxVelocity),
        phase: random(0, Math.PI * 2),
        frequency: random(0.45, 1.15),
        sway: random(9, 22),
        rotation: random(-0.45, 0.45),
        angle: random(0, Math.PI * 2),
        alpha: random(0.46, 0.8),
        sprite: sprites[Math.floor(Math.random() * sprites.length)],
      };
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(10, Math.round(profile.count * Math.min(1, width / 1000)));
      particles = Array.from({ length: count }, () => spawn(true));
    }

    function draw(now) {
      frame = null;
      if (document.hidden || motion.matches) return;
      // Frame-rate-independent animation; never jump after a stalled/background tab.
      const dt = previous === null ? 0 : Math.min((now - previous) / 1000, 0.05) * factor;
      previous = now;
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        let p = particles[i];
        p.phase += p.frequency * dt;
        p.angle += p.rotation * dt;
        p.x += (5 + Math.cos(p.phase) * p.sway * p.frequency) * dt;
        p.y += (season === "summer" ? -1 : 1) * p.velocity * dt;
        if ((season === "summer" && p.y < -28) || (season !== "summer" && p.y > height + 28)) {
          p = particles[i] = spawn();
        }
        // Re-enter only outside the viewport so no visible snapping occurs.
        if (p.x > width + 28) p.x = -28;
        if (p.x < -28) p.x = width + 28;
        ctx.globalAlpha = p.alpha;
        if (p.sprite) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle + 0.25 * Math.sin(p.phase));
          const flutter = 0.86 + 0.14 * Math.sin(p.phase);
          ctx.scale(flutter, 1);
          ctx.drawImage(p.sprite, -p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        } else {
          const radius = p.size / 2;
          ctx.beginPath();
          ctx.fillStyle = season === "summer" ? "#f5cb67" : "#ffffff";
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      frame = window.requestAnimationFrame(draw);
    }

    function syncMotion() {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      previous = null;
      if (document.hidden || motion.matches) ctx.clearRect(0, 0, width, height);
      else frame = window.requestAnimationFrame(draw);
    }

    resize();
    syncMotion();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", syncMotion);
    motion.addEventListener("change", syncMotion);
    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", syncMotion);
      motion.removeEventListener("change", syncMotion);
      ctx.clearRect(0, 0, width, height);
    };
  }, [enabled, season, speed]);

  return enabled ? <canvas ref={canvasRef} className="seasonal-effect" aria-hidden="true" /> : null;
}
