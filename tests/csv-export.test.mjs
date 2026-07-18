import test from 'node:test';
import assert from 'node:assert/strict';

import { escapeCsvCell, toCsv } from '../lib/csv-export.mjs';

test('escapes quotes and spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('A "quoted" tweet'), '"A ""quoted"" tweet"');
  assert.equal(escapeCsvCell('=HYPERLINK("https://example.com")'), '"\'=HYPERLINK(""https://example.com"")"');
  assert.equal(escapeCsvCell('  +SUM(1,2)'), '"\'  +SUM(1,2)"');
  assert.equal(escapeCsvCell('ordinary text'), '"ordinary text"');
});

test('serializes bookmark records with safe tweet text', () => {
  const csv = toCsv([
    {
      id: '123',
      url: 'https://x.com/alice/status/123',
      authorHandle: 'alice',
      authorName: 'Alice',
      senderHandle: 'alice',
      senderName: 'Alice',
      postedAt: '2026-06-30T05:00:00.000Z',
      text: '@SUM(1,2)',
      mediaUrls: ['https://pbs.twimg.com/media/example.jpg'],
      bookmarkCapturedAt: '2026-06-30T05:01:00.000Z'
    }
  ]);

  assert.match(csv, /"'@SUM\(1,2\)"/);
  assert.match(csv, /"https:\/\/pbs\.twimg\.com\/media\/example\.jpg"/);
  assert.equal(csv.split('\n').length, 2);
});
