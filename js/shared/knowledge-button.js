(function () {
  var script = document.currentScript;
  if (!script) {
    console.error('Knowledge button: script configuration is unavailable.');
    return;
  }

  var button = document.getElementById(script.dataset.buttonId);
  if (!button) return;

  button.addEventListener('click', function () {
    if (!document.querySelector('link[data-lazy-knowledge-base]')) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = new URL('../../css/knowledge-base.css', script.src).href;
      css.dataset.lazyKnowledgeBase = 'true';
      document.head.appendChild(css);
    }
    var content = window[script.dataset.contentKey];
    if (window.KnowledgeBase && content) window.KnowledgeBase.open(content);
    else console.warn('KnowledgeBase belum siap');
  });
})();
