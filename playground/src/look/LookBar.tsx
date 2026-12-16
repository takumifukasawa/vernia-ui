/**
 * The fixed "Look" bar at the top of the playground. It switches the face, text size, button
 * weight, control box, greys, On style, accent colour and invalid colour (the theme's --vn-*
 * variables on <html>, see look.ts) and keeps the choice in the URL hash. Its own controls are
 * the library's inputs, drawn in the look they set.
 */
import { useEffect, useState } from 'react';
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

/** the look in the URL hash, applied to <html> on every change */
export function useLook(): [Look, (look: Look) => void] {
  const [look, setLookState] = useState<Look>(() => lookFromHash(window.location.hash));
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
        setLookState(lookFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return [look, setLookState];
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

/** a caption in the bar and the input it names (the input carries its own accessible name) */
function Item(p: { caption: string; className?: string; children: React.ReactNode }) {
  return (
    <span className={`lab-look-item ${p.className ?? ''}`}>
      <span aria-hidden="true">{p.caption}</span>
      {p.children}
    </span>
  );
}

export function LookBar({ look, onChange }: { look: Look; onChange: (look: Look) => void }) {
  const preset = findPreset(look);
  return (
    <div className="lab-lookbar" role="toolbar" aria-label="Look">
      <strong>Look</strong>
      <Item caption="Preset">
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
      </Item>
      <Item caption="Font">
        <Segmented
          aria-label="Font"
          items={LOOK_FONTS.map((f) => ({ id: f.id, label: f.label }))}
          value={look.font}
          onChange={(id) => onChange({ ...look, font: id as LookFont })}
        />
      </Item>
      {NUMERIC.map(({ key, label, unit }) => (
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
      ))}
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
    </div>
  );
}
