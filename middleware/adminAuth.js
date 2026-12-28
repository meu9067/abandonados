const basicAuth = require('express-basic-auth');

const DEFAULT_USER = 'admin';
const DEFAULT_PASS = 'admin';

const user = process.env.ADMIN_USER || DEFAULT_USER;
const pass = process.env.ADMIN_PASS || DEFAULT_PASS;

if (!process.env.ADMIN_USER || !process.env.ADMIN_PASS) {
  // eslint-disable-next-line no-console
  console.warn(
    'WARNING: ADMIN_USER / ADMIN_PASS are not set. Falling back to insecure default ' +
    'credentials ("admin" / "admin") for the /admin area. Set both env vars before ' +
    'deploying anywhere reachable.'
  );
}

module.exports = basicAuth({
  users: { [user]: pass },
  challenge: true,
  realm: 'Admin area',
});
