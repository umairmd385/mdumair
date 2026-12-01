// Runs before the stylesheet so the page never flashes the wrong theme.
try {
  var saved = localStorage.getItem('portfolio-theme');
  if (saved !== 'midnight' && saved !== 'arctic') saved = window.matchMedia('(prefers-color-scheme: light)').matches ? 'arctic' : 'midnight';
  document.documentElement.dataset.theme = saved;
} catch (error) {}
