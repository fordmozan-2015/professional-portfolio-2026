const image = document.querySelector('#slide');
const figure = image.closest('figure');
const contents = document.querySelector('#contents');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const fullscreen = document.querySelector('#fullscreen');
const transcript = document.querySelector('#transcript');
const indexLinks = document.querySelector('#index-links');
let current = 0;
let touchStart;

function urlFor(index) {
  return '#slide-' + (index + 1);
}

function go(index) {
  if (index >= 0 && index < slides.length) location.hash = urlFor(index);
}

function render() {
  const match = /^#slide-(\d+)$/.exec(location.hash);
  const requested = match ? Number(match[1]) - 1 : 0;
  current = requested >= 0 && requested < slides.length ? requested : 0;
  const page = slides[current];
  image.src = page.image;
  image.alt = page.title;
  contents.value = String(current);
  previous.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  document.querySelector('#position').textContent = 'الشريحة ' + (current + 1) + ' من ' + slides.length;
  indexLinks.hidden = current !== 1;
  transcript.replaceChildren(...page.text.map(text => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    return paragraph;
  }));
}

slides.forEach((page, index) => {
  contents.add(new Option(page.title, index));
  if (index < 2) return;
  const link = document.createElement('a');
  link.href = urlFor(index);
  link.setAttribute('aria-label', page.title);
  link.style.top = (8 + (index - 2) * 8.38) + '%';
  indexLinks.append(link);
});
previous.addEventListener('click', () => go(current - 1));
next.addEventListener('click', () => go(current + 1));
contents.addEventListener('change', () => go(Number(contents.value)));
window.addEventListener('hashchange', render);
document.addEventListener('keydown', event => {
  if (event.target.closest('button,select,summary,a') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    go(current + (event.key === 'ArrowLeft' ? 1 : -1));
  }
});
image.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}, {passive:true});
image.addEventListener('touchend', event => {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const x = end.clientX - touchStart.clientX;
  const y = end.clientY - touchStart.clientY;
  touchStart = null;
  if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.5) go(current + (x > 0 ? 1 : -1));
}, {passive:true});
image.addEventListener('touchcancel', () => { touchStart = null; });
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener('click', () => {
  const request = document.fullscreenElement ? document.exitFullscreen() : figure.requestFullscreen();
  request.catch(() => { fullscreen.hidden = true; });
});
document.addEventListener('fullscreenchange', () => {
  fullscreen.textContent = document.fullscreenElement ? 'خروج من ملء الشاشة' : 'ملء الشاشة';
});
render();
