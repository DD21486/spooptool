// Neon suspends the free compute once the monthly allowance is gone.
// Pages should hear that as a frozen world, not as a broken server.

function quotaError(err) {
  const status = Number(err && (err.status || err.statusCode)) || 0;
  const parts = [
    err && err.message,
    err && err.detail,
    err && err.cause && err.cause.message,
    err && err.sourceError && err.sourceError.message,
  ];
  const msg = parts.filter(Boolean).join(' ');
  return status === 402 || /exceeded the quota|status 402|\b53000\b/i.test(msg);
}

function frozenBody() {
  return {
    frozen: true,
    held: true,
    error: 'The world is frozen.',
    title: 'The world is frozen',
    message: 'The spoops are paused at the last save from Saturday evening. The free database hit its monthly limit, so the world stays offline until that allowance resets. Nothing was wiped, and training stays paused.',
    until: 'Expected back Monday, December 1.',
  };
}

function sendIfFrozen(res, err) {
  if (!quotaError(err)) return false;
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(503).json(frozenBody());
  return true;
}

module.exports = { quotaError, frozenBody, sendIfFrozen };
