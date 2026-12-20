(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const form = byId('editor');
  const title = byId('title');
  const slug = byId('slug');
  const date = byId('date');
  const category = byId('category');
  const body = byId('body');
  const source = byId('source');
  const status = byId('status');
  const error = byId('error');
  const catalog = window.DIY_AI_OPTIONS;

  function warn(message) {
    error.textContent = message;
    error.hidden = false;
    error.scrollIntoView({ block: 'nearest' });
  }

  if (!catalog || !catalog.topics || !catalog.categories) {
    form.hidden = true;
    warn('The editor needs writer/catalog.js. Keep all the extracted folders together.');
    return;
  }

  for (const [value, name] of Object.entries(catalog.categories)) category.add(new Option(name, value));
  const checks = Object.entries(catalog.topics).map(([value, name]) => {
    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'form-check-input';
    check.value = value;
    label.append(check, name);
    byId('topics-list').append(label);
    return check;
  });

  let autoSlug, dirty, extra, originalTopics;
  const initialHelp = status.innerHTML;
  const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: catalog.timeZone }).format(new Date());
  const filename = draft => (draft ? '' : date.value + '-') + (slug.value || 'post-slug') + '.md';
  function fileText() {
    const selected = checks.filter(c => c.checked).map(c => c.value);
    const topics = [...new Set([...originalTopics.filter(k => selected.includes(k)), ...selected])];
    return MarkdownFile.write({title: title.value, category: category.value, topics, extra, body: body.value});
  }

  function refresh() {
    const count = body.value.match(/\S+/g)?.length || 0;
    byId('words').textContent = count.toLocaleString() + (count === 1 ? ' word' : ' words');
    byId('filename').textContent = '_posts/' + filename(false);
    if (!source.hidden) source.textContent = fileText();
    title.setCustomValidity(title.value.trim() ? '' : 'Enter a title.');
    body.setCustomValidity(body.value.trim() ? '' : 'Write the post body or download a draft.');
  }

  function view(preview) {
    byId('edit').setAttribute('aria-pressed', String(!preview));
    byId('inspect').setAttribute('aria-pressed', String(preview));
    byId('tools').hidden = body.hidden = preview;
    source.hidden = !preview;
    refresh();
  }

  function load(data = {}) {
    title.value = data.title || '';
    slug.value = data.slug || '';
    autoSlug = !slug.value;
    date.value = data.date || today();
    category.value = data.category || 'note';
    originalTopics = data.topics || [];
    for (const c of checks) c.checked = originalTopics.includes(c.value);
    body.value = data.body || '';
    extra = data.extra || [];
    byId('extras').hidden = !extra.length;
    byId('extras').textContent = 'Additional front matter is preserved. Check File preview for details.';
    dirty = false;
    error.hidden = true;
    status.classList.remove('updated');
    status.innerHTML = initialHelp;
    view(false);
  }

  function changed() {
    dirty = true;
    error.hidden = true;
    if (status.classList.contains('updated')) {
      status.classList.remove('updated');
      status.innerHTML = initialHelp;
    }
    if (autoSlug) slug.value = MarkdownFile.slugify(title.value);
    refresh();
  }

  form.addEventListener('input', event => {
    if (event.target === slug) autoSlug = false;
    changed();
  });
  byId('generate').addEventListener('click', () => { autoSlug = true; changed(); });
  byId('inspect').addEventListener('click', () => view(true));
  byId('edit').addEventListener('click', () => view(false));

  const canReplace = () => !dirty || confirm('Discard your changes? Download a copy first to keep them.');
  byId('new').addEventListener('click', () => {
    if (canReplace()) { load(); title.focus(); }
  });
  window.addEventListener('beforeunload', event => {
    if (dirty) { event.preventDefault(); event.returnValue = true; }
  });

  // The file picker only reads the selected Markdown. Downloads create new copies.
  const picker = byId('file');
  byId('open').addEventListener('click', () => picker.click());
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    if (!file) return;
    picker.value = '';
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      const data = MarkdownFile.read(file.name, text, catalog);
      if (canReplace()) { load(data); title.focus(); }
    } catch (e) {
      warn('Could not open this file. ' + e.message);
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const draft = event.submitter?.value === 'draft';
    if (!title.reportValidity() || !slug.reportValidity() || !category.reportValidity()) return;
    if (!draft && (!body.reportValidity() || !date.reportValidity())) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([fileText()], { type: 'text/markdown;charset=utf-8' }));
    link.download = filename(draft);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    dirty = false;
    const folder = draft ? '_drafts/' : '_posts/';
    status.textContent = 'Move ' + link.download + ' from Downloads to ' + folder + ' in your project.';
    status.classList.add('updated');
  });

  // Reveal the body before displaying a validation message from File preview.
  body.addEventListener('invalid', () => { if (body.hidden) view(false); });

  byId('tools').addEventListener('click', event => {
    const button = event.target.closest('[data-style]');
    if (!button) return;
    const style = button.dataset.style;
    let start = body.selectionStart;
    const end = body.selectionEnd;
    const lines = { heading: '### ', list: '- ', quote: '> ' };
    if (style in lines) start = body.value.slice(0, start).lastIndexOf('\n') + 1;
    const selected = body.value.slice(start, end);
    const markup = {
      heading: ['### ', 'Heading', ''], list: ['- ', 'List item', ''], quote: ['> ', 'Quotation', ''],
      bold: ['**', 'Bold text', '**'], italic: ['*', 'Italic text', '*'],
      code: ['~~~\n', 'Code', '\n~~~'], link: ['[', 'Link text', '](https://)']
    };
    let [before, placeholder, after] = markup[style];
    let replacement = selected || placeholder;
    if (style in lines) replacement = replacement.replace(/\n(?!$)/g, '\n' + before);
    if (style === 'code') {
      if (start && body.value[start - 1] !== '\n') before = '\n' + before;
      if (body.value[end] !== '\n') after += '\n';
    }
    body.setRangeText(before + replacement + after, start, end, 'end');
    body.focus();
    body.setSelectionRange(start + before.length, start + before.length + replacement.length);
    changed();
  });

  load();
})();
