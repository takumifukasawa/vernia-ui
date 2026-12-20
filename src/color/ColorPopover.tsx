/**
 * ColorPopover (the first candidate of the colour inputs): swatch + hex field; the swatch opens a
 * popover with a head row (the colour it opened with | the current one, and an eyedropper where the
 * browser has one), a saturation / value plane, a hue strip, an alpha strip (checkerboard), the
 * H S V A number fields and recent colours. Everything changes the value live. The popover is placed by `placePopover` (above, or below when it does not fit; always
 * inside the viewport) and closes on a press outside or Escape (Escape also restores the colour it
 * opened with). It is rendered inside the field (position: fixed), so the theme root's variables
 * reach it. No words on screen: names are aria-label / title only.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { focusStepSize, usePickDrag, rowStateAttrs, placePopover } from '../core';
import { NumberField } from '../number/NumberField';
import { vectorPosition } from '../vector/vector-model';
import type { NumberSpec } from '../number/number-model';
import {
  HexInput,
  SnapGlyph,
  Swatch,
  swatchStyle,
  useHsvaRestorer,
  type ColorInputProps,
} from './color-parts';
import {
  CHANNELS,
  CHANNEL_NAMES,
  CHANNEL_SNAP,
  channelKeyStep,
  channelNumber,
  channelScale,
  formatHex,
  formatOpaqueHex,
  hsvaFromHex,
  nudgeChannel,
  planeAt,
  planeKeyNudge,
  pushRecent,
  stripAt,
  snapChannels,
  stripGradient,
  withChannel,
  withChannelNumber,
  withSample,
  type Channel,
  type ChannelSet,
  type Hsva,
} from './color-model';

export const RECENT_LIMIT = 8;
/** A few colours so the recent row is not empty on first open (until the user picks some). */
export const SEED_RECENT = ['#f5a524', '#0090ff', '#12a594', '#e5484d', '#ffffff', '#000000'];

export function ColorPopover(p: ColorInputProps) {
  return (
    <PopoverRow {...p} name="open picker">
      {(q) => (
        <>
          <PopoverHead {...q} />
          <Plane {...q} />
          <PickStrip {...q} channel="h" />
          <PickStrip {...q} channel="a" />
          <ChannelNumbers {...q} />
          <RecentRow {...q} />
        </>
      )}
    </PopoverRow>
  );
}

/**
 * Swatch + hex row whose swatch opens a popover (ColorPopover, ColorStripsPopover, ColorWheel and ColorDisc share it). `children` renders the
 * popover's content. The row never changes size; Escape restores the opening colour and returns
 * focus to the swatch; a press outside keeps the colour.
 */
export function PopoverRow(
  p: ColorInputProps & {
    name: string;
    children: (q: ColorInputProps & { recent: string[]; opened: Hsva }) => ReactNode;
  },
) {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>(SEED_RECENT);
  const anchor = useRef<HTMLSpanElement>(null);
  const [opened, setOpened] = useState<Hsva>(p.value);

  const close = (restore: boolean) => {
    setOpen(false);
    if (restore) {
      p.onChange(opened);
      anchor.current?.querySelector<HTMLElement>('.vn-color-swatch')?.focus();
    } else if (formatHex(p.value) !== formatHex(opened))
      setRecent((r) => pushRecent(r, formatHex(p.value), RECENT_LIMIT));
  };

  return (
    <span className="vn-color-row vn-field-row" ref={anchor} {...rowStateAttrs(p)}>
      <Swatch
        value={p.value}
        label={`${p.label}: ${p.name}`}
        expanded={open}
        disabled={p.disabled}
        onClick={() => {
          if (open) return close(false);
          setOpened(p.value);
          setOpen(true);
        }}
      />
      <HexInput {...p} className="vn-color-hex" />
      {open && (
        <PopoverShell {...p} anchor={anchor} onClose={close}>
          {p.children({ ...p, recent, opened })}
        </PopoverShell>
      )}
    </span>
  );
}

/** Recent colours row. */
export function RecentRow(p: ColorInputProps & { recent: string[] }) {
  const c = p.value;
  return (
    <div className="vn-color-recent" role="group" aria-label={`${p.label}: recent colours`}>
      {p.recent.map((hex) => {
        const r = hsvaFromHex(hex, c)!;
        return (
          <button
            key={hex}
            type="button"
            className="vn-color-chip"
            aria-label={hex}
            title={hex}
            aria-pressed={formatHex(c) === hex}
            style={swatchStyle(r)}
            onClick={() => p.onChange(r)}
          />
        );
      })}
    </div>
  );
}

