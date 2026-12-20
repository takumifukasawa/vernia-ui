/**
 * ColorTriangle (experimental): a hue ring around a triangle in ColorPopover's popover. The
 * triangle's corners are the pure hue, white and black (every colour of one hue is a mix of the
 * three), and it turns so the pure corner points at the hue on the ring. Drag around the ring =
 * hue; drag in the triangle = saturation / brightness (outside it, the nearest edge). Below: A's
 * head row, the opacity strip, the H S V A numbers and the recent colours. A press starts on the
 * ring or the triangle and the drag stays on that part. Compare with ColorWheel (E), whose inner
 * shape is a square.
 */
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { focusStepSize, usePickDrag } from '../core';
import { ChannelNumbers, PickStrip, PopoverHead, PopoverRow, RecentRow } from './ColorPopover';
import { SnapGlyph, useHsvaRestorer, type ColorInputProps } from './color-parts';
import {
  TRIANGLE_RADIUS,
  channelKeyStep,
  formatOpaqueHex,
  hsvaToRgba,
  nudgeChannel,
  planeKeyNudge,
  snapChannels,
  triangleAt,
  triangleContains,
  trianglePoint,
  wheelHueAt,
  wheelHuePoint,
  wheelZoneAt,
} from './color-model';

export function ColorTriangle(p: ColorInputProps) {
  return (
    <PopoverRow {...p} name="open triangle">
      {(q) => (
        <>
          <PopoverHead {...q} />
          <Triangle {...q} />
          <PickStrip {...q} channel="a" />
          <ChannelNumbers {...q} />
          <RecentRow {...q} />
        </>
      )}
    </PopoverRow>
  );
}

const pct = (t: number) => `${t * 100}%`;
/** The canvas' side in px (drawn at twice the CSS size of the triangle for sharp edges). */
const CANVAS_PX = 320;

/**
 * The triangle for `hue`, unturned (pure corner at the top), pixel by pixel: each pixel is the mix
 * of its corner weights. The element is turned by the hue in CSS.
 */
function drawTriangle(canvas: HTMLCanvasElement, hue: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const n = CANVAS_PX;
  const img = ctx.createImageData(n, n);
  const pure = hsvaToRgba({ h: hue, s: 1, v: 1, a: 1 });
  // corners in canvas px: the canvas spans the triangle's circumcircle
  const r = n / 2;
  const a = { x: r, y: 0 };
  const b = { x: r + Math.sin((2 * Math.PI) / 3) * r, y: r - Math.cos((2 * Math.PI) / 3) * r };
  const c = { x: r + Math.sin((4 * Math.PI) / 3) * r, y: r - Math.cos((4 * Math.PI) / 3) * r };
  const det = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const wp = ((b.y - c.y) * (px - c.x) + (c.x - b.x) * (py - c.y)) / det;
      const ww = ((c.y - a.y) * (px - c.x) + (a.x - c.x) * (py - c.y)) / det;
      const wk = 1 - wp - ww;
      const min = Math.min(wp, ww, wk);
      if (min < -0.004) continue;
      // a one-pixel soft edge
      const alpha = Math.min(1, (min + 0.004) / 0.008);
      const i = (y * n + x) * 4;
      const p = Math.max(0, wp);
      const w = Math.max(0, ww);
      img.data[i] = Math.round((p * pure.r + w) * 255);
      img.data[i + 1] = Math.round((p * pure.g + w) * 255);
      img.data[i + 2] = Math.round((p * pure.b + w) * 255);
      img.data[i + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

function Triangle(p: ColorInputProps) {
  const c = p.value;
  const zone = useRef<'ring' | 'triangle' | null>(null);
  const ring = useRef<HTMLDivElement>(null);
  const tri = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvas.current) drawTriangle(canvas.current, c.h);
  }, [c.h]);

  // Shift / Alt: the handle follows a virtual pointer (finer / coarser); Q snaps
  const restorer = useHsvaRestorer(p);
  const pick = usePickDrag(
    (x, y, r, snap) => {
      if (zone.current === 'ring') {
        const n = { ...c, h: wheelHueAt(x, y, r) };
        p.onChange(snap ? snapChannels(n, ['h']) : n);
      } else if (zone.current === 'triangle') {
        const n = { ...c, ...triangleAt(x, y, r, c) };
        p.onChange(snap ? snapChannels(n, ['s', 'v']) : n);
      }
    },
    {
      disabled: p.disabled,
      lifecycle: p,
      restorer,
      onPress(e, r) {
        zone.current = triangleContains(e.clientX, e.clientY, r, c.h)
          ? 'triangle'
          : wheelZoneAt(e.clientX, e.clientY, r) === 'ring'
            ? 'ring'
            : null;
        if (!zone.current) return false;
        (zone.current === 'ring' ? ring : tri).current?.focus();
        return true;
      },
    },
  );

  const hueKeys = (e: KeyboardEvent) => {
    const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    p.onChange(nudgeChannel(c, 'h', dir * channelKeyStep('h', focusStepSize(e))));
  };
  const svKeys = (e: KeyboardEvent) => {
    const n = planeKeyNudge(c, e);
    if (!n) return;
    e.preventDefault();
    p.onChange(n);
  };

  const hp = wheelHuePoint(c.h);
  const sp = trianglePoint(c.h, c.s, c.v);
  const side = TRIANGLE_RADIUS * 2;
  return (
    <div className="vn-cwheel vn-ctri" {...pick.handlers}>
      <div
        ref={ring}
        className="vn-cwheel-ring"
        role="slider"
        tabIndex={p.disabled ? -1 : 0}
        aria-label={`${p.label}: hue`}
        title={`${p.label}: hue`}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(c.h)}
        onKeyDown={hueKeys}
      />
      <i
        className="vn-color-thumb"
        style={{
          left: pct(hp.x),
          top: pct(hp.y),
          background: formatOpaqueHex({ h: c.h, s: 1, v: 1, a: 1 }),
        }}
      />
      <div
        ref={tri}
        className="vn-ctri-triangle"
        role="slider"
        tabIndex={p.disabled ? -1 : 0}
        aria-label={`${p.label}: saturation and brightness`}
        title={`${p.label}: saturation and brightness`}
        aria-valuetext={`${Math.round(c.s * 100)}%, ${Math.round(c.v * 100)}%`}
        style={{
          left: pct(0.5 - TRIANGLE_RADIUS),
          top: pct(0.5 - TRIANGLE_RADIUS),
          width: pct(side),
          height: pct(side),
          transform: `rotate(${c.h}deg)`,
        }}
        onKeyDown={svKeys}
      >
        <canvas ref={canvas} width={CANVAS_PX} height={CANVAS_PX} />
      </div>
      <i
        className="vn-color-thumb"
        style={{ left: pct(sp.x), top: pct(sp.y), background: formatOpaqueHex(c) }}
      />
      {pick.snap && <SnapGlyph />}
    </div>
  );
}
