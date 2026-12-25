// A standalone preview can navigate between screens. A tablet frame only needs its own data.
(() => {
  const app = parent === window ? null : new URLSearchParams(location.search).get('app');
  // Request app styles alongside the screen script, before its first layout.
  if (app) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = './tablet/apps.css';
    document.head.append(style);
  }
  const load = name => {
    const script = document.createElement('script');
    script.async = false;
    script.src = './community/' + name + '.js';
    script.onerror = () => {
      document.getElementById('main').textContent = 'Could not load this app. Check the campus installation and reload.';
    };
    document.head.append(script);
  };
  if (!app || app === 'home') load('campusMesh');
  if (!app || app === 'professors') load('facultySeed');
  if (app === 'calendar' || app === 'events') {
    load('schedule');
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = './tablet/calendar.css';
    document.head.append(style);
  }
  load('app');
})();
