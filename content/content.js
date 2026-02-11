(() => {
  if (window.__xBookmarkExporterLoaded) {
    return;
  }
  window.__xBookmarkExporterLoaded = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'EXPORT_BOOKMARKS') {
      return;
    }

    void exportBookmarks(message.options)
      .then((result) => {
        sendResponse({
          success: true,
          ...result
        });
      })
      .catch((error) => {
        sendResponse({
          success: false,
          error: error?.message || String(error)
        });
      });

    return true;
  });

  async function exportBookmarks(options = {}) {
    ensureBookmarksPage();

    const maxTweets = clampNumber(options.maxTweets, 1, 5000, 30);
    const scrollDelayMs = clampNumber(options.scrollDelayMs, 250, 5000, 1200);
    const maxIdleScrolls = clampNumber(options.maxIdleScrolls, 1, 30, 6);

    await waitForFirstTweets(scrollDelayMs);

    const scrollTarget = findScrollTarget();
    const byId = new Map();
    let idleScrolls = 0;

    while (byId.size < maxTweets && idleScrolls < maxIdleScrolls) {
      const before = byId.size;
      collectVisibleTweets(byId, maxTweets);
      const after = byId.size;

      idleScrolls = after > before ? 0 : idleScrolls + 1;

      if (byId.size >= maxTweets) {
        break;
      }

      scrollFeed(scrollTarget);
      await sleep(scrollDelayMs);
    }

    collectVisibleTweets(byId, maxTweets);

    const tweets = Array.from(byId.values());
    if (tweets.length === 0) {
      throw new Error('No bookmarked tweets found on the page. Scroll a bit and try again.');
    }

    return {
      meta: {
        exportedAt: new Date().toISOString(),
        pageUrl: location.href,
        count: tweets.length,
        options: {
          maxTweets,
          scrollDelayMs,
          maxIdleScrolls
        }
      },
      tweets
    };
  }

  function ensureBookmarksPage() {
    const isBookmarksPage = /\/i\/bookmarks\/?/.test(location.pathname);
    if (!isBookmarksPage) {
      throw new Error('Open x.com/i/bookmarks, then click export again.');
    }
  }

  function collectVisibleTweets(byId, maxTweets) {
    const articles = getCandidateTweetArticles();

    for (const article of articles) {
      const tweet = parseTweet(article);
      if (!tweet || byId.has(tweet.id)) {
        continue;
      }

      byId.set(tweet.id, tweet);

      if (byId.size >= maxTweets) {
        break;
      }
    }
  }

  function getCandidateTweetArticles() {
    const all = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
    if (all.length === 0) {
      return [];
    }

    // On bookmarks page, cards include a remove-bookmark action. Prefer those.
    const bookmarked = all.filter((article) => article.querySelector('[data-testid="removeBookmark"]'));
    return bookmarked.length > 0 ? bookmarked : all;
  }

  function parseTweet(article) {
    const timeEl = article.querySelector('time');
    const permalink = timeEl?.closest('a[href*="/status/"]') || article.querySelector('a[href*="/status/"]');
    if (!permalink) {
      return null;
    }

    const url = normalizeTweetUrl(permalink.getAttribute('href'));
    if (!url) {
      return null;
    }

    const id = extractTweetId(url) || url;
    const text = extractTweetText(article);
    const postedAt = timeEl?.getAttribute('datetime') || '';
    const author = extractAuthor(article, url);

    const mediaUrls = Array.from(article.querySelectorAll('img'))
      .map((img) => img.getAttribute('src') || '')
      .filter((src) => src.includes('twimg.com/media') || src.includes('video.twimg.com'));

    return {
      id,
      url,
      authorHandle: author.handle,
      authorName: author.name,
      senderHandle: author.handle,
      senderName: author.name,
      postedAt,
      text,
      mediaUrls: Array.from(new Set(mediaUrls)),
      bookmarkCapturedAt: new Date().toISOString()
    };
  }

  function extractTweetText(article) {
    const textBlock = article.querySelector('[data-testid="tweetText"]');
    const directText = normalizeSpaces(textBlock?.innerText || textBlock?.textContent || '');
    if (directText) {
      return directText;
    }

    const langBlocks = Array.from(article.querySelectorAll('div[lang], span[lang], p[lang]'));
    const fallback = langBlocks
      .map((el) => normalizeSpaces(el.innerText || el.textContent || ''))
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)[0];

    return fallback || '';
  }

  function extractAuthor(article, tweetUrl) {
    const nameBlock = article.querySelector('div[data-testid="User-Name"]');
    const labels = Array.from(nameBlock?.querySelectorAll('span') || [])
      .map((span) => normalizeSpaces(span.textContent || ''))
      .filter(Boolean);

    const handleFromUrl = extractHandleFromStatusUrl(tweetUrl);
    const handleFromLabel = (labels.find((value) => /^@[A-Za-z0-9_]{1,15}$/.test(value)) || '').replace(
      /^@/,
      ''
    );
    const handleFromProfileLink = extractHandleFromProfileLink(nameBlock);

    const handle = handleFromUrl || handleFromLabel || handleFromProfileLink || '';

    const name = (
      labels.find((value) => isLikelyAuthorName(value, handle)) ||
      extractNameFromProfileLink(nameBlock, handle)
    ).trim();

    return { handle, name };
  }

  function extractHandleFromProfileLink(nameBlock) {
    const links = Array.from(nameBlock?.querySelectorAll('a[href]') || []);
    for (const link of links) {
      const href = link.getAttribute('href') || '';
      const path = stripUrlSuffix(href);
      const match = path.match(/^\/([A-Za-z0-9_]{1,15})$/);
      if (match && match[1] !== 'i') {
        return match[1];
      }
    }
    return '';
  }

  function extractNameFromProfileLink(nameBlock, handle) {
    if (!nameBlock) {
      return '';
    }

    const expectedPath = handle ? `/${handle}` : '';
    const links = Array.from(nameBlock.querySelectorAll('a[href]'));
    const profileLink =
      links.find((link) => stripUrlSuffix(link.getAttribute('href') || '') === expectedPath) || links[0];

    if (!profileLink) {
      return '';
    }

    const spans = Array.from(profileLink.querySelectorAll('span'))
      .map((span) => normalizeSpaces(span.textContent || ''))
      .filter(Boolean);

    return spans.find((value) => isLikelyAuthorName(value, handle)) || '';
  }

  function isLikelyAuthorName(value, handle) {
    if (!value) {
      return false;
    }

    const lowered = value.toLowerCase();
    if (
      value === '·' ||
      lowered === 'follow' ||
      lowered === 'following' ||
      lowered === 'promoted' ||
      lowered === 'ad' ||
      lowered.startsWith('replying to')
    ) {
      return false;
    }

    if (value.startsWith('@')) {
      return false;
    }

    if (handle && value.toLowerCase() === `@${handle.toLowerCase()}`) {
      return false;
    }

    return true;
  }

  function normalizeTweetUrl(href) {
    if (!href) {
      return null;
    }

    let url;
    try {
      url = new URL(href, location.origin);
    } catch {
      return null;
    }

    url.hash = '';
    url.search = '';
    return url.toString();
  }

  function extractTweetId(url) {
    const match = url.match(/\/status\/(\d+)/);
    return match?.[1] || null;
  }

  function extractHandleFromStatusUrl(url) {
    const match = url.match(/https:\/\/(?:x|twitter)\.com\/([^/]+)\/status\/\d+/);
    const handle = match?.[1] || '';

    if (!handle || handle === 'i') {
      return '';
    }

    return handle;
  }

  function clampNumber(value, min, max, fallback) {
    const parsed = Number(value);
    if (Number.isNaN(parsed)) {
      return fallback;
    }
    return Math.max(min, Math.min(max, Math.floor(parsed)));
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function stripUrlSuffix(urlOrPath) {
    const clean = (urlOrPath || '').trim();
    if (!clean) {
      return '';
    }
    return clean.split('?')[0].split('#')[0];
  }

  function normalizeSpaces(value) {
    return (value || '').replace(/\s+/g, ' ').trim();
  }

  async function waitForFirstTweets(scrollDelayMs) {
    const maxAttempts = 5;
    for (let i = 0; i < maxAttempts; i += 1) {
      if (getCandidateTweetArticles().length > 0) {
        return;
      }
      await sleep(Math.min(scrollDelayMs, 1000));
    }
  }

  function findScrollTarget() {
    const firstTweet = getCandidateTweetArticles()[0];
    let node = firstTweet?.parentElement || null;

    while (node && node !== document.body) {
      const style = window.getComputedStyle(node);
      const canScrollY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        node.scrollHeight > node.clientHeight + 20;
      if (canScrollY) {
        return node;
      }
      node = node.parentElement;
    }

    return document.scrollingElement || document.documentElement;
  }

  function scrollFeed(target) {
    if (!target) {
      return;
    }

    const isDocumentScroller =
      target === document.scrollingElement ||
      target === document.documentElement ||
      target === document.body;

    if (isDocumentScroller) {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'smooth'
      });
      return;
    }

    target.scrollTo({
      top: target.scrollTop + target.clientHeight * 0.9,
      behavior: 'smooth'
    });
  }
})();
