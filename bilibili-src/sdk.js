// Toy loads asynchronously. A slow CDN must never block the cover or local play.
const weibaToyReady = new Promise(resolve => {
  if (window.toy || location.protocol !== 'https:') return resolve(window.toy);
  const script = document.createElement('script');
  script.src = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
  script.async = true;
  const timeout = setTimeout(() => resolve(null), 8000);
  script.onload = script.onerror = () => { clearTimeout(timeout); resolve(window.toy); };
  document.head.appendChild(script);
});
