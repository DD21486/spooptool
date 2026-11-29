(function () {
  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function is(data) {
    return !!(data && data.frozen);
  }

  function text(data) {
    const body = data || {};
    return {
      title: body.title || 'The world is frozen',
      message: body.message || 'The spoops are paused at the last save. The world stays offline until the database answers again. Nothing was wiped, and training stays paused.',
      until: body.until || '',
    };
  }

  function html(data) {
    const copy = text(data);
    const until = copy.until
      ? '<p class="world-frozen-until">' + escapeHtml(copy.until) + '</p>'
      : '';
    return '<section class="world-frozen" role="status">' +
      '<p class="world-frozen-kicker">SpoopTool</p>' +
      '<h2>' + escapeHtml(copy.title) + '</h2>' +
      '<p>' + escapeHtml(copy.message) + '</p>' +
      until +
      '</section>';
  }

  function ensureCss() {
    if (document.getElementById('world-frozen-css')) return;
    const link = document.createElement('link');
    link.id = 'world-frozen-css';
    link.rel = 'stylesheet';
    link.href = '/css/frozen.css';
    document.head.appendChild(link);
  }

  function show(data) {
    ensureCss();
    let host = document.getElementById('world-frozen');
    if (!host) {
      host = document.createElement('div');
      host.id = 'world-frozen';
      document.body.appendChild(host);
    }
    host.innerHTML = html(data);
  }

  window.SpoopFrozen = { is: is, text: text, html: html, show: show };
})();
