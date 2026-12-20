/// <reference types="node" />
/** Unit tests for likes, matches, requests and chat rules. Run: npm test */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SAMPLE_CREATORS } from '../data/sample-creators';
import {
  acceptRequest,
  containsHiddenWord,
  declineRequest,
  emptyState,
  like,
  matchRows,
  mergeMatches,
  pass,
  pendingRequests,
  resetPasses,
  sendMessage,
  undoPass,
} from './activity-logic';

const liker = SAMPLE_CREATORS.find((c) => c.likesYou)!;
const stranger = SAMPLE_CREATORS.find((c) => !c.likesYou)!;

describe('likes and matches', () => {
  it('liking someone who has not liked you is not a match', () => {
    const { state, matched } = like(emptyState(), stranger, {}, 1);
    assert.equal(matched, false);
    assert.equal(state.decisions[stranger.id], 'like');
    assert.equal(state.matches[stranger.id], undefined);
  });

  it('liking someone who already liked you is a match, and the chat opens with both likes', () => {
    const { state, matched } = like(emptyState(), liker, { section: 'Their reel', note: 'Shoot Sunday?' }, 1);
    assert.equal(matched, true);
    const kinds = state.messages[liker.id].map((m) => `${m.from}:${m.kind}`);
    assert.deepEqual(kinds, ['system:system', 'them:like', 'me:like']);
    assert.equal(state.messages[liker.id][2].text, 'Shoot Sunday?');
  });

  it('requests list only people who liked you and are still waiting', () => {
    let state = emptyState();
    const before = pendingRequests(state, SAMPLE_CREATORS).length;
    state = acceptRequest(state, liker, 1);
    assert.equal(pendingRequests(state, SAMPLE_CREATORS).length, before - 1);
    const other = pendingRequests(state, SAMPLE_CREATORS)[0];
    state = declineRequest(state, other.id);
    assert.equal(pendingRequests(state, SAMPLE_CREATORS).length, before - 2);
  });

  it('resetting passes keeps likes and matches', () => {
    let state = pass(emptyState(), stranger.id);
    state = like(state, liker, {}, 1).state;
    state = resetPasses(state);
    assert.equal(state.decisions[stranger.id], undefined);
    assert.equal(state.decisions[liker.id], 'like');
    assert.ok(state.matches[liker.id]);
  });
});

describe('rooms', () => {
  it("it's your turn on a new match and after they write; their turn after you write", () => {
    let state = like(emptyState(), liker, {}, 1).state;
    assert.equal(matchRows(state)[0].yourTurn, true);
    state = sendMessage(state, liker.id, 'Hi!', 2);
    assert.equal(matchRows(state)[0].yourTurn, false);
  });

  it('ignores empty messages', () => {
    const state = like(emptyState(), liker, {}, 1).state;
    assert.equal(sendMessage(state, liker.id, '   ', 2), state);
  });

  it('hides text with hidden words, case-insensitively', () => {
    assert.equal(containsHiddenWord('Pay a JOINING fee first', ['joining fee']), true);
    assert.equal(containsHiddenWord('Shoot on Sunday?', ['joining fee']), false);
    assert.equal(containsHiddenWord('anything', ['  ']), false);
  });
});

describe('undo', () => {
  it('undoing a pass puts the creator back in the deck', () => {
    const passed = pass(emptyState(), stranger.id);
    assert.equal(undoPass(passed, stranger.id).decisions[stranger.id], undefined);
  });

  it('a like cannot be undone', () => {
    const liked = like(emptyState(), stranger, {}, 1).state;
    assert.equal(undoPass(liked, stranger.id).decisions[stranger.id], 'like');
  });
});

describe('syncing with the server', () => {
  it('queues every swipe in order, with the note', () => {
    let state = pass(emptyState(), stranger.id);
    state = undoPass(state, stranger.id);
    state = like(state, stranger, { section: 'reel', note: 'Hi' }, 1).state;
    state = resetPasses(state);
    assert.deepEqual(state.outbox, [
      { action: 'pass', targetId: stranger.id },
      { action: 'undo', targetId: stranger.id },
      { action: 'like', targetId: stranger.id, section: 'reel', note: 'Hi' },
      { action: 'reset' },
    ]);
  });

  it('adds a match made on the server once, and keeps chats you already have', () => {
    const matches = [{ creator: stranger, matchedAt: '2026-12-20T10:00:00Z' }];
    let state = mergeMatches(like(emptyState(), stranger, {}, 1).state, matches);
    assert.equal(state.matches[stranger.id].createdAt, Date.parse('2026-12-20T10:00:00Z'));
    state = sendMessage(state, stranger.id, 'Hello', 2);
    assert.deepEqual(mergeMatches(state, matches), state);
  });
});
