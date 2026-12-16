/**
 * ColorDisc (experimental): a hue disc in ColorPopover's popover. One filled disc: angle = hue, distance from
 * the centre = saturation (white at the centre, fully saturated at the edge), drawn at the current
 * brightness; one handle, and a drag outside the disc clamps to its edge. Below: the brightness
 * strip (ColorStrips' ChannelStrip, same drag rule), the opacity strip (ColorPopover's, checkerboard) and the
 * recent colours.
 */
import type { KeyboardEvent } from 'react';
import { usePickDrag } from '../core';
import { PickStrip, PopoverRow, RecentRow } from './ColorPopover';
import { SnapGlyph, type ColorInputProps } from './color-parts';
import { ChannelStrip } from './ColorStrips';
import { discAt, discPoint, formatOpaqueHex, snapChannels } from './color-model';

export function ColorDisc(p: ColorInputProps) {
  return (
    <PopoverRow {...p} name="open disc">
      {(q) => (
        <>
          <Disc {...q} />
          <span className="vn-cstrips-strips" role="group" aria-label={q.label}>
            <ChannelStrip {...q} channel="v" />
          </span>
          <PickStrip {...q} channel="a" />
          <RecentRow {...q} />
        </>
      )}
    </PopoverRow>
  );
}

const KEY_STEP = 0.01;

function Disc(p: ColorInputProps) {
  const c = p.value;
  // Shift / Alt: the handle follows a virtual pointer (finer / coarser); Q snaps
  const pick = usePickDrag(
    (x, y, r, snap) => {
      const n = { ...c, ...discAt(x, y, r, c.h) };
      p.onChange(snap ? snapChannels(n, ['h', 's']) : n);
    },
    { disabled: p.disabled },
  );
  const keys = (e: KeyboardEvent) => {
    const d = (e.shiftKey ? 10 : 1) * KEY_STEP;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const n = (e.key === 'ArrowRight' ? d : -d) * 360;
      p.onChange({ ...c, h: (((c.h + n) % 360) + 360) % 360 });
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      p.onChange({ ...c, s: Math.min(1, Math.max(0, c.s + (e.key === 'ArrowUp' ? d : -d))) });
    }
  };
  const pt = discPoint(c.h, c.s);
  const dim = 1 - c.v;
  return (
    <div
      className="vn-cwheel vn-cwheel-disc"
      role="slider"
      tabIndex={p.disabled ? -1 : 0}
      aria-label={`${p.label}: hue and saturation`}
      title={`${p.label}: hue and saturation`}
      aria-valuetext={`${Math.round(c.h)} degrees, ${Math.round(c.s * 100)}%`}
      style={{
        backgroundImage: `linear-gradient(rgb(0 0 0 / ${dim}), rgb(0 0 0 / ${dim})), radial-gradient(circle closest-side, #fff, transparent), conic-gradient(from 0deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)`,
      }}
      {...pick.handlers}
      onKeyDown={keys}
    >
      <i
        className="vn-color-thumb"
        style={{
          left: `${pt.x * 100}%`,
          top: `${pt.y * 100}%`,
          background: formatOpaqueHex(c),
        }}
      />
      {pick.snap && <SnapGlyph />}
    </div>
  );
}
