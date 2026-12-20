/**
 * ColorDragField (experimental): drag in the field to change one channel; while the field is
 * pressed, a hue wheel around the swatch is the thing being turned.
 * - The field is swatch + hex text + a channel indicator at the right end: four tiny gradient
 *   strips stacked top to bottom (hue, saturation, brightness, opacity). The active one is bright
 *   with a marker at its value, the others dim. Pressing on the indicator picks the strip under the
 *   pointer (the band of its height, `channelAtY`); hovering it previews which one.
 * - Pressing the field draws a hue wheel centred on the swatch (fixed, no layout shift; it takes no
 *   pointer): angle = hue, centre to edge = saturation, at the current brightness. A needle from the
 *   swatch past the rim points at the hue and a dot on it sits at the saturation; the part the drag
 *   changes now is drawn thicker (`data-channel`).
 * - Dragging works on that wheel at x1 (no speed rule, no ticks; `dragWheelMove`): for hue, move the
 *   pointer around the wheel's centre and the needle turns by the same angle; for saturation, move
 *   it away from / towards the centre; any other channel follows the sideways move (the field's
 *   width = the whole channel).
 * - A click without moving (not on the indicator) types a hex; Enter / Escape.
 * - Shortcuts only: while dragging, Shift or H = hue, Alt or V = value, Shift+Alt or S =
 *   saturation (the hue wheel: Shift goes around, Alt changes the brightness, both the radius),
 *   A = alpha, R / G / B = red / green / blue (the last held key wins; the indicator switches to
 *   R G B A bands for an RGB key and follows the key, and falls back to the pointer's channel on
 *   keyup); Q snaps the channel. ← → nudge (Shift = snap interval, Alt = fine), ↑ ↓ pick the
 *   channel (H S V A R G B), Escape cancels a drag.
 */
import { useRef, useState, type PointerEvent } from 'react';
import {
  focusStepSize,
  heldColorChannel,
  type HeldKeys,
  useDragValue,
  fieldStateAttrs,
  rowStateAttrs,
} from '../core';
import { HexInput, SnapGlyph, Swatch, swatchStyle, type ColorInputProps } from './color-parts';
import {
  CHANNEL_NAMES,
  CHANNELS,
  channelAtY,
  channelKeyStep,
  channelSetOf,
  channelValue,
  discPoint,
  dragWheelMove,
  dragWheelNeedle,
  nudgeChannel,
  formatHex,
  formatOpaqueHex,
  placeDragWheel,
  snapChannels,
  stripGradient,
  type Channel,
  type ChannelSet,
  type Hsva,
  sameHsva,
} from './color-model';

/** ↑ ↓ cycle: the HSVA bands, then R G B (shown as R G B A). */
const KEY_CYCLE: ChannelSet = [...CHANNELS, 'r', 'g', 'b'];

