(function () {
  var script = document.currentScript;
  if (!script) {
    console.error('Knowledge button: script configuration is unavailable.');
    return;
  }

  var button = document.getElementById(script.dataset.buttonId);
  if (!button) return;

  button.addEventListener('click', function () {
    var content = window[script.dataset.contentKey];
    if (window.KnowledgeBase && content) window.KnowledgeBase.open(content);
    else console.warn('KnowledgeBase belum siap');
  });
})();
