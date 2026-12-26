// An embedded Journal has already passed DKU OS's language picker. Carry
// that selection into the existing one-time deep-link flow before the
// language script runs. Standalone visits and explicit links keep theirs.
(() => {
  const url = new URL(location.href);
  if (url.searchParams.get('app') !== 'journal' || url.searchParams.has('lang')) return;
  const frame = window.frameElement;
  if (!frame?.closest('#tablet .os-content')) return;
  const parentRoot = frame.ownerDocument.documentElement;
  const language = parentRoot.dataset.language || parentRoot.lang;
  if (!language) return;
  const code = /^zh(?:-|$)/i.test(language) ? 'zh' : 'en';
  const original = location.href;
  url.searchParams.set('lang', code);
  history.replaceState(history.state, '', url);
  // Remove only the transient default. Preserve any navigation by the app.
  document.addEventListener('DOMContentLoaded', () => {
    if (location.href === url.href) history.replaceState(history.state, '', original);
  }, {once:true});
})();
