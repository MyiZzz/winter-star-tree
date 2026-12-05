import { makeCardLink, readCard } from './card.js';
import { createLandscape } from './landscape.js';
import { createSound } from './sound.js';
import { createTree } from './tree.js';
import './styles.css';

const byId = (id) => document.getElementById(id);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const stage = byId('stage');
const scene = byId('scene');
const treeCanvas = byId('tree');
const scatter = byId('scatter');
const soundButton = byId('sound');
const fullscreen = byId('fullscreen');
const cardDialog = byId('card-dialog');
const cardForm = byId('card-form');
const receivedCard = byId('received-card');
const messageField = byId('message');
const cardLink = byId('card-link');
const sound = createSound();
const landscape = createLandscape(byId('landscape'), { reducedMotion: motion.matches });
let tree;
let stars = false;
let pointer;
let soundEnabled = false;
let toastTimer;

try {
  tree = createTree(treeCanvas, { reducedMotion: motion.matches });
} catch (error) {
  console.warn('三维星树初始化失败', error.message);
  treeCanvas.hidden = true;
  byId('scene-fallback').hidden = false;
  byId('scene-help').hidden = true;
  scene.removeAttribute('tabindex');
  scene.setAttribute('aria-label', '星树场景');
  document.querySelectorAll('[data-scene-action]').forEach((button) => { button.disabled = true; });
}

function announce(text) {
  const toast = byId('toast');
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function setStars(next) {
  stars = next;
  stage.dataset.mode = stars ? 'stars' : 'tree';
  scatter.setAttribute('aria-pressed', String(stars));
  byId('scatter-label').textContent = stars ? '聚回星树' : '散成星海';
  tree?.setBloom(stars);
}

function replay() {
  setStars(false);
  tree?.replay();
  sound.chime();
}

function sprinkle() {
  tree?.burst();
  sound.chime();
}

function resize() {
  landscape?.resize();
  tree?.resize();
}

const sizeObserver = new ResizeObserver(resize);
sizeObserver.observe(stage);
sizeObserver.observe(scene);
resize();

function updateMotion() {
  const paused = motion.matches || document.hidden;
  tree?.setPaused(paused);
  landscape?.setPaused(paused);
}

motion.addEventListener('change', updateMotion);
document.addEventListener('visibilitychange', updateMotion);
updateMotion();
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  sizeObserver.disconnect();
  landscape?.dispose();
  tree?.dispose();
  sound.dispose();
});

scatter.addEventListener('click', () => {
  setStars(!stars);
  sound.chime();
});
byId('replay').addEventListener('click', replay);

if (tree) {
  scene.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
    scene.setPointerCapture(event.pointerId);
  });

  scene.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.distance += Math.hypot(dx, dy);
    if (pointer.distance >= 5) tree.rotate(dx, dy);
  });

  scene.addEventListener('pointerup', (event) => {
    if (pointer?.id !== event.pointerId) return;
    if (pointer.distance < 5) sprinkle();
    pointer = undefined;
  });
  scene.addEventListener('lostpointercapture', () => { pointer = undefined; });

  const directions = { ArrowLeft: [-34, 0], ArrowRight: [34, 0], ArrowUp: [0, -26], ArrowDown: [0, 26] };
  scene.addEventListener('keydown', (event) => {
    if (Object.hasOwn(directions, event.key)) {
      event.preventDefault();
      tree.rotate(...directions[event.key]);
    } else if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      sprinkle();
    }
  });
}

soundButton.addEventListener('click', async () => {
  const next = !soundEnabled;
  soundEnabled = next;
  soundButton.setAttribute('aria-pressed', String(next));
  try {
    await sound.setEnabled(next);
  } catch {
    if (soundEnabled !== next) return;
    soundEnabled = false;
    soundButton.setAttribute('aria-pressed', 'false');
    announce('当前浏览器无法播放铃声。');
  }
});

if (document.fullscreenEnabled && stage.requestFullscreen) {
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.requestFullscreen();
    } catch {
      announce('当前浏览器无法进入全屏。');
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? '退出全屏' : '全屏';
    fullscreen.setAttribute('aria-label', label);
    fullscreen.title = label;
  });
}

byId('write').addEventListener('click', () => {
  byId('card-title').textContent = '写一封冬夜贺卡';
  receivedCard.hidden = true;
  cardForm.hidden = false;
  cardDialog.showModal();
});
byId('close-card').addEventListener('click', () => cardDialog.close());
byId('open-sky').addEventListener('click', () => {
  cardDialog.close();
  replay();
});

const shareResult = byId('share-result');
const shareMessage = byId('share-message');
const preview = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const shareHint = preview ? '这是本地预览链接，只能在本机打开。' : '';

cardForm.addEventListener('input', () => {
  messageField.setCustomValidity('');
  shareResult.hidden = true;
});
cardForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const link = makeCardLink(location.href, byId('recipient').value, messageField.value);
  if (!link) {
    messageField.setCustomValidity('请写一句祝福。');
    messageField.reportValidity();
    return;
  }
  cardLink.value = link;
  shareMessage.textContent = shareHint;
  shareResult.hidden = false;
  cardLink.focus();
  cardLink.select();
});
byId('copy-card').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(cardLink.value);
    shareMessage.textContent = ['已复制。', shareHint].filter(Boolean).join(' ');
  } catch {
    cardLink.focus();
    cardLink.select();
    shareMessage.textContent = '已选中链接，可以手动复制。';
  }
});

const incoming = readCard(location.hash);
if (incoming) {
  byId('card-title').textContent = '一封寄给你的冬夜贺卡';
  byId('received-to').textContent = incoming.to ? `致 ${incoming.to}` : '';
  byId('received-to').hidden = !incoming.to;
  byId('received-message').textContent = incoming.message;
  receivedCard.hidden = false;
  cardForm.hidden = true;
  cardDialog.showModal();
}
