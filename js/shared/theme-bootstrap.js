try {
  if (localStorage.getItem('portal_theme') === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
} catch (error) {
  console.warn('Preferensi tema awal tidak dapat dibaca.', error);
}
