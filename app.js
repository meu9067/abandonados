const express = require('express');
const path = require('path');
const { engine } = require('express-handlebars');

const indexRouter = require('./routes/index');
const adminRouter = require('./routes/admin');
const adminAuth = require('./middleware/adminAuth');

const app = express();

// View engine
app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'main',
  layoutsDir: path.join(__dirname, 'views', 'layouts'),
  partialsDir: path.join(__dirname, 'views', 'partials'),
  helpers: {
    eq: (a, b) => a === b,
  },
}));
app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

// Body parsing (for form posts)
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Static assets (compiled css, client js, images)
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/', indexRouter);
app.use('/admin', adminAuth, adminRouter);

// 404
app.use((req, res) => {
  res.status(404).render('404', { title: 'Not Found' });
});

module.exports = app;
