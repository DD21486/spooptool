// The world stays on the last clock that made it into the database.
// Page views, the arena, and the cron do not train, fight, or write over it.
// Set this to false only when play should move again. A gap longer than one
// tick is skipped instead of simulated, so the downtime does not get played back.
const HELD = false;

function worldHeld() {
  return HELD;
}

module.exports = { worldHeld, HELD };
