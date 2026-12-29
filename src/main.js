import Handlebars from 'handlebars';
import './style.scss';
import itemTemplateSource from './templates/item.hbs?raw';
import emptyTemplateSource from './templates/empty.hbs?raw';
import { initReadMore } from './read-more.js';
import { initContactForm } from './contact-form.js';
import { initScrollReveal } from './scroll-reveal.js';

const GITHUB_OWNER = import.meta.env.VITE_GITHUB_OWNER || 'meu9067';
const GITHUB_REPO = import.meta.env.VITE_GITHUB_REPO || 'abandonados';
const GITHUB_BRANCH = import.meta.env.VITE_GITHUB_BRANCH || 'main';
const DATA_PATH = import.meta.env.VITE_DATA_PATH || 'data/items.json';

const RAW_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${DATA_PATH}`;
const EDIT_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/edit/${GITHUB_BRANCH}/${DATA_PATH}`;
const LOCAL_URL = `/${DATA_PATH}`;

const itemTemplate = Handlebars.compile(itemTemplateSource);
const emptyTemplate = Handlebars.compile(emptyTemplateSource);

function renderItems(listEl, items) {
  listEl.innerHTML = '';

  if (!items.length) {
    const empty = document.createElement('li');
    empty.className = 'item-list__empty';
    empty.innerHTML = emptyTemplate();
    listEl.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'item-list__item';
    li.innerHTML = itemTemplate({
      ...item,
      available: item.available !== false,
    });
    listEl.appendChild(li);
  });

  initScrollReveal(listEl.querySelectorAll('.item-list__item'), { doc: listEl.ownerDocument });
}

export async function loadItems({ fetchImpl = fetch, local = import.meta.env.DEV } = {}) {
  const url = local ? LOCAL_URL : `${RAW_URL}?t=${Date.now()}`;
  const res = await fetchImpl(url);
  if (!res.ok) {
    throw new Error(`Failed to load items (${res.status})`);
  }
  return res.json();
}

export async function init(doc = document) {
  const listEl = doc.getElementById('item-list');
  const statusEl = doc.getElementById('status');
  const sourceLink = doc.getElementById('source-link');

  initReadMore(doc.querySelector('.introduction'));

  const contactForm = initContactForm(doc);

  const contactMeBtn = doc.getElementById('contact-me');
  contactMeBtn?.addEventListener('click', () => {
    contactForm.open();
  });

  listEl.addEventListener('click', (event) => {
    const trigger = event.target.closest('.item-list__contact');
    if (!trigger || trigger.disabled) {
      return;
    }
    contactForm.open({
      id: trigger.dataset.id,
      name: trigger.dataset.name,
      description: trigger.dataset.description,
      image: trigger.dataset.image,
    });
  });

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
