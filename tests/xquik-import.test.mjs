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
