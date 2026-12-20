/// <reference types="node" />
/**
 * Unit tests for the distance slider's scale. Run with: npm test
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { crossesMark, DISTANCE_MAX_KM, DISTANCE_MIN_KM, fractionOf, kmAt, stepKm } from './distance-scale';

describe('distance slider scale', () => {
  it('runs from 2 to 200 km', () => {
    assert.equal(kmAt(0), DISTANCE_MIN_KM);
    assert.equal(kmAt(1), DISTANCE_MAX_KM);
    assert.equal(kmAt(-3), DISTANCE_MIN_KM);
    assert.equal(kmAt(7), DISTANCE_MAX_KM);
  });

  it('gives short distances more room', () => {
    assert.ok(kmAt(0.3) <= 20, 'the left third is under 20 km');
    assert.ok(kmAt(0.5) <= 55, 'the middle is about 50 km');
  });

  it('only lands on round numbers', () => {
    for (let f = 0; f <= 1; f += 0.01) {
      const km = kmAt(f);
      const step = km < 20 ? 1 : km < 100 ? 5 : 10;
      assert.equal(km % step, 0, `${km} km`);
    }
  });

  it('never goes backwards while dragging right', () => {
    let last = 0;
    for (let f = 0; f <= 1; f += 0.005) {
      assert.ok(kmAt(f) >= last);
      last = kmAt(f);
    }
  });

  it('puts every saved value back where it was', () => {
    for (const km of [2, 10, 25, 50, 100, 200]) assert.equal(kmAt(fractionOf(km)), km);
  });

  it('steps for screen readers', () => {
    assert.equal(stepKm(25, 1), 30);
    assert.equal(stepKm(25, -1), 20);
    assert.equal(stepKm(200, 1), 200);
    assert.equal(stepKm(2, -1), 2);
    assert.equal(stepKm(37, 1), 40);
  });

  it('ticks when passing a milestone or reaching an end', () => {
    assert.equal(crossesMark(9, 10), true);
    assert.equal(crossesMark(24, 26), true);
    assert.equal(crossesMark(26, 24), true);
    assert.equal(crossesMark(11, 12), false);
    assert.equal(crossesMark(3, 2), true);
    assert.equal(crossesMark(10, 10), false);
  });
});
