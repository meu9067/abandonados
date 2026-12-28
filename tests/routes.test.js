const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');

const TEST_USER = 'test-admin';
const TEST_PASS = 'test-pass';

describe('routes', () => {
  let tmpFile;
  let app;

  beforeEach(() => {
    tmpFile = path.join(os.tmpdir(), `items-route-test-${Date.now()}-${Math.random()}.json`);
    fs.writeFileSync(tmpFile, JSON.stringify([
      { name: 'Example One', id: '1' },
      { name: 'Example Two', id: '2' },
    ]));

    process.env.DATA_FILE = tmpFile;
    process.env.ADMIN_USER = TEST_USER;
    process.env.ADMIN_PASS = TEST_PASS;
    jest.resetModules();
    app = require('../app');
  });

  afterEach(() => {
    fs.rmSync(tmpFile, { force: true });
    delete process.env.DATA_FILE;
    delete process.env.ADMIN_USER;
    delete process.env.ADMIN_PASS;
  });

  function asAdmin(req) {
    return req.auth(TEST_USER, TEST_PASS);
  }

  describe('GET /', () => {
    test('renders the home page with items from the data file', async () => {
      const res = await request(app).get('/');

      expect(res.status).toBe(200);
      expect(res.text).toContain('Example One');
      expect(res.text).toContain('Example Two');
    });

    test('does not require authentication', async () => {
      const res = await request(app).get('/');
      expect(res.status).not.toBe(401);
    });
  });

  describe('admin authentication', () => {
    test('rejects GET /admin without credentials', async () => {
      const res = await request(app).get('/admin');
      expect(res.status).toBe(401);
    });

    test('rejects GET /admin/api/items without credentials', async () => {
      const res = await request(app).get('/admin/api/items');
      expect(res.status).toBe(401);
    });

    test('rejects requests with wrong credentials', async () => {
      const res = await request(app)
        .get('/admin/api/items')
        .auth('wrong-user', 'wrong-pass');

      expect(res.status).toBe(401);
    });

    test('allows requests with correct credentials', async () => {
      const res = await asAdmin(request(app).get('/admin/api/items'));
      expect(res.status).toBe(200);
    });
  });

  describe('GET /admin', () => {
    test('renders the admin page shell', async () => {
      const res = await asAdmin(request(app).get('/admin'));

      expect(res.status).toBe(200);
      expect(res.text).toContain('Admin');
      expect(res.text).toContain('/js/admin.js');
    });
  });

  describe('GET /admin/api/items', () => {
    test('returns the items as JSON', async () => {
      const res = await asAdmin(request(app).get('/admin/api/items'));

      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        { name: 'Example One', id: '1' },
        { name: 'Example Two', id: '2' },
      ]);
    });
  });

  describe('POST /admin/api/items', () => {
    test('adds a new item and returns the full list', async () => {
      const res = await asAdmin(
        request(app).post('/admin/api/items').send({ name: 'New Item' })
      );

      expect(res.status).toBe(201);
      expect(res.body).toHaveLength(3);
      expect(res.body[2]).toMatchObject({ name: 'New Item' });
      expect(res.body[2].id).toBeTruthy();
    });

    test('rejects a blank name with 400', async () => {
      const res = await asAdmin(
        request(app).post('/admin/api/items').send({ name: '   ' })
      );

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Name is required' });
    });

    test('rejects a missing name with 400', async () => {
      const res = await asAdmin(request(app).post('/admin/api/items').send({}));

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /admin/api/items/:id', () => {
    test('updates an existing item and returns the full list', async () => {
      const res = await asAdmin(
        request(app).put('/admin/api/items/1').send({ name: 'Renamed Item' })
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        { name: 'Renamed Item', id: '1' },
        { name: 'Example Two', id: '2' },
      ]);
    });

    test('returns 404 for an unknown id', async () => {
      const res = await asAdmin(
        request(app).put('/admin/api/items/does-not-exist').send({ name: 'Renamed Item' })
      );

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Item not found' });
    });

    test('rejects a blank name with 400', async () => {
      const res = await asAdmin(
        request(app).put('/admin/api/items/1').send({ name: '' })
      );

      expect(res.status).toBe(400);
    });
  });

  describe('DELETE /admin/api/items/:id', () => {
    test('removes the item and returns the remaining list', async () => {
      const res = await asAdmin(request(app).delete('/admin/api/items/1'));

      expect(res.status).toBe(200);
      expect(res.body).toEqual([{ name: 'Example Two', id: '2' }]);
    });

    test('is a no-op for an unknown id', async () => {
      const res = await asAdmin(request(app).delete('/admin/api/items/does-not-exist'));

      expect(res.status).toBe(200);
      expect(res.body).toEqual([
        { name: 'Example One', id: '1' },
        { name: 'Example Two', id: '2' },
      ]);
    });
  });

  describe('404 handler', () => {
    test('renders a 404 page for unknown routes', async () => {
      const res = await request(app).get('/this-route-does-not-exist');

      expect(res.status).toBe(404);
      expect(res.text).toContain('Not Found');
    });
  });
});
