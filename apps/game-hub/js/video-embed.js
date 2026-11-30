/* Game Hub — local batik video, loaded after explicit user action. */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var frame = document.getElementById('gh-video-frame');
    var btn = document.getElementById('gh-video-play');
    if (!frame || !btn) return;

    btn.addEventListener('click', function () {
      var video = document.createElement('video');
      video.src = './assets/batik-video.mp4';
      video.title = 'Video pendamping Game Hub';
      video.controls = true;
      video.autoplay = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'metadata';
      frame.replaceChildren(video);
      video.play().catch(function () {});
    });
  });
})();