/** The popover surface (placement, outside press, Escape) shared by the popover inputs. */
export function PopoverShell(
  p: ColorInputProps & {
    anchor: RefObject<HTMLSpanElement | null>;
    onClose: (restore: boolean) => void;
    children: ReactNode;
  },
) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const onClose = useRef(p.onClose);
  /** the eyedropper is open (or has just closed): its Escape / press is not the popover's */
  const picking = () => box.current?.querySelector('[data-picking]') != null;
  useEffect(() => {
    onClose.current = p.onClose;
  });

  // place (and re-place on resize / scroll) inside the viewport
  useLayoutEffect(() => {
    const place = () => {
      const a = p.anchor.current?.getBoundingClientRect();
      const b = box.current;
      if (!a || !b) return;
      setPos(
        placePopover(
          { left: a.left, top: a.top, width: a.width, height: a.height },
          { width: b.offsetWidth, height: b.offsetHeight },
          { width: window.innerWidth, height: window.innerHeight },
          'above',
        ),
      );
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [p.anchor]);

  // a press outside (not on the anchor row) closes and keeps the colour
  useEffect(() => {
    const down = (e: globalThis.PointerEvent) => {
      const t = e.target as Node;
      if (box.current?.contains(t) || p.anchor.current?.contains(t) || picking()) return;
      onClose.current(false);
    };
    document.addEventListener('pointerdown', down, true);
    return () => document.removeEventListener('pointerdown', down, true);
  }, [p.anchor]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && picking()) e.stopPropagation();
    else if (e.key === 'Escape') {
      e.stopPropagation();
      p.onClose(true);
    }
  };

  const style: CSSProperties = pos
    ? { left: pos.left, top: pos.top }
    : { left: 0, top: 0, visibility: 'hidden' };

  return (
    <div
      ref={box}
      className="vn-color-popover"
      role="dialog"
      aria-label={p.label}
      style={style}
      onKeyDown={onKeyDown}
    >
      {p.children}
    </div>
  );
}

export function Plane(p: ColorInputProps) {
  const c = p.value;
  const restorer = useHsvaRestorer(p);
  const pick = usePickDrag(
    (x, y, r, snap) => {
      const n = { ...c, ...planeAt(x, y, r) };
      p.onChange(snap ? snapChannels(n, ['s', 'v']) : n);
    },
    { lifecycle: p, restorer },
  );
  const hue = formatOpaqueHex({ h: c.h, s: 1, v: 1, a: 1 });
  return (
    <div
      className="vn-color-plane"
      role="slider"
      tabIndex={0}
      aria-label={`${p.label}: saturation and brightness`}
      title={`${p.label}: saturation and brightness`}
      aria-valuetext={`${Math.round(c.s * 100)}%, ${Math.round(c.v * 100)}%`}
      style={{ backgroundColor: hue }}
      {...pick.handlers}
      onKeyDown={(e) => {
        const n = planeKeyNudge(c, e);
        if (!n) return;
        e.preventDefault();
        p.onChange(n);
      }}
    >
      <i
        className="vn-color-thumb"
        style={{
          left: `${c.s * 100}%`,
          top: `${(1 - c.v) * 100}%`,
          background: formatOpaqueHex(c),
        }}
      />
      {pick.snap && <SnapGlyph />}
    </div>
  );
}

const STRIP_NAME: Partial<Record<Channel, string>> = { h: 'hue', a: 'opacity' };

export function PickStrip(p: ColorInputProps & { channel: 'h' | 'a' }) {
  const c = p.value;
  const ch = p.channel;
  const t = ch === 'h' ? c.h / 360 : c.a;
  const restorer = useHsvaRestorer(p);
  const pick = usePickDrag(
    (x, _y, r, snap) => {
      const n = withChannel(c, ch, stripAt(x, r));
      p.onChange(snap ? snapChannels(n, [ch]) : n);
    },
    { lifecycle: p, restorer },
  );
  const name = `${p.label}: ${STRIP_NAME[ch]}`;
  return (
    <div
      className="vn-color-pick-strip"
      data-channel={ch}
      role="slider"
      tabIndex={0}
      aria-label={name}
      title={name}
      aria-valuemin={0}
      aria-valuemax={ch === 'h' ? 360 : 100}
      aria-valuenow={Math.round(ch === 'h' ? c.h : c.a * 100)}
      style={{
        backgroundImage: `${stripGradient(c, ch)}${ch === 'a' ? ', var(--vn-color-checker)' : ''}`,
      }}
      {...pick.handlers}
      onKeyDown={(e) => {
        const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!n) return;
        e.preventDefault();
        p.onChange(nudgeChannel(c, ch, n * channelKeyStep(ch, focusStepSize(e))));
      }}
    >
      <i className="vn-color-strip-thumb" style={{ left: `${t * 100}%` }} />
      {pick.snap && <SnapGlyph />}
    </div>
  );
}

