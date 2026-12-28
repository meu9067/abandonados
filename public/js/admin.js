(function () {
  const listEl = document.getElementById('item-list');
  const addForm = document.getElementById('add-form');
  const addNameInput = document.getElementById('add-name');
  const errorEl = document.getElementById('admin-error');

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function clearError() {
    errorEl.hidden = true;
    errorEl.textContent = '';
  }

  async function fetchJSON(url, options) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  }

  function renderItems(items) {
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
      li.dataset.id = item.id;

      li.innerHTML = `
        <form class="admin-form admin-form--inline edit-form" data-id="${item.id}">
          <input type="text" name="name" value="${escapeHtml(item.name)}" required />
          <span class="item-list__id">#${item.id}</span>
          <button type="submit">Save</button>
        </form>
        <button type="button" class="btn-danger delete-btn" data-id="${item.id}">Delete</button>
      `;

      listEl.appendChild(li);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  async function loadItems() {
    try {
      const items = await fetchJSON('/admin/api/items');
      clearError();
      renderItems(items);
    } catch (err) {
      showError(err.message);
    }
  }

  addForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = addNameInput.value.trim();
    if (!name) return;

    try {
      const items = await fetchJSON('/admin/api/items', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      clearError();
      addNameInput.value = '';
      renderItems(items);
    } catch (err) {
      showError(err.message);
    }
  });

  listEl.addEventListener('submit', async (e) => {
    const form = e.target.closest('.edit-form');
    if (!form) return;
    e.preventDefault();

    const id = form.dataset.id;
    const name = form.querySelector('input[name="name"]').value.trim();
    if (!name) return;

    try {
      const items = await fetchJSON(`/admin/api/items/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
      clearError();
      renderItems(items);
    } catch (err) {
      showError(err.message);
    }
  });

  listEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('.delete-btn');
    if (!btn) return;

    const id = btn.dataset.id;

    try {
      const items = await fetchJSON(`/admin/api/items/${id}`, {
        method: 'DELETE',
      });
      clearError();
      renderItems(items);
    } catch (err) {
      showError(err.message);
    }
  });

  loadItems();
})();
