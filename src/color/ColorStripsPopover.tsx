/**
 * ColorStripsPopover (experimental): the strips of ColorStrips (ChannelStrip, reused) in ColorPopover's popover
 * (PopoverRow, reused). The row stays one line; the swatch opens the popover with the shared head
 * row (opened | current colour, eyedropper), the hue, saturation, brightness and opacity strips, the
 * H S V A number fields and the recent colours. No layout shift.
 */
import { CHANNELS } from './color-model';
import { ChannelStrip } from './ColorStrips';
import { ChannelNumbers, PopoverHead, PopoverRow, RecentRow } from './ColorPopover';
import type { ColorInputProps } from './color-parts';

export function ColorStripsPopover(p: ColorInputProps) {
  return (
    <PopoverRow {...p} name="open strips">
      {(q) => (
        <>
          <PopoverHead {...q} />
          <span className="vn-cstrips-strips" role="group" aria-label={q.label}>
            {CHANNELS.map((ch) => (
              <ChannelStrip key={ch} {...q} channel={ch} />
            ))}
          </span>
          <ChannelNumbers {...q} />
          <RecentRow {...q} />
        </>
      )}
    </PopoverRow>
  );
}
