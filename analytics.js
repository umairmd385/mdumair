// Vercel Web Analytics. The script only exists on Vercel, so other hosts skip it.
if (!/(\.github\.io|^localhost|^127\.0\.0\.1)$/.test(window.location.hostname)) {
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  var analytics = document.createElement('script');
  analytics.defer = true;
  analytics.src = '/_vercel/insights/script.js';
  document.head.appendChild(analytics);
}
