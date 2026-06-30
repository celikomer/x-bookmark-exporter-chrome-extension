function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null);
}

function asString(value) {
  return value === undefined || value === null ? '' : String(value);
}

function asArray(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean).map(String);
  }

  return value ? [String(value)] : [];
}

function normalizeHandle(value) {
  return asString(value).replace(/^@/, '').trim();
}

function tweetIdFromUrl(url) {
  return asString(url).match(/\/status\/(\d+)/)?.[1] || '';
}

function tweetUrl(raw, authorHandle, tweetId) {
  const explicitUrl = asString(firstValue(raw.url, raw.tweetUrl, raw.tweet_url, raw.link)).trim();
  if (explicitUrl) {
    return explicitUrl;
  }

  if (authorHandle && tweetId) {
    return `https://x.com/${authorHandle}/status/${tweetId}`;
  }

  return '';
}

export function normalizeXquikBookmark(raw, capturedAt = new Date().toISOString()) {
  const author = raw.author || raw.user || raw.account || {};
  const authorValue = typeof raw.author === 'string' ? raw.author : undefined;
  const authorHandle = normalizeHandle(
    firstValue(raw.authorHandle, raw.author_handle, authorValue, raw.username, raw.screenName, raw.screen_name, author.username, author.handle)
  );
  const authorName = asString(firstValue(raw.authorName, raw.author_name, raw.name, author.name)).trim();
  const id = asString(firstValue(raw.id, raw.tweetId, raw.tweet_id, raw.rest_id)).trim();
  const url = tweetUrl(raw, authorHandle, id);
  const tweetId = id || tweetIdFromUrl(url);

  return {
    id: tweetId || url,
    url,
    authorHandle,
    authorName,
    senderHandle: authorHandle,
    senderName: authorName,
    postedAt: asString(firstValue(raw.postedAt, raw.posted_at, raw.createdAt, raw.created_at)).trim(),
    text: asString(firstValue(raw.text, raw.fullText, raw.full_text, raw.content)).trim(),
    mediaUrls: asArray(firstValue(raw.mediaUrls, raw.media_urls, raw.images, raw.imageUrls, raw.image_urls)),
    bookmarkCapturedAt: capturedAt
  };
}

export function normalizeXquikPayload(payload, capturedAt) {
  const tweets = firstValue(payload.tweets, payload.data, payload.results, payload.items, payload);
  if (!Array.isArray(tweets)) {
    return [];
  }

  return tweets.map((tweet) => normalizeXquikBookmark(tweet, capturedAt)).filter((tweet) => tweet.id || tweet.url);
}
