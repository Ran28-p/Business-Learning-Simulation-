document.addEventListener('click', (event) => {
    const target = event.target;
    const actionButton = target instanceof Element ? target.closest('[data-form-action]') : null;
    if (!actionButton) return;

    if (actionButton.dataset.formAction === 'print') window.print();
    else if (actionButton.dataset.formAction === 'close') window.close();
});
