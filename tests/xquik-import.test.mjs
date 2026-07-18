import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeXquikBookmark, normalizeXquikPayload } from '../lib/xquik-import.mjs';

test('normalizes Xquik tweets into extension bookmark records', () => {
  assert.deepEqual(
    normalizeXquikBookmark(
      {
        tweet_id: '12345',
        author: { username: 'alice', name: 'Alice' },
        created_at: '2026-06-30T05:00:00.000Z',
        full_text: 'Saved for later',
        media_urls: ['https://pbs.twimg.com/media/example.jpg']
      },
      '2026-06-30T05:01:00.000Z'
    ),
    {
      id: '12345',
      url: 'https://x.com/alice/status/12345',
      authorHandle: 'alice',
      authorName: 'Alice',
      senderHandle: 'alice',
      senderName: 'Alice',
      postedAt: '2026-06-30T05:00:00.000Z',
      text: 'Saved for later',
      mediaUrls: ['https://pbs.twimg.com/media/example.jpg'],
      bookmarkCapturedAt: '2026-06-30T05:01:00.000Z'
    }
  );
});

test('normalizes list payloads and drops empty records', () => {
  assert.deepEqual(
    normalizeXquikPayload(
      {
        tweets: [
          { url: 'https://x.com/bob/status/67890', username: '@bob', text: 'Imported' },
          { text: '' }
        ]
      },
      '2026-06-30T05:02:00.000Z'
    ),
    [
      {
        id: '67890',
        url: 'https://x.com/bob/status/67890',
        authorHandle: 'bob',
        authorName: '',
        senderHandle: 'bob',
        senderName: '',
        postedAt: '',
        text: 'Imported',
        mediaUrls: [],
        bookmarkCapturedAt: '2026-06-30T05:02:00.000Z'
      }
    ]
  );
});

test('normalizes the documented Xquik search response and media objects', () => {
  assert.deepEqual(
    normalizeXquikPayload(
      {
        data: {
          tweets: [
            {
              id: '24680',
              text: 'Documented response shape',
              createdAt: '2026-06-30T05:03:00.000Z',
              author: { username: 'carol', name: 'Carol' },
              media: [
                { mediaUrl: 'https://pbs.twimg.com/media/photo.jpg', type: 'photo' },
                { url: 'https://video.twimg.com/video/example.mp4', type: 'video' }
              ]
            }
          ]
        }
      },
      '2026-06-30T05:04:00.000Z'
    ),
    [
      {
        id: '24680',
        url: 'https://x.com/carol/status/24680',
        authorHandle: 'carol',
        authorName: 'Carol',
        senderHandle: 'carol',
        senderName: 'Carol',
        postedAt: '2026-06-30T05:03:00.000Z',
        text: 'Documented response shape',
        mediaUrls: [
          'https://pbs.twimg.com/media/photo.jpg',
          'https://video.twimg.com/video/example.mp4'
        ],
        bookmarkCapturedAt: '2026-06-30T05:04:00.000Z'
      }
    ]
  );
});

test('returns an empty list for malformed payloads and records', () => {
  assert.deepEqual(normalizeXquikPayload(null), []);
  assert.deepEqual(normalizeXquikPayload({ data: { error: 'invalid' } }), []);
  assert.deepEqual(normalizeXquikPayload({ tweets: [null, 'invalid'] }), []);
});

test('normalizes a single Xquik tweet lookup response', () => {
  assert.deepEqual(
    normalizeXquikPayload(
      {
        id: '13579',
        text: 'Single lookup',
        author: { username: 'dana', name: 'Dana' }
      },
      '2026-06-30T05:05:00.000Z'
    ),
    [
      {
        id: '13579',
        url: 'https://x.com/dana/status/13579',
        authorHandle: 'dana',
        authorName: 'Dana',
        senderHandle: 'dana',
        senderName: 'Dana',
        postedAt: '',
        text: 'Single lookup',
        mediaUrls: [],
        bookmarkCapturedAt: '2026-06-30T05:05:00.000Z'
      }
    ]
  );
});
