const exportBtn = document.getElementById('exportBtn');
const statusEl = document.getElementById('status');

const maxTweetsEl = document.getElementById('maxTweets');
const scrollDelayMsEl = document.getElementById('scrollDelayMs');
const maxIdleScrollsEl = document.getElementById('maxIdleScrolls');
const formatEl = document.getElementById('format');

exportBtn.addEventListener('click', () => {
  void runExport();
});

function setStatus(message, type = '') {
  statusEl.textContent = message;
  statusEl.className = type;
}

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.floor(parsed)));
}

function escapeCsv(value) {
  const safe = String(value ?? '');
  return `"${safe.replace(/"/g, '""')}"`;
}

function toCsv(tweets) {
  const headers = [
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
      .map(escapeCsv)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function runExport() {
  exportBtn.disabled = true;
  setStatus('Export running...');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id || !tab.url) {
      throw new Error('Could not detect active tab.');
    }

    if (!/https:\/\/(x|twitter)\.com\//.test(tab.url)) {
      throw new Error('Active tab is not x.com/twitter.com.');
    }

    const options = {
      maxTweets: clampNumber(maxTweetsEl.value, 1, 5000, 30),
      scrollDelayMs: clampNumber(scrollDelayMsEl.value, 250, 5000, 1200),
      maxIdleScrolls: clampNumber(maxIdleScrollsEl.value, 1, 30, 6)
    };

    const response = await chrome.tabs.sendMessage(tab.id, {
      type: 'EXPORT_BOOKMARKS',
      options
    });

    if (!response?.success) {
      throw new Error(response?.error || 'Export failed.');
    }

    const { tweets, meta } = response;
    const format = formatEl.value;
    const stamp = new Date().toISOString().replace(/[.:]/g, '-');
    const baseName = `x-bookmarks-${stamp}`;

    if (format === 'csv') {
      downloadTextFile(`${baseName}.csv`, toCsv(tweets), 'text/csv;charset=utf-8');
    } else {
      downloadTextFile(
        `${baseName}.json`,
        JSON.stringify({ meta, tweets }, null, 2),
        'application/json;charset=utf-8'
      );
    }

    setStatus(`Exported ${tweets.length} bookmarked tweets.`, 'success');
  } catch (error) {
    setStatus(error.message || String(error), 'error');
  } finally {
    exportBtn.disabled = false;
  }
}
