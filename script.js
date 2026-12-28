const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(!nav.classList.contains('open'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
const links = [...nav.querySelectorAll('a')];
function updateNav() {
  const current = links.findLast(link => document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * .35);
  links.forEach(link => {
    if (link === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', updateNav, {passive:true});
updateNav();

function choices(selector, select) {
  const buttons = document.querySelectorAll(selector + ' button');
  buttons.forEach((button, index) => button.onclick = () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
    select(index, button);
  });
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Re-arm only well outside the viewport so an animated heading can't retrigger itself.
const enter = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) entry.target.classList.add('arrived');
}, {rootMargin:'12px 0px'});
const reset = new IntersectionObserver(entries => {
  for (const entry of entries) if (!entry.isIntersecting) entry.target.classList.remove('arrived');
}, {rootMargin:'96px 0px'});
document.querySelectorAll('.block>h2,.tools,.timeline article,footer .wrap').forEach(el => {
  enter.observe(el);
  reset.observe(el);
});

const dialog = document.querySelector('dialog');
function rotate(container, advance, delay, name) {
  const control = container.querySelector('.auto');
  let paused = reduced.matches;
  let timer;
  function update() {
    control.textContent = paused ? '▶' : 'Ⅱ';
    control.setAttribute('aria-label', (paused ? '继续' : '暂停') + name + '轮播');
  }
  let visible = false;
  function restart() {
    clearInterval(timer);
    if (!paused && visible && !document.hidden) timer = setInterval(() => {
      if (!document.querySelector("dialog[open]") && !(matchMedia('(hover:hover)').matches && container.matches('.gallery:hover, .art:has(button:hover)'))) advance(1);
    },delay);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .2;
    restart();
  }, {threshold:.2}).observe(container);
  control.onclick = () => { paused = !paused; update(); };
  container.addEventListener('click',restart);
  let start;
  container.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  container.addEventListener('touchend', e => {
    if (!start) return;
    const end = e.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(42, 1.5 * Math.abs(end.clientY - start.clientY))) {
      advance(dx < 0 ? 1 : -1);
      restart();
    }
  });
  document.addEventListener('visibilitychange',restart);
  update();
}

// Eye rectangles in the original three 724 px frames.
const poses = [
  ['举着烧瓶', [261,296,85,75], [417,288,70,73]],
  ['手持分子模型', [269,264,87,78], [432,261,85,77]],
  ['戴耳机写代码', [230,308,74,74], [375,299,86,76]]
];
const portrait = document.getElementById('portrait');
const questions = [
  ['只给起点，反应会去哪儿？','#research'],
  ['溶剂进入膜后，孔道会变吗？','#polymer'],
  ['听到好句子，怎么留下来？','#products']
];
const poseButtons = [...document.querySelectorAll('.switcher button')];
let pose = 0;
function showPose(index) {
  pose = index;
  const thought = document.getElementById('thought');
  [thought.textContent, thought.href] = questions[index];
  poseButtons.forEach((b,i) => b.setAttribute('aria-pressed', i === index));
  portrait.style.backgroundPosition = index * 50 + '% 0';
  portrait.setAttribute('aria-label', poses[index][0] + '的小科学家');
  [...portrait.children].forEach((eye,i) => {
    const [x,y,w,h] = poses[index][i+1].map(v => v/7.24 + '%');
    Object.assign(eye.style,{left:x,top:y,width:w,height:h});
  });
  if (!reduced.matches) portrait.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
}
poseButtons.forEach((b,i) => b.onclick = () => showPose(i));
showPose(0);
rotate(document.querySelector('.art'), step => showPose((pose+step+poses.length)%poses.length), 5600, '角色');
function look(x=0,y=0) {
  const d = Math.max(125, Math.hypot(x,y));
  portrait.style.setProperty('--look-x', 35*x/d+'%');
  portrait.style.setProperty('--look-y', 18*y/d+'%');
}
document.addEventListener('pointermove', e => {
  if (reduced.matches || e.pointerType === 'touch' || scrollY > innerHeight) return;
  const r = portrait.getBoundingClientRect();
  look(e.clientX-r.left-r.width*.5,e.clientY-r.top-r.height*.44);
});
document.documentElement.addEventListener('pointerleave', () => look());

// Schematic only. Grow connected clusters from a single source, without unpublished coordinates.
const graph = document.querySelector('#graph');
const hubs = [[252,191],[184,143],[107,157],[55,88],[164,60],[256,86],[328,129],[367,57],[432,109],[503,61],[460,194],[360,214],[407,281],[507,310],[314,332],[243,278],[177,326],[120,257],[50,306],[69,214]];
const routes = [
  [0,5,6,7,8,9], [0,6,11,10], [0,11,12,13], [0,15,14],
  [0,15,16,17,18], [0,1,2,3], [0,6,5,4]
];
const letters = 'ABCDEFG';
let seed = 32;
const rand = () => (seed = seed*16807 % 2147483647)/2147483647;
const segment = (a,b) => 'M'+a+'L'+b;
const dot = (p,r) => '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'"/>';
let edges='', nodes='';
hubs.forEach((hub,i) => {
  hubs.slice(i+1).forEach(p => {
    if (Math.hypot(hub[0]-p[0],hub[1]-p[1])<118) edges += segment(hub,p);
  });
  let previous = hub;
  const count = i ? 7+Math.floor(rand()*7) : 0;
  for (let j=0;j<count;j++) {
    const angle = (j+rand()*.65)*Math.PI*2/count;
    const radius = 17 + rand()*36;
    const point = [Math.round(hub[0]+radius*Math.cos(angle)),Math.round(hub[1]+radius*Math.sin(angle))];
    edges += segment(hub,point);
    if (j && rand()>.27) edges += segment(previous,point);
    nodes += dot(point,(1.7+rand()*2.7).toFixed(1));
    previous = point;
  }
});
graph.innerHTML = '<path class="edges" d="'+edges+'"/><g class="satellites">'+nodes+'</g><g class="hubs">'+hubs.map(p=>dot(p,6)).join('')+'</g>'+
  routes.map((route,i) => {
    const [x,y] = hubs[route.at(-1)];
    const labelY = y + (y<160 ? -28 : 34);
    return '<g class="branch"><path pathLength="1" d="M'+route.map(n=>hubs[n]).join('L')+'"/>'+
      route.slice(1).map(n=>dot(hubs[n],6)).join('')+
      '<text x="'+x+'" y="'+labelY+'">'+letters[i]+'</text></g>';
  }).join('')+
  '<g class="origin">'+dot(hubs[0],13)+'<text x="217" y="223">起点</text></g>';
const paths = document.getElementById('paths');
const branches = [...graph.querySelectorAll('.branch')];
const allPaths = document.getElementById('all-paths');
allPaths.onclick = () => trace(-1);
let routeIndex = 0;
function trace(index) {
  routeIndex = index;
  allPaths.setAttribute('aria-pressed', index === -1);
  branches.forEach((branch,i) => {
    branch.classList.toggle('traced',index === -1 || i === index);
    paths.children[i].setAttribute('aria-pressed', i === index);
  });
  document.getElementById('route-label').textContent = index === -1 ? '一个初始结构 · 七条候选路径' : '路径 '+letters[index]+'　从同一起点出发，经过 '+(routes[index].length-2)+' 个中间节点';
}
routes.forEach((route,i) => {
  const button = document.createElement('button');
  button.textContent = letters[i];
  button.setAttribute('aria-label','路径 '+letters[i]);
  button.onclick = () => trace(i);
  paths.append(button);
});
trace(0);
rotate(document.querySelector('.network'), step => trace(((routeIndex < 0 && step < 0 ? 0 : routeIndex)+step+routes.length)%routes.length), 3200, '路径');

document.querySelectorAll('.gallery:not(.workflow)').forEach(gallery => {
  const slides = gallery.querySelectorAll('.slide img');
  let current = 0;
  function moveSlide(step) {
    slides[current].hidden = true;
    current = (current + step + slides.length) % slides.length;
    slides[current].hidden = false;
    gallery.querySelector('output').value = '0'+(current+1)+' / 0'+slides.length+'　'+slides[current].alt;
  }
  gallery.querySelector('.gallery-bar button:first-child').onclick = () => moveSlide(-1);
  gallery.querySelector('.gallery-bar button:last-child').onclick = () => moveSlide(1);
  rotate(gallery, moveSlide, 6800, '图集');
});
document.querySelectorAll('.wall button,.slide').forEach(button => {
  button.onclick = () => {
    const img = button.querySelector('img:not([hidden])');
    dialog.querySelector('img').src = img.src;
    dialog.querySelector('img').alt = img.alt;
    dialog.querySelector('p').textContent = img.alt;
    dialog.showModal();
    dialog.querySelector('.image-view').scrollTo(0, 0);
  };
});
dialog.onclick = e => { if (e.target !== dialog.querySelector('img')) dialog.close(); };
// CatalystFlow: runs at ≥95% of the candidate pool maximum, by round (1–40).
// Data order: Suzuki, Buchwald_sub4. Rows: final, random.
const counts = [
  [
    [6,12,14,16,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19,19],
    [0,0,0,0,0,1,1,4,4,4,4,4,4,4,4,4,4,4,4,5,5,5,5,6,7,8,8,8,8,9,9,9,9,9,10,10,11,11,12,12]
  ],
  [
    [0,0,0,0,0,0,3,3,5,8,10,13,14,16,17,18,18,18,18,18,18,18,18,18,19,20,20,20,20,20,20,20,20,20,20,20,20,20,20,20],
    [0,0,1,2,2,2,2,2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7]
  ],
];
const slider = document.getElementById('round');
const bars = document.querySelectorAll('#results meter');
let dataset = 0;
function updateMetrics() {
  const [model, random] = counts[dataset].map(row => row[slider.value - 1] * 5);
  document.getElementById("rate").textContent = model + "%";
  document.getElementById("delta").textContent = model === random ? "与随机搜索持平" : "比随机搜索" + (model > random ? "高 " : "低 ") + Math.abs(model-random) + " 个百分点";
  document.getElementById('count').value = slider.value;
  bars.forEach((bar, i) => {
    bar.value = counts[dataset][i][slider.value - 1];
    bar.nextElementSibling.textContent = bar.value + '/20';
  });
}
choices('#datasets', index => {
  dataset = index;
  updateMetrics();
});
slider.oninput = updateMetrics;
updateMetrics();

// Suzuki test pool. Fixed substrate pair. Rows: KOH, NaHCO3, LiOtBu. Columns match the table.
const boards = [
  ['三苯基膦', [83.21,94.13,93.46,87.84,86.31,93.09,92.33,94.70,95.49]],
  ['三叔丁基膦', [80.91,91.28,56.56,77.27,90.21,9.76,85.92,98.42,88.33]],
  ['三(2-甲基苯基)膦', [86.40,86.97,82.14,86.82,78.90,62.61,99.90,88.64,82.58]]
];
const challenge = document.getElementById('challenge');
const cells = [];
const bases = ['氢氧化钾','碳酸氢钠','叔丁醇锂'];
const solvents = [...challenge.querySelectorAll('th[scope=col]')].map(th => th.textContent);
const feedback = document.getElementById('feedback');
const gameResult = challenge.querySelector('.game-result');
const turn = document.getElementById('turn');
let board = 0;
let attempts = 0;
const threshold = 99.9 * .95;
function startBoard() {
  attempts = 0;
  gameResult.hidden = true;
  document.getElementById('ligand').textContent = '配体 · ' + boards[board][0];
  turn.textContent = '剩余 3 次';
  feedback.textContent = '选一组条件，看看产率有多高。';
  cells.forEach(button => {
    button.disabled = false;
    button.textContent = '？';
    button.className = '';
    button.removeAttribute('aria-description');
  });
}
function tryCell(button, label) {
  const values = boards[board][1];
  const value = values[cells.indexOf(button)];
  const hit = value >= threshold;
  attempts++;
  button.disabled = true;
  button.className = 'chosen';
  button.textContent = value.toFixed(2) + '%';
  button.setAttribute('aria-description', '产率 ' + button.textContent);
  feedback.textContent = label + '，产率 ' + button.textContent + '。';
  turn.textContent = '剩余 ' + (3 - attempts) + ' 次';
  if (!hit && attempts < 3) return;
  turn.textContent = hit ? '第 ' + attempts + ' 次达标' : '本轮未达标';
  const winner = values.findIndex(y => y >= threshold);
  cells.forEach((cell,i) => {
    cell.disabled = true;
    cell.textContent = values[i].toFixed(2) + '%';
    cell.setAttribute('aria-description', '产率 ' + cell.textContent);
  });
  cells[winner].classList.add('hit');
  feedback.textContent += hit ? '找到达标组合了！' :
    '达标组合为' + cells[winner].getAttribute('aria-label') + '，产率 ' + cells[winner].textContent + '。';
  gameResult.hidden = false;
}
bases.forEach(base => {
  const row = challenge.querySelector('tbody').insertRow();
  const heading = document.createElement('th');
  heading.scope = 'row';
  heading.textContent = base;
  row.append(heading);
  solvents.forEach(solvent => {
    const button = document.createElement('button');
    const label = base + ' + ' + solvent;
    button.setAttribute('aria-label',label);
    button.onclick = () => tryCell(button,label);
    row.insertCell().append(button);
    cells.push(button);
  });
});
document.getElementById('hits').textContent = counts[0][0][2];
document.getElementById('baseline').textContent = counts[0][1][2];
document.getElementById('try-search').onclick = () => {
  startBoard();
  challenge.showModal();
};
document.getElementById('next-board').onclick = () => {
  board = (board+1) % boards.length;
  startBoard();
  cells[0].focus({preventScroll:true});
};

const otherQuotes = document.getElementById('other-quotes').content.children;
const excerpts = [
  ['08:16', document.querySelector('blockquote').textContent],
  ['12:03', otherQuotes[0].textContent],
  ['21:40', otherQuotes[1].textContent]
];
const wave = document.getElementById('wave');
let quote = 0;
function showQuote() {
  document.querySelector('.quote time').textContent = excerpts[quote][0];
  document.querySelector('blockquote').textContent = excerpts[quote][1];
  wave.replaceChildren();
  for (let i = 0; i < 23; i++) {
    const bar = document.createElement('i');
    bar.style.height = 5 + 26 * Math.abs(Math.cos(i * .76 + quote) * Math.sin(.48 * i)) + 'px';
    wave.append(bar);
  }
}
document.getElementById('next-quote').onclick = () => {
  quote = (quote + 1) % excerpts.length;
  showQuote();
};
showQuote();

const demo = document.querySelector('video');
const play = document.querySelector('.play');
const videoError = document.querySelector('.video-error');
function launchDemo(seconds) {
  play.hidden = true;
  demo.hidden = false;
  videoError.hidden = true;
  if (seconds !== undefined) demo.currentTime = seconds;
  demo.play().catch(error => {
    if (error.name !== 'AbortError') videoError.hidden = false;
  });
}
demo.hidden = true;
play.hidden = false;
play.onclick = () => launchDemo(0);
demo.onplaying = () => { videoError.hidden = true; };
demo.onended = () => { demo.hidden = true; play.hidden = false; };
document.querySelectorAll('[data-seek]').forEach(button => {
  button.onclick = () => launchDemo(Number(button.dataset.seek));
});

const measures = [
  ['血压','mmHg',[[119,115,121,117,122,116,118],[78,75,79,73,77,74,76]]],
  ['空腹血糖','mmol/L',[[5.1,5.4,5.3,5.6,5.2,5.3,5.2]]],
  ['总胆固醇','mmol/L',[[4.8,4.7,4.9,4.6,4.5,4.7,4.5]]]
];
function renderMeasure(index) {
  const [name, unit, series] = measures[index];
  const min = Math.min(...series.flat());
  const range = Math.max(...series.flat())-min;
  const trend = document.getElementById('trend');
  document.getElementById('measure-name').textContent = name+' · 最近 7 次';
  document.getElementById('value').textContent = series.map(row=>row.at(-1)).join(' / ');
  document.getElementById('unit').textContent = unit;
  trend.setAttribute('aria-label', name+'示例，最近七次数据 '+series.map(row=>row.join('、')).join(' 和 '));
  trend.innerHTML = series.map(row=>{
    const pts = row.map((v,i)=>[6+i*38,62-(v-min)/range*52]);
    return '<g><path d="M'+pts.join('L')+'"/>'+pts.map(pt=>dot(pt,3.7)).join('')+'</g>';
  }).join('');
}
choices('#measures',renderMeasure);
renderMeasure(0);
