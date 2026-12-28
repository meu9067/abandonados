import { beforeEach, describe, expect, test, vi } from 'vitest';
import { init, loadItems } from './main.js';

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

    await expect(loadItems({ fetchImpl })).resolves.toEqual(data);
  });

  test('includes a cache-busting query param in the request URL', async () => {
    const fetchImpl = mockFetchOk([]);

    await loadItems({ fetchImpl });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url] = fetchImpl.mock.calls[0];
    expect(url).toMatch(/^https:\/\/raw\.githubusercontent\.com\/.+\?t=\d+$/);
  });

  test('throws when the response is not ok', async () => {
    const fetchImpl = mockFetchError(404);

    await expect(loadItems({ fetchImpl })).rejects.toThrow('Failed to load items (404)');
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
});
