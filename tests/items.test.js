const fs = require('fs');
const os = require('os');
const path = require('path');

describe('lib/items', () => {
  let tmpFile;
  let items;

  beforeEach(() => {
    tmpFile = path.join(os.tmpdir(), `items-test-${Date.now()}-${Math.random()}.json`);
    fs.writeFileSync(tmpFile, JSON.stringify([
      { name: 'Example One', id: '1' },
      { name: 'Example Two', id: '2' },
    ]));

    process.env.DATA_FILE = tmpFile;
    jest.resetModules();
    items = require('../lib/items');
  });

  afterEach(() => {
    fs.rmSync(tmpFile, { force: true });
    delete process.env.DATA_FILE;
  });

  test('readItems returns the parsed contents of the data file', () => {
    expect(items.readItems()).toEqual([
      { name: 'Example One', id: '1' },
      { name: 'Example Two', id: '2' },
    ]);
  });

  test('readItems returns an empty array when the file has invalid JSON', () => {
    fs.writeFileSync(tmpFile, 'not valid json');
    expect(items.readItems()).toEqual([]);
  });

  test('addItem appends an item and persists it to disk', () => {
    const result = items.addItem({ name: 'New Item', id: '3' });

    expect(result).toEqual([
      { name: 'Example One', id: '1' },
      { name: 'Example Two', id: '2' },
      { name: 'New Item', id: '3' },
    ]);
    expect(items.readItems()).toEqual(result);
  });

  test('updateItem updates the matching item and returns it', () => {
    const updated = items.updateItem('2', { name: 'Renamed' });

    expect(updated).toEqual({ name: 'Renamed', id: '2' });
    expect(items.readItems()).toEqual([
      { name: 'Example One', id: '1' },
      { name: 'Renamed', id: '2' },
    ]);
  });

  test('updateItem returns null when the id does not exist', () => {
    const updated = items.updateItem('does-not-exist', { name: 'Renamed' });

    expect(updated).toBeNull();
    expect(items.readItems()).toEqual([
      { name: 'Example One', id: '1' },
      { name: 'Example Two', id: '2' },
    ]);
  });

  test('deleteItem removes the matching item and returns the remaining list', () => {
    const result = items.deleteItem('1');

    expect(result).toEqual([{ name: 'Example Two', id: '2' }]);
    expect(items.readItems()).toEqual(result);
  });

  test('deleteItem is a no-op when the id does not exist', () => {
    const result = items.deleteItem('does-not-exist');

    expect(result).toEqual([
      { name: 'Example One', id: '1' },
      { name: 'Example Two', id: '2' },
    ]);
  });
});
