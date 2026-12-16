/** NumberField in an Inspector-like panel: vectors, ranged bars, units, a snap button, a read-only field. */
import { useState } from 'react';
import { NumberField, SnapIcon, Switch } from 'vernia-ui';
import { FieldRow, IconButton, Section } from '../ui';
import { AXES, posOf, SPECS, START, type SpecKey } from './specs';

type Key = SpecKey;

export function NumberFieldPage() {
  const [vals, setVals] = useState(START);
  const [snap, setSnap] = useState(false);
  const [shadow, setShadow] = useState(true);
  const [loop, setLoop] = useState(false);
  const set = (k: Key) => (v: number) => setVals((o) => ({ ...o, [k]: v }));

  const num = (label: string, k: Key, disabled?: boolean) => (
    <FieldRow label={label}>
      <NumberField
        label={label}
        value={vals[k]}
        spec={SPECS[k]}
        snap={snap}
        disabled={disabled}
        onChange={set(k)}
      />
    </FieldRow>
  );
  const vec = (label: string, keys: readonly Key[]) => (
    <FieldRow label={label}>
      <div className="vn-num-vector">
        {keys.map((k, i) => (
          <NumberField
            key={k}
            label={label}
            axis={AXES[i]}
            position={posOf(i, keys.length)}
            value={vals[k]}
            spec={SPECS[k]}
            snap={snap}
            onChange={set(k)}
          />
        ))}
      </div>
    </FieldRow>
  );

  return (
    <div className="lab-themed lab-panel lab-proto" data-testid="lab-number-proto">
      <div className="lab-panel-tools">
        <IconButton label="Snap" pressed={snap} onClick={() => setSnap((s) => !s)}>
          <SnapIcon />
        </IconButton>
      </div>
      <Section title="Transform">
        {vec('Position', ['px', 'py', 'pz'])}
        {vec('Rotation', ['rx', 'ry', 'rz'])}
        {num('Scale', 'scale')}
      </Section>
      <Section title="Material">
        {num('Roughness', 'rough')}
        {num('Metalness', 'metal')}
        {num('Exposure', 'exposure')}
        <FieldRow label="Cast shadow">
          <Switch label="Cast shadow" value={shadow} onChange={setShadow} inRow />
        </FieldRow>
      </Section>
      <Section title="Animation">
        {num('Speed', 'speed')}
        {num('Offset', 'offset')}
        {num('Read-only', 'metal', true)}
        <FieldRow label="Loop">
          <Switch label="Loop" value={loop} onChange={setLoop} inRow />
        </FieldRow>
      </Section>
    </div>
  );
}
