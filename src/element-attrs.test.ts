import { expect, it } from 'vitest';
import { elementAttrs } from './element-attrs';

it('keeps id and data-*, drops the rest', () => {
  expect(elementAttrs({ id: 'a', 'data-testid': 't', label: 'x', 'aria-label': 'y' })).toEqual({
    id: 'a',
    'data-testid': 't',
  });
});

it('reads the id from another key', () => {
  expect(elementAttrs({ id: 'choice', elementId: 'el', 'data-mode': 'dope' }, 'elementId')).toEqual(
    {
      id: 'el',
      'data-mode': 'dope',
    },
  );
});