export function ColorDragField(p: ColorInputProps) {
  const [active, setActive] = useState<Channel>('h');
  const [hover, setHover] = useState<Channel | null>(null);
  const [typing, setTyping] = useState(false);
  /** the hue wheel's box while the field is pressed */
  const [wheel, setWheel] = useState<WheelBox | null>(null);
  /** the same box for the move handler, and the pointer's last position during a press */
  const wheelBox = useRef<WheelBox | null>(null);
  const lastPoint = useRef({ x: 0, y: 0 });
  const showWheel = (b: WheelBox | null) => {
    wheelBox.current = b;
    setWheel(b);
  };
  const indicator = useRef<HTMLSpanElement>(null);
  const start = useRef<Hsva>(p.value);
  /** the colour during a drag (set at the press; the moves accumulate on it) */
  const value = useRef(p.value);

  /** the channel band under the pointer when it is over the indicator, else null */
  /** the bands shown when no key overrides: the set of the pointer / keyboard channel */
  const [bands, setBands] = useState<ChannelSet>(CHANNELS);
  const pick = (ch: Channel) => {
    setActive(ch);
    setBands((b) => channelSetOf(ch, b));
  };
  /** the channel a drag changes now: the held channel key, else the picked one */
  const dragChannel = (held: HeldKeys) => heldColorChannel(held) ?? active;
  const emit = (c: Hsva, held: HeldKeys, snap: boolean) => {
    value.current = c;
    p.onChange(snap ? snapChannels(c, [dragChannel(held)]) : c);
  };

  const bandAt = (e: PointerEvent<HTMLElement>, set: ChannelSet = bands): Channel | null => {
    const r = indicator.current?.getBoundingClientRect();
    if (!r || e.clientX < r.left - 2 || e.clientX > r.right + 2) return null;
    return channelAtY(e.clientY - r.top, r.height, set);
  };

  const scrub = useDragValue(
    {
      onPress(e) {
        start.current = p.value;
        value.current = p.value;
        lastPoint.current = { x: e.clientX, y: e.clientY };
        const sw = e.currentTarget.querySelector('.vn-color-swatch')?.getBoundingClientRect();
        if (sw)
          showWheel(
            placeDragWheel(
              { x: sw.left + sw.width / 2, y: sw.top + sw.height / 2 },
              { width: window.innerWidth, height: window.innerHeight },
            ),
          );
        const band = bandAt(e);
        if (band) pick(band);
      },
      onMove({ snap, held, press, clientX, clientY }) {
        const next = { x: clientX, y: clientY };
        const box = wheelBox.current ?? { left: press.x0, top: press.y0, size: 0 };
        const ch = dragChannel(held);
        emit(
          dragWheelMove(value.current, ch, lastPoint.current, next, box, press.rect.width),
          held,
          snap,
        );
        lastPoint.current = next;
      },
      onKeys({ snap, held }) {
        emit(value.current, held, snap);
      },
      onClick(_press, e) {
        if (!bandAt(e)) setTyping(true);
      },
    },
    { disabled: p.disabled, scaleKeys: false, anyDirection: true, lifecycle: p },
  );

  if (typing)
    return (
      <span className="vn-color-row vn-field-row" {...rowStateAttrs(p)}>
        <Swatch value={p.value} label={p.label} />
        <HexInput
          {...p}
          className="vn-color-hex vn-color-grow"
          autoFocus
          onDone={() => setTyping(false)}
        />
      </span>
    );

  const keyChannel = scrub.drag ? heldColorChannel(scrub.held) : null;
  const shownBands = keyChannel ? channelSetOf(keyChannel, bands) : bands;
  const shownChannel = keyChannel ?? hover ?? active;
  const name = `${p.label}: drag to change ${CHANNEL_NAMES[active].toLowerCase()}, click to type (while dragging: Shift / H hue, Alt / V brightness, Shift+Alt / S saturation, A opacity, R, G, B pick the channel; Q snaps)`;
  return (
    <span
      className="vn-cdrag vn-field"
      {...fieldStateAttrs(p)}
      role="slider"
      tabIndex={p.disabled ? -1 : 0}
      aria-label={`${p.label} ${CHANNEL_NAMES[active]}`}
      aria-valuetext={formatHex(p.value)}
      aria-valuenow={Math.round(channelValue(p.value, active) * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      title={name}
      data-dragging={scrub.drag ? true : undefined}
      data-wheel={wheel ? true : undefined}
      data-key-channel={keyChannel ?? undefined}
      {...scrub.handlers}
      onPointerMove={(e) => {
        scrub.handlers.onPointerMove(e);
        if (!scrub.drag) setHover(bandAt(e));
      }}
      onPointerLeave={() => setHover(null)}
      onPointerUp={(e) => {
        showWheel(null);
        scrub.handlers.onPointerUp(e);
      }}
      onLostPointerCapture={(e) => {
        showWheel(null);
        scrub.handlers.onLostPointerCapture(e);
      }}
      onKeyDown={(e) => {
        if (p.disabled) return;
        const n = KEY_CYCLE.length;
        const i = KEY_CYCLE.indexOf(active);
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          pick(KEY_CYCLE[(i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n]!);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const d = (e.key === 'ArrowRight' ? 1 : -1) * channelKeyStep(active, focusStepSize(e));
          p.onChange(nudgeChannel(p.value, active, d));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          setTyping(true);
        } else if (e.key === 'Escape') {
          scrub.cancel(() => {
            showWheel(null);
            if (!sameHsva(p.value, start.current)) p.onChange(start.current);
          });
        }
      }}
    >
      <Swatch value={p.value} label={p.label} />
      <span className="vn-cdrag-text">{formatHex(p.value)}</span>
      <span className="vn-cdrag-channels" ref={indicator} aria-hidden="true">
        {shownBands.map((ch) => (
          <span
            key={ch}
            className="vn-cdrag-band"
            data-active={ch === shownChannel || undefined}
            title={CHANNEL_NAMES[ch]}
          >
            <span
              className="vn-cdrag-strip"
              data-channel={ch}
              style={{
                backgroundImage: `${stripGradient(p.value, ch)}${ch === 'a' ? ', var(--vn-color-checker-fine)' : ''}`,
              }}
            />
            {ch === shownChannel && (
              <i
                className="vn-cdrag-mark"
                style={{ left: `${channelValue(p.value, ch) * 100}%` }}
              />
            )}
          </span>
        ))}
      </span>
      {scrub.drag?.snap && <SnapGlyph />}
      {wheel && <DragWheel box={wheel} value={p.value} channel={keyChannel ?? active} />}
    </span>
  );
}

type WheelBox = { left: number; top: number; size: number };
const pct = (t: number) => `${t * 100}%`;

/** The hue wheel drawn around the swatch while the field is pressed (see the doc comment). */
function DragWheel(p: { box: WheelBox; value: Hsva; channel: Channel }) {
  const c = p.value;
  const end = dragWheelNeedle(c.h);
  const dot = discPoint(c.h, c.s);
  const dim = 1 - c.v;
  return (
    <span
      className="vn-cdrag-wheel"
      aria-hidden="true"
      data-channel={p.channel}
      style={{ left: p.box.left, top: p.box.top, width: p.box.size, height: p.box.size }}
    >
      <span
        className="vn-cdrag-wheel-disc"
        style={{
          backgroundImage: `linear-gradient(rgb(0 0 0 / ${dim}), rgb(0 0 0 / ${dim})), radial-gradient(circle closest-side, #fff, transparent), conic-gradient(from 0deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)`,
        }}
      />
      <svg viewBox="0 0 1 1" className="vn-cdrag-wheel-needle">
        <line x1={0.5} y1={0.5} x2={end.x} y2={end.y} />
      </svg>
      <i
        className="vn-color-thumb vn-cdrag-wheel-dot"
        style={{ left: pct(dot.x), top: pct(dot.y), background: formatOpaqueHex(c) }}
      />
      <span className="vn-cdrag-wheel-swatch" style={swatchStyle(c)} />
    </span>
  );
}
