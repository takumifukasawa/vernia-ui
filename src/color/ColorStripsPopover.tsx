/**
 * ColorStripsPopover (experimental): the strips of ColorStrips (ChannelStrip, reused) in ColorPopover's popover
 * (PopoverRow, reused). The row stays one line; the swatch opens the popover with the hue,
 * saturation, brightness and opacity strips and the recent colours. No layout shift.
 */
import { CHANNELS } from './color-model';
import { ChannelStrip } from './ColorStrips';
import { PopoverRow, RecentRow } from './ColorPopover';
import { formatHex, formatOpaqueHex, type Hsva } from './color-model';
import type { ColorInputProps } from './color-parts';

/** Wide band: left = colour at open (click reverts), right = current colour, thin opaque bar below. */
function PreviewBand(p: ColorInputProps & { opened: Hsva }) {
  const cell = (c: Hsva) => ({
    backgroundImage: `linear-gradient(${formatHex(c)}, ${formatHex(c)}), var(--vn-color-checker)`,
  });
  const bar = (c: Hsva) => ({ background: formatOpaqueHex(c) });
  return (
    <div className="vn-cstrips-band">
      <button
        type="button"
        className="vn-cstrips-band-old"
        aria-label={`${p.label}: ${formatHex(p.opened)}`}
        title={`${p.label}: ${formatHex(p.opened)}`}
        style={cell(p.opened)}
        onClick={() => p.onChange(p.opened)}
      >
        <i style={bar(p.opened)} />
      </button>
      <div
        className="vn-cstrips-band-new"
        role="img"
        aria-label={`${p.label}: ${formatHex(p.value)}`}
        style={cell(p.value)}
      >
        <i style={bar(p.value)} />
      </div>
    </div>
  );
}

export function ColorStripsPopover(p: ColorInputProps) {
  return (
    <PopoverRow {...p} name="open strips">
      {(q) => (
        <>
          <PreviewBand {...q} />
          <span className="vn-cstrips-strips" role="group" aria-label={q.label}>
            {CHANNELS.map((ch) => (
              <ChannelStrip key={ch} {...q} channel={ch} />
            ))}
          </span>
          <RecentRow {...q} />
        </>
      )}
    </PopoverRow>
  );
}
