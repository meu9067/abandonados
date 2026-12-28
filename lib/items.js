const fs = require('fs');
const path = require('path');

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'items.json');

function readItems() {
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

function writeItems(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf-8');
}

function addItem(item) {
  const items = readItems();
  items.push(item);
  writeItems(items);
  return items;
}

function updateItem(id, updates) {
  const items = readItems();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) return null;
  items[index] = { ...items[index], ...updates, id };
  writeItems(items);
  return items[index];
}

function deleteItem(id) {
  const items = readItems();
  const filtered = items.filter((item) => item.id !== id);
  writeItems(filtered);
  return filtered;
}

module.exports = {
  readItems,
  writeItems,
  addItem,
  updateItem,
  deleteItem,
};
