import { beforeEach, describe, expect, test, vi } from 'vitest';
import { init, loadItems } from './main.js';
import quotes from './data/quotes.json';

function mockFetchOk(data) {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => data,
  });
}

function mockFetchError(status) {
  return vi.fn().mockResolvedValue({
    ok: false,
    status,
    json: async () => ({}),
  });
}

describe('loadItems', () => {
  test('resolves with the parsed JSON when the request succeeds', async () => {
    const data = [{ name: 'Example', id: '1' }];
    const fetchImpl = mockFetchOk(data);

    await expect(loadItems({ fetchImpl, local: false })).resolves.toEqual(data);
  });

  test('includes a cache-busting query param in the request URL', async () => {
    const fetchImpl = mockFetchOk([]);

    await loadItems({ fetchImpl, local: false });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url] = fetchImpl.mock.calls[0];
    expect(url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/.+\?t=\d+$/);
  });

  test('throws when the response is not ok', async () => {
    const fetchImpl = mockFetchError(404);

    await expect(loadItems({ fetchImpl, local: false })).rejects.toThrow('Failed to load items (404)');
  });

  test('fetches the local data file (no cache-busting) when local is true', async () => {
    const fetchImpl = mockFetchOk([]);

    await loadItems({ fetchImpl, local: true });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url] = fetchImpl.mock.calls[0];
    expect(url).toBe('/data/items.json');
  });

  test('defaults to the local data file in dev mode', async () => {
    const fetchImpl = mockFetchOk([]);

    await loadItems({ fetchImpl });

    const [url] = fetchImpl.mock.calls[0];
    expect(url).toBe('/data/items.json');
  });
});

describe('init', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <a id="source-link" href="#"></a>
      <p id="status"></p>
      <ul id="item-list"></ul>
    `;
  });

  test('renders items returned by fetch', async () => {
    global.fetch = mockFetchOk([
      { name: 'Example One', id: '1' },
      { name: 'Example Two', id: '2' },
    ]);

    await init();

    const items = document.querySelectorAll('#item-list .item-list__item');
    expect(items).toHaveLength(2);
    expect(document.getElementById('item-list').textContent).toContain('Example One');
    expect(document.getElementById('item-list').textContent).toContain('Example Two');
    expect(document.getElementById('status').textContent).toBe('');
  });

  test('intercalates a quote after every two items, drawn from the quotes data', async () => {
    global.fetch = mockFetchOk([
      { name: 'One', id: '1' },
      { name: 'Two', id: '2' },
      { name: 'Three', id: '3' },
      { name: 'Four', id: '4' },
      { name: 'Five', id: '5' },
      { name: 'Six', id: '6' },
      { name: 'Seven', id: '7' },
    ]);

    await init();

    const children = [...document.getElementById('item-list').children];
    const quoteIndexes = children.reduce((acc, el, i) => {
      if (el.classList.contains('item-list__quote')) acc.push(i);
      return acc;
    }, []);

    expect(quoteIndexes).toEqual([2, 5, 8]);
    expect(children.filter((el) => el.classList.contains('item-list__item'))).toHaveLength(7);

    const quoteEls = document.querySelectorAll('.item-list__quote .quote');
    expect(quoteEls).toHaveLength(3);
    quoteEls.forEach((quoteEl) => {
      const text = quoteEl.querySelector('p').textContent;
      const author = quoteEl.querySelector('.quote__author').textContent;
      expect(quotes.some((q) => text.includes(q.text) && author.includes(q.author))).toBe(true);
    });
  });

  test('renders an empty state when there are no items', async () => {
    global.fetch = mockFetchOk([]);

    await init();

    expect(document.querySelector('.item-list__empty')).not.toBeNull();
  });

  test('shows an error message when the fetch fails', async () => {
    global.fetch = mockFetchError(500);

    await init();

    const status = document.getElementById('status');
    expect(status.textContent).toContain('Could not load items');
    expect(status.classList.contains('status--error')).toBe(true);
  });

  test('points the source link at the GitHub edit URL', async () => {
    global.fetch = mockFetchOk([]);

    await init();

    const link = document.getElementById('source-link');
    expect(link.getAttribute('href')).toBe(
      'https://github.com/meu9067/abandonados/edit/main/data/items.json'
    );
  });

  test('clicking an item\'s "I\'m interested" button opens the contact form pre-filled', async () => {
    global.fetch = mockFetchOk([
      {
        address: 'Casa Abandonada',
        id: '1',
        image: 'images/page1.webp',
        available: true,
        description: 'A derelict townhouse.',
      },
    ]);

    await init();

    document.querySelector('.item-list__contact').click();

    const overlay = document.querySelector('.modal-overlay');
    expect(overlay.hidden).toBe(false);
    expect(overlay.querySelector('[data-role="name"]').textContent).toContain('Casa Abandonada');
    expect(overlay.querySelector('[data-role="description"]').textContent).toBe(
      'A derelict townhouse.'
    );
    expect(overlay.querySelector('[name="item_id"]').value).toBe('1');
  });

  test('does not open the contact form for a disabled (unavailable) item', async () => {
    global.fetch = mockFetchOk([
      {
        address: 'Casa Indisponivel',
        id: '2',
        available: false,
        description: 'Not available.',
      },
    ]);

    await init();

    document.querySelector('.item-list__contact').click();

    const overlay = document.querySelector('.modal-overlay');
    expect(overlay.hidden).toBe(true);
  });
});
