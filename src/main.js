import { addStudySwitcher } from './mirror-study.js';
import { createGiftAtlas, createGifts } from './gifts.js';
import { createLandscape } from './landscape.js';
import { createSound } from './sound.js';
import { createSpectacle } from './spectacle.js';
import './styles.css';

const byId = (id) => document.getElementById(id);
const stage = byId('stage');
const surface = byId('surface');
const canvas = byId('tree');
const replayButton = byId('replay');
const soundButton = byId('sound');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sound = createSound();
const atlas = createGiftAtlas();
const giftCanvas = byId('gifts');
const gifts = createGifts(giftCanvas, { reducedMotion: motion.matches, atlas });
const landscapeCanvas = byId('landscape');
const landscape = createLandscape(landscapeCanvas);
let spectacle;
let scattered = false;
let gesture;
let giftSpot;
let audioRequest = 0;
let audioEnabled = false;

function resize() {
  landscape.resize();
  spectacle?.resize();
  gifts.resize();
}

function setMode(next) {
  scattered = next;
  stage.dataset.mode = next ? 'scattered' : 'tree';
  surface.setAttribute('aria-pressed', String(next));
  landscape.setFallback(!spectacle, next);
  spectacle?.setScatter(next);
}

function restoreScene() {
  canvas.hidden = false;
  try {
    landscape.setAnimatedAurora(true);
    landscape.resize();
    spectacle = createSpectacle(canvas, { reducedMotion: motion.matches, atlas, landscapeCanvas });
    replayButton.hidden = false;
    stage.dataset.renderer = 'three';
  } catch (error) {
    console.warn('Three.js 星树初始化失败，已启用静态场景。', error.message);
    canvas.hidden = true;
    replayButton.hidden = true;
    stage.dataset.renderer = 'canvas';
  }
  giftCanvas.hidden = Boolean(spectacle);
  if (spectacle) gifts.dismiss();
  landscape.setAnimatedAurora(Boolean(spectacle));
  setMode(scattered);
  resize();
  if (scattered && !spectacle) launchFallbackGifts(giftSpot);
  updateVisibility();
}

function updateVisibility() {
  spectacle?.setPaused(document.hidden);
  gifts.setPaused(document.hidden);
}

restoreScene();
const sizeObserver = new ResizeObserver(resize);
sizeObserver.observe(stage);

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  spectacle?.dispose();
  spectacle = undefined;
  canvas.hidden = true;
  replayButton.hidden = true;
  stage.dataset.renderer = 'canvas';
  giftCanvas.hidden = false;
  landscape.setAnimatedAurora(false);
  landscape.setFallback(true, scattered);
  gifts.resize();
  if (scattered) launchFallbackGifts(giftSpot);
});
canvas.addEventListener('webglcontextrestored', restoreScene);
document.addEventListener('visibilitychange', updateVisibility);
function updateMotion() {
  spectacle?.setReducedMotion(motion.matches);
  gifts.setReducedMotion(motion.matches);
}
motion.addEventListener('change', updateMotion);
window.addEventListener('pagehide', (event) => {
  if (event.persisted) return;
  sizeObserver.disconnect();
  spectacle?.dispose();
  gifts.dispose();
  sound.dispose()?.catch(() => {});
});

function launchFallbackGifts(spot) {
  const x = surface.clientWidth * (spot?.x ?? 0.5);
  const y = surface.clientHeight * (spot?.y ?? 0.48);
  gifts.launch(x, y);
}

function releaseGifts(x, y) {
  updateMotion();
  setMode(!scattered);
  spectacle?.burst(x, y);
  if (scattered) {
    giftSpot = { x: x / surface.clientWidth, y: y / surface.clientHeight };
    if (!spectacle) launchFallbackGifts(giftSpot);
  } else {
    gifts.dismiss();
  }
  sound.chime();
}

surface.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  gesture = {
    id: event.pointerId,
    x: event.offsetX,
    y: event.offsetY,
    startX: event.offsetX,
    startY: event.offsetY,
    dragging: false,
  };
  surface.setPointerCapture(event.pointerId);
});

surface.addEventListener('pointermove', (event) => {
  if (!event.isPrimary) return;
  const { offsetX: x, offsetY: y } = event;
  if (event.pointerType !== 'touch') spectacle?.setPointer(x, y);
  if (gesture?.id !== event.pointerId) return;
  const dx = x - gesture.x;
  const dy = y - gesture.y;
  gesture.x = x;
  gesture.y = y;
  gesture.dragging ||= Math.hypot(x - gesture.startX, y - gesture.startY) > 8;
  if (gesture.dragging) spectacle?.rotate(dx, dy);
});

surface.addEventListener('pointerup', (event) => {
  if (gesture?.id !== event.pointerId) return;
  if (!gesture.dragging) releaseGifts(event.offsetX, event.offsetY);
  gesture = undefined;
});

surface.addEventListener('pointerleave', () => spectacle?.setPointer(null, null));
surface.addEventListener('lostpointercapture', () => { gesture = undefined; });

function releaseCentered() {
  releaseGifts(surface.clientWidth * 0.5, surface.clientHeight * 0.48);
}

surface.addEventListener('click', (event) => {
  if (event.detail === 0) releaseCentered();
});

const directions = { ArrowLeft: [-32, 0], ArrowRight: [32, 0], ArrowUp: [0, -23], ArrowDown: [0, 23] };
surface.addEventListener('keydown', (event) => {
  if (Object.hasOwn(directions, event.key)) {
    event.preventDefault();
    spectacle?.rotate(...directions[event.key]);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (!event.repeat) releaseCentered();
  }
});

replayButton.addEventListener('click', () => {
  setMode(false);
  gifts.dismiss();
  spectacle?.replay();
  sound.chime();
});

soundButton.addEventListener('click', async () => {
  audioEnabled = !audioEnabled;
  const request = ++audioRequest;
  soundButton.setAttribute('aria-pressed', String(audioEnabled));
  try {
    await sound.setEnabled(audioEnabled);
  } catch {
    if (request !== audioRequest) return;
    audioEnabled = false;
    soundButton.setAttribute('aria-pressed', 'false');
    soundButton.setAttribute('aria-label', '当前浏览器无法播放冬夜铃声');
  }
});

if (import.meta.env.DEV) addStudySwitcher();
