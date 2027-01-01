// Makes each case study page: node projects/build.js
// Every folder in projects/ with a content.md gets an index.html from the one layout below.
// The words come from content.md and the picture descriptions from alt-text.md, both used as written.
const fs = require('fs'), path = require('path');

const LAKE = ['gaming', 'fintech', 'ecommerce']; // "Next project" follows the cottages from left to right
const MENU = { // section in content.md: [its id, its short name in the sticky menu, its heading if different]
  'The problem': ['problem', 'Problem'],
  'Design decisions': ['decisions', 'Decisions'],
  'Main flow': ['flow', 'Flow'],
  'Carousel': ['screens', 'Screens', 'Screens'],
  'How it changed': ['changes', 'Changes'],
  'Walkthrough': ['walkthrough', 'Walkthrough'],
  'Limits and next steps': ['limits', 'Limits'],
  'What I learned': ['learned', 'Learned'],
};

/* ------------------------------------------------------------- Reading */

const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const quoted = (text) => safe(text).replace(/"/g, '&quot;');
const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const pair = (line, mark) => { const at = line.indexOf(mark); return at < 0 ? [line, ''] : [line.slice(0, at).trim(), line.slice(at + mark.length).trim()]; };
const item = (line) => line.replace(/^(-|\d+\.) /, '');

function read(folder) {
  const file = (name) => fs.readFileSync(path.join(folder, name), 'utf8').replace(/\r\n/g, '\n');
  const [top, ...rest] = file('content.md').split(/^## /m), [title, ...intro] = lines(top);
  const sections = new Map(rest.map((text) => { const [name, body] = pair(text, '\n'); return [name, body]; }));
  const alt = new Map(lines(file('alt-text.md')).filter((line) => line.startsWith('- ')).map((line) => pair(item(line), ' | ')));
  return {
    id: path.basename(folder), folder, sections, alt,
    title: title.replace(/^# /, ''),
    category: pair(intro.find((line) => line.startsWith('Category:')), ':')[1],
    summary: intro.filter((line) => !line.startsWith('Category:')).join(' '),
  };
}

// Width and height from the file itself, so the page doesn't jump while pictures load
function size(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504E47) return [b.readUInt32BE(16), b.readUInt32BE(20)]; // PNG
  for (let i = 2; b.readUInt16BE(0) === 0xFFD8 && i < b.length; i += 2 + b.readUInt16BE(i + 2)) // JPEG
    if (b[i + 1] >= 0xC0 && b[i + 1] <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(b[i + 1])) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  throw new Error(`${file}: use a PNG or JPEG`);
}

/* -------------------------------------------------------------- Layout */

const COTTAGE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#5B4636" d="M16 4h2.6v7H16z"/><path fill="#33624E" d="M12 1.5 23.5 22H.5Z"/><path fill="#C99F70" d="m12 7.5 7.8 14.5H4.2Z"/><path fill="#FFC870" d="m12 9 3 5.5H9ZM10 16h4v6h-4z"/></svg>';
const SHORE = '<svg class="shore" viewBox="0 0 210 110" aria-hidden="true"><path fill="#557F66" d="m24 40 15 30h-8l12 32H5l12-32H9Z"/><path fill="#3F6B57" d="m184 18 19 42h-10l16 42h-50l16-42h-10Z"/><path fill="#5B4636" d="M124 20h12v34h-12z"/><path fill="#33624E" d="m102 6 56 92h-13L102 27 59 98H46Z"/><path fill="#C99F70" d="m102 27 43 71H59Z"/><path fill="#FFC870" d="m102 35 17 28H85ZM76 78h12v12H76zM116 78h12v12h-12z"/><path fill="#7A5637" d="M93 72h18v26H93zM101 35h2v28h-2z"/><path fill="#A97F58" d="M38 98h128v7H38z"/></svg>';
const ARROW = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function page(project, next) {
  const { sections, folder } = project;
  const picture = (src, more) => {
    const alt = project.alt.get(src), [w, h] = size(path.join(folder, src));
    if (!alt) throw new Error(`${project.id}/alt-text.md has no description for ${src}`);
    return `<img src="${quoted(src)}" width="${w}" height="${h}" alt="${quoted(alt)}" ${more}>`;
  };
  const phone = (src) => `<div class="phone">${picture(src, 'loading="lazy" decoding="async"')}</div>`;
  const menu = [];
  const section = (name, body, kind) => {
    const [id, short, heading = name] = MENU[name] || [name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name];
    menu.push(`<li><a href="#${id}">${safe(short)}</a></li>`);
    return `
      <section class="${kind}" id="${id}" aria-labelledby="${id}-title">
        <h2 id="${id}-title">${safe(heading)}</h2>${body}
      </section>`;
  };

  // Paragraphs, lists and tables. In a list, the words before a colon stand out.
  function prose(text) {
    let html = '', list = [], rows = [];
    const flush = () => {
      if (list.length) html += `\n          <ul>${list.map((line) => { const [a, b] = pair(line, ': '); return `\n            <li>${b ? `<strong>${safe(a)}:</strong> ${safe(b)}` : safe(line)}</li>`; }).join('')}\n          </ul>`;
      if (rows.length) {
        const [head, , ...body] = rows.map((row) => row.slice(1, -1).split('|').map((cell) => safe(cell.trim())));
        html += `\n          <table>\n            <thead><tr>${head.map((cell) => `<th scope="col">${cell}</th>`).join('')}</tr></thead>\n            <tbody>${body.map((row) => `\n              <tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}\n            </tbody>\n          </table>`;
      }
      list = []; rows = [];
    };
    for (const line of lines(text)) {
      if (line.startsWith('- ')) list.push(item(line));
      else if (line.startsWith('|')) rows.push(line);
      else { flush(); html += `\n          <p>${safe(line)}</p>`; }
    }
    flush();
    return html;
  }

  const KINDS = {
    'The problem': (name, text) => {
      const [intro, ...people] = text.split(/^### /m);
      return section(name, `
        <div class="words">${prose(intro)}
        </div>
        <ul class="quotes">${people.map((person) => {
          const [who, ...about] = lines(person), quote = about.find((line) => line.startsWith('Quote:'));
          return `
          <li>
            <blockquote>${safe(pair(quote, ':')[1])}</blockquote>
            <h3>${safe(who)}</h3>${about.filter((line) => line !== quote).map((line) => { const [a, b] = pair(line, ':'); return `
            <p><strong>${safe(a)}:</strong> ${safe(b)}</p>`; }).join('')}
          </li>`; }).join('')}
        </ul>`, 'split problem');
    },
    'The question': (name, text) => `
      <section class="question" aria-labelledby="question-title">
        <h2 id="question-title">${safe(name)}</h2>
        <p>${safe(lines(text).join(' '))}</p>
        ${SHORE}
      </section>`,
    'Design decisions': (name, text) => section(name, `
        <ol>${lines(text).map((line) => {
          const [words, src] = pair(item(line), ' Image: '), [why, what] = pair(words, ' -> ');
          return `
          <li>
            <div class="words">
              <h3>${safe(why)}</h3>
              <p>${ARROW('M4 12h16m-6-6 6 6-6 6')}<span>${safe(what)}</span></p>
            </div>
            ${phone(src)}
          </li>`; }).join('')}
        </ol>`, 'decisions'),
    'Main flow': (name, text) => section(name, `
        <ol>${lines(text).map((line, i) => `
          <li><b aria-hidden="true">${i + 1}</b><p>${safe(item(line))}</p></li>`).join('')}
        </ol>`, 'flow'),
    'Carousel': (name, text) => section(name, `
        <div class="carousel">
          <ul class="track" tabindex="0" role="list" aria-label="Screens. Use the left and right arrow keys.">${lines(text).map((line) => { const [src, caption] = pair(item(line), ' | '); return `
            <li><figure>${phone(src)}<figcaption>${safe(caption)}</figcaption></figure></li>`; }).join('')}
          </ul>
          <div class="controls" hidden>
            <button type="button" class="step" data-step="-1" aria-label="Previous screen">${ARROW('m14.5 5-7 7 7 7')}</button>
            <div class="dots"></div>
            <button type="button" class="step" data-step="1" aria-label="Next screen">${ARROW('m9.5 5 7 7-7 7')}</button>
          </div>
          <p class="unseen" role="status"></p>
        </div>`, 'screens'),
  };

  const body = [...sections].filter(([name]) => name !== 'Facts').map(([name, text]) =>
    KINDS[name] ? KINDS[name](name, text) : section(name, `
        <div class="words">${prose(text)}
        </div>`, 'split')).join('\n');
  const facts = lines(sections.get('Facts') || '').map((line) => pair(item(line), ':'));

  return `<!doctype html>
<!-- Made by projects/build.js from content.md and alt-text.md. Change those, then run: node projects/build.js -->
<html lang="en" class="case">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${safe(project.title)} – Vanshika, AI Product Designer</title>
  <meta name="description" content="${quoted(project.summary)}">
  <meta name="theme-color" content="#A9CCE4">
  <link rel="icon" href="../../assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="../../assets/fonts/fredoka-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../css/style.css">
  <link rel="stylesheet" href="../../css/case-study.css">
  <script src="../../js/mode.js"></script>
  <script src="../../js/case-study.js" defer></script>
</head>
<body>
  <header>
    <a class="back" href="../../index.html#${project.id}">${COTTAGE}<span>Back to the lake</span></a>
  </header>
  <main>
    <header>
      ${picture('header.jpg', 'class="cover" fetchpriority="high"')}
      <p class="category">${safe(project.category)}</p>
      <h1>${safe(project.title)}</h1>
      <p class="summary">${safe(project.summary)}</p>
    </header>

    <dl class="facts">${facts.map(([name, value]) => `
      <div><dt>${safe(name)}</dt><dd>${safe(value)}</dd></div>`).join('')}
    </dl>

    <a class="go" href="prototype.html" target="_blank" rel="noopener">View prototype${ARROW('M8 16 17 7m-7.5-.5H17.5v8')}<span class="unseen"> (opens in a new tab)</span></a>

    <div class="story">
      <nav class="jump" aria-label="On this page">
        <ul>
          ${menu.join('\n          ')}
        </ul>
      </nav>
${body}
    </div>${next ? `

    <a class="next" href="../${next.id}/index.html"><span>Next project</span> <strong>${safe(next.title)}</strong></a>` : ''}
  </main>
</body>
</html>
`;
}

/* --------------------------------------------------------------- Build */

function build(root) {
  const rank = (id) => (LAKE.indexOf(id) + 1) || LAKE.length + 1;
  const projects = fs.readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(root, entry.name, 'content.md')))
    .map((entry) => read(path.join(root, entry.name)))
    .sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id));
  projects.forEach((project, i) => {
    const next = projects.length > 1 ? projects[(i + 1) % projects.length] : null; // hidden until there is another project
    fs.writeFileSync(path.join(project.folder, 'index.html'), page(project, next));
    console.log(`${project.id}/index.html`);
  });
}
build(path.resolve(process.argv[2] || __dirname));
