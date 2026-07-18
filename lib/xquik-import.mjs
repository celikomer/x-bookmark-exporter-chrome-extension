function firstValue(...values) {
  return values.find((value) => value !== undefined && value !== null);
}

function asString(value) {
  return value === undefined || value === null ? '' : String(value);
}

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mediaUrl(value) {
  if (typeof value === 'string') {
    return value.trim();
  }

  if (!isRecord(value)) {
    return '';
  }

  return asString(firstValue(value.mediaUrl, value.media_url, value.url, value.src)).trim();
}

function mediaUrls(value) {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(values.map(mediaUrl).filter(Boolean))];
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
  const tweet = isRecord(raw) ? raw : {};
  const authorCandidate = firstValue(tweet.author, tweet.user, tweet.account);
  const author = isRecord(authorCandidate) ? authorCandidate : {};
  const authorValue = typeof tweet.author === 'string' ? tweet.author : undefined;
  const authorHandle = normalizeHandle(
    firstValue(
      tweet.authorHandle,
      tweet.author_handle,
      authorValue,
      tweet.username,
      tweet.screenName,
      tweet.screen_name,
      author.username,
      author.handle
    )
  );
  const authorName = asString(firstValue(tweet.authorName, tweet.author_name, tweet.name, author.name)).trim();
  const id = asString(firstValue(tweet.id, tweet.tweetId, tweet.tweet_id, tweet.rest_id)).trim();
  const url = tweetUrl(tweet, authorHandle, id);
  const tweetId = id || tweetIdFromUrl(url);

  return {
    id: tweetId || url,
    url,
    authorHandle,
    authorName,
    senderHandle: authorHandle,
    senderName: authorName,
    postedAt: asString(
      firstValue(tweet.postedAt, tweet.posted_at, tweet.createdAt, tweet.created_at)
    ).trim(),
    text: asString(firstValue(tweet.text, tweet.fullText, tweet.full_text, tweet.content)).trim(),
    mediaUrls: mediaUrls(
      firstValue(tweet.mediaUrls, tweet.media_urls, tweet.media, tweet.images, tweet.imageUrls, tweet.image_urls)
    ),
    bookmarkCapturedAt: capturedAt
  };
}

export function normalizeXquikPayload(payload, capturedAt) {
  const source = isRecord(payload)
    ? firstValue(payload.tweets, payload.data, payload.results, payload.items, payload)
    : payload;
  const nested = isRecord(source)
    ? firstValue(source.tweets, source.data, source.results, source.items, source)
    : source;
  const tweets = Array.isArray(nested) ? nested : isRecord(nested) ? [nested] : [];

  return tweets
    .map((tweet) => normalizeXquikBookmark(tweet, capturedAt))
    .filter((tweet) => tweet.id || tweet.url);
}
