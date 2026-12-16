# Rules for agents

## Commands

- `npm run dev`: the playground on port 5190 (strict).
- `npm run check`: format check, lint, typecheck, tests. Run it before every commit.
- `npm run build`: `dist/` (ESM, d.ts, styles.css).
- `npm run format`: Prettier.

## Layout

- `src/`: the library. Shared mechanics at the top level (theme, drag keys / speed, field states,
  placement); one folder per input (`number/`, `color/`, `toggle/`, `time/`, `knob/`) with its
  component, its pure model (`*-model.ts`), the model's tests and its stylesheet.
- `src/index.ts`: stable exports. `src/experimental.ts`: experimental inputs. `src/styles.css`:
  imports every stylesheet.
- `playground/`: a Vite + React page that imports `vernia-ui` by name (aliased to `src/`).

## Rules

- No classes: plain data and functions (`type X = {...}`, `createX()`, `doX(x)`).
- Every input takes `disabled` and `invalid` (`FieldStateProps`, `fieldStateAttrs`).
- Cues are non-verbal: no words on screen inside an input; names go to aria-label / title.
- Keys are accelerators only: everything a key does must also work with the pointer.
- No layout shift: popovers and overlays are fixed-position; text that appears reserves its space.
- CSS variables and classes use the prefix in `PREFIX` (`vn`); stylesheets are scoped under `.vn`.
- Put logic in pure models and test them (Vitest). Components get a render smoke test in the
  playground tests.
- A new input starts in `experimental.ts`; mark it experimental in its doc comment.
- Never push, create remotes or publish without the user asking.
