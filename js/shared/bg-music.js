/* Shared background music. Game Hub is intentionally excluded. */
(function () {
  'use strict';
  if (document.documentElement.getAttribute('data-app') === 'gamehub') return;
  if (window.__BLS_BG_MUSIC__) return;
  window.__BLS_BG_MUSIC__ = true;

  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/js\/shared\/bg-music\.js(?:\?.*)?$/, '') : '../../';
  var src = base + 'assets/audio/backsound-gamelan.mp3';
  var audio = document.createElement('audio');
  audio.id = 'blsBgMusic';
  audio.loop = true;
  audio.preload = 'metadata';
  audio.src = src;
  audio.setAttribute('aria-hidden', 'true');
  document.body.appendChild(audio);

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'bls-bg-music-toggle';
  button.setAttribute('aria-label', 'Aktifkan backsound');
  button.setAttribute('aria-pressed', 'false');
  button.textContent = '🔇';
  document.body.appendChild(button);

  var enabled = localStorage.getItem('bls_bg_music') === 'on';
  function paint() {
    button.textContent = enabled ? '🔊' : '🔇';
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Matikan backsound' : 'Aktifkan backsound');
  }
  function start() {
    if (!enabled) return;
    audio.play().catch(function () {});
  }
  button.addEventListener('click', function () {
    enabled = !enabled;
    localStorage.setItem('bls_bg_music', enabled ? 'on' : 'off');
    if (enabled) start(); else audio.pause();
    paint();
  });
  window.addEventListener('storage', function (event) {
    if (event.key !== 'bls_bg_music') return;
    enabled = event.newValue === 'on';
    if (enabled) start(); else audio.pause();
    paint();
  });
  document.addEventListener('pointerdown', start, { once: true, passive: true });
  document.addEventListener('keydown', start, { once: true });
  paint();
})();
