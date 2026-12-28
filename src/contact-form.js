import Handlebars from 'handlebars';
import contactFormTemplateSource from './templates/contact-form.hbs?raw';

const contactFormTemplate = Handlebars.compile(contactFormTemplateSource);

const DEFAULT_ENDPOINT = 'https://formsubmit.co/ajax/miguelesquirol@gmail.com';

/**
 * Builds the "report this item" modal, appends it to the document once, and
 * wires up its open/close/submit behaviour.
 *
 * The form is pre-filled with the item's id, name, description, and image
 * (shown as a preview and carried as hidden fields), plus name/email/phone
 * inputs for the visitor to fill in. On submit, it's posted as JSON to a
 * FormSubmit.co AJAX endpoint, which forwards it by email with no backend
 * of our own.
 *
 * @param {Document} [doc]
 * @param {{ fetchImpl?: typeof fetch, endpoint?: string }} [options]
 * @returns {{ open: (item: object) => void, close: () => void, overlay: HTMLElement }}
 */
export function initContactForm(doc = document, { fetchImpl = fetch, endpoint } = {}) {
  const formEndpoint = endpoint || import.meta.env.VITE_CONTACT_FORM_ENDPOINT || DEFAULT_ENDPOINT;

  const wrapper = doc.createElement('div');
  wrapper.innerHTML = contactFormTemplate();
  const overlay = wrapper.firstElementChild;
  doc.body.appendChild(overlay);

  const form = overlay.querySelector('[data-role="form"]');
  const statusEl = overlay.querySelector('[data-role="status"]');
  const imageEl = overlay.querySelector('[data-role="image"]');
  const nameEl = overlay.querySelector('[data-role="name"]');
  const descriptionEl = overlay.querySelector('[data-role="description"]');
  const idEl = overlay.querySelector('[data-role="id"]');
  const fieldId = overlay.querySelector('[data-role="field-id"]');
  const fieldName = overlay.querySelector('[data-role="field-name"]');
  const fieldDescription = overlay.querySelector('[data-role="field-description"]');
  const fieldImage = overlay.querySelector('[data-role="field-image"]');

  function resetStatus() {
    statusEl.textContent = '';
    statusEl.classList.remove('status--error');
  }

  function close() {
    overlay.hidden = true;
    resetStatus();
    form.reset();
  }

  function open(item = {}) {
    nameEl.textContent = item.name || '';
    descriptionEl.textContent = item.description || '';
    idEl.textContent = item.id ? `#${item.id}` : '';

    imageEl.hidden = !item.image;
    imageEl.src = item.image || '';
    imageEl.alt = item.name || '';

    fieldId.value = item.id || '';
    fieldName.value = item.name || '';
    fieldDescription.value = item.description || '';
    fieldImage.value = item.image || '';

    resetStatus();
    overlay.hidden = false;
    form.querySelector('input[name="name"]')?.focus();
  }

  overlay.querySelector('[data-role="close"]').addEventListener('click', close);
  overlay.querySelector('[data-role="cancel"]').addEventListener('click', close);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });

  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.hidden) {
      close();
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    statusEl.textContent = 'A enviar...';
    statusEl.classList.remove('status--error');

    const payload = Object.fromEntries(new FormData(form).entries());

    try {
      const res = await fetchImpl(formEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Failed to send (${res.status})`);
      }

      statusEl.textContent = 'Obrigado! A tua mensagem foi enviada.';
      statusEl.classList.remove('status--error');
      form.reset();
    } catch (err) {
      statusEl.textContent = `Não foi possível enviar: ${err.message}`;
      statusEl.classList.add('status--error');
    }
  });

  return { open, close, overlay };
}
