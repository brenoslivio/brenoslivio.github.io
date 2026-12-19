const studies = [
    { key: 'wheel', name: 'Ahimsa × NixOS',
      text: 'A lavender snowflake sits at the heart of the original 24-spoke wheel.' },
    { key: 'palm', name: 'The NixOS Hand',
      text: 'The two-tone NixOS snowflake fills the space of the wheel.' },
    { key: 'chakra', name: 'The NixOS Chakra',
      text: 'Six interlocking branches curve into the rim of a single wheel.' },
    { key: 'linux', name: 'Ahimsa × Linux',
      text: 'Tux sits inside a wider hub, with just enough room for his webbed feet.' },
    { key: 'biology', name: 'Ahimsa × Biology',
      text: 'Two strands of DNA cross the wheel on a diagonal.' }
];
const original = { name: 'Current favicon', src: '../imgs/NixOS.svg' };
const reference = { name: 'Reference hand', src: 'reference.png' };
const all = [...studies, original, reference];
const file = (study, small) => study.src || 'marks/' + study.key + (small ? '-small' : '') + '.svg';
const letter = i => 'ABCDE'[i];
const concepts = document.querySelector('#concepts');
const detail = document.querySelector('dialog');
let small = false;
let selected = 0;

concepts.innerHTML = studies.map((s, i) => `
  <article>
    <button class="canvas tile" aria-label="Enlarge ${s.name}">
      <span class="letter">${letter(i)}</span>
      <img class="art" width="256" height="256" src="${file(s)}" alt="">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.5" fill="none">
        <path d="M1 6V1H6M10 1H15V6M15 10V15H10M6 15H1V10"/>
      </svg>
    </button>
    <h2>${s.name}</h2>
    <p>${s.text}</p>
    <div class="files">
      <a href="${file(s)}" download aria-label="Download ${s.name} full SVG">Full SVG</a>
      <a href="${file(s, true)}" download aria-label="Download ${s.name} small SVG">Small SVG</a>
    </div>
  </article>`).join('');

const pixels = [16, 32, 48, 64, 128];
const sample = (study, n) => `<img class="art" alt="" width="${n}" height="${n}" src="${file(study, n <= 48)}">`;
document.querySelector('#samples').innerHTML = [...studies, original].map((s, i) => `
  <div class="sample-row">
    <h3>${s === original ? s.name : letter(i) + ' / ' + s.name}</h3>
    <div class="canvas strip">
      ${pixels.map(n => `<figure>${sample(s, n)}<figcaption>${n}px</figcaption></figure>`).join('')}
    </div>
    <div class="contexts">
      <div class="browser" aria-label="Sample browser tab">
        <div class="canvas tab">${sample(s, 16)}Breno Livio<span aria-hidden="true">×</span></div>
      </div>
      <div class="canvas avatar" aria-label="Circular profile picture">${sample(s, 80)}</div>
    </div>
  </div>`).join('');

function show(index) {
    selected = (index + all.length) % all.length;
    const study = all[selected];
    const url = file(study, small);
    document.querySelector('#detail-title').textContent = study.src
        ? study.name : study.name + (small ? ' / Small icon' : ' / Full mark');
    document.querySelector('#detail-image').classList.toggle('art', study !== reference);
    document.querySelector('#detail-image').src = url;
    document.querySelector('#open-svg').href = url;
    document.querySelector('#open-svg').textContent = study === reference ? 'Open PNG' : 'Open SVG';
    if (!detail.open) detail.showModal();
}
document.querySelector('.reference').onclick = () => show(all.indexOf(reference));
document.querySelector('.original').onclick = () => show(all.indexOf(original));
concepts.querySelectorAll('.tile').forEach((tile, i) => tile.onclick = () => show(i));
document.querySelector('#next').onclick = () => show(selected + 1);
document.querySelector('#previous').onclick = () => show(selected - 1);
document.querySelector('#close').onclick = () => detail.close();
detail.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(selected - 1);
    if (event.key === 'ArrowRight') show(selected + 1);
});
detail.addEventListener('click', event => {
    if (event.target === detail) detail.close();
});

document.querySelectorAll('.switch button').forEach(button => {
    button.onclick = () => {
        for (const other of button.parentElement.children) {
            other.setAttribute('aria-pressed', String(other === button));
        }
        if (button.dataset.bg) {
            document.body.dataset.surface = button.dataset.bg;
        } else {
            small = button.dataset.variant === 'small';
            concepts.classList.toggle('small', small);
            concepts.querySelectorAll('.tile img').forEach((img, i) => img.src = file(studies[i], small));
        }
    };
});
document.querySelector('#palm-detail').onchange = event => {
    concepts.classList.toggle('zoom', event.target.checked);
};
document.querySelector('#mono').onchange = event => {
    document.body.classList.toggle('monochrome', event.target.checked);
};
