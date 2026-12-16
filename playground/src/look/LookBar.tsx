/**
 * The fixed "Look" bar at the top of the playground. It switches the face, text size, button
 * weight, control box, greys, On style, accent colour and invalid colour (the theme's --vn-*
 * variables on <html>, see look.ts) and keeps the choice in the URL hash. Its own controls are
 * the library's inputs, drawn in the look they set.
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ColorPopover,
  NumberField,
  Switch,
  formatOpaqueHex,
  hsvaFromHex,
  type Hsva,
  type NumberSpec,
} from 'vernia-ui';
import { Segmented } from 'vernia-ui/experimental';
import { TONES, type ToneId } from './tone';
import { IconButton } from '../ui';
import { createHistory, historyKey, record, redo, undo, type History } from './history';
import { withRouteOf } from '../guidelines/route';
import {
  LOOK_FONTS,
  LOOK_PRESETS,
  LOOK_RANGES,
  LOOK_STYLES,
  applyLook,
  applyPreset,
  findPreset,
  lookFromHash,
  lookToHash,
  type Look,
  type LookFont,
  type LookStyle,
  type NumericKey,
} from './look';

export type LookHistory = {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
};

const sameLook = (a: Look, b: Look) => lookToHash(a) === lookToHash(b);

/** a focused text field keeps Ctrl / Cmd + Z for its own text */
const inText = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.matches('input, textarea, select') || t.isContentEditable);

/** the look in the URL hash, applied to <html> on every change, with undo / redo (the buttons in
 * the bar, Ctrl / Cmd + Z, Shift + Ctrl / Cmd + Z and Ctrl + Y anywhere outside a text field) */
