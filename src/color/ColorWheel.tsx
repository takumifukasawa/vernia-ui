/**
 * ColorWheel (experimental): a hue wheel in ColorPopover's popover. A hue ring (drag around it = hue) surrounds
 * a saturation / value square (the inner shape: a square keeps the same x = saturation, y = value
 * mapping as ColorPopover's plane, clamps trivially at its edges and fits the ring with the most
 * area; a triangle wastes a third of the area and needs barycentric clamping, a disc needs a
 * separate value strip). Below: the opacity strip (ColorPopover's, checkerboard) and the recent colours.
 * A press starts on the ring or the square and the drag stays on that part.
 */
import { useRef, type KeyboardEvent } from 'react';
import { focusStepSize, usePickDrag } from '../core';
import { ChannelNumbers, PickStrip, PopoverHead, PopoverRow, RecentRow } from './ColorPopover';
import { SnapGlyph, useHsvaRestorer, type ColorInputProps } from './color-parts';
import {
  channelKeyStep,
  formatOpaqueHex,
  nudgeChannel,
  planeKeyNudge,
  snapChannels,
  wheelHueAt,
  wheelHuePoint,
  wheelSquareAt,
  wheelSquarePoint,
  wheelZoneAt,
  type WheelZone,
} from './color-model';

export function ColorWheel(p: ColorInputProps) {
  return (
    <PopoverRow {...p} name="open wheel">
      {(q) => (
        <>
          <PopoverHead {...q} />
          <Wheel {...q} />
          <PickStrip {...q} channel="a" />
          <ChannelNumbers {...q} />
          <RecentRow {...q} />
        </>
      )}
    </PopoverRow>
  );
}

const pct = (t: number) => `${t * 100}%`;

function Wheel(p: ColorInputProps) {
  const c = p.value;
  const zone = useRef<WheelZone | null>(null);
  const ring = useRef<HTMLDivElement>(null);
  const square = useRef<HTMLDivElement>(null);

  // Shift / Alt: the handle follows a virtual pointer (finer / coarser); Q snaps
  const restorer = useHsvaRestorer(p);
  const pick = usePickDrag(
    (x, y, r, snap) => {
      if (zone.current === 'ring') {
        const n = { ...c, h: wheelHueAt(x, y, r) };
        p.onChange(snap ? snapChannels(n, ['h']) : n);
      } else if (zone.current === 'square') {
        const n = { ...c, ...wheelSquareAt(x, y, r) };
        p.onChange(snap ? snapChannels(n, ['s', 'v']) : n);
      }
    },
    {
      disabled: p.disabled,
      lifecycle: p,
      restorer,
      onPress(e, r) {
        zone.current = wheelZoneAt(e.clientX, e.clientY, r);
        if (!zone.current) return false;
        (zone.current === 'ring' ? ring : square).current?.focus();
        return true;
      },
    },
  );

  const hp = wheelHuePoint(c.h);
  const sp = wheelSquarePoint(c.s, c.v);
  // ← ↓ / → ↑ turn the hue; Shift = the snap interval (15°), Alt = fine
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

  return (
    <div className="vn-cwheel" {...pick.handlers}>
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
        ref={square}
        className="vn-cwheel-square"
        role="slider"
        tabIndex={p.disabled ? -1 : 0}
        aria-label={`${p.label}: saturation and brightness`}
        title={`${p.label}: saturation and brightness`}
        aria-valuetext={`${Math.round(c.s * 100)}%, ${Math.round(c.v * 100)}%`}
        style={{ backgroundColor: formatOpaqueHex({ h: c.h, s: 1, v: 1, a: 1 }) }}
        onKeyDown={svKeys}
      />
      <i
        className="vn-color-thumb"
        style={{ left: pct(sp.x), top: pct(sp.y), background: formatOpaqueHex(c) }}
      />
      {pick.snap && <SnapGlyph />}
    </div>
  );
}
