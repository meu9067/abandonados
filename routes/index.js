const express = require('express');
const router = express.Router();
const { readItems } = require('../lib/items');

router.get('/', (req, res) => {
  const items = readItems();
  res.render('index', {
    title: 'Home',
    items,
  });
});

module.exports = router;
