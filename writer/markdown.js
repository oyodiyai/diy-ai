// A small codec for the project's Markdown format. Read only the three fields
// the writer controls. Pass through extra YAML verbatim and reject ambiguous
// representations rather than guessing at their meaning.
const MarkdownFile = (() => {
  const slugify = text => text.normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  function scalar(input) {
    const value = input.trim();
    if (/^"(?:[^"\\]|\\.)*"(\s+#.*)?$/.test(value)) {
      return JSON.parse(value.slice(0, value.lastIndexOf('"') + 1));
    }
    if (/^'(?:[^']|'')*'(\s+#.*)?$/.test(value)) {
      return value.slice(1, value.lastIndexOf("'")).replace(/''/g, "'");
    }
    if (/^["'|>[{!&*]/.test(value)) throw Error('Use a plain or quoted value on one line.');
    return value.replace(/\s+#.*$/, '').trim();
  }

  function read(name, text, catalog) {
    const filename = /^(?:(\d{4}-\d\d-\d\d)-)?(.+)\.(?:md|markdown)$/i.exec(name);
    if (!filename) throw Error('Select a .md or .markdown file.');
    const markdown = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const parts = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n\n?|$)([\s\S]*)$/.exec(markdown);
    if (!parts) throw Error('Open a DIY AI Markdown file with a YAML header between two lines of three dashes.');
    const data = {
      slug: slugify(filename[2].replace(/ \(\d+\)$/, '')), date: filename[1],
      body: parts[2], extra: []
    };
    const lines = parts[1].split('\n');
    for (let i = 0; i < lines.length; i++) {
      const field = /^(title|kind|category|topics)\s*:\s*(.*)$/.exec(lines[i]);
      if (!field) {
        if (/^(date|slug|categories)\s*:/.test(lines[i])) {
          throw Error('This writer expects the date and slug in the filename and a single category field.');
        }
        data.extra.push(lines[i]);
        continue;
      }
      const key = field[1] === 'kind' ? 'category' : field[1];
      if (Object.hasOwn(data, key)) throw Error('Duplicate field in the file header. Check ' + key + '.');
      if (key !== 'topics') {
        data[key] = scalar(field[2]);
        if (/\r|\n/.test(data[key])) throw Error('Use a single line for ' + key + '.');
      } else if (/^\[.*\](\s+#.*)?$/.test(field[2])) {
        const list = field[2].slice(1, field[2].lastIndexOf(']'));
        data.topics = list.split(',').map(scalar).filter(Boolean);
      } else if (field[2] === '') {
        data.topics = [];
        while (/^\s*-\s+/.test(lines[i + 1])) {
          data.topics.push(scalar(lines[++i].replace(/^\s*-\s+/, '')));
        }
      } else {
        throw Error('Use a list of topic keys in the file header, for example [python, llms].');
      }
      if (/^\s+\S/.test(lines[i + 1])) throw Error('Unsupported multiline field. Check ' + key + '.');
    }
    data.category ||= 'note';
    data.topics ||= [];
    if (!data.title) throw Error('The Markdown header needs a title.');
    if (!Object.hasOwn(catalog.categories, data.category)) throw Error('Unknown category. Check writer/catalog.js.');
    const unknown = data.topics.filter(key => !Object.hasOwn(catalog.topics, key));
    if (unknown.length) throw Error('Unknown topic keys in this file. Check writer/catalog.js.');
    return data;
  }

  function write({title, category, topics, extra, body}) {
    const header = ['---', 'title: ' + JSON.stringify(title.trim()), 'category: ' + category,
      'topics: ' + JSON.stringify(topics), ...extra, '---', ''];
    return header.join('\n') + '\n' + body + (body.endsWith('\n') ? '' : '\n');
  }
  return { read, write, slugify };
})();
