import React, { useEffect, useRef } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, ForestGameEngine } from '../game/engine';
import { CHOPPER_APPEARANCE, GRID_COLS, GRID_ROWS, TILE_SIZE, TOTAL_TILES } from '../game/levels';
import { ChopperEntity, FieldDrop } from '../game/types';

interface ForestCanvasProps {
  engine: ForestGameEngine;
}

function drawChopper(ctx: CanvasRenderingContext2D, ch: ChopperEntity, timeSec: number) {
  const bob = ch.status === 'hunting' ? Math.abs(Math.sin(ch.walkPhase)) * 3 : 0;
  const app = CHOPPER_APPEARANCE[ch.kind];
  const scale = app.scale;
  const x = ch.x;
  const y = ch.y - bob;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(ch.facing * scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 14 + bob / scale, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boss cape
  if (ch.kind === 'boss') {
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-14, 10);
    ctx.lineTo(-4, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Boots/legs
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-5.5, 3, 4.5, 11);
  ctx.fillRect(1, 3, 4.5, 11);

  // Torso
  ctx.fillStyle = ch.shirtColor;
  ctx.fillRect(-8, -11, 16, 15);

  // Brute armor chest stripe
  if (ch.kind === 'brute') {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-6, -9, 12, 5);
  }

  // Belt
  ctx.fillStyle = '#451a03';
  ctx.fillRect(-8, 0, 16, 2.5);

  // Head
  ctx.fillStyle = '#f5cfa0';
  ctx.beginPath();
  ctx.arc(0, -16.5, 7, 0, Math.PI * 2);
  ctx.fill();

  // Hat / Helmet / Crown
  if (ch.kind === 'boss') {
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(-7, -21);
    ctx.lineTo(-7, -28);
    ctx.lineTo(-2.5, -24);
    ctx.lineTo(0, -29);
    ctx.lineTo(2.5, -24);
    ctx.lineTo(7, -28);
    ctx.lineTo(7, -21);
    ctx.closePath();
    ctx.fill();
  } else if (ch.kind === 'brute') {
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, -18.5, 7.8, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-8.5, -19.5, 17, 2.5);
  } else {
    ctx.fillStyle = app.hat;
    ctx.fillRect(-7.5, -24, 15, 5.5);
    ctx.fillRect(0, -20.5, 10, 2.5);
  }

  // Swinging Axe
  ctx.save();
  ctx.translate(4.5, -3);
  const angle =
    ch.stunTimer > 0
      ? -0.2
      : ch.swingAnim > 0
        ? -0.95 + Math.sin(ch.swingAnim * Math.PI) * 1.95
        : -0.35;
  ctx.rotate(angle);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(0, -16, 3, 18);
  ctx.fillStyle = ch.kind === 'boss' || ch.kind === 'brute' ? '#cbd5e1' : '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(2, -16);
  ctx.lineTo(12, -19.5);
  ctx.lineTo(12, -10.5);
  ctx.lineTo(2, -11.5);
  ctx.closePath();
  ctx.fill();
  if (ch.kind === 'brute' || ch.kind === 'boss') {
    // Double-bit axe head
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(-6, -18.5);
    ctx.lineTo(-6, -11.5);
    ctx.lineTo(0, -12.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  // Stunned Bio-Shield ring
  if (ch.stunTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y - 6, 20 * scale, timeSec * 3, timeSec * 3 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

function drawDrop(ctx: CanvasRenderingContext2D, drop: FieldDrop) {
  const cx = drop.c * TILE_SIZE + TILE_SIZE / 2;
  const bobY = Math.sin(drop.bobPhase) * 4;
  const cy = drop.r * TILE_SIZE + TILE_SIZE / 2 - 4 + bobY;

  const palette: Record<FieldDrop['kind'], { bg: string; ring: string; label: string }> = {
    coins: { bg: '#f59e0b', ring: '#fde047', label: '+$' },
    seedBag: { bg: '#d97706', ring: '#fcd34d', label: 'S' },
    compostSurge: { bg: '#65a30d', ring: '#bef264', label: 'C' },
    nutrientRain: { bg: '#0284c7', ring: '#7dd3fc', label: 'R' },
    bioShield: { bg: '#7e22ce', ring: '#d8b4fe', label: 'B' },
  };
  const style = palette[drop.kind];
  const fadeAlpha = drop.life < 2.5 ? Math.max(0.25, drop.life / 2.5) : 1;

  ctx.save();
  ctx.globalAlpha = fadeAlpha;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, drop.r * TILE_SIZE + TILE_SIZE / 2 + 12, 11, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing crate/acorn circle
  ctx.fillStyle = style.bg;
  ctx.strokeStyle = style.ring;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.label, cx, cy + 0.5);

  ctx.restore();
}

export const ForestCanvas: React.FC<ForestCanvasProps> = ({ engine }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;

    let rafId = 0;
    let lastTime = performance.now();
    let uiTimer = 0;

    const renderFrame = (timeSec: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);

      const ecoRatio = engine.plantedCount / TOTAL_TILES;
      const rBase = Math.round(118 - ecoRatio * 54);
      const gBase = Math.round(112 + ecoRatio * 36);
      const bBase = Math.round(68 - ecoRatio * 10);

      // Grass & soil grid
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const x = c * TILE_SIZE;
          const y = r * TILE_SIZE;
          const checker = (r + c) % 2 === 0 ? 5 : -5;
          const tile = engine.grid[r][c];

          if (tile.drySoil) {
            ctx.fillStyle = `rgb(${136 + checker}, ${106 + checker}, ${64 + checker})`;
          } else {
            ctx.fillStyle = `rgb(${rBase + checker}, ${gBase + checker}, ${bBase + checker})`;
          }
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

          // Cracks on dry soil
          if (tile.drySoil) {
            ctx.strokeStyle = 'rgba(72, 46, 20, 0.35)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(x + 14, y + 20);
            ctx.lineTo(x + 28, y + 28);
            ctx.lineTo(x + 24, y + 44);
            ctx.moveTo(x + 48, y + 18);
            ctx.lineTo(x + 58, y + 34);
            ctx.stroke();
          }

          ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);

          if (tile.watered > 0 || engine.rainActiveTimer > 0) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.beginPath();
            ctx.ellipse(x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 15, 20, 9.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Hover tool previews
      if (engine.hoverTile && engine.phase === 'PLAYING') {
        const { r, c } = engine.hoverTile;
        if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
          let previewTiles: { r: number; c: number }[] = [{ r, c }];
          let strokeColor = 'rgba(74, 222, 128, 0.9)';
          let fillColor = 'rgba(74, 222, 128, 0.14)';

          if (engine.tool === 'twin') {
            previewTiles = engine.getTwinPreviewTiles(r, c);
            if (previewTiles.length === 0) previewTiles = [{ r, c }];
          } else if (engine.tool === 'bag') {
            previewTiles = engine.getBagPreviewTiles(r, c);
            if (previewTiles.length === 0) previewTiles = [{ r, c }];
            strokeColor = 'rgba(251, 191, 36, 0.9)';
            fillColor = 'rgba(251, 191, 36, 0.16)';
          } else if (engine.tool === 'water') {
            previewTiles = engine.getWaterPreviewTiles(r, c);
            strokeColor = 'rgba(56, 189, 248, 0.9)';
            fillColor = 'rgba(56, 189, 248, 0.16)';
          }

          for (const pt of previewTiles) {
            ctx.fillStyle = fillColor;
            ctx.fillRect(pt.c * TILE_SIZE + 2, pt.r * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.strokeStyle = strokeColor;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(pt.c * TILE_SIZE + 2, pt.r * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          }
        }
      }

      // Entities row by row
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = engine.grid[r][c];
          if (tile.state === 'empty') continue;

          const shakeX = tile.shake > 0 ? Math.sin(timeSec * 55) * 4 * (tile.shake / 0.25) : 0;
          const cx = c * TILE_SIZE + TILE_SIZE / 2 + shakeX;
          const cy = r * TILE_SIZE + TILE_SIZE / 2 + 13;
          const sway = Math.sin(timeSec * 2 + tile.swayOffset) * 2.5;

          if (tile.state === 'weed') {
            // Tangled thorny bramble
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 3, 18, 7.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#3f6212';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(cx - 14, cy + 2);
            ctx.quadraticCurveTo(cx - 4, cy - 16, cx + 10, cy - 4);
            ctx.moveTo(cx + 14, cy + 1);
            ctx.quadraticCurveTo(cx + 2, cy - 18, cx - 10, cy - 5);
            ctx.stroke();
            ctx.fillStyle = '#65a30d';
            ctx.beginPath();
            ctx.arc(cx - 8, cy - 6, 5, 0, Math.PI * 2);
            ctx.arc(cx + 7, cy - 8, 4.5, 0, Math.PI * 2);
            ctx.arc(cx, cy - 12, 5, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.state === 'stump') {
            ctx.globalAlpha = Math.min(1, tile.stumpTimer / 0.8);
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 4, 14, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6d4423';
            ctx.fillRect(cx - 8.5, cy - 8.5, 17, 13);
            ctx.fillStyle = '#d4a373';
            ctx.beginPath();
            ctx.ellipse(cx, cy - 8.5, 8.5, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          } else if (tile.state === 'sapling') {
            ctx.fillStyle = 'rgba(0,0,0,0.14)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 2, 7, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#5c3d22';
            ctx.fillRect(cx - 2, cy - 12, 4, 14);
            ctx.fillStyle = '#86efac';
            ctx.beginPath();
            ctx.ellipse(cx - 6.5 + sway * 0.3, cy - 12, 7.5, 4, -0.4, 0, Math.PI * 2);
            ctx.ellipse(cx + 6.5 + sway * 0.3, cy - 14, 7.5, 4, 0.4, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.state === 'young') {
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 4, 15, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#6f4726';
            ctx.fillRect(cx - 5, cy - 21, 10, 23);
            const greens = ['#4ade80', '#22c55e', '#4caf50'];
            ctx.fillStyle = greens[tile.variant];
            ctx.beginPath();
            ctx.arc(cx + sway * 0.5, cy - 25, 18, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.state === 'mature') {
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + 7, 24, 10.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#5e3a1e';
            ctx.fillRect(cx - 7, cy - 27, 14, 31);

            const darkGreens = ['#166534', '#14532d', '#15803d'];
            const lightGreens = ['#22c55e', '#16a34a', '#4ade80'];

            ctx.fillStyle = darkGreens[tile.variant];
            ctx.beginPath();
            ctx.arc(cx - 12 + sway * 0.6, cy - 28, 18, 0, Math.PI * 2);
            ctx.arc(cx + 12 + sway * 0.6, cy - 28, 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = lightGreens[tile.variant];
            ctx.beginPath();
            ctx.arc(cx + sway, cy - 40, 21, 0, Math.PI * 2);
            ctx.fill();
          }

          if (engine.isPlanted(tile) && tile.hp > 0 && tile.hp < tile.maxHp) {
            const bw = 32;
            const barY = tile.state === 'mature' ? cy - 64 : cy - 47;
            ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
            ctx.fillRect(cx - bw / 2, barY, bw, 5);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(cx - bw / 2, barY, bw * (tile.hp / tile.maxHp), 5);
          }

          // Shield shimmer if Bio-Shield active
          if (engine.shieldActiveTimer > 0 && engine.isPlanted(tile)) {
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy - 14, 22, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Field Collectible Drops
      for (const drop of engine.drops) {
        drawDrop(ctx, drop);
      }

      // Flying Seed Bag seeds
      for (const fs of engine.flyingSeeds) {
        const p = Math.min(1, fs.t / fs.duration);
        const x = fs.startX + (fs.endX - fs.startX) * p;
        const arc = Math.sin(p * Math.PI) * 38;
        const y = fs.startY + (fs.endY - fs.startY) * p - arc;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Choppers & target dashes
      for (const ch of engine.choppers) {
        if (ch.target && ch.stunTimer <= 0) {
          ctx.strokeStyle =
            ch.kind === 'boss'
              ? 'rgba(245, 158, 11, 0.7)'
              : 'rgba(239, 68, 68, 0.55)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(
            ch.target.c * TILE_SIZE + 5,
            ch.target.r * TILE_SIZE + 5,
            TILE_SIZE - 10,
            TILE_SIZE - 10
          );
          ctx.setLineDash([]);
        }
        drawChopper(ctx, ch, timeSec);
      }

      // Butterflies
      for (const b of engine.butterflies) {
        const flap = Math.abs(Math.sin(b.phase)) * 4.2 + 1;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(b.x - 2, b.y, flap, 3, -0.3, 0, Math.PI * 2);
        ctx.ellipse(b.x + 2, b.y, flap, 3, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active Nutrient Rain streaks
      if (engine.rainActiveTimer > 0) {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.48)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 42; i++) {
          const rx = ((i * 97 + timeSec * 190) % (CANVAS_WIDTH + 40)) - 20;
          const ry = ((i * 61 + timeSec * 420) % (CANVAS_HEIGHT + 30)) - 15;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 6, ry + 14);
          ctx.stroke();
        }
      }

      // Heatwave subtle warm tint
      if (engine.activeEvent === 'heatwave') {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.1)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }

      // Particles
      for (const p of engine.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Floating Texts
      ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      for (const ft of engine.floatingTexts) {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      engine.update(dt);
      renderFrame(now / 1000);

      uiTimer += dt;
      if (uiTimer >= 0.12) {
        uiTimer = 0;
        engine.syncUI();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [engine]);

  const getTileFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    return {
      r: Math.floor(y / TILE_SIZE),
      c: Math.floor(x / TILE_SIZE),
    };
  };

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full cursor-crosshair touch-none select-none rounded-xl"
      onPointerDown={(e) => {
        engine.pointerDown = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        const tile = getTileFromPointer(e);
        if (tile) {
          engine.hoverTile = tile;
          engine.interactTile(tile.r, tile.c, false);
        }
      }}
      onPointerMove={(e) => {
        const tile = getTileFromPointer(e);
        engine.hoverTile = tile;
        if (engine.pointerDown && tile) {
          engine.interactTile(tile.r, tile.c, true);
        }
      }}
      onPointerUp={() => {
        engine.pointerDown = false;
      }}
      onPointerLeave={() => {
        engine.hoverTile = null;
        engine.pointerDown = false;
      }}
    />
  );
};
