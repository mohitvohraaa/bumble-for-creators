/// <reference types="node" />
import assert from 'node:assert/strict';
import { it } from 'node:test';

import { ageFrom } from './age';

const today = new Date(2026, 11, 20); // 20 Dec 2026
const age = (day: string, month: string, year: string) => ageFrom({ day, month, year }, today);

it('turns 18 on the birthday itself, not the day before', () => {
  assert.equal(age('20', '12', '2008'), 18);
  assert.equal(age('21', '12', '2008'), 17);
  assert.equal(age('5', '7', '1999'), 27, 'no leading zeros needed');
});

it('rejects unfinished, impossible and future dates', () => {
  for (const [d, m, y] of [['', '', ''], ['20', '12', ''], ['20', '12', '200'], ['31', '02', '2000'], ['01', '13', '2000'], ['00', '01', '2000'], ['21', '12', '2026'], ['01', '01', '0099']]) {
    assert.equal(age(d, m, y), null, `${d}/${m}/${y}`);
  }
});
