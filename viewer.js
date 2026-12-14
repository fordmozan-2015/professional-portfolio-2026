const view = document.querySelector('#slide');
const figure = view.closest('figure');
const contents = document.querySelector('#contents');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const fullscreen = document.querySelector('#fullscreen');
let current = 0;
let touchStart;

function urlFor(index) {
  return '#slide-' + (index + 1);
}

function go(index) {
  if (index >= 0 && index < slides.length) location.hash = urlFor(index);
}

const isNumber = text => /^\d\d$/.test(text);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function link(href, className, text) {
  const node = el('a', className, text);
  node.href = href;
  return node;
}

// أسطر «البيان    القيمة» تُعرض قائمةً من عمودين، وما عداها فقرةً عادية.
function body(text) {
  const rows = text.split('\n').map(line => line.split(/\s{2,}/));
  if (rows.some(row => row.length < 2)) return el('p', '', text);
  const list = el('dl');
  rows.forEach(([name, value]) => {
    const row = el('div');
    row.append(el('dt', '', name), el('dd', value.startsWith('‹') ? 'blank' : '', value));
    list.append(row);
  });
  return list;
}

// توحيد صور الحروف العربية والأرقام حتى يطابق البحث ما تكتبه المستخدمة.
const normalize = text => text.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).toLowerCase().replace(/\s+/g, ' ').trim();

// الغلاف صورة معتمدة كما هي، وفوق خانة البحث المرسومة حقل بحث فعلي.
function cover([title, ...lines]) {
  const art = el('img', 'art');
  art.src = 'cover.jpg';
  art.width = 1320;
  art.height = 1667;
  art.alt = [title, ...lines].join('، ');
  const search = el('form', 'search');
  search.setAttribute('role', 'search');
  const input = el('input');
  input.type = 'search';
  input.placeholder = ' ';
  input.enterKeyHint = 'search';
  input.setAttribute('aria-label', 'ابحثي في ملف الإنجاز');
  const results = el('ul');
  results.setAttribute('aria-live', 'polite');
  let first;
  input.addEventListener('input', () => {
    const query = normalize(input.value);
    const found = query ? slides.map((page, index) => ({page, index}))
      .filter(({page, index}) => index > 1 && normalize([page.title, ...page.text, ...(page.items || []).map(item => Object.values(item).join(' '))].join(' ')).includes(query)) : [];
    first = found[0];
    results.replaceChildren(...found.map(({page, index}) => {
      const item = el('li');
      item.append(link(urlFor(index), '', page.title));
      return item;
    }));
    if (query && !first) results.append(el('li', 'none', 'لا توجد نتيجة، جرّبي كلمة أخرى.'));
  });
  search.addEventListener('submit', event => {
    event.preventDefault();
    if (first) go(first.index);
  });
  search.append(input, results);
  return [art, search];
}

function contentsPage(intro) {
  const side = el('div', 'side');
  side.append(el('h2', '', 'الفهرس'), el('p', '', intro));
  const list = el('ol');
  slides.slice(2).forEach((page, index) => {
    const item = el('li');
    item.append(link(urlFor(index + 2), '', page.title));
    list.append(item);
  });
  return [side, list];
}

function section(page, number) {
  const [title, lead, ...rest] = page.text;
  const items = rest.filter(text => !isNumber(text));
  const group = el('div', page.type);
  const count = page.type === 'cards' ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const block = el('section');
    block.append(el('h3', '', items[i * 2]), body(items[i * 2 + 1]));
    group.append(block);
  }
  const note = items[count * 2];
  return [el('h2', '', title), el('p', 'lead', lead), group, ...(note ? [el('p', 'source', note)] : []), pageFooter(number)];
}

const viewer = document.querySelector('#viewer');
const viewerImage = viewer.querySelector('img');

// زر يعرض صورة الوثيقة، وبالضغط يفتحها كبيرة قابلة للتكبير.
function thumbnail(file, caption, className) {
  const button = el('button', className);
  button.type = 'button';
  const image = el('img');
  image.src = 'docs/' + file + '.jpg';
  image.alt = caption;
  image.loading = 'lazy';
  button.append(image);
  button.addEventListener('click', () => {
    viewerImage.src = image.src;
    viewerImage.alt = caption;
    viewer.classList.remove('zoomed');
    viewer.showModal();
  });
  return button;
}

function records(page, number) {
  const [title, lead, summary] = page.text;
  const list = el('ul', page.type);
  page.items.forEach(item => {
    const entry = el('li');
    if (page.type === 'courses') {
      const button = thumbnail(item.file, 'شهادة ' + item.name, 'course');
      const words = el('span');
      words.append(el('strong', '', item.name),
        el('small', '', item.date + 'هـ، ' + item.hours + ' ساعة، ' + item.mode),
        el('small', '', item.by));
      button.append(words);
      entry.append(button);
    } else {
      const shots = el('div', 'shots');
      item.images.forEach(([file, caption]) => shots.append(thumbnail(file, caption, 'shot')));
      entry.append(el('h3', '', item.name), el('small', '', item.date), el('p', '', item.about), shots);
    }
    list.append(entry);
  });
  return [el('h2', '', title), el('p', 'lead', lead), ...(summary ? [el('p', 'source', summary)] : []), list, pageFooter(number)];
}

function pageFooter(number) {
  const footer = el('footer');
  footer.append(el('span', '', 'ملف الإنجاز المهني 2026'), link(urlFor(1), '', 'الفهرس'), el('span', 'page', String(number).padStart(2, '0')));
  return footer;
}

function render() {
  const match = /^#slide-(\d+)$/.exec(location.hash);
  const requested = match ? Number(match[1]) - 1 : 0;
  current = requested >= 0 && requested < slides.length ? requested : 0;
  const page = slides[current];
  document.body.classList.toggle('on-cover', page.type === 'cover');
  view.className = 'slide ' + (page.type === 'cover' || page.type === 'index' ? page.type : 'content');
  view.replaceChildren(...(page.type === 'cover' ? cover(page.text)
    : page.type === 'index' ? contentsPage(page.text[0])
    : page.items ? records(page, current + 1)
    : section(page, current + 1)));
  contents.value = String(current);
  previous.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  document.querySelector('#position').textContent = (current + 1) + ' / ' + slides.length;
}

viewerImage.addEventListener('click', () => viewer.classList.toggle('zoomed'));
viewer.querySelector('button').addEventListener('click', () => viewer.close());
slides.forEach((page, index) => contents.add(new Option(page.title, index)));
previous.addEventListener('click', () => go(current - 1));
next.addEventListener('click', () => go(current + 1));
contents.addEventListener('change', () => go(Number(contents.value)));
window.addEventListener('hashchange', () => {
  render();
  view.parentElement.scrollTop = 0;
});
document.addEventListener('keydown', event => {
  if (viewer.open || event.target.closest('button,select,input,summary,a') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    go(current + (event.key === 'ArrowLeft' ? 1 : -1));
  }
});
view.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
view.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const x = end.clientX - touchStart.clientX;
  const y = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.5) go(current + (x > 0 ? 1 : -1));
}, {passive:true});
view.addEventListener('touchcancel', () => { touchStart = null; });
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener('click', () => {
  const request = document.fullscreenElement ? document.exitFullscreen() : figure.requestFullscreen();
  request.catch(() => { fullscreen.hidden = true; });
});
document.addEventListener('fullscreenchange', () => {
  fullscreen.setAttribute('aria-label', document.fullscreenElement ? 'خروج من ملء الشاشة' : 'ملء الشاشة');
});
render();
