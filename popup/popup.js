import { toCsv } from '../lib/csv-export.mjs';
import { normalizeXquikPayload } from '../lib/xquik-import.mjs';

const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFileEl = document.getElementById('importFile');
const statusEl = document.getElementById('status');

const maxTweetsEl = document.getElementById('maxTweets');
const scrollDelayMsEl = document.getElementById('scrollDelayMs');
const maxIdleScrollsEl = document.getElementById('maxIdleScrolls');
const formatEl = document.getElementById('format');

exportBtn.addEventListener('click', () => {
  void runExport();
});

importBtn.addEventListener('click', () => {
  void runXquikImport();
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

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function downloadTweets(tweets, meta, baseName) {
  if (formatEl.value === 'csv') {
    downloadTextFile(`${baseName}.csv`, toCsv(tweets), 'text/csv;charset=utf-8');
    return;
  }

  downloadTextFile(
    `${baseName}.json`,
    JSON.stringify({ meta, tweets }, null, 2),
    'application/json;charset=utf-8'
  );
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
    const stamp = new Date().toISOString().replace(/[.:]/g, '-');
    const baseName = `x-bookmarks-${stamp}`;
    downloadTweets(tweets, meta, baseName);

    setStatus(`Exported ${tweets.length} bookmarked tweets.`, 'success');
  } catch (error) {
    setStatus(error.message || String(error), 'error');
  } finally {
    exportBtn.disabled = false;
  }
}

async function runXquikImport() {
  importBtn.disabled = true;
  setStatus('Import running...');

  try {
    const file = importFileEl.files?.[0];
    if (!file) {
      throw new Error('Choose an Xquik JSON file first.');
    }

    const capturedAt = new Date().toISOString();
    const payload = JSON.parse(await file.text());
    const tweets = normalizeXquikPayload(payload, capturedAt);
    if (tweets.length === 0) {
      throw new Error('No tweet records found in the selected Xquik JSON file.');
    }

    const stamp = capturedAt.replace(/[.:]/g, '-');
    const baseName = `xquik-tweets-${stamp}`;
    downloadTweets(
      tweets,
      {
        exportedAt: capturedAt,
        source: 'xquik',
        count: tweets.length
      },
      baseName
    );

    setStatus(`Converted ${tweets.length} Xquik tweets.`, 'success');
  } catch (error) {
    setStatus(error.message || String(error), 'error');
  } finally {
    importBtn.disabled = false;
  }
}
