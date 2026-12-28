import './style.scss';

const GITHUB_OWNER = import.meta.env.VITE_GITHUB_OWNER || 'meu9067';
const GITHUB_REPO = import.meta.env.VITE_GITHUB_REPO || 'abandonados';
const GITHUB_BRANCH = import.meta.env.VITE_GITHUB_BRANCH || 'main';
const DATA_PATH = import.meta.env.VITE_DATA_PATH || 'data/items.json';

const RAW_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${DATA_PATH}`;
const EDIT_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/edit/${GITHUB_BRANCH}/${DATA_PATH}`;

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderItems(listEl, items) {
  listEl.innerHTML = '';

  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'item-list__empty';
    empty.textContent = 'No items yet.';
    listEl.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'item-list__item';
    li.innerHTML = `
      <span class="item-list__name">${escapeHtml(item.name)}</span>
      <span class="item-list__id">#${escapeHtml(item.id)}</span>
    `;
    listEl.appendChild(li);
  });
}

export async function loadItems({ fetchImpl = fetch } = {}) {
  const res = await fetchImpl(`${RAW_URL}?t=${Date.now()}`);
  if (!res.ok) {
    throw new Error(`Failed to load items (${res.status})`);
  }
  return res.json();
}

export async function init(doc = document) {
  const listEl = doc.getElementById('item-list');
  const statusEl = doc.getElementById('status');
  const sourceLink = doc.getElementById('source-link');

  if (sourceLink) {
    sourceLink.href = EDIT_URL;
  }

  statusEl.textContent = 'Loading items...';

  try {
    const items = await loadItems();
    statusEl.textContent = '';
    statusEl.classList.remove('status--error');
    renderItems(listEl, items);
  } catch (err) {
    statusEl.textContent = `Could not load items: ${err.message}`;
    statusEl.classList.add('status--error');
  }
}

if (typeof document !== 'undefined' && document.getElementById('item-list')) {
  init();
}