export function useLook(): [Look, (look: Look) => void, LookHistory] {
  const [history, setHistory] = useState<History<Look>>(() =>
    createHistory(lookFromHash(window.location.hash)),
  );
  const look = history.present;
  const setLook = (next: Look) => setHistory((h) => record(h, next, performance.now(), sameLook));
  useEffect(() => {
    applyLook(document.documentElement, look);
    // keep the page / heading option keys in front of the look's
    const hash = withRouteOf(window.location.hash, lookToHash(look));
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
  }, [look]);
  useEffect(() => {
    // a hand-edited or pasted hash
    const onHash = () => {
      if (/(^|[#&])(font|accent|invalid)=/.test(window.location.hash))
        setHistory((h) =>
          record(h, lookFromHash(window.location.hash), performance.now(), sameLook),
        );
    };
    const onKey = (e: KeyboardEvent) => {
      const step = historyKey({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        inText: inText(e.target),
      });
      if (!step) return;
      e.preventDefault();
      setHistory((h) => (step === 'undo' ? undo(h) : redo(h)));
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('keydown', onKey);
    };
  }, []);
  return [
    look,
    setLook,
    {
      undo: () => setHistory(undo),
      redo: () => setHistory(redo),
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
    },
  ];
}

const NUMERIC: readonly { key: NumericKey; label: string; unit?: string }[] = [
  { key: 'size', label: 'Size', unit: 'px' },
  { key: 'weight', label: 'Button weight' },
  { key: 'height', label: 'Height', unit: 'px' },
  { key: 'pad', label: 'Padding', unit: 'px' },
  { key: 'radius', label: 'Radius', unit: 'px' },
];

/** whole numbers in the field's range; the drag moves about one snap per 12 px */
const numberSpec = (key: NumericKey, unit?: string): NumberSpec => {
  const r = LOOK_RANGES[key];
  return { min: r.min, max: r.max, step: r.snap / 12, snap: r.snap, precision: 0, unit };
};

const TONE_LABEL: Record<ToneId, string> = { dark: 'Dark', inset: 'Inset' };
const STYLE_LABEL: Record<LookStyle, string> = { soft: 'Soft', flat: 'Flat' };

/** a "#rrggbb" colour through the popover picker; the HSVA is kept so a drag through grey or
 * black keeps its hue, and the picker's opacity is dropped (the theme takes opaque colours) */
function HexColor(p: { label: string; value: string; onChange: (hex: string) => void }) {
  const [hsva, setHsva] = useState<Hsva>(() => hsvaFromHex(p.value)!);
  const shown = formatOpaqueHex(hsva) === p.value ? hsva : (hsvaFromHex(p.value, hsva) ?? hsva);
  return (
    <ColorPopover
      label={p.label}
      value={shown}
      onChange={(c) => {
        setHsva(c);
        const hex = formatOpaqueHex(c);
        if (hex !== p.value) p.onChange(hex);
      }}
    />
  );
}

/** a caption and the input it names (the input carries its own accessible name); in a group the
 * captions and inputs line up in two columns */
function Item(p: { caption: string; className?: string; children: ReactNode }) {
  return (
    <>
      <span className="lab-look-caption" aria-hidden="true">
        {p.caption}
      </span>
      <span className={`lab-look-input ${p.className ?? ''}`}>{p.children}</span>
    </>
  );
}

/** a column of related settings */
function Group(p: { name: string; children: ReactNode }) {
  return (
    <div className="lab-look-group" role="group" aria-label={p.name}>
      {p.children}
    </div>
  );
}

/** writes the bar's height on <html> (--lab-bar-h) so the page starts below it at any width */
function useBarHeight() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = () =>
      document.documentElement.style.setProperty('--lab-bar-h', `${el.offsetHeight}px`);
    write();
    const ro = new ResizeObserver(write);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return ref;
}

/** a curved arrow; mirrored for redo */
const StepGlyph = ({ redo: mirrored }: { redo?: boolean }) => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
    <path
      d="M4 2 1.5 4.5 4 7M1.5 4.5H7a3.5 3.5 0 0 1 0 7H5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      transform={mirrored ? 'matrix(-1 0 0 1 12 0)' : undefined}
    />
  </svg>
);

export function LookBar({
  look,
  onChange,
  history,
}: {
  look: Look;
  onChange: (look: Look) => void;
  history: LookHistory;
}) {
  const preset = findPreset(look);
  const bar = useBarHeight();
  const numberField = (key: NumericKey) => {
    const { label, unit } = NUMERIC.find((n) => n.key === key)!;
    return (
      <Item key={key} caption={label} className="lab-look-num">
        <NumberField
          label={label}
          value={look[key]}
          spec={numberSpec(key, unit)}
          snap={key === 'weight'}
          onChange={(v) => {
            const n = Math.round(v / LOOK_RANGES[key].snap) * LOOK_RANGES[key].snap;
            if (n !== look[key]) onChange({ ...look, [key]: n });
          }}
        />
      </Item>
    );
  };
  return (
    <div ref={bar} className="lab-lookbar" role="toolbar" aria-label="Look">
      <div className="lab-look-head">
        <strong>Look</strong>
        <span className="lab-look-steps">
          <IconButton label="Undo" disabled={!history.canUndo} onClick={history.undo}>
            <StepGlyph />
          </IconButton>
          <IconButton label="Redo" disabled={!history.canRedo} onClick={history.redo}>
            <StepGlyph redo />
          </IconButton>
        </span>
        <Segmented
          aria-label="Preset"
          items={LOOK_PRESETS.map((x) => ({ id: x.name, label: x.name }))}
          // no preset matches: none is chosen (a custom look)
          value={preset?.name ?? ''}
          onChange={(name) => {
            const p = LOOK_PRESETS.find((x) => x.name === name);
            // a preset sets the shape; the colours stay
            if (p) onChange(applyPreset(look, p));
          }}
        />
      </div>
      <div className="lab-look-groups">
        <Group name="Type">
          <Item caption="Font">
            <Segmented
              aria-label="Font"
              items={LOOK_FONTS.map((f) => ({ id: f.id, label: f.label }))}
              value={look.font}
              onChange={(id) => onChange({ ...look, font: id as LookFont })}
            />
          </Item>
          {numberField('size')}
          {numberField('weight')}
        </Group>
        <Group name="Box">
          {numberField('height')}
          {numberField('pad')}
          {numberField('radius')}
        </Group>
        <Group name="Surface">
          <Item caption="Greys">
            <Segmented
              aria-label="Greys"
              items={TONES.map((t) => ({ id: t.id, label: TONE_LABEL[t.id] }))}
              value={look.tone}
              onChange={(id) => onChange({ ...look, tone: id as ToneId })}
            />
          </Item>
          <Item caption="On style">
            <Segmented
              aria-label="On style"
              items={LOOK_STYLES.map((s) => ({ id: s.id, label: STYLE_LABEL[s.id] }))}
              value={look.style}
              onChange={(id) => onChange({ ...look, style: id as LookStyle })}
            />
          </Item>
        </Group>
        <Group name="Colour">
          <Item caption="Accent" className="lab-look-color">
            <HexColor
              label="Accent"
              value={look.accent}
              onChange={(accent) => onChange({ ...look, accent })}
            />
          </Item>
          <Item caption="Muted">
            <Switch
              label="Muted"
              value={look.muted}
              onChange={(muted) => onChange({ ...look, muted })}
            />
          </Item>
          <Item caption="Invalid" className="lab-look-color">
            <HexColor
              label="Invalid"
              value={look.invalid}
              onChange={(invalid) => onChange({ ...look, invalid })}
            />
          </Item>
        </Group>
      </div>
    </div>
  );
}
