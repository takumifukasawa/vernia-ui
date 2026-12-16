/**
 * The playground's own layout parts (not part of the library): a label | control row, a
 * collapsible section, a strip of tabs, an icon button and a status chip. Styles: ui.css.
 */
import { useId, useState, type ReactNode } from 'react';

export function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  const uid = useId();
  return (
    <div className="pg-field">
      <label id={`${uid}-label`} className="pg-field-label">
        {label}
      </label>
      <div className="pg-field-control" role="group" aria-labelledby={`${uid}-label`}>
        {children}
      </div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const uid = useId();
  return (
    <section className="pg-section" data-open={open}>
      <h3 style={{ margin: 0 }}>
        <button
          type="button"
          className="pg-section-head"
          aria-expanded={open}
          aria-controls={`${uid}-body`}
          onClick={() => setOpen(!open)}
        >
          <span className="pg-section-chevron" aria-hidden="true" />
          <span>{title}</span>
        </button>
      </h3>
      <div id={`${uid}-body`} className="pg-section-body" hidden={!open}>
        {children}
      </div>
    </section>
  );
}

export type TabItem = { id: string; label: string };

export function Tabs(p: {
  tabs: readonly TabItem[];
  value: string;
  onChange: (id: string) => void;
  'aria-label': string;
}) {
  return (
    <div className="pg-tabs" role="tablist" aria-label={p['aria-label']}>
      {p.tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          className="pg-tab"
          aria-selected={t.id === p.value}
          onClick={() => p.onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function IconButton(p: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="pg-icon-btn"
      aria-label={p.label}
      title={p.label}
      aria-pressed={p.pressed}
      disabled={p.disabled}
      onClick={p.onClick}
    >
      {p.children}
    </button>
  );
}

export type ChipTone = 'idle' | 'ok' | 'warn' | 'error';

/** A status pill; in a narrow row (container query in ui.css) it shows its short text. */
export function Chip({
  tone = 'idle',
  full,
  short,
}: {
  tone?: ChipTone;
  full: string;
  short: string;
}) {
  return (
    <span className="pg-chip" data-tone={tone} title={full}>
      <span className="pg-chip-full">{full}</span>
      <span className="pg-chip-short">{short}</span>
    </span>
  );
}
