const $ = id => document.getElementById(id);
const cameras = [...document.querySelectorAll('.camera')];
let audio;

// Synth shutter: used only if shutter.mp3 is missing
function burst(at, length, freq, volume) {
  const buf = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const src = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  src.buffer = buf;
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = .8;
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(audio.destination);
  src.start(audio.currentTime + at);
}

function synth() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  burst(0, .035, 3500, 1.6);   // mirror up
  burst(.01, .06, 900, 1);     // body thud
  burst(.11, .045, 2600, 1.3); // curtain close
}

// Accepts 1.jpg, 1.jpeg, 1.png or 1.JPG
function loadPhoto(img, path) {
  const base = path.replace(/\.\w+$/, '');
  const list = [path, ...['jpg', 'jpeg', 'png', 'JPG'].map(e => base + '.' + e)];
  img.onerror = () => { if (list.length) img.src = list.shift(); };
  img.src = list.shift();
}

function click() {
  const snap = $('snap');
  snap.currentTime = 0;
  snap.play().catch(synth);
}

const music = $('music');
const startAt = () => music.dataset.start.split(':').reduce((t, n) => t * 60 + Number(n), 0);

function playMusic() {
  const seek = () => { music.currentTime = startAt(); };
  if (music.readyState) seek();
  else music.addEventListener('loadedmetadata', seek, { once: true });
  music.play().then(() => { $('mute').hidden = false; }).catch(() => {});
}
music.onended = playMusic;
$('mute').onclick = () => {
  music.muted = !music.muted;
  $('mute').classList.toggle('off', music.muted);
};

$('envelope').onclick = () => {
  $('envelope').classList.add('open');
  playMusic();
  setTimeout(() => { $('start').hidden = true; $('main').hidden = false; }, 800);
};

cameras.forEach(cam => cam.onclick = () => {
  cam.classList.add('snapping');
  setTimeout(() => cam.classList.remove('snapping'), 600);
  click();
  $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
  const pic = $('picture');
  pic.style.backgroundImage = '';
  pic.textContent = cam.dataset.emoji;
  const img = new Image();
  img.onload = () => { pic.textContent = ''; pic.style.backgroundImage = `url("${img.src}")`; };
  loadPhoto(img, cam.dataset.photo);
  $('letter').replaceChildren(cam.querySelector('template').content.cloneNode(true));
  cam.classList.add('done');
  $('shot').showModal();
});

$('close').onclick = () => $('shot').close();
$('shot').onclose = () => {
  $('surprise').hidden = !cameras.every(c => c.classList.contains('done'));
};

$('surprise').onclick = () => { $('finale').hidden = false; fireworks(); };

// "No" always runs away
let tries = 0;
function dodge(e) {
  e.preventDefault();
  const no = $('no'), pad = 12;
  no.style.position = 'fixed';
  $('finale').appendChild(no);
  no.style.left = pad + Math.random() * (innerWidth - no.offsetWidth - pad * 2) + 'px';
  no.style.top = pad + Math.random() * (innerHeight - no.offsetHeight - pad * 2) + 'px';
  $('yes').style.transform = `scale(${Math.min(1.8, 1 + ++tries * .12)})`; // Yes grows
}
['pointerenter', 'pointerdown', 'click'].forEach(t => $('no').addEventListener(t, dodge));

// "Yes": hearts rain and your 4 photos drop in
$('yes').onclick = () => {
  $('yes').hidden = $('no').hidden = true;
  $('answer').hidden = false;
  cameras.forEach((cam, i) => {
    const img = new Image();
    img.alt = '';
    img.style.animationDelay = i * .35 + 's';
    img.onload = () => $('strip').children[i].replaceWith(img);
    $('strip').appendChild(document.createElement('span')).textContent = cam.dataset.emoji;
    loadPhoto(img, cam.dataset.photo);
  });
  for (let i = 0; i < 60; i++) {
    const heart = $('finale').appendChild(document.createElement('i'));
    heart.className = 'heart';
    heart.textContent = ['❤️', '💖', '💕'][i % 3];
    heart.style.left = Math.random() * 100 + '%';
    heart.style.animationDelay = Math.random() * 3 + 's';
  }
};

function fireworks() {
  const c = $('sky'), g = c.getContext('2d');
  c.width = innerWidth; c.height = innerHeight;
  let dots = [], f = 0;
  (function draw() {
    if (f++ % 35 === 0) {
      const x = Math.random() * c.width, y = Math.random() * c.height * .6, h = Math.random() * 360;
      for (let i = 0; i < 50; i++) {
        const a = i / 50 * 6.28, v = 1 + Math.random() * 3;
        dots.push({ x, y, h, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60 });
      }
    }
    g.clearRect(0, 0, c.width, c.height);
    dots = dots.filter(p => p.life-- > 0);
    for (const p of dots) {
      p.x += p.vx; p.y += p.vy; p.vy += .03;
      g.fillStyle = `hsla(${p.h},90%,65%,${p.life / 60})`;
      g.fillRect(p.x, p.y, 3, 3);
    }
    requestAnimationFrame(draw);
  })();
}
