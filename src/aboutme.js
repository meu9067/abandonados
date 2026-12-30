import Handlebars from 'handlebars';
import './style.scss';
import aboutmeTemplateSource from './templates/aboutme.hbs?raw';
import { initReadMore } from './read-more.js';
import { initContactForm } from './contact-form.js';

const aboutmeTemplate = Handlebars.compile(aboutmeTemplateSource);

export function init(doc = document) {
  const mount = doc.getElementById('aboutme');
  if (mount) {
    mount.outerHTML = aboutmeTemplate();
  }

  initReadMore(doc.querySelector('.introduction'));

  const contactForm = initContactForm(doc);
  const contactMeBtn = doc.getElementById('contact-me');
  contactMeBtn?.addEventListener('click', () => {
    contactForm.open();
  });
}

if (typeof document !== 'undefined' && document.getElementById('aboutme')) {
  init();
}
