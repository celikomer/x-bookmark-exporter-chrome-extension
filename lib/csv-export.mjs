const HEADERS = [
  'id',
  'url',
  'authorHandle',
  'authorName',
  'senderHandle',
  'senderName',
  'postedAt',
  'text',
  'mediaUrls',
  'bookmarkCapturedAt'
];

export function escapeCsvCell(value) {
  const raw = String(value ?? '');
  const safe = /^\s*[=+@-]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(tweets) {
  const rows = tweets.map((tweet) => {
    return [
      tweet.id,
      tweet.url,
      tweet.authorHandle,
      tweet.authorName,
      tweet.senderHandle || tweet.authorHandle,
      tweet.senderName || tweet.authorName,
      tweet.postedAt,
      tweet.text,
      (tweet.mediaUrls || []).join(' | '),
      tweet.bookmarkCapturedAt
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [HEADERS.join(','), ...rows].join('\n');
}
