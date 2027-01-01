// Makes each case study page: node projects/build.js
// Every folder in projects/ with a content.md gets an index.html from the one layout below.
// The words come from content.md and the picture descriptions from alt-text.md, both used as written.
const fs = require('fs'), path = require('path');

const LAKE = ['gaming', 'fintech', 'ecommerce']; // "Next project" follows the cottages from left to right
const NAMES = { Carousel: 'Screens' };            // headings shown under another name
const RIGHT = ['Outcome', 'Type'];                // facts beside the overview. The others go on the left

/* ------------------------------------------------------------- Reading */

const safe = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const quoted = (text) => safe(text).replace(/"/g, '&quot;');
const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const pair = (line, mark) => { const at = line.indexOf(mark); return at < 0 ? [line, ''] : [line.slice(0, at).trim(), line.slice(at + mark.length).trim()]; };
const item = (line) => line.replace(/^(-|\d+\.) /, '');
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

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

function page(project, next) {
  const { sections, folder } = project;
  const picture = (src, more) => {
    const alt = project.alt.get(src), [w, h] = size(path.join(folder, src));
    if (!alt) throw new Error(`${project.id}/alt-text.md has no description for ${src}`);
    return `<img src="${quoted(src)}" width="${w}" height="${h}" alt="${quoted(alt)}" ${more}>`;
  };

  // Each screen is shown once. Its caption is its name in the Carousel list, its number the order on the page
  const captions = new Map(lines(sections.get('Carousel') || '').map((line) => pair(item(line), ' | ')));
  const shown = new Set();
  const phone = (src) => { shown.add(src); return `<div class="phone">${picture(src, 'loading="lazy" decoding="async"')}</div>`; };
  const caption = (src) => `<figcaption><span class="number">0.${shown.size}</span> <span class="tag">Image</span> <span class="name">${safe(captions.get(src) || '')}</span></figcaption>`;

  // A small grey label, then the section. The label is its heading and its line in Contents
  const contents = [];
  const section = (name, body, kind = '') => {
    const label = NAMES[name] || name, id = label.toLowerCase().replace(/^(the|what i) /, '').replace(/[^a-z0-9]+/g, '-');
    contents.push(`<li><a href="#${id}">${safe(label)}</a></li>`);
    return `
      <section id="${id}" aria-labelledby="${id}-title"${kind && ` class="${kind}"`}>
        <h2 class="label" id="${id}-title">${safe(label)}</h2>${body}
      </section>`;
  };

  // The first sentence of a section is its headline. The rest follows as paragraphs, lists and tables
  function prose(text) {
    let html = '', list = [], rows = [], all = lines(text);
    if (all.length && !/^(- |\|)/.test(all[0])) {
      const [, first, rest] = all[0].match(/^(.*?[.?!](?= [A-Z])|.*)(.*)$/);
      html = `\n        <p class="headline">${safe(first)}</p>`;
      all = [rest.trim(), ...all.slice(1)].filter(Boolean);
    }
    const flush = () => {
      if (list.length) html += `\n          <ul>${list.map((line) => { const [a, b] = pair(line, ': '); return `\n            <li>${b ? `<strong>${safe(a)}:</strong> ${safe(b)}` : safe(line)}</li>`; }).join('')}\n          </ul>`;
      if (rows.length) {
        const [head, , ...body] = rows.map((row) => row.slice(1, -1).split('|').map((cell) => safe(cell.trim())));
        html += `\n          <table>\n            <thead><tr>${head.map((cell) => `<th scope="col" class="label">${cell}</th>`).join('')}</tr></thead>\n            <tbody>${body.map((row) => `\n              <tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('')}\n            </tbody>\n          </table>`;
      }
      list = []; rows = [];
    };
    html += '\n        <div class="words">';
    for (const line of all) {
      if (line.startsWith('- ')) list.push(item(line));
      else if (line.startsWith('|')) rows.push(line);
      else { flush(); html += `\n          <p>${safe(line)}</p>`; }
    }
    flush();
    return `${html}\n        </div>`;
  }

  const KINDS = {
    'The problem': (name, text) => {
      const [intro, ...people] = text.split(/^### /m);
      return section(name, `${prose(intro)}
        <ul class="quotes">${people.map((person) => {
          const [who, ...about] = lines(person), quote = about.find((line) => line.startsWith('Quote:'));
          return `
          <li>
            <h3 class="label">${safe(who)}</h3>
            <blockquote>${safe(pair(quote, ':')[1])}</blockquote>${about.filter((line) => line !== quote).map((line) => { const [a, b] = pair(line, ':'); return `
            <p><strong>${safe(a)}:</strong> ${safe(b)}</p>`; }).join('')}
          </li>`; }).join('')}
        </ul>`);
    },
    'The question': (name, text) => section(name, `
        <p class="headline">${safe(lines(text).join(' '))}</p>`, 'question'),
    'Design decisions': (name, text) => {
      const groups = []; // decisions in a row with the same picture share it
      for (const line of lines(text)) {
        const [words, src] = pair(item(line), ' Image: '), last = groups.at(-1);
        if (last?.src === src) last.choices.push(pair(words, ' -> ')); else groups.push({ src, choices: [pair(words, ' -> ')] });
      }
      return section(name, groups.map(({ src, choices }) => `
        <div class="decision">
          <div class="choices">${choices.map(([why, what]) => `
            <div>
              <h3 class="headline">${safe(why)}</h3>
              <p>${safe(what)}</p>
            </div>`).join('')}
          </div>
          <figure>
            <div class="panel">${phone(src)}</div>
            ${caption(src)}
          </figure>
        </div>`).join(''), 'decisions');
    },
    'Main flow': (name, text) => section(name, `
        <ol>${lines(text).map((line, i) => `
          <li><span aria-hidden="true">${i + 1}</span><p>${safe(item(line))}</p></li>`).join('')}
        </ol>`, 'flow'),
    'Carousel': (name) => {
      const left = [...captions.keys()].filter((src) => !shown.has(src));
      if (!left.length) return '';
      const outcome = lines(sections.get('Facts') || '').map((line) => pair(item(line), ':')).find(([fact]) => fact === 'Outcome');
      return section(name, `${outcome ? `
        <p class="headline">${safe(capital(outcome[1]))}</p>` : ''}
        <div class="carousel">
          <div class="panel">
            <ul class="track" tabindex="0" role="list" aria-label="Screens. Use the left and right arrow keys.">${left.map((src) => `
              <li><figure>${phone(src)}${caption(src)}</figure></li>`).join('')}
            </ul>
          </div>
          <div class="controls" hidden>
            <button type="button" class="step" data-step="-1" aria-label="Previous screen">Previous</button>
            <div class="dots"></div>
            <button type="button" class="step" data-step="1" aria-label="Next screen">Next</button>
          </div>
          <p class="unseen" role="status"></p>
        </div>`, 'screens');
    },
  };

  const body = [...sections].filter(([name]) => name !== 'Facts').map(([name, text]) => (KINDS[name] || ((n, t) => section(n, prose(t))))(name, text)).join('\n');
  const facts = lines(sections.get('Facts') || '').map((line) => pair(item(line), ':'));
  const fact = ([name, value], big) => `
        <div${big ? ` class="${big}"` : ''}><dt class="label">${safe(name)}</dt><dd>${safe(capital(value))}</dd></div>`;

  return `<!doctype html>
<!-- Made by projects/build.js from content.md and alt-text.md. Change those, then run: node projects/build.js -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${safe(project.title)} – Vanshika, AI Product Designer</title>
  <meta name="description" content="${quoted(project.summary)}">
  <meta name="theme-color" content="#111111">
  <link rel="icon" href="../../assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="../../assets/fonts/instrument-sans-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../css/case-study.css">
  <script src="../../js/case-study.js" defer></script>
</head>
<body>
  <nav class="home" aria-label="Portfolio">
    <a href="../../index.html#${project.id}">Back to the lake</a>
  </nav>

  <nav class="contents" aria-labelledby="contents-title">
    <p class="label" id="contents-title">Contents</p>
    <ul>
      ${contents.join('\n      ')}
    </ul>
  </nav>

  <main>
    <header>
      <h1>${safe(project.title)}</h1>
      <p>${safe(project.category)}</p>
      ${picture('header-dark.jpg', 'class="cover" fetchpriority="high"')}
    </header>

    <div class="about">
      <dl>${facts.filter(([name]) => !RIGHT.includes(name)).map((line) => fact(line)).join('')}
      </dl>
      <dl>${fact(['Overview', project.summary], 'overview')}${facts.filter(([name]) => RIGHT.includes(name)).map((line) => fact(line)).join('')}
      </dl>
      <a class="go" href="prototype.html" target="_blank" rel="noopener">View prototype<span class="unseen"> (opens in a new tab)</span></a>
    </div>

    <div class="story">
${body}
    </div>${next ? `

    <a class="next" href="../${next.id}/index.html"><span class="label">Next project</span> <span class="headline">${safe(next.title)}</span></a>` : ''}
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
