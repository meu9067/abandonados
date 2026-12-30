import Handlebars from 'handlebars';
import contactFormTemplateSource from './templates/contact-form.hbs?raw';
import formFieldPartialSource from './templates/partials/form-field.hbs?raw';
import contactFormHiddenFieldsPartialSource from './templates/partials/contact-form-hidden-fields.hbs?raw';
import itemPreviewPartialSource from './templates/partials/item-preview.hbs?raw';
import purchaseTypeFieldPartialSource from './templates/partials/purchase-type-field.hbs?raw';

Handlebars.registerPartial('form-field', formFieldPartialSource);
Handlebars.registerPartial('contact-form-hidden-fields', contactFormHiddenFieldsPartialSource);
Handlebars.registerPartial('item-preview', itemPreviewPartialSource);
Handlebars.registerPartial('purchase-type-field', purchaseTypeFieldPartialSource);

const contactFormTemplate = Handlebars.compile(contactFormTemplateSource);

const DEFAULT_ENDPOINT = 'https://api.web3forms.com/submit';
const DEFAULT_TITLE = 'Contacta-me';
const ITEM_TITLE = 'Estou interessado neste artigo';

/**
 * Builds the "report this item" modal, appends it to the document once, and
 * wires up its open/close/submit behaviour.
 *
 * The form is pre-filled with the item's id, name, description, and image
 * (shown as a preview and carried as hidden fields), plus name/email/phone
 * inputs for the visitor to fill in. On submit, it's posted as JSON to the
 * Web3Forms API, which forwards it by email with no backend of our own and
 * no email-confirmation step (unlike FormSubmit).
 *
 * Web3Forms requires a free access key tied to the destination email,
 * generated at https://web3forms.com. Pass it in as `accessKey`, or set
 * `VITE_WEB3FORMS_ACCESS_KEY` in `.env`.
 *
 * The modal's content (title, item preview, hidden fields) is entirely
 * rendered by the Handlebars template: open() re-renders it with fresh
 * context and swaps it into the overlay, rather than mutating text/attributes
 * by hand.
 *
 * @param {Document} [doc]
 * @param {{ fetchImpl?: typeof fetch, endpoint?: string, accessKey?: string }} [options]
 * @returns {{ open: (item: object) => void, close: () => void, overlay: HTMLElement }}
 */
export function initContactForm(doc = document, { fetchImpl = fetch, endpoint, accessKey } = {}) {
  const formEndpoint = endpoint ?? import.meta.env.VITE_CONTACT_FORM_ENDPOINT ?? DEFAULT_ENDPOINT;
  const formAccessKey = accessKey ?? import.meta.env.VITE_WEB3FORMS_ACCESS_KEY ?? '';

  function renderOverlay(context) {
    const wrapper = doc.createElement('div');
    wrapper.innerHTML = contactFormTemplate(context);
    return wrapper.firstElementChild;
  }

  function contextFor(item) {
    const hasItem = Boolean(item.id || item.address || item.description || item.image);
    return {
      title: hasItem ? ITEM_TITLE : DEFAULT_TITLE,
      hasItem,
      item,
      accessKey: formAccessKey,
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.target;

    const statusEl = overlay.querySelector('[data-role="status"]');
    const fieldAccessKey = overlay.querySelector('[data-role="field-access-key"]');
    statusEl.classList.remove('status--error');

    if (!fieldAccessKey.value) {
      statusEl.textContent =
        'Formulário não configurado: falta a chave de acesso do Web3Forms (VITE_WEB3FORMS_ACCESS_KEY).';
      statusEl.classList.add('status--error');
      return;
    }

    statusEl.textContent = 'A enviar...';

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
  }

  function bindForm() {
    overlay.querySelector('[data-role="form"]')?.addEventListener('submit', handleSubmit);
  }

  const overlay = renderOverlay(contextFor({}));
  doc.body.appendChild(overlay);
  bindForm();

  function resetStatus() {
    const statusEl = overlay.querySelector('[data-role="status"]');
    statusEl.textContent = '';
    statusEl.classList.remove('status--error');
  }

  function lockBodyScroll() {
    const scrollY = doc.defaultView?.scrollY ?? 0;
    doc.body.style.setProperty('--scroll-y', `${scrollY}px`);
    doc.body.classList.add('body--modal-open');
  }

  function unlockBodyScroll() {
    const scrollY = doc.body.style.getPropertyValue('--scroll-y');
    doc.body.classList.remove('body--modal-open');
    doc.body.style.removeProperty('--scroll-y');

    const offset = scrollY ? parseFloat(scrollY) : 0;
    if (offset) {
      try {
        doc.defaultView?.scrollTo(0, -offset);
      } catch {
        // scrollTo isn't implemented in some test environments (e.g. jsdom); safe to ignore.
      }
    }
  }

  function close() {
    overlay.hidden = true;
    resetStatus();
    overlay.querySelector('[data-role="form"]')?.reset();
    unlockBodyScroll();
  }

  function open(item = {}) {
    const rendered = renderOverlay(contextFor(item));
    overlay.replaceChildren(...rendered.childNodes);
    bindForm();

    resetStatus();
    overlay.hidden = false;
    overlay.querySelector('input[name="name"]')?.focus();
    lockBodyScroll();
  }

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay || event.target.closest('[data-role="close"], [data-role="cancel"]')) {
      close();
    }
  });

  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.hidden) {
      close();
    }
  });

  return { open, close, overlay };
}
