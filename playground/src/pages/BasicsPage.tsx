/** The basic parts (0.3.0, experimental unless noted): Button, IconButton, TextField, VectorField,
 * Checkbox's mixed state and Segmented, in an Inspector-like panel; NumberField as a seek bar
 * (`typed={false}`, 0.3.5). */
import { useState } from 'react';
import { Checkbox, NumberField, Segmented } from 'vernia-ui';
import {
  Button,
  IconButton,
  TextField,
  VectorField,
  type ButtonVariant,
} from 'vernia-ui/experimental';
import { FieldRow, Section } from '../ui';

const VARIANTS: readonly ButtonVariant[] = ['default', 'primary', 'danger', 'ghost', 'link'];

const PLUS = (
  <svg viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M5 1.5v7M1.5 5h7" />
  </svg>
);

export function BasicsPage() {
  const [pos, setPos] = useState<number[]>([0, 1.2, -3.5]);
  const [uv, setUv] = useState<number[]>([0.5, 0.5]);
  const [quat, setQuat] = useState<number[]>([0, 0, 0, 1]);
  const [scale, setScale] = useState<number[]>([0.1, 0.2, 0.3]);
  const [loop, setLoop] = useState(true);
  const [seek, setSeek] = useState(12.5);
  const [exposure, setExposure] = useState(1);
  const [lock, setLock] = useState(true);
  const [name, setName] = useState('Cube');
  const [rows, setRows] = useState<boolean[]>([true, false, true]);
  const [mode, setMode] = useState('dope');
  const [pressed, setPressed] = useState(false);
  const all = rows.every(Boolean);
  const none = !rows.some(Boolean);

  return (
    <div className="lab-themed lab-panel lab-proto" data-testid="lab-basics">
      <Section title="Buttons">
        <FieldRow label="Variants">
          <div className="vn-row">
            {VARIANTS.map((v) => (
              <Button key={v} variant={v} tip={`variant="${v}"`}>
                {v}
              </Button>
            ))}
          </div>
        </FieldRow>
        <FieldRow label="Disabled">
          <div className="vn-row">
            <Button disabled>Render</Button>
            <Button variant="primary" disabled>
              Export
            </Button>
          </div>
        </FieldRow>
        <FieldRow label="Icon / pressed">
          <div className="vn-row">
            <IconButton label="Add">{PLUS}</IconButton>
            <IconButton label="Add" variant="ghost">
              {PLUS}
            </IconButton>
            <Button aria-pressed={pressed} onClick={() => setPressed((x) => !x)}>
              Loop
            </Button>
          </div>
        </FieldRow>
      </Section>
      <Section title="Text">
        <FieldRow label="Name">
          <TextField aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        </FieldRow>
        <FieldRow label="Invalid">
          <TextField aria-label="Invalid" invalid defaultValue="#12" />
        </FieldRow>
        <FieldRow label="Disabled">
          <TextField aria-label="Disabled" disabled defaultValue="read-only" />
        </FieldRow>
      </Section>
      <Section title="Vectors">
        <FieldRow label="UV">
          <VectorField
            label="UV"
            axes={['U', 'V']}
            value={uv}
            spec={{ min: 0, max: 1, step: 0.01, snap: 0.1, precision: 2 }}
            onChange={setUv}
          />
        </FieldRow>
        <FieldRow label="Position">
          <VectorField
            label="Position"
            value={pos}
            spec={{ step: 0.01, snap: 0.5, precision: 2 }}
            onChange={setPos}
          />
        </FieldRow>
        <FieldRow label="Scale (lock)">
          <VectorField
            label="Scale"
            value={scale}
            spec={{ step: 0.01, snap: 0.1, precision: 2 }}
            lock={lock}
            onLockChange={setLock}
            onChange={setScale}
          />
        </FieldRow>
        <FieldRow label="Quaternion">
          <VectorField
            label="Quaternion"
            value={quat}
            spec={{ min: -1, max: 1, step: 0.01, snap: 0.1, precision: 2 }}
            onChange={setQuat}
          />
        </FieldRow>
      </Section>
      <Section title="Sliders">
        <FieldRow label="Seek">
          <NumberField
            label="Seek"
            typed={false}
            value={seek}
            spec={{ min: 0, max: 90, step: 0.1, snap: 1, precision: 1, unit: 's' }}
            valueText={(v) =>
              `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`
            }
            onChange={setSeek}
          />
        </FieldRow>
        <FieldRow label="Exposure">
          <NumberField
            label="Exposure"
            value={exposure}
            spec={{
              min: -5,
              max: 5,
              step: 0.01,
              snap: 0.5,
              precision: 2,
              fixedPrecision: true,
              unit: 'EV',
            }}
            onChange={setExposure}
          />
        </FieldRow>
        <FieldRow label="Hover (forced)">
          <NumberField
            label="Hover (forced)"
            data-force="hover"
            value={exposure}
            spec={{ min: -5, max: 5, step: 0.01, snap: 0.5, precision: 2, fixedPrecision: true }}
            onChange={setExposure}
          />
        </FieldRow>
      </Section>
      <Section title="Choices">
        <FieldRow label="All rows">
          <Checkbox
            label="All rows"
            value={all}
            mixed={!all && !none}
            onChange={(v) => setRows(rows.map(() => v))}
            inRow
          />
        </FieldRow>
        {rows.map((r, i) => (
          <FieldRow key={i} label={`Row ${i + 1}`}>
            <Checkbox
              label={`Row ${i + 1}`}
              value={r}
              onChange={(v) => setRows(rows.map((x, j) => (j === i ? v : x)))}
              inRow
            />
          </FieldRow>
        ))}
        <FieldRow label="Loop">
          <Checkbox label="Loop playback" value={loop} onChange={setLoop}>
            Loop playback
          </Checkbox>
        </FieldRow>
        <FieldRow label="View">
          <Segmented
            aria-label="View"
            items={[
              { id: 'dope', label: 'Dope', tip: 'Dope sheet: keys per channel' },
              { id: 'curves', label: 'Curves', tip: 'Curve editor: values over time' },
            ]}
            value={mode}
            onChange={setMode}
          />
        </FieldRow>
      </Section>
    </div>
  );
}