/** The H S V A number fields (hue in degrees, the rest in percent), joined like a vector. */
const NUMBER_SPECS: Record<Channel, NumberSpec> = Object.fromEntries(
  (['h', 's', 'v', 'a', 'r', 'g', 'b'] as const).map((ch) => [
    ch,
    {
      min: 0,
      max: channelScale(ch),
      step: 1,
      snap: CHANNEL_SNAP[ch] * channelScale(ch),
      precision: 0,
      unit: ch === 'h' ? '°' : '%',
    },
  ]),
) as Record<Channel, NumberSpec>;

/** H S V A (or `channels`) as joined number fields: drag, step or type each channel
 * (NumberField's rules). */
export function ChannelNumbers(p: ColorInputProps & { channels?: ChannelSet }) {
  const channels = p.channels ?? CHANNELS;
  return (
    <div
      className="vn-num-vector vn-color-numbers"
      role="group"
      aria-label={`${p.label}: channels`}
    >
      {channels.map((ch, i) => (
        <NumberField
          key={ch}
          label={`${p.label} ${CHANNEL_NAMES[ch]}`}
          axis={ch.toUpperCase()}
          position={vectorPosition(i, channels.length)}
          spec={NUMBER_SPECS[ch]}
          value={channelNumber(p.value, ch)}
          onChange={(n) => p.onChange(withChannelNumber(p.value, ch, n))}
          onDragStart={p.onDragStart}
          onDragEnd={p.onDragEnd}
          disabled={p.disabled}
        />
      ))}
    </div>
  );
}

/** How long after the eyedropper closes its Escape / press is still ignored by the popover. */
const DROPPER_SETTLE_MS = 150;

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };
const eyeDropper = (): EyeDropperCtor | undefined =>
  typeof window === 'undefined'
    ? undefined
    : (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;

/**
 * The popover's head row: the colour it opened with (press = back to it) next to the current one,
 * each with a thin opaque bar below, and an eyedropper button when the browser has `EyeDropper`
 * (the sample replaces the colour and keeps its alpha; Escape in the eyedropper changes nothing and
 * does not close the popover).
 */
export function PopoverHead(p: ColorInputProps & { opened: Hsva }) {
  const Dropper = eyeDropper();
  const [picking, setPicking] = useState(false);
  const cell = (c: Hsva) => ({
    backgroundImage: `linear-gradient(${formatHex(c)}, ${formatHex(c)}), var(--vn-color-checker)`,
  });
  const bar = (c: Hsva) => ({ background: formatOpaqueHex(c) });
  const back = `${p.label}: back to ${formatHex(p.opened)}`;
  const pickName = `${p.label}: pick a colour from the screen`;
  return (
    <div className="vn-color-head">
      <div className="vn-color-compare">
        <button
          type="button"
          className="vn-color-compare-old"
          aria-label={back}
          title={back}
          disabled={p.disabled}
          style={cell(p.opened)}
          onClick={() => p.onChange(p.opened)}
        >
          <i style={bar(p.opened)} />
        </button>
        <div
          className="vn-color-compare-new"
          role="img"
          aria-label={`${p.label}: ${formatHex(p.value)}`}
          style={cell(p.value)}
        >
          <i style={bar(p.value)} />
        </div>
      </div>
      {Dropper && (
        <button
          type="button"
          className="vn-color-dropper"
          aria-label={pickName}
          title={pickName}
          disabled={p.disabled}
          data-picking={picking || undefined}
          onClick={() => {
            setPicking(true);
            new Dropper()
              .open()
              .then((r) => p.onChange(withSample(p.value, r.sRGBHex)))
              .catch(() => {
                // cancelled (Escape) or refused: the colour stays as it was
              })
              // the Escape that cancelled it may arrive after the promise settles
              .finally(() => setTimeout(() => setPicking(false), DROPPER_SETTLE_MS));
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10.2 2.6l3.2 3.2-1.4 1.4-.7-.7-5.6 5.6H3.5v-2.2l5.6-5.6-.7-.7z" />
            <path d="M11.4 1.4a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3l-1.2 1.2-3.2-3.2z" />
          </svg>
        </button>
      )}
    </div>
  );
}
