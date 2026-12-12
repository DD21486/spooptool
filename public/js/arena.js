(function () {
  const pit = document.getElementById('arena-pit');
  const actorsEl = document.getElementById('arena-actors');
  const linesEl = document.getElementById('arena-lines');
  const fxEl = document.getElementById('arena-fx');
  const rosterEl = document.getElementById('arena-roster');
  const banner = document.getElementById('arena-banner');
  const statusEl = document.getElementById('arena-status');
  const countdownEl = document.getElementById('arena-countdown');
  const resultsEl = document.getElementById('arena-results');
  const waitEl = document.getElementById('arena-wait');
  const recapEl = document.getElementById('arena-recap');
  const waitClock = document.getElementById('arena-wait-clock');
  const waitWhen = document.getElementById('arena-wait-when');
  const oddsEl = document.getElementById('arena-odds');
  const oddsList = document.getElementById('arena-odds-list');
  const oddsChart = document.getElementById('arena-odds-chart');

  const PACE = 0.55;
  const ARENA_SPEED = 1.5;
  const PK_SPEED = 2;

  let bout = null;
  let playing = false;
  let raf = 0;
  let playOrigin = 0;
  let playFrom = 0;
  let shownHit = 0;
  let shownDeath = 0;
  let shownPhase = 0;
  let rageShown = false;
  let nightDone = null;
  let onFightDone = null;
  let tourneyBusy = false;
  let tourneyToken = 0;
  let tourneySettleAt = 0;
  let clockOffset = 0;
  let worldNowMs = 0;
  let simMode = false;
  let nextAtMs = 0;
  let recapAt = '';
  let recapStatus = '';
  const LOG_KEY = 'spoop-arena-log';
  let logHidden = false;
  try { logHidden = localStorage.getItem(LOG_KEY) === 'off'; } catch (err) { logHidden = false; }
  let nextLabel = '';
  let nextTitle = 'Tournament';
  let nextKind = '';
  let oddsBoard = null;
  let oddsTrail = [];
  let oddsMarkup = '';
  let oddsChartSig = '';
  let nextDetail = '';
  let fetchingNight = false;
  let retryAt = 0;
  const SEEN = 'spoop-arena-seen';
  const SEEN_PK = 'spoop-arena-pk-seen';
  const actors = new Map();
  const SPR = { ox: 6, width: 28, height: 24 };
  const WEAPON_GLOW = {
    crude: { color: '#c5ccd4', a: '0px', b: '0px' },
    worn: { color: '#f4f4f4', a: '1px', b: '2px' },
    standard: { color: '#3dff4a', a: '1px', b: '3px' },
    fine: { color: '#4aa3ff', a: '1px', b: '4px' },
    sharpened: { color: '#c084fc', a: '2px', b: '5px' },
    tempered: { color: '#ff8a1a', a: '2px', b: '7px' },
    masterwork: { color: '#ffe38a', a: '3px', b: '9px' },
  };
  const waitKicker = document.getElementById('arena-wait-kicker');
  const replayBtn = document.getElementById('arena-replay');
  const loadoutEl = document.createElement('div');
  loadoutEl.id = 'arena-loadout';
  loadoutEl.className = 'arena-loadout';
  loadoutEl.hidden = true;
  loadoutEl.setAttribute('aria-hidden', 'true');
  document.body.appendChild(loadoutEl);
  let loadoutId = '';
  const SOUND_KEY = 'spoop-arena-sound';
  const fightMusic = new Audio('/audio/fight_music.mp3');
  fightMusic.loop = true;
  fightMusic.preload = 'auto';
  const victoryMusic = new Audio('/audio/victory.mp3');
  victoryMusic.preload = 'auto';
  const hitVoices = [];
  for (let i = 0; i < 8; i++) {
    const voice = new Audio('/audio/hit.mp3');
    voice.preload = 'auto';
    hitVoices.push(voice);
  }
  let hitVoice = 0;
  const fireVoices = [];
  for (let i = 0; i < 2; i++) {
    const voice = new Audio('/audio/dragon-fire.ogg');
    voice.preload = 'auto';
    fireVoices.push(voice);
  }
  let fireVoice = 0;
  const missVoices = [];
  for (let i = 0; i < 6; i++) {
    const voice = new Audio('/audio/miss.mp3');
    voice.preload = 'auto';
    missVoices.push(voice);
  }
  let missVoice = 0;
  const bowVoices = [];
  for (let i = 0; i < 4; i++) {
    const voice = new Audio('/audio/longbow.ogg');
    voice.preload = 'auto';
    bowVoices.push(voice);
  }
  let bowVoice = 0;
  const introVoices = [];
  for (let i = 0; i < 2; i++) {
    const voice = new Audio('/audio/fang-intro.ogg');
    voice.preload = 'auto';
    introVoices.push(voice);
  }
  let introVoice = 0;
  const chargeVoices = [];
  for (let i = 0; i < 2; i++) {
    const voice = new Audio('/audio/brutus-charge.ogg');
    voice.preload = 'auto';
    chargeVoices.push(voice);
  }
  let chargeVoice = 0;
  const magicVoices = [];
  for (let i = 0; i < 4; i++) {
    const voice = new Audio('/audio/magic-atk.ogg');
    voice.preload = 'auto';
    magicVoices.push(voice);
  }
  let magicVoice = 0;
  const moleVoices = [];
  for (let i = 0; i < 2; i++) {
    const voice = new Audio('/audio/mole-atk.ogg');
    voice.preload = 'auto';
    moleVoices.push(voice);
  }
  let moleVoice = 0;
  let soundT = 0;
  let musicMode = 'off';
  let soundOn = true;
  try { soundOn = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (err) { /* private mode */ }

  function syncMute() {
    fightMusic.muted = !soundOn;
    victoryMusic.muted = !soundOn;
    fireVoices.forEach(function (audio) { audio.muted = !soundOn; });
    missVoices.forEach(function (audio) { audio.muted = !soundOn; });
    bowVoices.forEach(function (audio) { audio.muted = !soundOn; });
    introVoices.forEach(function (audio) { audio.muted = !soundOn; });
    chargeVoices.forEach(function (audio) { audio.muted = !soundOn; });
    magicVoices.forEach(function (audio) { audio.muted = !soundOn; });
    moleVoices.forEach(function (audio) { audio.muted = !soundOn; });
  }

  function stopFightMusic() {
    fightMusic.pause();
    fightMusic.currentTime = 0;
    if (musicMode === 'fight') musicMode = 'off';
  }

  function playFightMusic(fromStart) {
    syncMute();
    victoryMusic.pause();
    victoryMusic.currentTime = 0;
    if (fromStart || musicMode !== 'fight') fightMusic.currentTime = 0;
    musicMode = 'fight';
    const pending = fightMusic.play();
    if (pending) pending.catch(function () {});
  }

  function playVictoryMusic() {
    syncMute();
    fightMusic.pause();
    fightMusic.currentTime = 0;
    victoryMusic.currentTime = 0;
    musicMode = 'victory';
    const pending = victoryMusic.play();
    if (pending) pending.catch(function () {});
  }

  function primeTrack(audio, active) {
    if (active) {
      if (!audio.paused) return;
      const pending = audio.play();
      if (pending) pending.catch(function () {});
      return;
    }
    if (audio.dataset.primed || !audio.paused) return;
    const volume = audio.volume;
    audio.volume = 0;
    const pending = audio.play();
    if (!pending) return;
    pending.then(function () {
      const stillActive = (audio === fightMusic && musicMode === 'fight') || (audio === victoryMusic && musicMode === 'victory');
      if (!stillActive) {
        audio.pause();
        audio.currentTime = 0;
      }
      audio.volume = volume;
      audio.dataset.primed = '1';
    }).catch(function () {
      audio.volume = volume;
    });
  }

  const HIT_CUT = 0.53;

  function playHitSound(lethal) {
    if (!soundOn) return;
    const audio = hitVoices[hitVoice];
    hitVoice = (hitVoice + 1) % hitVoices.length;
    audio.pause();
    audio.currentTime = 0;
    audio.playbackRate = 0.86 + Math.random() * 0.3;
    audio.volume = 0.45 + Math.random() * 0.5;
    const gen = (Number(audio.dataset.gen) || 0) + 1;
    audio.dataset.gen = String(gen);
    audio.dataset.cut = lethal ? '' : '1';
    const pending = audio.play();
    if (pending) pending.catch(function () {});
    if (!lethal) watchHitCut(audio, gen);
  }

  function watchHitCut(audio, gen) {
    function step() {
      if (audio.dataset.gen !== String(gen) || audio.dataset.cut !== '1') return;
      if (audio.currentTime >= HIT_CUT) {
        audio.pause();
        return;
      }
      if (!audio.paused) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function playMissSound() {
    if (!soundOn) return;
    const audio = missVoices[missVoice];
    missVoice = (missVoice + 1) % missVoices.length;
    audio.pause();
    audio.currentTime = 0;
    audio.playbackRate = 0.86 + Math.random() * 0.3;
    audio.volume = 0.4 + Math.random() * 0.45;
    const pending = audio.play();
    if (pending) pending.catch(function () {});
  }

  function playBowSound() {
    if (!soundOn) return;
    const audio = bowVoices[bowVoice];
    bowVoice = (bowVoice + 1) % bowVoices.length;
    audio.pause();
    audio.currentTime = 0;
    audio.playbackRate = 0.9 + Math.random() * 0.2;
    audio.volume = 0.55 + Math.random() * 0.35;
    const pending = audio.play();
    if (pending) pending.catch(function () {});
  }

  function playIntroSound() {
    if (!soundOn) return;
    const audio = introVoices[introVoice];
    introVoice = (introVoice + 1) % introVoices.length;
    audio.pause();
    audio.currentTime = 0;
    audio.playbackRate = 0.86 + Math.random() * 0.3;
    audio.volume = 0.25 + Math.random() * 0.2;
    const pending = audio.play();
    if (pending) pending.catch(function () {});
  }

  function playPooled(list, cursor, volume) {
    if (!soundOn) return cursor;
    const audio = list[cursor];
    cursor = (cursor + 1) % list.length;
    audio.pause();
    audio.currentTime = 0;
    audio.playbackRate = 1;
    audio.volume = volume;
    const pending = audio.play();
    if (pending) pending.catch(function () {});
    return cursor;
  }

  function playChargeSound() {
    chargeVoice = playPooled(chargeVoices, chargeVoice, 0.9);
  }

  function playMagicSound() {
    magicVoice = playPooled(magicVoices, magicVoice, 0.62);
  }

  function playMoleSound() {
    moleVoice = playPooled(moleVoices, moleVoice, 0.85);
  }

  function playFireSound() {
    if (!soundOn) return;
    const audio = fireVoices[fireVoice];
    fireVoice = (fireVoice + 1) % fireVoices.length;
    audio.pause();
    audio.currentTime = 0;
    audio.volume = 0.85;
    const pending = audio.play();
    if (pending) pending.catch(function () {});
  }

  function primeHits() {
    hitVoices.forEach(function (audio) {
      if (audio.dataset.primed) return;
      const volume = audio.volume;
      audio.volume = 0;
      const pending = audio.play();
      if (!pending) return;
      pending.then(function () {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = volume;
        audio.playbackRate = 1;
        audio.dataset.primed = '1';
      }).catch(function () {
        audio.volume = volume;
      });
    });
  }

  function primeMisses() {
    missVoices.forEach(function (audio) {
      if (audio.dataset.primed) return;
      const volume = audio.volume;
      audio.volume = 0;
      const pending = audio.play();
      if (!pending) return;
      pending.then(function () {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = volume;
        audio.playbackRate = 1;
        audio.dataset.primed = '1';
      }).catch(function () {
        audio.volume = volume;
      });
    });
  }

  function primeBows() {
    bowVoices.forEach(function (audio) {
      if (audio.dataset.primed) return;
      const volume = audio.volume;
      audio.volume = 0;
      const pending = audio.play();
      if (!pending) return;
      pending.then(function () {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = volume;
        audio.playbackRate = 1;
        audio.dataset.primed = '1';
      }).catch(function () {
        audio.volume = volume;
      });
    });
  }

  function primeIntros() {
    introVoices.forEach(function (audio) {
      if (audio.dataset.primed) return;
      const volume = audio.volume;
      audio.volume = 0;
      const pending = audio.play();
      if (!pending) return;
      pending.then(function () {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = volume;
        audio.playbackRate = 1;
        audio.dataset.primed = '1';
      }).catch(function () {
        audio.volume = volume;
      });
    });
  }

  function primeFires() {
    fireVoices.forEach(function (audio) {
      if (audio.dataset.primed) return;
      const volume = audio.volume;
      audio.volume = 0;
      const pending = audio.play();
      if (!pending) return;
      pending.then(function () {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = volume;
        audio.dataset.primed = '1';
      }).catch(function () {
        audio.volume = volume;
      });
    });
  }

  function resumeMusic(ev) {
    if (!soundOn) return;
    if (ev && ev.target && ev.target.closest && ev.target.closest('#arena-sound')) return;
    primeTrack(fightMusic, musicMode === 'fight');
    primeTrack(victoryMusic, musicMode === 'victory');
    primeHits();
    primeMisses();
    primeBows();
    primeIntros();
    primeFires();
    primeList(chargeVoices);
    primeList(magicVoices);
    primeList(moleVoices);
  }

  function primeList(list) {
    list.forEach(function (audio) {
      if (audio.dataset.primed) return;
      const volume = audio.volume;
      audio.volume = 0;
      const pending = audio.play();
      if (!pending) return;
      pending.then(function () {
        audio.pause();
        audio.currentTime = 0;
        audio.volume = volume;
        audio.playbackRate = 1;
        audio.dataset.primed = '1';
      }).catch(function () {
        audio.volume = volume;
      });
    });
  }

  function paintSound() {
    const btn = document.getElementById('arena-sound');
    if (!btn) return;
    btn.classList.toggle('is-off', !soundOn);
    btn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    btn.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
    btn.title = soundOn ? 'Sound on' : 'Sound off';
  }

  function setSound(on) {
    soundOn = !!on;
    try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch (err) { /* private mode */ }
    syncMute();
    paintSound();
    if (soundOn) resumeMusic();
  }

  function mountSoundToggle() {
    if (!rosterEl || document.getElementById('arena-sound')) return;
    const bar = document.createElement('div');
    bar.className = 'roster-bar';
    rosterEl.parentNode.insertBefore(bar, rosterEl);
    bar.appendChild(rosterEl);
    const pot = document.createElement('div');
    pot.id = 'arena-pot';
    pot.className = 'arena-pot';
    pot.hidden = true;
    pot.innerHTML = '<img class="pot-coins" src="/assets/Coins_5.webp" alt="">' +
      '<span class="pot-copy"><span class="pot-kicker">Tonight\'s pot</span>' +
      '<strong id="arena-pot-value">0</strong><span class="pot-gold">gold</span>' +
      '<span class="pot-meta" id="arena-pot-meta"></span></span>';
    bar.insertBefore(pot, rosterEl);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'arena-sound';
    btn.className = 'sound-toggle';
    btn.innerHTML =
      '<svg class="icon-on" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path fill="currentColor" d="M4 9.2h3.4L12 4.8v14.4l-4.6-4.4H4z"/>' +
        '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M15.2 9.1a3.6 3.6 0 0 1 0 5.8"/>' +
        '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M17.5 6.8a6.6 6.6 0 0 1 0 10.4"/>' +
      '</svg>' +
      '<svg class="icon-off" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path fill="currentColor" d="M4 9.2h3.4L12 4.8v14.4l-4.6-4.4H4z"/>' +
        '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M16 9.2l4.6 5.6M20.6 9.2 16 14.8"/>' +
      '</svg>';
    bar.appendChild(btn);
    btn.addEventListener('click', function () { setSound(!soundOn); });
    paintSound();
  }

  syncMute();
  mountSoundToggle();
  window.addEventListener('pointerdown', resumeMusic);
  window.addEventListener('keydown', resumeMusic);

  const EQUIP_GRID = [
    [null, 'head', null],
    ['cape', 'neck', 'ammo'],
    ['weapon', 'body', 'shield'],
    ['belt', 'legs', null],
    ['gloves', 'boots', 'ring'],
    ['companion', null, 'ring2'],
  ];

  const QUALITY_COLOR = {
    crude: '#9d9d9d',
    worn: '#ffffff',
    standard: '#1eff00',
    fine: '#0070dd',
    sharpened: '#a335ee',
    tempered: '#ff8000',
    masterwork: '#e6cc80',
  };

  function mountPitZoom() {
    if (!pit || pit.querySelector('.pit-stage')) return;
    const stage = document.createElement('div');
    stage.className = 'pit-stage';
    const stay = new Set([banner, waitEl, recapEl, document.getElementById('arena-log'), document.getElementById('raid-loot')].filter(Boolean));
    Array.from(pit.children).forEach((child) => {
      if (!stay.has(child)) stage.appendChild(child);
    });
    pit.insertBefore(stage, pit.firstChild);
    mountColosseum(stage);
    mountCombatLog();
    const controls = document.createElement('div');
    controls.className = 'pit-zoom';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Pit zoom');
    controls.innerHTML = '<button type="button" data-zoom="in" aria-label="Zoom in">+</button>' +
      '<button type="button" data-zoom="out" aria-label="Zoom out">−</button>';
    pit.appendChild(controls);

    let scale = 1;
    let x = 0;
    let y = 0;
    let drag = null;

    function clamp() {
      const vw = pit.clientWidth;
      const vh = pit.clientHeight;
      x = Math.min(0, Math.max(vw - vw * scale, x));
      y = Math.min(0, Math.max(vh - vh * scale, y));
    }

    function apply() {
      stage.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
      pit.classList.toggle('is-zoom', scale > 1.01);
    }

    function zoomAt(clientX, clientY, next) {
      const rect = pit.getBoundingClientRect();
      const ox = clientX - rect.left;
      const oy = clientY - rect.top;
      const clamped = Math.min(4, Math.max(1, next));
      const k = clamped / scale;
      x = ox - (ox - x) * k;
      y = oy - (oy - y) * k;
      scale = clamped;
      if (scale === 1) {
        x = 0;
        y = 0;
      }
      clamp();
      apply();
    }

    pit.addEventListener('wheel', (ev) => {
      if (ev.target.closest('.pit-zoom, .combat-log-toggle')) return;
      ev.preventDefault();
      zoomAt(ev.clientX, ev.clientY, scale * (ev.deltaY < 0 ? 1.12 : 1 / 1.12));
    }, { passive: false });

    pit.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('.pit-zoom, .combat-log-toggle') || scale <= 1.01) return;
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
      pit.classList.add('is-drag');
      pit.setPointerCapture(ev.pointerId);
    });

    pit.addEventListener('pointermove', (ev) => {
      if (!drag || drag.id !== ev.pointerId) return;
      x += ev.clientX - drag.x;
      y += ev.clientY - drag.y;
      drag.x = ev.clientX;
      drag.y = ev.clientY;
      clamp();
      apply();
    });

    function endDrag(ev) {
      if (!drag || drag.id !== ev.pointerId) return;
      drag = null;
      pit.classList.remove('is-drag');
    }
    pit.addEventListener('pointerup', endDrag);
    pit.addEventListener('pointercancel', endDrag);

    pit.addEventListener('dblclick', (ev) => {
      if (ev.target.closest('.pit-zoom, .combat-log-toggle')) return;
      zoomAt(ev.clientX, ev.clientY, scale > 1.01 ? 1 : 2);
    });

    controls.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-zoom]');
      if (!btn) return;
      ev.preventDefault();
      ev.stopPropagation();
      const rect = pit.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const op = btn.getAttribute('data-zoom');
      zoomAt(cx, cy, op === 'in' ? scale * 1.35 : scale / 1.35);
    });
  }
  mountPitZoom();
  let fightTitle = 'Spoopfight';
  let playSpeed = ARENA_SPEED;
  let introducing = false;
  let introToken = 0;
  const INTRO_MS = 2000;
  const INTRO_HOLD = 1050;
  const FIGHT_CALL_MS = 720;
  let pkAtMs = 0;
  let pkA = '';
  let pkB = '';
  let pkReason = '';
  let pkStaked = false;
  let lastFetchAt = 0;
  let replayLast = null;
  let upcomingPot = null;
  let lastPot = null;
  let holdPk = '';
  let holdNight = '';

  const BELT_COLORS = {
    bronze: '#c47a3a', iron: '#b8b8b8', steel: '#d5d8e0', black: '#4a4a4a', mithril: '#6a8ec8',
    adamant: '#3d9a55', rune: '#3aa0d8', dragon: '#d04532', barrows: '#7a4ea8', raid: '#e6c15a',
  };
  const BELT_GEM = { melee: '#e24b4b', ranged: '#3dba5a', magic: '#5b8def', prayer: '#f0d060', defence: '#d5d8e0' };

  function beltIcon(item) {
    const strap = BELT_COLORS[item && item.tier] || '#c4a46a';
    const gem = BELT_GEM[item && item.lean] || BELT_GEM.defence;
    return '<svg class="belt-icon" viewBox="0 0 32 32" aria-hidden="true">' +
      '<rect x="1" y="13" width="30" height="6" fill="' + strap + '" stroke="#1a120c" stroke-width="1"/>' +
      '<rect x="12" y="10" width="8" height="12" fill="#3a2a1c" stroke="#1a120c" stroke-width="1"/>' +
      '<rect x="14" y="14" width="4" height="4" fill="' + gem + '"/>' +
      '<rect x="4" y="15" width="2" height="2" fill="#1a120c"/>' +
      '<rect x="7" y="15" width="2" height="2" fill="#1a120c"/>' +
    '</svg>';
  }

  function gearPiece(fighter, slot) {
    const loadout = fighter && fighter.loadout;
    if (loadout && Object.prototype.hasOwnProperty.call(loadout, slot)) return loadout[slot];
    const item = fighter && fighter.equipped && fighter.equipped[slot];
    if (!item) return null;
    if (item.slot === 'belt' || slot === 'belt') return item;
    if (!item.osrsId) return null;
    return { osrsId: item.osrsId, quality: item.quality || null, rating: item.rating };
  }

  function gearCells(fighter) {
    return EQUIP_GRID.map((row) => row.map((slot) => {
      if (!slot) return '<div></div>';
      const item = gearPiece(fighter, slot);
      const id = item ? parseInt(item.osrsId, 10) : 0;
      const color = item && QUALITY_COLOR[item.quality];
      const style = color ? ' style="border-color:' + color + '"' : '';
      const icon = item && (item.slot === 'belt' || slot === 'belt')
        ? beltIcon(item)
        : id > 0
          ? '<img src="/api/spoops?icon=1&id=' + id + '" alt="" width="36" height="36">'
          : '';
      const rate = item && item.rating != null ? '<span class="spoop-rate">' + item.rating + '</span>' : '';
      return '<div class="spoop-slot"' + style + '>' + icon + rate + '</div>';
    }).join('')).join('');
  }

  function fighterFrom(id) {
    if (!bout || !id) return null;
    return bout.fighters.find((f) => f.id === id) || null;
  }

  function showLoadout(fighter) {
    if (!fighter) return;
    if (loadoutId === fighter.id && !loadoutEl.hidden) return;
    loadoutId = fighter.id;
    const gear = fighter.gearRating != null
      ? '<span class="loadout-gear">Gear ' + fighter.gearRating + '</span>'
      : '';
    loadoutEl.innerHTML = '<p class="loadout-name">' + escapeHtml(fighter.name) + gear + '</p>' +
      '<div class="loadout-grid">' + gearCells(fighter) + '</div>';
    loadoutEl.hidden = false;
  }

  function hideLoadout() {
    loadoutId = '';
    loadoutEl.hidden = true;
    loadoutEl.innerHTML = '';
  }

  function bindLoadout(root, selector) {
    if (!root) return;
    root.addEventListener('pointerover', (ev) => {
      const node = ev.target.closest(selector);
      if (!node || !root.contains(node)) return;
      const fighter = fighterFrom(node.getAttribute('data-id'));
      if (fighter && !fighter.monster) showLoadout(fighter);
    });
    root.addEventListener('pointerout', (ev) => {
      const node = ev.target.closest(selector);
      if (!node || !root.contains(node)) return;
      const next = ev.relatedTarget;
      if (next && node.contains(next)) return;
      const onto = next && next.closest && next.closest('.actor, .tile');
      if (onto && (actorsEl.contains(onto) || rosterEl.contains(onto))) return;
      hideLoadout();
    });
  }
  bindLoadout(actorsEl, '.actor');
  bindLoadout(rosterEl, '.tile');

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function place(el, x, y, width, height) {
    el.style.left = (x / width) * 100 + '%';
    el.style.top = (y / height) * 100 + '%';
  }

  function aimOf(pt) {
    return pt && pt[3] ? pt[3] : null;
  }

  function sampleTrack(pts, t) {
    if (!pts.length) return { x: 50, y: 36, moving: false, target: null };
    if (t + 0.001 < pts[0][0]) return { hidden: true, x: pts[0][1], y: pts[0][2], moving: false, target: null };
    if (t <= pts[0][0]) return { x: pts[0][1], y: pts[0][2], moving: false, target: aimOf(pts[0]) };
    const last = pts[pts.length - 1];
    if (t >= last[0]) return { x: last[1], y: last[2], moving: false, target: aimOf(last) };
    let lo = 0;
    let hi = pts.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (pts[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    const a = pts[lo];
    const b = pts[hi];
    if (a[4] === 'down' || b[4] === 'down' || b[4] === 'up') {
      return { x: a[1], y: a[2], moving: false, buried: true, target: aimOf(a) };
    }
    const span = b[0] - a[0] || 1;
    const u = (t - a[0]) / span;
    return {
      x: a[1] + (b[1] - a[1]) * u,
      y: a[2] + (b[2] - a[2]) * u,
      moving: Math.hypot(b[1] - a[1], b[2] - a[2]) > 0.15,
      faceLeft: b[1] < a[1] - 0.05,
      target: aimOf(a),
    };
  }

  function drawAims() {
    if (!linesEl || !bout) return;
    const rect = linesEl.getBoundingClientRect();
    const sx = rect.width / 100;
    const sy = rect.height / 72;
    if (!(sx > 0) || !(sy > 0)) {
      linesEl.innerHTML = '';
      return;
    }
    const n = (v) => v.toFixed(2);
    let markup = '';
    for (const f of bout.fighters) {
      const view = actors.get(f.id);
      if (!view || view.dead || !view.target) continue;
      if (bout.formation === 'raid' && f.monster) continue;
      const other = actors.get(view.target);
      if (!other || other.dead) continue;
      const dx = (other.x - view.x) * sx;
      const dy = (other.y - view.y) * sy;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) continue;
      const ux = dx / dist;
      const uy = dy / dist;
      const px = -uy;
      const py = ux;
      const chest = 16;
      const reach = 1 / Math.hypot(ux / 12, uy / 16);
      const start = reach + 1;
      const tip = start + 16;
      const base = tip - 8;
      const wing = 4.5;
      const at = (along, side) => ({
        x: view.x + (ux * along + px * side) / sx,
        y: view.y - chest / sy + (uy * along + py * side) / sy,
      });
      const a = at(start, 0);
      const b = at(base, 0);
      const h1 = at(base, wing);
      const h2 = at(base, -wing);
      const c = at(tip, 0);
      markup += '<line x1="' + n(a.x) + '" y1="' + n(a.y) + '" x2="' + n(b.x) + '" y2="' + n(b.y) + '"/>' +
        '<polygon points="' + n(c.x) + ',' + n(c.y) + ' ' + n(h1.x) + ',' + n(h1.y) + ' ' + n(h2.x) + ',' + n(h2.y) + '"/>';
    }
    linesEl.innerHTML = markup;
  }

  function hpColor(pct) {
    const hue = Math.round(120 * Math.max(0, Math.min(1, pct)));
    return 'hsl(' + hue + ' 72% 42%)';
  }

  function setTrail(bar, pct) {
    const trail = bar && bar.parentNode && bar.parentNode.querySelector('.hp-trail');
    if (!trail) return;
    const next = Math.max(0, pct * 100);
    const prev = trail.dataset.pct == null ? 100 : Number(trail.dataset.pct);
    trail.dataset.pct = String(next);
    if (next >= prev) {
      trail.style.transition = 'none';
      trail.style.width = next + '%';
      return;
    }
    trail.style.transition = '';
    trail.style.width = next + '%';
  }

  function setHp(fighter, hp) {
    const pct = fighter.maxHp ? Math.max(0, Math.min(1, hp / fighter.maxHp)) : 0;
    const view = actors.get(fighter.id);
    if (!view) return;
    view.hp = hp;
    view.bar.style.width = Math.max(0, pct * 100) + '%';
    view.bar.style.background = hpColor(pct);
    setTrail(view.bar, pct);
    setBossBar(fighter, hp);
    if (view.cardBar) {
      view.cardBar.style.width = Math.max(0, pct * 100) + '%';
      view.cardBar.style.background = hpColor(pct);
      setTrail(view.cardBar, pct);
    }
  }

  function bossBarEl() {
    let el = document.getElementById('boss-bar');
    if (el || !pit) return el;
    el = document.createElement('div');
    el.id = 'boss-bar';
    el.className = 'boss-bar';
    el.hidden = true;
    el.innerHTML = '<div class="boss-bar-line"><strong class="boss-bar-name"></strong><span class="boss-bar-lvl"></span></div>' +
      '<div class="boss-bar-track" aria-hidden="true"><i class="hp-trail"></i><span></span></div>';
    pit.appendChild(el);
    return el;
  }

  function paintBossBar(fight) {
    const el = bossBarEl();
    if (!el) return;
    const boss = fight && fight.formation === 'raid'
      ? (fight.fighters || []).find((f) => f.monster && !f.minion && f.monster !== 'rat')
      : null;
    const pack = fight && fight.formation === 'raid' ? fight.pack : null;
    if (!boss && !pack) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.querySelector('.boss-bar-name').textContent = (boss && boss.name) || (pack && pack.name) || 'Boss';
    const level = (boss && boss.combat) || (pack && pack.level) || 0;
    el.querySelector('.boss-bar-lvl').textContent = level ? 'Level ' + level : '';
    setBossBar(boss || { monster: 'pack', maxHp: 1 }, boss ? boss.maxHp : 1);
  }

  function setBossBar(fighter, hp) {
    if (!bout || bout.formation !== 'raid') return;
    const el = document.getElementById('boss-bar');
    if (!el || el.hidden) return;
    let pct = 0;
    if (bout.pack) {
      let cur = 0;
      let max = 0;
      (bout.fighters || []).forEach((f) => {
        if (!f.monster) return;
        max += f.maxHp || 0;
        const view = actors.get(f.id);
        cur += view ? Math.max(0, view.hp) : 0;
      });
      pct = max ? cur / max : 0;
    } else if (fighter && fighter.monster && !fighter.minion && fighter.monster !== 'rat') {
      pct = fighter.maxHp ? Math.max(0, hp) / fighter.maxHp : 0;
    } else return;
    const span = el.querySelector('.boss-bar-track > span');
    if (!span) return;
    span.style.width = (pct * 100) + '%';
    setTrail(span, pct);
  }

  function paintPot(purse) {
    const el = document.getElementById('arena-pot');
    const value = document.getElementById('arena-pot-value');
    const meta = document.getElementById('arena-pot-meta');
    if (!el || !value) return;
    if (!purse || purse.gold == null) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    const gold = Number(purse.gold) || 0;
    value.textContent = gold.toLocaleString('en-US');
    const coins = el.querySelector('.pot-coins');
    if (coins) {
      const pile = gold >= 20000 ? 5 : gold >= 5000 ? 4 : gold >= 1000 ? 3 : gold >= 100 ? 2 : 1;
      coins.src = '/assets/Coins_' + pile + '.webp';
    }
    if (meta) {
      const bits = [];
      if (purse.avgLevel) bits.push('avg ' + purse.avgLevel);
      if (purse.count) bits.push(purse.count + ' in');
      meta.textContent = bits.join(' · ');
    }
  }

  const feedLines = [];

  function paintLogToggle() {
    const btn = document.getElementById('arena-log-toggle');
    const wrap = document.getElementById('arena-log');
    if (wrap) wrap.classList.toggle('is-hidden', logHidden);
    if (!btn) return;
    btn.textContent = logHidden ? 'Show log' : 'Hide log';
    btn.setAttribute('aria-pressed', logHidden ? 'true' : 'false');
    btn.setAttribute('aria-label', logHidden ? 'Show combat log' : 'Hide combat log');
  }

  function mountCombatLog() {
    if (!pit || document.getElementById('arena-log')) return;
    const wrap = document.createElement('div');
    wrap.id = 'arena-log';
    wrap.className = 'combat-log';
    wrap.innerHTML = '<button type="button" id="arena-log-toggle" class="combat-log-toggle">Hide log</button>' +
      '<ol id="arena-feed" class="combat-feed"></ol>';
    pit.appendChild(wrap);
    const btn = wrap.querySelector('.combat-log-toggle');
    btn.addEventListener('click', function () {
      logHidden = !logHidden;
      try { localStorage.setItem(LOG_KEY, logHidden ? 'off' : 'on'); } catch (err) { /* private mode */ }
      paintLogToggle();
    });
    paintLogToggle();
  }

  function clearFeed() {
    feedLines.length = 0;
    const feed = document.getElementById('arena-feed');
    if (feed) feed.innerHTML = '';
  }

  function pushFeed(text, kind) {
    const feed = document.getElementById('arena-feed');
    if (!feed) return;
    feedLines.push({ text, kind });
    if (feedLines.length > 8) feedLines.shift();
    feed.innerHTML = feedLines.map((row) => '<li class="' + row.kind + '">' + row.text + '</li>').join('');
  }

  function mountColosseum(stage) {
    if (!stage || stage.querySelector('.colosseum')) return;
    const robes = ['#3d4f73', '#6b3a3a', '#3f5c45', '#5c4a32', '#4a3d5c', '#6b5a3a', '#3a4a55'];
    const fans = [];
    function row(side, count) {
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const x = 5 + t * 90;
        const wave = Math.sin(t * Math.PI);
        const y = side === 'top' ? 2.4 + wave * 3.2 : 96.6 - wave * 3.2;
        const robe = robes[(i * 3 + (side === 'top' ? 0 : 2)) % robes.length];
        fans.push('<span class="fan" style="left:' + x.toFixed(2) + '%;top:' + y.toFixed(2) + '%;--robe:' + robe + '"></span>');
      }
    }
    row('top', 22);
    row('bottom', 20);
    const el = document.createElement('div');
    el.className = 'colosseum';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="stands stands-top"></div><div class="stands stands-bottom"></div>' +
      fans.join('') +
      '<div class="wall wall-top"></div><div class="wall wall-bottom"></div>';
    stage.insertBefore(el, stage.firstChild);
  }

  function renderRoster(fight) {
    const shown = (fight.fighters || []).filter((f) => f.monster !== 'rat' && !f.minion);
    rosterEl.innerHTML = shown.map((f) => {
      const pray = f.prayer
        ? '<div class="tile-pray" title="' + escapeHtml(f.prayer.name) + '"><span></span></div>'
        : '';
      return '<li class="tile" data-id="' + f.id + '">' +
        '<div class="tile-name" title="' + escapeHtml(f.name) + '">' + escapeHtml(f.name) + '</div>' +
        (f.monster
          ? '<img class="tile-dragon" alt="" src="' + (f.monster === 'dragon' ? '/assets/dragon/idle.png' : escapeHtml(f.sprite || '/assets/bosses/Brutus.png')) + '">'
          : '<canvas width="16" height="24" data-spoop="' + escapeHtml(f.name) + '"></canvas>') +
        '<div class="tile-hp"><i class="hp-trail"></i><span></span></div>' +
        pray +
      '</li>';
    }).join('');
    shown.forEach((f) => {
      const canvas = rosterEl.querySelector('[data-id="' + f.id + '"] canvas');
      if (!canvas) return;
      if (window.SpoopArt) window.SpoopArt.drawSpoop(canvas, { name: f.name, equipped: f.equipped }, { clear: true });
    });
  }

  function startHp(fighter) {
    const start = Number(fighter.startHp);
    return start > 0 ? Math.min(start, fighter.maxHp) : fighter.maxHp;
  }

  // A bar that opens below full jumps there, so the trail doesn't read as a hit.
  function openHp(fighter, view) {
    const hp = startHp(fighter);
    setHp(fighter, hp);
    const pct = fighter.maxHp ? Math.max(0, Math.min(1, hp / fighter.maxHp)) * 100 : 0;
    [view && view.bar, view && view.cardBar].forEach((bar) => {
      const trail = bar && bar.parentNode && bar.parentNode.querySelector('.hp-trail');
      if (!trail) return;
      trail.style.transition = 'none';
      trail.style.width = pct + '%';
      trail.dataset.pct = String(pct);
    });
  }

  function poolMaxHp(fight, fighter) {
    const listed = Math.max(1, Number(fighter.maxHp) || 1);
    if (Number(fighter.startHp) > 0) return listed;
    const hits = (fight && fight.hits) || [];
    for (let i = 0; i < hits.length; i++) {
      const hit = hits[i];
      if (!hit || hit.to !== fighter.id) continue;
      const dealt = !hit.miss && hit.amount > 0 ? hit.amount : 0;
      const before = (Number(hit.hp) || 0) + dealt;
      if (before >= listed * 0.75 && before <= listed * 1.25) return Math.max(1, Math.round(before));
      return listed;
    }
    return listed;
  }

  function mountActors(fight) {
    hideLoadout();
    actors.clear();
    actorsEl.innerHTML = '';
    fxEl.innerHTML = '';
    if (linesEl) linesEl.innerHTML = '';
    banner.hidden = true;
    const tracks = {};
    (fight.tracks || []).forEach((tr) => { tracks[tr.id] = tr.pts || []; });
    fight.fighters.forEach((f) => {
      f.maxHp = poolMaxHp(fight, f);
      const el = document.createElement('div');
      const bossKind = f.monster && f.monster !== 'dragon' ? ' is-' + String(f.monster).replace(/[^a-z0-9-]/g, '') : '';
      el.className = 'actor' + (f.monster ? ' is-boss' : '') + (f.minion ? ' is-minion' : '') + bossKind + (f.spectral ? ' is-spectral' : '') + (f.face === 'left' ? ' is-flip' : '') +
        (f.name === 'Growthling' ? ' is-growthling' : '');
      el.setAttribute('data-id', f.id);
      const pray = !f.monster && f.prayer
        ? '<div class="pray" title="' + escapeHtml(f.prayer.name) + '">' +
            '<img class="pray-icon" alt="' + escapeHtml(f.prayer.name) + '" src="/assets/prayers/' + String(f.prayer.id || '').replace(/[^a-z0-9-]/g, '') + '.png">' +
            '<div class="pray-track"><span></span></div>' +
          '</div>'
        : '';
      const rank = (f.monster === 'rat' || f.minion)
        ? ''
        : (f.monster ? escapeHtml(f.tierName || 'Boss') : 'Cb ' + f.combat);
      const sprite = f.monster === 'dragon'
        ? '<div class="sprite-wrap"><img class="dragon-sprite" alt="" src="/assets/dragon/idle.png"></div>'
        : f.monster
          ? '<div class="sprite-wrap"><img class="boss-sprite" alt="" src="' + escapeHtml(f.sprite || '/assets/bosses/Brutus.png') + '"><span class="boss-shock"></span><span class="boss-dust"></span></div>'
          : '<div class="sprite-wrap"><div class="sprite-motion">' +
          '<canvas class="body-layer" width="28" height="24"></canvas>' +
          '<canvas class="weapon-glow" width="28" height="24"></canvas>' +
          '<canvas class="weapon-layer" width="28" height="24"></canvas>' +
          '<span class="swing-flash"></span>' +
        '</div></div>';
      el.innerHTML =
        '<div class="hud">' +
          pray +
          '<div class="hud-name">' + escapeHtml(f.name) + '</div>' +
          '<div class="hud-cb">' + rank + '</div>' +
          '<div class="hp-track"><i class="hp-trail"></i><span></span></div>' +
        '</div>' +
        sprite +
        (f.monster || !(f.attack > 0)
          ? ''
          : '<div class="speed-track" title="Attack speed"><span></span></div>');
      el.querySelector('.hud').style.transform = 'translateY(' + ((f.id.charCodeAt(f.id.length - 1) % 3) - 1) * 7 + 'px)';
      actorsEl.appendChild(el);
      const card = rosterEl.querySelector('[data-id="' + f.id + '"]');
      const weapon = (f.equipped && f.equipped.weapon) || null;
      const view = {
        el,
        wrap: el.querySelector('.sprite-wrap'),
        motion: el.querySelector('.sprite-motion'),
        bodyCanvas: el.querySelector('.body-layer'),
        dragonImg: el.querySelector('.dragon-sprite'),
        weaponGlow: el.querySelector('.weapon-glow'),
        weaponCanvas: el.querySelector('.weapon-layer'),
        spoop: { name: f.name, equipped: f.equipped },
        weapon,
        glow: weapon && WEAPON_GLOW[weapon.quality] || null,
        monster: f.monster || '',
        attackGen: 0,
        bar: el.querySelector('.hp-track > span'),
        speedBar: el.querySelector('.speed-track > span'),
        attack: f.attack || 0,
        windup: Number(f.windup) || 0,
        myHits: (fight.hits || []).filter((hit) => hit.from === f.id),
        pray: el.querySelector('.pray'),
        prayBar: el.querySelector('.pray-track > span'),
        prayer: f.prayer || null,
        card,
        cardBar: card ? card.querySelector('.tile-hp > span') : null,
        cardPray: card ? card.querySelector('.tile-pray > span') : null,
        pts: tracks[f.id] || [],
        hp: startHp(f),
        dead: false,
        x: 0,
        y: 0,
      };
      actors.set(f.id, view);
      const start = sampleTrack(view.pts, 0);
      if (start.hidden) el.classList.add('is-hidden');
      view.x = start.x;
      view.y = start.y;
      view.target = start.target || firstAim(view.pts);
      place(el, start.x, start.y, fight.width, fight.height);
      applyGlow(view);
      paintLayers(view, 'idle');
      openHp(f, view);
      setPrayer(view, 0);
      setSpeed(view, 0);
    });
    actors.forEach((view) => {
      const other = view.target ? actors.get(view.target) : null;
      if (other) view.wrap.classList.toggle('is-left', other.x < view.x - 0.35);
    });
  }

  function firstAim(pts) {
    for (let i = 0; i < pts.length; i++) {
      const id = aimOf(pts[i]);
      if (id) return id;
    }
    return null;
  }

  const DRAGON_FRAME = {
    idle: '/assets/dragon/idle.png',
    'claw-1': '/assets/dragon/claw-1.png',
    'claw-2': '/assets/dragon/claw-2.png',
    'fire-1': '/assets/dragon/fire-1.png',
    'fire-2': '/assets/dragon/fire-2.png',
  };
  Object.keys(DRAGON_FRAME).forEach((key) => { const img = new Image(); img.src = DRAGON_FRAME[key]; });

  function setDragonFrame(view, frame) {
    if (!view || !view.dragonImg) return;
    const src = DRAGON_FRAME[frame] || DRAGON_FRAME.idle;
    if (view.dragonImg.getAttribute('src') !== src) view.dragonImg.src = src;
  }

  function paintLayers(view, pose) {
    if (!view) return;
    if (view.monster === 'dragon') {
      setDragonFrame(view, 'idle');
      return;
    }
    if (view.monster) return;
    if (!view.bodyCanvas) return;
    if (!window.SpoopArt) return;
    const common = {
      clear: true,
      pose: pose || 'idle',
      ox: SPR.ox,
      width: SPR.width,
      height: SPR.height,
    };
    window.SpoopArt.drawSpoop(view.bodyCanvas, view.spoop, Object.assign({ layer: 'body' }, common));
    if (view.weaponGlow) window.SpoopArt.drawSpoop(view.weaponGlow, view.spoop, Object.assign({ layer: 'weapon' }, common));
    if (view.weaponCanvas) window.SpoopArt.drawSpoop(view.weaponCanvas, view.spoop, Object.assign({ layer: 'weapon' }, common));
  }

  function applyGlow(view) {
    const glowEl = view && view.weaponGlow;
    if (!glowEl) return;
    const quality = view.weapon && view.weapon.quality;
    const glow = view.glow;
    glowEl.className = 'weapon-glow' + (quality ? ' q-' + quality : '');
    const color = glow ? glow.color : '#e7edf2';
    glowEl.style.setProperty('--glow', color);
    glowEl.style.setProperty('--glow-a', glow ? glow.a : '0px');
    glowEl.style.setProperty('--glow-b', glow ? glow.b : '0px');
    if (view.motion) view.motion.style.setProperty('--glow', color);
  }

  function swingColor(view) {
    if (view && view.glow && view.weapon && view.weapon.quality && view.weapon.quality !== 'crude') return view.glow.color;
    return '#fff6d0';
  }

  function facingLeft(view, pos, prevX) {
    if (pos && pos.target) {
      const other = actors.get(pos.target);
      if (other && !other.dead) return other.x < pos.x - 0.35;
    }
    if (pos && pos.moving) {
      if (pos.faceLeft != null) return !!pos.faceLeft;
      return pos.x < prevX - 0.02;
    }
    return view.wrap.classList.contains('is-left');
  }

  function faceView(view, other) {
    if (!view || !other || !view.wrap) return;
    view.wrap.classList.toggle('is-left', other.x < view.x - 0.35);
  }

  function setSpeed(view, t) {
    if (!view || !view.speedBar || !(view.attack > 0) || view.dead) return;
    let from = 0;
    let cd = view.windup;
    const hits = view.myHits || [];
    for (let i = 0; i < hits.length; i++) {
      const hit = hits[i];
      if (hit.t > t) break;
      cd = Math.max(0, cd - (hit.t - from));
      cd = view.attack;
      from = hit.t;
    }
    cd = Math.max(0, cd - (t - from));
    const fill = Math.max(0, Math.min(1, 1 - cd / view.attack));
    view.speedBar.style.width = (fill * 100).toFixed(1) + '%';
  }

  function setPrayer(view, t) {
    if (!view || !view.prayer) return;
    const left = view.dead ? 0 : Math.max(0, view.prayer.max - view.prayer.rate * t);
    const on = left > 0.05;
    if (view.pray) view.pray.hidden = !on;
    const width = view.prayer.max ? Math.max(0, left / view.prayer.max * 100) + '%' : '0%';
    if (view.prayBar) view.prayBar.style.width = width;
    if (view.cardPray) {
      view.cardPray.parentElement.hidden = !on;
      view.cardPray.style.width = width;
    }
  }

  function splatBias(id) {
    const ids = (bout && bout.fighters || []).map((f) => f.id);
    const i = Math.max(0, ids.indexOf(id));
    const n = Math.max(3, ids.length);
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.round(Math.cos(a) * 46), y: Math.round(Math.sin(a) * 24) };
  }

  function floater(x, y, amount, miss, bias, poison) {
    const el = document.createElement('div');
    el.className = 'hitsplat' + (miss ? ' is-zero' : '') + (poison ? ' is-poison' : '');
    const num = document.createElement('span');
    num.textContent = miss ? '0' : String(amount);
    el.appendChild(num);
    const jx = bias ? bias.x : Math.round(Math.random() * 8 - 4);
    const jy = bias ? bias.y : Math.round(Math.random() * 6 - 3);
    el.style.left = 'calc(' + (x / bout.width * 100).toFixed(2) + '% + ' + jx + 'px)';
    el.style.top = 'calc(' + ((y - 4.2) / bout.height * 100).toFixed(2) + '% + ' + jy + 'px)';
    fxEl.appendChild(el);
    window.setTimeout(() => el.remove(), 1200);
  }

  function slash(from, to, color) {
    if (!fxEl || !bout || !from || !to) return;
    const el = document.createElement('div');
    el.className = 'slash';
    const y0 = from.y - 3.1;
    const y1 = to.y - 3.1;
    const dx = to.x - from.x;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy) || 1;
    const reach = Math.min(3.8, dist * 0.45);
    const x = from.x + (dx / dist) * reach;
    const y = y0 + (dy / dist) * reach;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    el.style.left = (x / bout.width * 100) + '%';
    el.style.top = (y / bout.height * 100) + '%';
    el.style.setProperty('--slash', color || '#fff6d0');
    el.style.setProperty('--spin', (angle - 58) + 'deg');
    fxEl.appendChild(el);
    window.setTimeout(() => el.remove(), 320);
  }

  function burst(x, y, color, kind) {
    if (!fxEl || !bout) return;
    const el = document.createElement('div');
    el.className = 'chaos-burst' + (kind ? ' is-' + kind : '');
    el.style.setProperty('--burst', color);
    el.style.left = (x / bout.width * 100) + '%';
    el.style.top = ((y - 3.4) / bout.height * 100) + '%';
    fxEl.appendChild(el);
    window.setTimeout(() => el.remove(), 720);
  }

  function chaosFx(from, to, hit) {
    const tint = { magic: '#c084fc', ranged: '#4ade80', melee: '#f87171' }[hit.style] || '#c084fc';
    burst(from.x, from.y - 2, hit.attack === 'discord' ? tint : '#e9d5ff', 'swell');
    if (hit.attack === 'confusion') {
      burst(to.x, to.y, '#a5f3fc', 'swirl');
      window.setTimeout(() => {
        if (to.el && to.el.isConnected) burst(to.x, to.y, '#a5f3fc', 'swirl');
      }, 200);
      return;
    }
    const color = hit.attack === 'madness' ? '#a855f7' : tint;
    window.setTimeout(() => {
      if (!from.el.isConnected || !bout) return;
      shot(from, to, 'magic', color, true);
    }, 60);
    window.setTimeout(() => {
      if (to.el && to.el.isConnected) burst(to.x, to.y, color, hit.attack === 'madness' ? 'swirl' : '');
    }, 480);
  }

  function shot(from, to, style, color, bright) {
    if (!fxEl || !bout || !from || !to) return;
    const el = document.createElement('div');
    const magic = style === 'magic' || style === 'fire';
    el.className = 'shot ' + (style === 'fire' ? 'shot-fire' : magic ? 'shot-magic' : 'shot-ranged') + (bright ? ' is-bright' : '');
    el.style.setProperty('--shot', color || (style === 'fire' ? '#fb923c' : magic ? '#8eb6ff' : '#d9f5c4'));
    const dx = to.x - from.x;
    const dy = (to.y - 4.6) - (from.y - 3.4);
    const dist = Math.hypot(dx, dy) || 1;
    const x0 = ((from.x + (dx / dist) * 1.5) / bout.width) * 100;
    const y0 = (((from.y - 3.4) + (dy / dist) * 0.7) / bout.height) * 100;
    const x1 = (to.x / bout.width) * 100;
    const y1 = ((to.y - 4.6) / bout.height) * 100;
    const angle = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
    el.style.left = x0 + '%';
    el.style.top = y0 + '%';
    if (!magic) el.style.transform = 'rotate(' + angle + 'deg)';
    fxEl.appendChild(el);
    const t0 = performance.now();
    const travel = magic ? 430 : 340;
    function step(now) {
      if (!el.isConnected) return;
      const u = Math.min(1, (now - t0) / travel);
      el.style.left = (x0 + (x1 - x0) * u) + '%';
      el.style.top = (y0 + (y1 - y0) * u) + '%';
      if (u < 1) requestAnimationFrame(step);
      else el.remove();
    }
    requestAnimationFrame(step);
  }

  function playAttack(view, style, victim) {
    if (!view || view.dead) return;
    const gen = (view.attackGen || 0) + 1;
    view.attackGen = gen;
    if (view.attackRaf) cancelAnimationFrame(view.attackRaf);
    if (view.monster && view.monster !== 'dragon') {
      if (view.monster === 'rat') {
        view.el.classList.remove('is-nip');
        void view.el.offsetWidth;
        view.el.classList.add('is-nip');
        window.setTimeout(() => {
          if (view.el) view.el.classList.remove('is-nip');
        }, 280);
        return;
      }
      const poses = {
        charge: 'is-charge', toss: 'is-toss', claw: 'is-claw', dirt: 'is-dirt', burrow: 'is-burrow',
        bite: 'is-bite', rocks: 'is-rocks', barrage: 'is-barrage',
        discord: 'is-discord', confusion: 'is-confusion', madness: 'is-madness',
        club: 'is-club', maul: 'is-maul', heads: 'is-heads', lava: 'is-lava',
        bolt: 'is-bolt', breath: 'is-breath', bomb: 'is-bomb', spit: 'is-spit', pool: 'is-spit',
        slash: 'is-slash', blast: 'is-blast', fire: 'is-fire', ice: 'is-ice', poison: 'is-poison', shock: 'is-shock',
        bounce: 'is-bounce', swoop: 'is-swoop',
      };
      const cls = poses[style] || 'is-stomp';
      const posed = ['is-stomp'].concat(Object.values(poses));
      view.el.classList.remove.apply(view.el.classList, posed.concat(posed.map((c) => c.replace('is-', 'is-wind-'))));
      void view.el.offsetWidth;
      view.el.classList.add(cls);
      const hold = style === 'charge' ? 620 : style === 'barrage' || style === 'rocks' ? 640 : style === 'toss' || style === 'dirt' ? 520 : style === 'claw' || style === 'bite' ? 500 : 680;
      const tints = { dirt: '#a16207', barrage: '#93c5fd', bolt: '#c4b5fd', heads: '#fb923c', shock: '#facc15', toss: '#f3e2a4' };
      if (tints[style] && victim) {
        const tint = tints[style];
        window.setTimeout(() => {
          if (!view.el.isConnected || !bout) return;
          shot(view, victim, 'magic', tint, true);
        }, 90);
      }
      window.setTimeout(() => {
        if (view.el) view.el.classList.remove(cls);
      }, hold);
      return;
    }
    if (view.monster === 'dragon') {
      const fire = style === 'fire';
      const seq = fire
        ? [['fire-1', 0], ['fire-2', 180], ['idle', 480]]
        : [['claw-1', 0], ['claw-2', 150], ['idle', 340]];
      const doneAt = fire ? 560 : 400;
      const t0 = performance.now();
      let shown = '';
      function tickDragon(now) {
        if (view.attackGen !== gen || !view.el.isConnected) return;
        const elapsed = now - t0;
        let frame = 'idle';
        for (let i = 0; i < seq.length; i++) if (elapsed >= seq[i][1]) frame = seq[i][0];
        if (frame !== shown) {
          shown = frame;
          setDragonFrame(view, frame);
        }
        if (elapsed < doneAt) view.attackRaf = requestAnimationFrame(tickDragon);
        else setDragonFrame(view, 'idle');
      }
      view.attackRaf = requestAnimationFrame(tickDragon);
      return;
    }
    const kind = style === 'ranged' ? 'ranged' : style === 'magic' || style === 'fire' ? 'magic' : 'melee';
    const seq = kind === 'ranged'
      ? [['draw', 0], ['idle', 150]]
      : kind === 'magic'
        ? [['cast', 0], ['idle', 200]]
        : [['windup', 0], ['strike', 70], ['idle', 200]];
    const doneAt = kind === 'ranged' ? 250 : kind === 'magic' ? 310 : 290;
    view.el.classList.remove('is-lunge', 'is-draw', 'is-cast');
    if (view.weaponGlow) view.weaponGlow.classList.remove('is-hot');
    void view.el.offsetWidth;
    view.el.classList.add(kind === 'ranged' ? 'is-draw' : kind === 'magic' ? 'is-cast' : 'is-lunge');
    const t0 = performance.now();
    let shown = '';
    function tick(now) {
      if (view.attackGen !== gen || !view.el.isConnected) return;
      const elapsed = now - t0;
      let pose = 'idle';
      for (let i = 0; i < seq.length; i++) if (elapsed >= seq[i][1]) pose = seq[i][0];
      if (pose !== shown) {
        shown = pose;
        paintLayers(view, pose);
        if (view.weaponGlow) view.weaponGlow.classList.toggle('is-hot', !!view.weapon && pose !== 'idle');
        if (pose === 'strike' && victim) slash(view, victim, swingColor(view));
      }
      if (elapsed < doneAt) view.attackRaf = requestAnimationFrame(tick);
      else {
        view.el.classList.remove('is-lunge', 'is-draw', 'is-cast');
        if (view.weaponGlow) view.weaponGlow.classList.remove('is-hot');
        paintLayers(view, 'idle');
      }
    }
    view.attackRaf = requestAnimationFrame(tick);
  }

  function applyEvent(hit) {
    const attacker = bout.fighters.find((f) => f.id === hit.from);
    const victim = bout.fighters.find((f) => f.id === hit.to);
    const from = actors.get(hit.from);
    const to = actors.get(hit.to);
    if (!attacker || !victim || !to) return;
    setHp(victim, hit.hp);
    if (hit.effect === 'heal') return;
    if (hit.effect === 'poison') {
      floater(to.x, to.y, hit.amount, false, null, true);
      if (!victim.monster) flashHurt(to);
      pushFeed(escapeHtml(victim.name) + ' takes ' + hit.amount + ' poison', 'hit');
      return;
    }
    const bias = victim.monster ? splatBias(hit.from) : null;
    const miss = (hit.miss || !(hit.amount > 0)) && hit.effect !== 'madness';
    if (hit.effect === 'madness') to.madUntil = Number(hit.until) || Number(hit.t) + 5;
    if (hit.effect === 'freeze') to.frozenUntil = Number(hit.until) || Number(hit.t) + 3;
    if (hit.effect !== 'madness' && miss) {
      floater(to.x, to.y, 0, true, bias);
      playMissSound();
    } else if (hit.effect !== 'madness' || hit.amount > 0) {
      floater(to.x, to.y, hit.amount, false, bias);
      playHitSound(hit.hp <= 0 && !victim.monster);
      if (!victim.monster) flashHurt(to);
    }
    if (hit.style === 'ranged') playBowSound();
    if (!attacker.monster && hit.style === 'magic') playMagicSound();
    if (hit.effect === 'madness') {
      pushFeed(escapeHtml(attacker.name) + ' drives ' + escapeHtml(victim.name) + ' mad', 'hit');
    } else if (hit.attack === 'mad') {
      pushFeed(
        escapeHtml(attacker.name) + (miss ? ' swings madly at ' : ' turns on ') + escapeHtml(victim.name) + (miss ? '' : ' ' + hit.amount),
        miss ? 'miss' : 'hit'
      );
    } else if (hit.effect === 'wash') {
      pushFeed(escapeHtml(attacker.name) + ' roars and washes ' + escapeHtml(victim.name) + ' to the edge', 'hit');
    } else if (hit.attack === 'smoke' && miss) {
      pushFeed(escapeHtml(victim.name) + ' gets behind a rock', 'miss');
    } else if (hit.effect === 'blink') {
      pushFeed(
        miss
          ? escapeHtml(attacker.name) + ' reaches for ' + escapeHtml(victim.name) + '. Dodged.'
          : escapeHtml(attacker.name) + ' teleports ' + escapeHtml(victim.name) + (hit.amount ? ' ' + hit.amount : ''),
        miss ? 'miss' : 'hit'
      );
    } else if (hit.attack === 'fire' && !miss) {
      playFireSound();
      pushFeed(escapeHtml(attacker.name) + ' breathes fire on ' + escapeHtml(victim.name) + ' ' + hit.amount, 'hit');
    }
    else if (hit.attack === 'claw') pushFeed(escapeHtml(attacker.name) + (miss ? ' claws at ' : ' claws ') + escapeHtml(victim.name) + (miss ? '' : ' ' + hit.amount), miss ? 'miss' : 'hit');
    else if (hit.verb) {
      pushFeed(
        miss
          ? escapeHtml(attacker.name) + ' ' + escapeHtml(hit.verb) + ' ' + escapeHtml(victim.name) + '. Dodged.'
          : escapeHtml(attacker.name) + ' ' + escapeHtml(hit.verb) + ' ' + escapeHtml(victim.name) + ' ' + hit.amount,
        miss ? 'miss' : 'hit'
      );
    }
    else if (miss) pushFeed(escapeHtml(attacker.name) + ' misses ' + escapeHtml(victim.name), 'miss');
    else pushFeed(escapeHtml(attacker.name) + ' hits ' + escapeHtml(victim.name) + ' ' + hit.amount, 'hit');
    if (!from) return;
    if (hit.attack === 'bounce') {
      const origin = hit.via ? actors.get(hit.via) : from;
      if (!hit.via) {
        faceView(from, to);
        playAttack(from, 'bounce', to);
      }
      if (origin) shot(origin, to, 'magic', '#c084fc', true);
      return;
    }
    faceView(from, to);
    const swing = hit.verb ? hit.attack : hit.attack === 'fire' ? 'fire' : hit.attack === 'claw' ? 'melee' : hit.style;
    playAttack(from, swing, to);
    if (from.monster === 'chaos') chaosFx(from, to, hit);
    if (from.monster || swing === 'melee' || hit.verb) return;
    const color = hit.attack === 'mad' ? '#c084fc' : swing === 'fire' ? '#fb923c' : from.glow && from.glow.color;
    const bright = swing === 'fire' || !!(from.weapon && (from.weapon.quality === 'tempered' || from.weapon.quality === 'masterwork'));
    const wait = swing === 'fire' ? 80 : hit.style === 'magic' ? 120 : 140;
    window.setTimeout(() => {
      if (!from.el.isConnected || !bout) return;
      shot(from, to, swing, color, bright);
    }, wait);
  }

  function applyDeath(death) {
    const view = actors.get(death.id);
    if (view) {
      view.dead = true;
      view.attackGen = (view.attackGen || 0) + 1;
      if (view.attackRaf) cancelAnimationFrame(view.attackRaf);
      view.el.classList.add('is-dead');
      view.el.classList.remove('is-lunge', 'is-draw', 'is-cast', 'is-mad', 'is-frozen');
      if (view.card) view.card.classList.remove('is-mad');
      if (view.weaponGlow) view.weaponGlow.classList.remove('is-hot');
      paintLayers(view, 'idle');
      if (view.pray) view.pray.hidden = true;
      if (view.cardPray) view.cardPray.parentElement.hidden = true;
      if (view.card) view.card.classList.add('is-dead');
      bloodPool(view.x, view.y);
      const fallen = bout && bout.fighters.find((f) => f.id === death.id);
      if (fallen) pushFeed(escapeHtml(fallen.name) + ' is defeated', 'dead');
    }
  }

  function raidBoss() {
    return bout && (bout.fighters || []).find((f) => f.monster && !f.minion && f.monster !== 'rat' && f.monster !== 'dragon');
  }

  // A boss with another form refills its bar instead of dying. mountActors resets maxHp on a replay.
  function applyPhase(phase) {
    const boss = raidBoss();
    const view = boss && actors.get(boss.id);
    if (!view) return;
    const img = view.el.querySelector('.boss-sprite');
    if (img && phase.sprite) img.src = phase.sprite;
    const tile = view.card && view.card.querySelector('.tile-dragon');
    if (tile && phase.sprite) tile.src = phase.sprite;
    view.el.classList.add('is-form-' + String(phase.form || '').replace(/[^a-z0-9-]/g, ''));
    if (phase.hp) {
      boss.maxHp = phase.hp;
      setHp(boss, phase.hp);
    }
    burst(view.x, view.y - 2, '#fde68a', 'swell');
    pushFeed(escapeHtml(phase.name || boss.name) + ' ' + escapeHtml(phase.verb || 'changes form'), 'hit');
  }

  function paintMolt(t) {
    const boss = raidBoss();
    const view = boss && actors.get(boss.id);
    if (!view || view.dead) return;
    const molting = (bout.phases || []).some((p) => t >= p.t && t < p.until);
    view.el.classList.toggle('is-molting', molting);
  }

  function bloodPool(x, y) {
    if (!fxEl || !bout) return;
    const el = document.createElement('div');
    el.className = 'blood-pool';
    const jx = Math.round(Math.random() * 6 - 3);
    const jy = Math.round(Math.random() * 4 - 1);
    el.style.left = 'calc(' + (x / bout.width * 100).toFixed(2) + '% + ' + jx + 'px)';
    el.style.top = 'calc(' + (y / bout.height * 100).toFixed(2) + '% + ' + jy + 'px)';
    el.style.setProperty('--pool', (0.85 + Math.random() * 0.35).toFixed(2));
    el.style.setProperty('--spin', Math.round(Math.random() * 36 - 18) + 'deg');
    fxEl.appendChild(el);
  }

  function lastEventTime(list) {
    if (!list || !list.length) return 0;
    return Number(list[list.length - 1].t) || 0;
  }

  function standingCount(t) {
    let n = bout.fighters.length;
    for (const d of bout.deaths) if (d.t <= t) n -= 1;
    return Math.max(1, n);
  }

  function clearHazards() {
    const svg = document.getElementById('arena-hazards');
    if (svg) svg.innerHTML = '';
    const falls = pit && pit.querySelector('.raid-falls');
    if (falls) falls.innerHTML = '';
    const labels = pit && pit.querySelector('.raid-labels');
    if (labels) labels.innerHTML = '';
  }

  // Soft centre-out fills for the breath and spell marks. Referenced from arena.css by id.
  const HAZARD_DEFS = '<defs>' + [
    ['fire', '#fde68a', '#f97316', '#9a3412'],
    ['ice', '#f0f9ff', '#7dd3fc', '#0369a1'],
    ['poison', '#dcfce7', '#4ade80', '#166534'],
    ['shock', '#fefce8', '#facc15', '#a16207'],
    ['moss', '#ecfccb', '#84cc16', '#3f6212'],
    ['bomb', '#fdf2f8', '#ec4899', '#9d174d'],
    ['lava', '#fef3c7', '#f97316', '#7c2d12'],
    ['acid', '#ecfccb', '#84cc16', '#365314'],
  ].map(([id, a, b, c]) => '<radialGradient id="hz-' + id + '">' +
    '<stop offset="0%" stop-color="' + a + '" stop-opacity="0.55"/>' +
    '<stop offset="55%" stop-color="' + b + '" stop-opacity="0.42"/>' +
    '<stop offset="100%" stop-color="' + c + '" stop-opacity="0.5"/></radialGradient>').join('') +
    '</defs>';

  function hazardLabelLayer() {
    const stage = pit && pit.querySelector('.pit-stage');
    if (!stage) return null;
    let layer = stage.querySelector('.raid-labels');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'raid-labels';
      stage.appendChild(layer);
    }
    return layer;
  }

  function paintRaidScene(fight) {
    if (!pit) return;
    pit.classList.remove('is-lair', 'is-pasture', 'is-sewer', 'is-crandor', 'is-wild', 'is-pool', 'is-hillcave', 'is-ungael', 'is-kennel', 'is-mossy', 'is-kbdlair', 'is-kqlair', 'is-shrine', 'is-abyss', 'is-ghorrock', 'is-ney', 'is-crypt', 'is-raid-wait', 'is-coop', 'is-garden', 'is-cove', 'is-karuulm', 'is-eyrie', 'is-ancient', 'is-shadow', 'is-inferno', 'is-webcave', 'is-chasm', 'is-delve', 'is-fortis');
    if (!fight || fight.formation !== 'raid') return;
    const boss = (fight.fighters || []).find((f) => f.monster && !f.minion && f.monster !== 'rat');
    const scene = fight.scene || {
      mole: 'is-lair', brutus: 'is-pasture', scurrius: 'is-sewer', elvarg: 'is-crandor', chaos: 'is-wild', leviathan: 'is-pool',
      obor: 'is-hillcave', vorkath: 'is-ungael', cerberus: 'is-kennel', bryophyta: 'is-mossy', kbd: 'is-kbdlair', kq: 'is-kqlair', zulrah: 'is-shrine', sire: 'is-abyss', muspah: 'is-ghorrock', bloodmoon: 'is-ney',
    }[boss && boss.monster];
    if (scene) pit.classList.add(scene);
  }

  function fallLayer() {
    const stage = pit && pit.querySelector('.pit-stage');
    if (!stage) return null;
    let layer = stage.querySelector('.raid-falls');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'raid-falls';
      stage.appendChild(layer);
    }
    return layer;
  }

  function drawFalls(t) {
    const layer = fallLayer();
    if (!layer) return;
    if (!bout || bout.formation !== 'raid') {
      layer.innerHTML = '';
      return;
    }
    const live = [];
    (bout.hazards || []).forEach((hz, i) => {
      if (hz.attack !== 'rocks') return;
      if (t < hz.t0 || t > hz.t1 + 0.5) return;
      live.push(i);
      let el = layer.querySelector('[data-rock="' + i + '"]');
      if (!el) {
        el = document.createElement('img');
        el.className = 'fall-rock';
        el.alt = '';
        el.src = '/assets/bosses/rock.svg';
        el.dataset.rock = String(i);
        layer.appendChild(el);
      }
      const span = Math.max(0.25, Number(hz.t1) - Number(hz.t0));
      const u = Math.max(0, Math.min(1, (t - hz.t0) / span));
      const drop = u * u;
      const landX = (hz.x / bout.width) * 100;
      const landY = (hz.y / bout.height) * 100;
      const y = -14 + (landY + 14) * drop;
      const size = Math.max(34, Number(hz.r) * 8);
      const spin = ((i * 37) % 50) - 25;
      el.style.left = landX + '%';
      el.style.top = y + '%';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
      el.style.transform = 'translate(-50%, -78%) rotate(' + spin + 'deg)' + (t >= hz.t1 ? ' scale(1.06)' : '');
      el.style.opacity = t > hz.t1 ? String(Math.max(0, 1 - (t - hz.t1) / 0.5)) : '1';
    });
    layer.querySelectorAll('.fall-rock').forEach((el) => {
      if (live.indexOf(Number(el.dataset.rock)) < 0) el.remove();
    });
  }

  // Thrown and breathed marks fly from the boss (x1, y1) and land on the mark at t1.
  // lead is the share of the warn before it leaves the mouth. arc is how high it lobs.
  const LOBS = {
    spit: { lead: 0, arc: 9 },
    bomb: { lead: 0.35, arc: 9 },
    ice: { lead: 0.45, arc: 3 },
    poison: { lead: 0.45, arc: 3 },
    blast: { lead: 0.4, arc: 4 },
  };

  function drawLobs(t) {
    const layer = fallLayer();
    if (!layer || !bout) return;
    const live = [];
    (bout.hazards || []).forEach((hz, i) => {
      const lob = LOBS[hz.attack];
      if (!lob || !(Number(hz.x1) || Number(hz.y1))) return;
      const span = Math.max(0.2, Number(hz.t1) - Number(hz.t0));
      const launch = Number(hz.t0) + span * lob.lead;
      if (t < launch || t > hz.t1) return;
      live.push(i);
      let el = layer.querySelector('[data-lob="' + i + '"]');
      if (!el) {
        el = document.createElement('div');
        el.className = 'lob is-' + hz.attack;
        el.dataset.lob = String(i);
        layer.appendChild(el);
      }
      const u = Math.max(0, Math.min(1, (t - launch) / Math.max(0.1, Number(hz.t1) - launch)));
      const x = Number(hz.x1) + (Number(hz.x) - Number(hz.x1)) * u;
      const y = Number(hz.y1) + (Number(hz.y) - Number(hz.y1)) * u - Math.sin(u * Math.PI) * lob.arc;
      el.style.left = (x / bout.width * 100) + '%';
      el.style.top = (y / bout.height * 100) + '%';
    });
    layer.querySelectorAll('.lob').forEach((el) => {
      if (live.indexOf(Number(el.dataset.lob)) < 0) el.remove();
    });
  }

  function drawRubble(t) {
    const layer = fallLayer();
    if (!layer) return;
    const rocks = (bout && bout.rubble) || [];
    const live = [];
    rocks.forEach((rock, i) => {
      if (t < rock.t) return;
      live.push(i);
      let el = layer.querySelector('[data-rubble="' + i + '"]');
      if (!el) {
        el = document.createElement('img');
        el.className = 'rubble-rock';
        el.alt = '';
        el.src = '/assets/bosses/rock.svg';
        el.dataset.rubble = String(i);
        layer.appendChild(el);
      }
      const size = Math.max(36, Number(rock.r) * 9);
      el.style.left = ((rock.x / bout.width) * 100) + '%';
      el.style.top = ((rock.y / bout.height) * 100) + '%';
      el.style.width = size + 'px';
      el.style.height = size + 'px';
    });
    layer.querySelectorAll('.rubble-rock').forEach((el) => {
      if (live.indexOf(Number(el.dataset.rubble)) < 0) el.remove();
    });
  }

  function coneEase(hz, t) {
    const span = Math.max(0.1, Number(hz.lockAt) - Number(hz.t0));
    const u = Math.max(0, Math.min(1, (t - hz.t0) / span));
    return 1 - Math.pow(1 - u, 3);
  }

  function coneHeading(hz, t) {
    if (t >= hz.lockAt) return Number(hz.a);
    return Number(hz.from) + Number(hz.sweep) * coneEase(hz, t);
  }

  function conePath(hz, heading) {
    const x = Number(hz.x);
    const y = Number(hz.y);
    const r = Number(hz.r);
    const arc = Number(hz.arc);
    const ax = x + Math.cos(heading - arc) * r;
    const ay = y + Math.sin(heading - arc) * r;
    const bx = x + Math.cos(heading + arc) * r;
    const by = y + Math.sin(heading + arc) * r;
    const big = arc * 2 > Math.PI ? 1 : 0;
    return 'M' + x.toFixed(2) + ' ' + y.toFixed(2) + ' L' + ax.toFixed(2) + ' ' + ay.toFixed(2) +
      ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + bx.toFixed(2) + ' ' + by.toFixed(2) + ' Z';
  }

  function drawHazards(t) {
    const svg = document.getElementById('arena-hazards');
    if (!svg || !bout || bout.formation !== 'raid') return;
    const list = bout.hazards || [];
    let markup = '';
    let labels = '';
    for (const hz of list) {
      if (t < hz.t0 || t > hz.t1 + 0.45) continue;
      const cls = t >= hz.t1 ? 'is-hit' : t >= hz.t1 - 0.16 ? 'is-hot' : 'is-warn';
      if (hz.kind === 'cone') {
        const tone = hz.tone ? ' tone-' + String(hz.tone).replace(/[^a-z0-9-]/g, '') : '';
        const spinning = t < hz.lockAt;
        markup += '<path class="' + (spinning ? 'is-spin' : cls) + tone + '" d="' + conePath(hz, coneHeading(hz, t)) + '"></path>';
        if (spinning) continue;
      } else if (hz.kind === 'lane') {
        const tone = hz.tone ? ' tone-' + String(hz.tone).replace(/[^a-z0-9-]/g, '') : '';
        markup += '<line class="' + cls + tone + '" x1="' + hz.x1 + '" y1="' + hz.y1 + '" x2="' + hz.x2 + '" y2="' + hz.y2 + '" stroke-width="' + hz.w + '"></line>';
      } else if (hz.attack === 'rocks') {
        markup += '<ellipse class="' + cls + ' tone-shadow" cx="' + hz.x + '" cy="' + hz.y + '" rx="' + hz.r + '" ry="' + (Number(hz.r) * 0.42).toFixed(2) + '"></ellipse>';
      } else if (hz.kind === 'moon') {
        markup += '<circle class="is-moon' + (hz.tone === 'moon' ? ' is-lit' : ' is-dim') + '" cx="' + hz.x + '" cy="' + hz.y + '" r="' + hz.r + '"></circle>';
      } else if (hz.kind === 'pool') {
        const grow = Math.min(1, (t - hz.t0) / 0.5);
        const fade = t > hz.t1 ? Math.max(0, 1 - (t - hz.t1) / 0.45) : 1;
        const tone = hz.tone === 'blood' ? 'tone-blood' : 'tone-acid';
        markup += '<circle class="is-pool ' + tone + '" cx="' + hz.x + '" cy="' + hz.y + '" r="' + (Number(hz.r) * grow).toFixed(2) + '" opacity="' + fade.toFixed(2) + '"></circle>';
      } else {
        const tone = hz.tone ? ' tone-' + String(hz.tone).replace(/[^a-z0-9-]/g, '') : '';
        markup += '<circle class="' + cls + tone + '" cx="' + hz.x + '" cy="' + hz.y + '" r="' + hz.r + '"></circle>';
      }
      if (hz.attack !== 'rocks' && hz.label) {
        let lx = hz.kind === 'lane' ? (Number(hz.x1) + Number(hz.x2)) / 2 : hz.x;
        let ly = hz.kind === 'lane' ? (Number(hz.y1) + Number(hz.y2)) / 2 : hz.y;
        if (hz.kind === 'cone') {
          lx = Number(hz.x) + Math.cos(hz.a) * hz.r * 0.62;
          ly = Number(hz.y) + Math.sin(hz.a) * hz.r * 0.62;
        }
        const word = String(hz.label || '');
        const tone = hz.tone ? ' tone-' + String(hz.tone).replace(/[^a-z0-9-]/g, '') : '';
        labels += '<span class="hazard-label' + tone + (cls === 'is-warn' ? '' : ' ' + cls) + '" style="left:' + (lx / bout.width * 100).toFixed(2) + '%;top:' + (ly / bout.height * 100).toFixed(2) + '%">' +
          escapeHtml(word.charAt(0) + word.slice(1).toLowerCase()) + '</span>';
      }
    }
    svg.innerHTML = HAZARD_DEFS + markup;
    const labelLayer = hazardLabelLayer();
    if (labelLayer && labelLayer.innerHTML !== labels) labelLayer.innerHTML = labels;
    drawFalls(t);
    drawLobs(t);
    drawRubble(t);
    const fighter = (bout.fighters || []).find((f) => f.monster && !f.minion && f.monster !== 'dragon' && f.monster !== 'rat');
    const view = fighter ? actors.get(fighter.id) : null;
    if (!view || !view.el) return;
    const active = list.find((hz) => t >= hz.t0 && t < hz.t1);
    const turning = active && active.kind === 'cone' ? active : null;
    view.el.classList.toggle('is-turning', !!turning);
    if (turning) {
      // The wrap faces right, and the sprite's width is the cosine of the heading, like a turntable.
      const c = Math.cos(coneHeading(turning, t));
      const settle = coneEase(turning, t);
      const size = Math.abs(c) + (1 - Math.abs(c)) * settle;
      view.wrap.classList.remove('is-left');
      view.el.style.setProperty('--turn', ((c < 0 ? -1 : 1) * Math.max(0.1, size)).toFixed(3));
    }
    ['stomp', 'toss', 'charge', 'claw', 'dirt', 'burrow', 'bite', 'rocks', 'barrage', 'slash', 'fire', 'discord', 'confusion', 'madness', 'orb', 'roar', 'smoke',
      'club', 'maul', 'heads', 'lava', 'bolt', 'breath', 'bomb', 'acid', 'blast', 'ice', 'poison', 'shock', 'bounce', 'swoop'].forEach((id) => {
      const winding = !!(active && active.attack === id) && !view.el.classList.contains('is-' + id);
      view.el.classList.toggle('is-wind-' + id, winding);
    });
  }

  function flashHurt(view) {
    if (!view || view.dead) return;
    const nodes = [view.el, view.card].filter(Boolean);
    nodes.forEach((el) => {
      el.classList.remove('is-hurt');
      void el.offsetWidth;
      el.classList.add('is-hurt');
    });
    window.setTimeout(() => {
      nodes.forEach((el) => el.classList.remove('is-hurt'));
    }, 320);
  }

  function finish() {
    playing = false;
    cancelAnimationFrame(raf);
    clearHazards();
    if (pit) pit.classList.remove('is-enraged');
    const named = (bout.winnerIds || []).map((id) => bout.fighters.find((f) => f.id === id)).filter((f) => f && !f.monster);
    const single = !named.length ? bout.fighters.find((f) => f.id === bout.winnerId) : null;
    const bossWin = !!(single && single.monster);
    const dragonWin = bossWin && single.monster === 'dragon';
    const playerWin = !!(single && !single.monster);
    if (!tourneyBusy) {
      if (named.length || playerWin) playVictoryMusic();
      else stopFightMusic();
    }
    const celebrate = named.length ? named : (playerWin ? [single] : []);
    celebrate.forEach((fighter) => {
      const view = actors.get(fighter.id);
      if (view) view.el.classList.add('is-winner');
      if (view && view.card) view.card.classList.add('is-winner');
    });
    if (named.length || bossWin || playerWin) {
      banner.hidden = false;
      if (named.length) {
        banner.innerHTML = '<span class="text-xs uppercase tracking-wide">' + (named.length === 1 ? 'Survivor' : 'Survivors') + '</span><strong>' +
          escapeHtml(named.map((f) => f.name).join(', ')) + '</strong>';
      } else if (dragonWin) {
        banner.innerHTML = '<span class="text-xs uppercase tracking-wide">Dragon</span><strong>The dragon wins</strong>';
      } else if (bossWin) {
        banner.innerHTML = '<span class="text-xs uppercase tracking-wide">Boss</span><strong>' + escapeHtml(single.name) + ' wins</strong>' +
          (bout.called ? '<span class="text-sm text-slate-300">Time called</span>' : '');
      } else {
        const note = bout.pkNote ? ' · ' + bout.pkNote : '';
        banner.innerHTML = '<span class="text-xs uppercase tracking-wide">Winner</span><strong>' +
          escapeHtml(single.name) + '</strong><span class="text-sm text-slate-300">Combat ' + single.combat +
          (bout.called ? ' · time called' : '') + escapeHtml(note) + '</span>';
      }
    }
    if (linesEl) linesEl.innerHTML = '';
    statusEl.textContent = named.length
      ? named.map((f) => f.name).join(', ') + (named.length === 1 ? ' survives.' : ' survive.')
      : dragonWin ? 'The dragon wins.'
      : bossWin ? single.name + (bout.called ? ' wins. Time called.' : ' wins.')
      : playerWin ? single.name + ' wins.'
      : 'The pit is empty.';
    const done = onFightDone;
    onFightDone = null;
    if (done) {
      done();
      return;
    }
    const night = nightDone;
    nightDone = null;
    if (night) night();
  }

  function cueBossSounds(t) {
    const prev = soundT;
    soundT = t;
    if (!soundOn || !bout || !bout.hazards) return;
    const mole = (bout.fighters || []).some((f) => f.monster === 'mole');
    for (const hz of bout.hazards) {
      if (!hz) continue;
      let at = 0;
      let play = null;
      if (hz.attack === 'charge' || hz.attack === 'swoop') {
        at = hz.t0 + (hz.t1 - hz.t0) * 0.62;
        play = playChargeSound;
      } else if (mole && (hz.attack === 'claw' || hz.attack === 'dirt' || hz.attack === 'burrow')) {
        at = hz.t1;
        play = playMoleSound;
      }
      if (!play || !(at > prev && at <= t)) continue;
      play();
    }
  }

  function frame(now) {
    if (!playing || !bout) return;
    const t = playFrom + ((now - playOrigin) / 1000) * playSpeed * PACE;
    const enraged = !!(bout.rageAt && t >= bout.rageAt);
    if (pit) pit.classList.toggle('is-enraged', enraged);
    if (enraged && !rageShown) {
      rageShown = true;
      pushFeed(escapeHtml(bout.bossName || 'The boss') + ' is enraged', 'hit');
    }
    for (const f of bout.fighters) {
      const view = actors.get(f.id);
      if (!view || view.dead) continue;
      if (f.monster && f.monster !== 'rat') view.el.classList.toggle('is-enraged', enraged);
      const pos = sampleTrack(view.pts, t);
      if (view.wasHidden && !pos.hidden && view.el.classList.contains('is-growthling')) {
        view.el.classList.add('is-sprout');
        window.setTimeout(() => view.el.classList.remove('is-sprout'), 620);
      }
      if (view.wasHidden && !pos.hidden && f.spectral && !view.rose) {
        view.rose = true;
        view.el.classList.add('is-rising');
        view.el.style.opacity = '0';
        window.requestAnimationFrame(() => {
          view.el.style.transition = 'opacity 1.55s ease, filter 1.55s ease';
          view.el.style.opacity = '1';
        });
        window.setTimeout(() => {
          view.el.classList.remove('is-rising');
          view.el.style.transition = '';
          view.el.style.opacity = '';
        }, 1650);
      }
      view.wasHidden = !!pos.hidden;
      view.el.classList.toggle('is-hidden', !!pos.hidden);
      if (pos.hidden) continue;
      const prevX = view.x;
      view.x = pos.x;
      view.y = pos.y;
      view.target = pos.target;
      place(view.el, pos.x, pos.y, bout.width, bout.height);
      view.wrap.classList.toggle('is-left', facingLeft(view, pos, prevX));
      view.wrap.classList.toggle('is-walk', !!pos.moving && !pos.buried);
      view.el.classList.toggle('is-burrowed', !!pos.buried);
      const mad = !!view.madUntil && t < view.madUntil;
      view.el.classList.toggle('is-mad', mad);
      if (view.card) view.card.classList.toggle('is-mad', mad);
      view.el.classList.toggle('is-frozen', !!view.frozenUntil && t < view.frozenUntil);
      setPrayer(view, t);
      setSpeed(view, t);
    }
    while (shownHit < bout.hits.length && bout.hits[shownHit].t <= t) {
      applyEvent(bout.hits[shownHit]);
      shownHit += 1;
    }
    while (shownDeath < bout.deaths.length && bout.deaths[shownDeath].t <= t) {
      applyDeath(bout.deaths[shownDeath]);
      shownDeath += 1;
    }
    const phases = bout.phases || [];
    while (shownPhase < phases.length && phases[shownPhase].t <= t) {
      applyPhase(phases[shownPhase]);
      shownPhase += 1;
    }
    paintMolt(t);
    drawHazards(t);
    cueBossSounds(t);
    drawAims();
    const endAt = tourneyBusy
      ? Math.max(Number(bout.duration) || 0, lastEventTime(bout.hits), lastEventTime(bout.deaths))
      : Number(bout.duration) || 0;
    const raidFight = bout.formation === 'raid';
    const stillGoing = tourneyBusy ? t < endAt : (t < endAt && (raidFight || standingCount(t) > 1));
    if (stillGoing) {
      statusEl.textContent = fightTitle;
      raf = requestAnimationFrame(frame);
      return;
    }
    if (tourneyBusy) {
      if (!tourneySettleAt) tourneySettleAt = now;
      if (now - tourneySettleAt < 1000) {
        statusEl.textContent = fightTitle;
        raf = requestAnimationFrame(frame);
        return;
      }
    }
    finish();
  }

  function arm(fight, title) {
    introToken += 1;
    if (!tourneyBusy) introducing = false;
    cancelAnimationFrame(raf);
    playing = false;
    bout = fight;
    const styleName = { ring: 'Ring', pairs: 'Pairs', scatter: 'Random', dragon: 'Dragon', duel: 'Duel' };
    const style = fight && styleName[fight.formation] ? styleName[fight.formation] : '';
    fightTitle = (title || 'Spoopfight') + (style ? ' · ' + style : '');
    playSpeed = (title || '') === 'PK' || (title || '') === 'Duel' ? PK_SPEED : ARENA_SPEED;
    shownHit = 0;
    shownDeath = 0;
    shownPhase = 0;
    rageShown = false;
    if (pit) pit.classList.remove('is-enraged');
    clearFeed();
    clearHazards();
    paintRaidScene(fight);
    renderRoster(fight);
    mountActors(fight);
    paintBossBar(fight);
    const call = pit && pit.querySelector('.fight-call');
    if (call) {
      call.classList.remove('is-on');
      call.hidden = true;
    }
    statusEl.textContent = fightTitle;
  }

  function pitCenter() {
    const stage = pit && pit.querySelector('.pit-stage');
    const pitRect = pit.getBoundingClientRect();
    const stageRect = stage ? stage.getBoundingClientRect() : pitRect;
    if (!stageRect.width || !stageRect.height) return { x: bout.width / 2, y: bout.height * 0.58 };
    const cx = pitRect.left + pitRect.width / 2;
    const cy = pitRect.top + pitRect.height * 0.58;
    return {
      x: ((cx - stageRect.left) / stageRect.width) * bout.width,
      y: ((cy - stageRect.top) / stageRect.height) * bout.height,
    };
  }

  function clearIntroPose(el) {
    el.style.transition = '';
    el.style.transform = '';
    el.style.opacity = '';
    el.classList.remove('is-hidden', 'is-entrance', 'is-flying');
  }

  function runIntro() {
    const token = ++introToken;
    introducing = true;
    playFightMusic(!tourneyBusy);
    if (linesEl) linesEl.style.visibility = 'hidden';
    const order = (bout && bout.fighters) || [];
    order.forEach((f) => {
      const view = actors.get(f.id);
      if (view) view.el.classList.add('is-hidden');
    });
    const alive = () => token === introToken && bout;
    return new Promise((resolve) => {
      let index = 0;
      function finishIntro() {
        if (!alive()) {
          resolve(false);
          return;
        }
        if (!tourneyBusy) introducing = false;
        if (linesEl) linesEl.style.visibility = '';
        resolve(true);
      }
      function showCall() {
        if (!alive()) {
          resolve(false);
          return;
        }
        let call = pit.querySelector('.fight-call');
        if (!call) {
          call = document.createElement('div');
          call.className = 'fight-call';
          call.textContent = 'Fight';
          pit.appendChild(call);
        }
        call.hidden = false;
        call.classList.remove('is-on');
        void call.offsetWidth;
        call.classList.add('is-on');
        window.setTimeout(() => {
          if (call) {
            call.classList.remove('is-on');
            call.hidden = true;
          }
          finishIntro();
        }, FIGHT_CALL_MS);
      }
      function step() {
        if (!alive()) {
          resolve(false);
          return;
        }
        if (index >= order.length) {
          showCall();
          return;
        }
        const fighter = order[index];
        index += 1;
        const view = actors.get(fighter.id);
        if (!view || fighter.spectral) {
          window.setTimeout(step, fighter && fighter.spectral ? 30 : 0);
          return;
        }
        const spot = sampleTrack(view.pts, 0);
        const center = pitCenter();
        const el = view.el;
        const boss = !!fighter.monster;
        el.style.transition = 'none';
        el.style.opacity = '0';
        el.style.transform = 'translate(-50%, -72%) scale(' + (boss ? 0.72 : 0.35) + ')';
        place(el, center.x, center.y, bout.width, bout.height);
        el.classList.remove('is-hidden');
        el.classList.add('is-entrance');
        void el.offsetWidth;
        el.style.transition = 'transform 0.18s cubic-bezier(.15, 1.3, .35, 1), opacity 0.18s linear';
        el.style.opacity = '1';
        el.style.transform = 'translate(-50%, -72%) scale(' + (boss ? 1.08 : 3.6) + ')';
        playIntroSound();
        window.setTimeout(() => {
          if (!alive()) return;
          el.classList.remove('is-entrance');
          el.classList.add('is-flying');
          el.style.transition = 'left 0.9s cubic-bezier(.5, .05, .25, 1), top 0.9s cubic-bezier(.5, .05, .25, 1), transform 0.9s cubic-bezier(.5, .05, .25, 1)';
          void el.offsetWidth;
          place(el, spot.x, spot.y, bout.width, bout.height);
          el.style.transform = 'translate(-50%, -100%) scale(1)';
        }, INTRO_HOLD);
        window.setTimeout(() => {
          if (!alive()) return;
          clearIntroPose(el);
          view.x = spot.x;
          view.y = spot.y;
          step();
        }, INTRO_MS);
      }
      step();
    });
  }

  function beginFight(withIntro) {
    if (withIntro) {
      runIntro().then((ok) => {
        if (ok) start();
      });
      return;
    }
    start();
  }

  function start() {
    if (!bout || playing) return;
    playFightMusic(false);
    shownHit = 0;
    shownDeath = 0;
    shownPhase = 0;
    playFrom = 0;
    soundT = 0;
    playOrigin = performance.now();
    tourneySettleAt = 0;
    playing = true;
    if (!tourneyBusy) introducing = false;
    if (fxEl) fxEl.querySelectorAll('.blood-pool').forEach((el) => el.remove());
    if (linesEl) linesEl.style.visibility = '';
    if (banner) banner.hidden = true;
    if (resultsEl) resultsEl.hidden = true;
    if (waitEl) waitEl.hidden = true;
    hideRecap();
    bout.fighters.forEach((f) => {
      const view = actors.get(f.id);
      if (!view) return;
      view.dead = false;
      view.attackGen = (view.attackGen || 0) + 1;
      if (view.attackRaf) cancelAnimationFrame(view.attackRaf);
      view.el.classList.remove('is-dead', 'is-winner', 'is-lunge', 'is-draw', 'is-cast');
      if (view.weaponGlow) view.weaponGlow.classList.remove('is-hot');
      paintLayers(view, 'idle');
      if (view.card) view.card.classList.remove('is-dead', 'is-winner');
      openHp(f, view);
      setPrayer(view, 0);
      setSpeed(view, 0);
      const startPos = sampleTrack(view.pts, 0);
      view.x = startPos.x;
      view.y = startPos.y;
      view.target = startPos.target || firstAim(view.pts);
      place(view.el, startPos.x, startPos.y, bout.width, bout.height);
    });
    bout.fighters.forEach((f) => {
      const view = actors.get(f.id);
      if (!view || !view.target) return;
      const other = actors.get(view.target);
      if (other) view.wrap.classList.toggle('is-left', other.x < view.x - 0.35);
    });
    statusEl.textContent = fightTitle;
    raf = requestAnimationFrame(frame);
  }

  function formatRemain(ms) {
    const safe = Math.max(0, ms);
    const total = Math.floor(safe / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return pad(h) + ':' + pad(m) + ':' + pad(s);
  }

  function worldMs() {
    return simMode ? worldNowMs : Date.now() + clockOffset;
  }

  function liveFor(atMs, fight, speed, showMs) {
    if (!atMs) return false;
    const explicit = Number(showMs) || 0;
    const duration = fight ? Number(fight.duration) || 0 : 0;
    const playback = explicit > 0 ? explicit : (duration / (speed * PACE)) * 1000;
    if (!(playback > 0)) return false;
    const windowMs = Math.max(2 * 60 * 1000, playback + 60 * 1000);
    const age = worldMs() - atMs;
    return age >= -5000 && age <= windowMs;
  }

  function clearStage() {
    introToken += 1;
    tourneyToken += 1;
    const pendingFight = onFightDone;
    onFightDone = null;
    tourneyBusy = false;
    introducing = false;
    cancelAnimationFrame(raf);
    playing = false;
    if (pendingFight) pendingFight();
    removeTourneyDom();
    if (rosterEl) rosterEl.hidden = false;
    if (musicMode === 'fight') stopFightMusic();
    cancelAnimationFrame(raf);
    playing = false;
    bout = null;
    hideLoadout();
    banner.hidden = true;
    banner.innerHTML = '';
    actors.clear();
    actorsEl.innerHTML = '';
    fxEl.innerHTML = '';
    clearHazards();
    if (linesEl) {
      linesEl.innerHTML = '';
      linesEl.style.visibility = '';
    }
    const call = pit && pit.querySelector('.fight-call');
    if (call) {
      call.classList.remove('is-on');
      call.hidden = true;
    }
    rosterEl.innerHTML = '';
    clearFeed();
    paintPot(upcomingPot);
    if (resultsEl) {
      resultsEl.hidden = true;
      resultsEl.innerHTML = '';
    }
  }

  function hideRecap() {
    recapAt = '';
    recapStatus = '';
    if (!recapEl) return;
    recapEl.hidden = true;
    recapEl.classList.remove('is-dragon');
    recapEl.innerHTML = '';
  }

  function restPit() {
    clearStage();
    hideRecap();
    if (waitEl) waitEl.hidden = false;
  }

  function formatGold(net) {
    const value = Number(net) || 0;
    const sign = value > 0 ? '+' : value < 0 ? '\u2212' : '';
    return sign + Math.abs(value).toLocaleString('en-US');
  }

  function placeLabel(n) {
    const v = n % 100;
    if (v >= 11 && v <= 13) return n + 'th';
    const tail = n % 10;
    if (tail === 1) return n + 'st';
    if (tail === 2) return n + 'nd';
    if (tail === 3) return n + 'rd';
    return n + 'th';
  }

  function outcomeOf(fight, fallback) {
    const fighters = (fight && fight.fighters) || [];
    const named = (fight && fight.winnerIds || []).map((id) => fighters.find((f) => f.id === id)).filter((f) => f && !f.monster);
    if (named.length === 1) return { title: 'Winner', name: named[0].name };
    if (named.length > 1) return { title: 'Survivors', name: named.map((f) => f.name).join(', ') };
    const single = fighters.find((f) => f.id === (fight && fight.winnerId));
    if (single && single.monster) return { title: 'Dragon', name: 'The dragon' };
    if (single) return { title: 'Winner', name: single.name };
    return { title: 'Winner', name: fallback || 'Nobody' };
  }

  function fightStatRows(fight, results) {
    const byName = new Map();
    ((fight && fight.fighters) || []).forEach((f) => {
      byName.set(String(f.name || '').toLowerCase(), {
        id: f.id,
        name: f.name,
        monster: !!f.monster,
        dealt: 0,
        taken: 0,
        pks: 0,
        hits: 0,
        swings: 0,
        best: 0,
      });
    });
    function rowFor(id) {
      const fighter = ((fight && fight.fighters) || []).find((f) => f.id === id);
      if (!fighter) return null;
      return byName.get(String(fighter.name || '').toLowerCase()) || null;
    }
    ((fight && fight.hits) || []).forEach((hit) => {
      const amount = hit.amount > 0 && !hit.miss ? hit.amount : 0;
      const from = rowFor(hit.from);
      const to = rowFor(hit.to);
      if (from) {
        from.swings += 1;
        if (amount > 0) {
          from.dealt += amount;
          from.hits += 1;
          if (amount > from.best) from.best = amount;
        }
      }
      if (to && amount > 0) to.taken += amount;
    });
    ((fight && fight.deaths) || []).forEach((death) => {
      const killer = rowFor(death.by);
      if (killer) killer.pks += 1;
    });
    const used = new Set();
    const ordered = [];
    (results || []).forEach((result) => {
      const key = String(result.name || '').toLowerCase();
      const stat = byName.get(key);
      if (!stat || stat.monster) return;
      used.add(key);
      ordered.push(Object.assign({}, stat, { place: result.place, won: !!result.won }));
    });
    byName.forEach((stat, key) => {
      if (used.has(key) || stat.monster) return;
      ordered.push(Object.assign({}, stat, { place: ordered.length + 1 }));
    });
    byName.forEach((stat) => {
      if (!stat.monster) return;
      ordered.push(Object.assign({}, stat, { place: null, won: !!(fight && fight.winnerId === stat.id) }));
    });
    return ordered;
  }

  function tourneyStatRows(tourney, results) {
    const byName = new Map();
    (tourney.cast || []).forEach((entry) => {
      byName.set(String(entry.name || '').toLowerCase(), {
        name: entry.name,
        dealt: 0,
        taken: 0,
        pks: 0,
        hits: 0,
        swings: 0,
        best: 0,
      });
    });
    (tourney.matches || []).forEach((match) => {
      const bout = match.bout;
      if (!bout) return;
      const idName = new Map((bout.fighters || []).map((f) => [f.id, f.name]));
      (bout.hits || []).forEach((hit) => {
        const amount = hit.amount > 0 && !hit.miss ? hit.amount : 0;
        const from = byName.get(String(idName.get(hit.from) || '').toLowerCase());
        const to = byName.get(String(idName.get(hit.to) || '').toLowerCase());
        if (from) {
          from.swings += 1;
          if (amount > 0) {
            from.dealt += amount;
            from.hits += 1;
            if (amount > from.best) from.best = amount;
          }
        }
        if (to && amount > 0) to.taken += amount;
      });
      (bout.deaths || []).forEach((death) => {
        const killer = byName.get(String(idName.get(death.by) || '').toLowerCase());
        if (killer) killer.pks += 1;
      });
    });
    const used = new Set();
    const ordered = [];
    (results || []).forEach((result) => {
      const key = String(result.name || '').toLowerCase();
      const stat = byName.get(key);
      if (!stat) return;
      used.add(key);
      ordered.push(Object.assign({}, stat, { place: result.place, won: !!result.won }));
    });
    byName.forEach((stat, key) => {
      if (used.has(key)) return;
      ordered.push(Object.assign({}, stat, { place: ordered.length + 1 }));
    });
    return ordered;
  }

  function paintRecap(last) {
    if (!recapEl) return;
    const fight = last && last.bout;
    const tourney = last && last.tournament;
    const dragon = !!(fight && fight.formation === 'dragon');
    const outcome = tourney
      ? { title: 'Champion', name: (last && last.winner) || 'Nobody' }
      : outcomeOf(fight, last && last.winner);
    const results = (last && last.results) || [];
    const stats = tourney ? tourneyStatRows(tourney, results) : fightStatRows(fight, results);
    recapStatus = tourney
      ? outcome.name + ' wins the Tournament.'
      : outcome.name + (outcome.title === 'Winner' && !/wins$/.test(outcome.name) ? ' wins.' : '.');
    if (outcome.title === 'Survivors') recapStatus = outcome.name + ' survive.';
    if (outcome.title === 'Dragon') recapStatus = 'The dragon wins.';
    recapEl.classList.toggle('is-dragon', dragon);
    const pot = last && last.pot != null
      ? '<div class="recap-pot"><span>Pot</span><strong>' + Number(last.pot).toLocaleString('en-US') + '</strong></div>'
      : '';
    const note = fight && fight.called ? '<p class="recap-note">Time called.</p>' : '';
    const places = results.length
      ? results.map((row) => {
          const net = Number(row.gold) || 0;
          const tone = net > 0 ? 'is-up' : net < 0 ? 'is-down' : '';
          const prize = row.payout != null
            ? '<span>Prize ' + Number(row.payout).toLocaleString('en-US') + '</span>'
            : '';
          return '<li class="recap-row' + (row.place === 1 ? ' is-first' : '') + '">' +
            '<span class="recap-place">' + placeLabel(row.place) + '</span>' +
            '<span class="recap-name">' + escapeHtml(row.name) + '</span>' +
            '<span class="recap-earn"><strong class="' + tone + '">' + formatGold(net) + '</strong>' + prize + '</span>' +
          '</li>';
        }).join('')
      : '<li class="recap-row"><span class="recap-name">No placements recorded.</span></li>';
    const statHead = '<div class="recap-stat-head"><span>Fighter</span><span>Dmg</span><span>Taken</span><span>PKs</span><span>Best</span></div>';
    const statList = stats.length
      ? stats.map((row) => {
          const acc = row.swings ? Math.round((row.hits / row.swings) * 100) + '% accuracy' : '';
          const tip = acc ? row.name + ' · ' + acc : row.name;
          return '<li class="recap-stat' + (row.won ? ' is-first' : '') + '">' +
            '<b title="' + escapeHtml(tip) + '">' + escapeHtml(row.name) + '</b>' +
            '<span>' + row.dealt.toLocaleString('en-US') + '</span>' +
            '<span>' + row.taken.toLocaleString('en-US') + '</span>' +
            '<span>' + row.pks + '</span>' +
            '<span>' + row.best + '</span>' +
          '</li>';
        }).join('')
      : '<li class="recap-row"><span class="recap-name">No fight stats.</span></li>';
    recapEl.innerHTML =
      '<div class="recap-card">' +
        '<div class="recap-head">' +
          '<div><p class="recap-kicker">' + (tourney ? 'Tournament' : dragon ? 'Dragon fight' : 'Spoopfight') + '</p>' +
            '<p class="recap-winner">' + escapeHtml(outcome.name) + '</p>' + note + '</div>' +
          pot +
        '</div>' +
        '<div class="recap-body">' +
          '<section class="recap-col"><h3>Placements</h3><ol class="recap-list">' + places + '</ol></section>' +
          '<section class="recap-col"><h3>Fight stats</h3>' + statHead + '<ol class="recap-list">' + statList + '</ol></section>' +
        '</div>' +
        '<div class="recap-actions">' +
          '<button type="button" class="replay-btn" data-recap="replay">Watch again</button>' +
          '<button type="button" class="replay-btn" data-recap="close">Next fight</button>' +
        '</div>' +
      '</div>';
    recapEl.hidden = false;
  }

  function presentRecap(last) {
    if (!last || (!last.bout && !last.tournament)) {
      restPit();
      return;
    }
    recapAt = last.at || 'shown';
    clearStage();
    if (waitEl) waitEl.hidden = true;
    paintRecap(last);
    if (statusEl) statusEl.textContent = recapStatus;
    syncReplay();
    tickCountdown();
  }

  function leaveRecap() {
    const status = recapStatus;
    hideRecap();
    if (waitEl) waitEl.hidden = false;
    if (statusEl) statusEl.textContent = status || 'Waiting for 9:00pm ET.';
    syncReplay();
    tickCountdown();
  }

  function replayMissing(row) {
    if (!row || !row.hasReplay) return false;
    if (row.raid) return false;
    if (row.bout) return false;
    if (row.tournament && Array.isArray(row.tournament.matches) && row.tournament.matches.length) return false;
    return true;
  }

  function fightStub(row) {
    if (!row) return null;
    if (row.bout) return row.bout;
    if (row.boutDuration) return { duration: row.boutDuration };
    return { duration: 0 };
  }

  async function hydrateReplay(data, force) {
    const last = data.last;
    const lastPk = data.lastPk;
    const showMs = last && last.tournament ? last.tournament.showMs : (last && last.showMs) || 0;
    const pkSoon = !!(lastPk && liveFor(Date.parse(lastPk.at), fightStub(lastPk), PK_SPEED, 0));
    const nightSoon = !!(last && liveFor(Date.parse(last.at), fightStub(last), ARENA_SPEED, showMs));
    const needLast = last && replayMissing(last) && (force || nightSoon);
    const needPk = lastPk && replayMissing(lastPk) && (force || pkSoon);
    if (!needLast && !needPk) return data;
    const res = await fetch('/api/arena?replay=1');
    const full = await res.json().catch(() => ({}));
    if (!res.ok) return data;
    if (needLast && full.last) data.last = full.last;
    if (needPk && full.lastPk) data.lastPk = full.lastPk;
    return data;
  }

  async function playReplay() {
    if (!replayLast || playing || introducing) return;
    if (replayMissing(replayLast)) {
      const data = { last: replayLast, lastPk: null };
      await hydrateReplay(data, true);
      replayLast = data.last || replayLast;
    }
    if (replayMissing(replayLast)) return;
    hideRecap();
    if (waitEl) waitEl.hidden = true;
    if (replayBtn) replayBtn.hidden = true;
    paintPot(lastPot || upcomingPot);
    if (replayLast.tournament) {
      nightDone = function () {
        restPit();
        const name = replayLast.winner || 'Champion';
        if (statusEl) statusEl.textContent = name + ' won the Tournament.';
        syncReplay();
        tickCountdown();
      };
      runTournament(replayLast.tournament);
      return;
    }
    if (!replayLast.bout) return;
    nightDone = function () {
      presentRecap(replayLast);
    };
    arm(replayLast.bout, 'Spoopfight');
    start();
  }

  function syncReplay() {
    if (!replayBtn) return;
    const pkWaiting = !!(pkAtMs && worldMs() < pkAtMs);
    const replayable = replayLast && (replayLast.bout || replayLast.tournament || replayLast.raid || replayLast.hasReplay);
    replayBtn.hidden = !replayable || playing || introducing || pkWaiting;
  }

  function showPkWait(text) {
    countdownEl.classList.add('is-pk');
    waitEl.classList.add('is-pk');
    if (waitKicker) waitKicker.textContent = pkStaked ? 'Duel' : 'PK';
    countdownEl.textContent = (simMode ? 'Simulated · ' : '') + (pkStaked ? 'Duel ' : 'PK ') + text;
    waitClock.textContent = text;
    waitWhen.textContent = pkA + ' vs ' + pkB + (pkReason ? ' — ' + pkReason : '');
    paintOdds(true);
    paintLobbyScene(true);
  }

  function showNightWait(text) {
    countdownEl.classList.remove('is-pk');
    waitEl.classList.remove('is-pk');
    if (waitKicker) waitKicker.textContent = 'Next ' + nextTitle;
    countdownEl.textContent = (simMode ? 'Simulated · ' : '') + 'Next ' + nextTitle + ' ' + text;
    waitClock.textContent = text;
    waitWhen.textContent = [nextLabel, nextDetail].filter(Boolean).join(' · ');
    paintOdds(false);
    paintLobbyScene(false);
  }

  function paintLobbyScene(pk) {
    if (!pit) return;
    const lobby = !!(waitEl && !waitEl.hidden) && !playing && !introducing;
    pit.classList.toggle('is-raid-wait', lobby && !pk && nextKind === 'raid');
    if (lobby) pit.classList.remove('is-lair', 'is-pasture', 'is-sewer', 'is-crandor', 'is-wild', 'is-pool', 'is-enraged');
  }

  // Strength is average gear, plus 1.5 for each combat level after 1.
  // A duel is a logistic on that gap. One metal tier of gear is 10 points, and
  // a bout's form swing (10–20% hot or cold) plus the 18–85% hit cap is about
  // that big, so a tier is 61/39 rather than a lock. The old scale of 16 made
  // a close field's bracket price half the night past +20000.
  // The bracket is the same shuffle the night uses, then the final is best of 3.
  const ODDS_SCALE = 50;

  function oddsStrength(row) {
    return Number(row.gear) + Math.max(0, Number(row.combat) - 1) * 1.5;
  }

  function oddsAmerican(p) {
    if (!(p > 0)) return '—';
    if (p >= 0.999) return '-100000';
    if (p >= 0.5) return '-' + Math.round((100 * p) / (1 - p));
    return '+' + Math.round((100 * (1 - p)) / p);
  }

  function oddsBeat(a, b) {
    return 1 / (1 + Math.pow(10, (b - a) / ODDS_SCALE));
  }

  function oddsSeries(p, bestOf) {
    if (bestOf !== 3) return p;
    return p * p * (3 - 2 * p);
  }

  function oddsPow2(n) {
    let p = 1;
    while (p * 2 <= n) p *= 2;
    return p;
  }

  function oddsSide(names) {
    let slots = names.map((name) => ({ name: name }));
    if (slots.length <= 1) return slots[0] || null;
    for (let guard = 0; slots.length > 1 && guard < 8; guard++) {
      const power = oddsPow2(slots.length);
      const shrinking = slots.length === power;
      const pairMatches = shrinking ? slots.length / 2 : slots.length - power;
      const byeCount = shrinking ? 0 : power - pairMatches;
      const toCenter = pairMatches + byeCount === 1;
      const next = [];
      let cursor = 0;
      for (let i = 0; i < pairMatches; i++) {
        const match = { a: slots[cursor++], b: slots[cursor++], bestOf: 1 };
        if (toCenter) return match;
        next.push(match);
      }
      for (let i = 0; i < byeCount; i++) next.push(slots[cursor++]);
      slots = next;
    }
    return slots[0] || null;
  }

  function oddsDist(node, score) {
    if (!node) return new Map();
    if (node.name) return new Map([[node.name, 1]]);
    const left = oddsDist(node.a, score);
    const right = oddsDist(node.b, score);
    const out = new Map();
    left.forEach((pa, a) => {
      right.forEach((pb, b) => {
        const win = oddsSeries(oddsBeat(score.get(a) || 0, score.get(b) || 0), node.bestOf);
        out.set(a, (out.get(a) || 0) + pa * pb * win);
        out.set(b, (out.get(b) || 0) + pa * pb * (1 - win));
      });
    });
    return out;
  }

  function priceNight(board) {
    const field = board.field || [];
    const score = new Map(field.map((row) => [row.name, oddsStrength(row)]));
    let probs;
    if (board.kind === 'ffa') {
      const weights = field.map((row) => Math.pow(10, oddsStrength(row) / ODDS_SCALE));
      const sum = weights.reduce((total, weight) => total + weight, 0) || 1;
      probs = new Map(field.map((row, i) => [row.name, weights[i] / sum]));
    } else if (board.kind === 'raid') {
      probs = new Map(field.map((row) => [row.name, 0]));
    } else {
      const cast = Array.isArray(board.cast) && board.cast.length === field.length
        ? board.cast
        : field.map((row) => row.name);
      const mid = Math.ceil(cast.length / 2);
      probs = oddsDist({
        a: oddsSide(cast.slice(0, mid)),
        b: oddsSide(cast.slice(mid)),
        bestOf: 3,
      }, score);
    }
    return field.map((row) => ({
      name: row.name,
      gear: row.gear,
      hp: row.hp,
      atk: row.atk,
      str: row.str,
      def: row.def,
      rng: row.rng,
      mag: row.mag,
      pry: row.pry,
      p: probs.get(row.name) || 0,
    })).sort((a, b) => b.p - a.p || a.name.localeCompare(b.name));
  }

  function oddsNum(value) {
    const n = Number(value);
    return Number.isFinite(n) ? String(n) : '–';
  }

  function oddsGear(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '–';
    const rounded = Math.round(n * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }

  const ODDS_TREND_KEY = 'spoop-odds-trend';
  const ODDS_TREND_MS = 60 * 60 * 1000;
  let oddsTrendAt = 0;

  function readOddsTrend() {
    const cutoff = Date.now() - ODDS_TREND_MS;
    try {
      const saved = JSON.parse(localStorage.getItem(ODDS_TREND_KEY) || 'null');
      if (!saved || saved.night !== nextAtMs || !Array.isArray(saved.samples)) return [];
      return saved.samples.filter((row) => row && row.t >= cutoff && row.p);
    } catch (err) {
      return [];
    }
  }

  function noteOddsTrend(rows) {
    const now = Date.now();
    const samples = readOddsTrend();
    const last = samples[samples.length - 1];
    if (last && now - last.t < 20000) return samples;
    const probs = {};
    rows.forEach((row) => { probs[row.name] = Math.round(row.p * 10000) / 10000; });
    samples.push({ t: now, p: probs });
    const cutoff = now - ODDS_TREND_MS;
    const kept = samples.filter((row) => row.t >= cutoff).slice(-180);
    try {
      localStorage.setItem(ODDS_TREND_KEY, JSON.stringify({ night: nextAtMs, samples: kept }));
    } catch (err) { /* storage full or private mode */ }
    oddsTrendAt = now;
    return kept;
  }

  function oddsTrend(name, samples, current) {
    if (!samples.length || !(current > 0)) return 'flat';
    const oldest = samples[0];
    if (!oldest || Date.now() - oldest.t < 5 * 60 * 1000) return 'flat';
    const then = oldest.p[name];
    if (!(then > 0)) return 'flat';
    const delta = current - then;
    if (Math.abs(delta) < 0.004) return 'flat';
    return delta > 0 ? 'up' : 'down';
  }

  function trendMark(kind) {
    if (kind === 'up') {
      return '<span class="trend trend-up" title="More likely over the last hour"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M1.5 11.5 6 7l3 2.5L14.5 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M9.5 3H14.5V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg></span>';
    }
    if (kind === 'down') {
      return '<span class="trend trend-down" title="Less likely over the last hour"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M1.5 4.5 6 9l3-2.5L14.5 13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M9.5 13H14.5V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg></span>';
    }
    return '<span class="trend trend-flat" title="Little change over the last hour">~</span>';
  }

  const LINE_COLORS = ['#fde68a', '#4ade80', '#38bdf8', '#f472b6', '#fb923c', '#a78bfa', '#f87171', '#2dd4bf', '#e879f9', '#93c5fd'];
  const ODDS_CAP = 10000;
  const CHART = { w: 520, h: 176, l: 52, r: 10, t: 8, b: 22 };

  function etClock(ms) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(ms));
    const get = (type) => {
      const part = parts.find((row) => row.type === type);
      return part ? part.value : '';
    };
    return {
      day: get('year') + '-' + get('month') + '-' + get('day'),
      hour: Number(get('hour')),
      minute: Number(get('minute')),
    };
  }

  function americanNumber(p) {
    if (!(p > 0)) return 100000;
    if (p >= 0.999) return -100000;
    if (p >= 0.5) return -Math.round((100 * p) / (1 - p));
    return Math.round((100 * (1 - p)) / p);
  }

  function scoreFromAmerican(american) {
    const shown = Math.min(american, ODDS_CAP);
    if (shown >= 100) return Math.log(shown) / Math.LN10;
    return 2 - (100 - shown) / 500;
  }

  function hourWords(hour, minute) {
    const h = hour % 12 || 12;
    const suffix = hour >= 12 ? 'pm' : 'am';
    if (!minute) return h + suffix;
    return h + ':' + String(minute).padStart(2, '0') + suffix;
  }

  function chartBoard(row) {
    return {
      kind: row.kind,
      cast: row.cast,
      field: (row.field || []).map((spoop) => ({
        name: spoop.name,
        gear: spoop.gear,
        combat: spoop.combat,
        hp: 0,
        atk: 0,
        str: 0,
        def: 0,
        rng: 0,
        mag: 0,
        pry: 0,
      })),
    };
  }

  function daySeries(board, priced) {
    const byName = new Map();
    function add(name, hour, minute, p) {
      if (!byName.has(name)) byName.set(name, []);
      const x = hour + minute / 60;
      const pts = byName.get(name);
      const prev = pts.find((pt) => Math.abs(pt.x - x) < 0.02);
      if (prev) {
        prev.p = p;
        prev.american = americanNumber(p);
        prev.minute = minute;
        return;
      }
      pts.push({ hour: hour, minute: minute, x: x, p: p, american: americanNumber(p) });
    }
    (oddsTrail || []).forEach((row) => {
      if (!row || !Array.isArray(row.field) || row.field.length < 2) return;
      priceNight(chartBoard(row)).forEach((spoop) => add(spoop.name, row.hour, 0, spoop.p));
    });
    const now = worldMs();
    const clock = etClock(now);
    const fight = nextAtMs ? etClock(nextAtMs) : null;
    if (fight && clock.day === fight.day && clock.hour >= 9 && clock.hour < 21) {
      priced.forEach((spoop) => add(spoop.name, clock.hour, clock.minute, spoop.p));
    }
    const names = Array.from(byName.keys()).sort((a, b) => a.localeCompare(b));
    return names.map((name, index) => ({
      name: name,
      color: LINE_COLORS[index % LINE_COLORS.length],
      pts: byName.get(name).sort((a, b) => a.x - b.x),
    }));
  }

  function chartScale(series) {
    const shown = [];
    let pinned = false;
    series.forEach((line) => {
      line.pts.forEach((pt) => {
        if (pt.american > ODDS_CAP) pinned = true;
        else shown.push(scoreFromAmerican(pt.american));
      });
    });
    let minS = shown.length ? Math.min.apply(null, shown) : scoreFromAmerican(200);
    let maxS = shown.length ? Math.max.apply(null, shown) : scoreFromAmerican(2000);
    if (maxS - minS < 0.18) {
      const mid = (minS + maxS) / 2;
      minS = mid - 0.12;
      maxS = mid + 0.12;
    }
    const pad = (maxS - minS) * 0.14;
    const gutter = pinned ? 16 : 0;
    const plotBottom = CHART.h - CHART.b - gutter;
    return {
      minS: minS - pad,
      maxS: maxS + pad,
      pinned: pinned,
      plotBottom: plotBottom,
      gutterY: CHART.h - CHART.b - 6,
    };
  }

  function chartX(hour) {
    return CHART.l + ((hour - 9) / 12) * (CHART.w - CHART.l - CHART.r);
  }

  function chartY(american, scale) {
    if (american > ODDS_CAP) return scale.gutterY;
    const t = (scoreFromAmerican(american) - scale.minS) / (scale.maxS - scale.minS);
    return CHART.t + Math.max(0, Math.min(1, t)) * (scale.plotBottom - CHART.t);
  }

  function paintChart(board, priced) {
    if (!oddsChart) return;
    const series = daySeries(board, priced);
    const clock = etClock(worldMs());
    const sig = clock.hour + ':' + clock.minute + '|' + series.map((line) => (
      line.name + ':' + line.pts.map((pt) => pt.x.toFixed(2) + '=' + pt.american).join(',')
    )).join(';');
    if (sig === oddsChartSig) return;
    oddsChartSig = sig;
    if (!series.length) {
      oddsChart.innerHTML = '<p class="wait-when">The line fills in each hour from 9am until the fight.</p>';
      return;
    }
    const scale = chartScale(series);
    const ticks = [-500, -200, -110, 150, 200, 300, 500, 800, 1000, 1500, 2000, 3000, 5000, 10000];
    const yTicks = [];
    ticks.forEach((american) => {
      if (american > ODDS_CAP) return;
      const y = chartY(american, scale);
      if (y < CHART.t + 2 || y > scale.plotBottom - 2) return;
      if (yTicks.some((tick) => Math.abs(tick.y - y) < 14)) return;
      yTicks.push({ y: y, label: american > 0 ? '+' + american : String(american) });
    });
    const xTicks = [9, 12, 15, 18, 21].map((hour) => ({
      x: chartX(hour),
      label: hourWords(hour, 0).replace('am', 'a').replace('pm', 'p'),
    }));
    const paths = series.map((line) => {
      const d = line.pts.map((pt, i) => (
        (i ? 'L' : 'M') + chartX(pt.x).toFixed(1) + ' ' + chartY(pt.american, scale).toFixed(1)
      )).join(' ');
      const dots = line.pts.map((pt) => (
        '<circle cx="' + chartX(pt.x).toFixed(1) + '" cy="' + chartY(pt.american, scale).toFixed(1) + '" r="2.4" fill="' + line.color + '"/>'
      )).join('');
      return '<path d="' + d + '" fill="none" stroke="' + line.color + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>' + dots;
    }).join('');
    const hoverCols = [];
    series.forEach((line) => {
      line.pts.forEach((pt) => {
        const key = pt.hour + ':' + pt.minute;
        let col = hoverCols.find((row) => row.key === key);
        if (!col) {
          col = { key: key, x: pt.x, label: hourWords(pt.hour, pt.minute), rows: [] };
          hoverCols.push(col);
        }
        col.rows.push({ name: line.name, color: line.color, price: oddsAmerican(pt.p), american: pt.american });
      });
    });
    hoverCols.sort((a, b) => a.x - b.x);
    const floor = scale.pinned
      ? '<line x1="' + CHART.l + '" y1="' + (scale.plotBottom + 1) + '" x2="' + (CHART.w - CHART.r) + '" y2="' + (scale.plotBottom + 1) + '" stroke="rgba(148,163,184,0.45)" stroke-dasharray="3 3"/>'
      : '';
    oddsChart.innerHTML =
      '<svg viewBox="0 0 ' + CHART.w + ' ' + CHART.h + '" role="img" aria-label="Odds since 9am">' +
      yTicks.map((tick) => (
        '<text x="' + (CHART.l - 6) + '" y="' + (tick.y + 3) + '" text-anchor="end" fill="#94a3b8" font-size="10">' + tick.label + '</text>'
      )).join('') +
      xTicks.map((tick) => (
        '<text x="' + tick.x + '" y="' + (CHART.h - 6) + '" text-anchor="middle" fill="#94a3b8" font-size="10">' + tick.label + '</text>'
      )).join('') +
      floor + paths +
      '<rect class="odds-hover" x="' + CHART.l + '" y="' + CHART.t + '" width="' + (CHART.w - CHART.l - CHART.r) + '" height="' + (CHART.h - CHART.t - CHART.b) + '" fill="transparent"/></svg>' +
      '<div class="odds-tip" hidden></div>';
    const svg = oddsChart.querySelector('svg');
    const tip = oddsChart.querySelector('.odds-tip');
    const hover = oddsChart.querySelector('.odds-hover');
    if (!svg || !tip || !hover) return;
    hover.addEventListener('mousemove', (event) => {
      const rect = svg.getBoundingClientRect();
      const px = ((event.clientX - rect.left) / rect.width) * CHART.w;
      let nearest = hoverCols[0];
      hoverCols.forEach((col) => {
        if (Math.abs(chartX(col.x) - px) < Math.abs(chartX(nearest.x) - px)) nearest = col;
      });
      nearest.rows.sort((a, b) => a.american - b.american);
      tip.innerHTML = '<strong>' + escapeHtml(nearest.label) + '</strong>' + nearest.rows.map((row) => (
        '<div class="tip-row"><span class="tip-name" style="color:' + row.color + '">' + escapeHtml(row.name) + '</span><span class="tip-price">' + row.price + '</span></div>'
      )).join('');
      tip.hidden = false;
      const card = oddsEl.getBoundingClientRect();
      const pad = 8;
      const box = tip.getBoundingClientRect();
      let left = event.clientX + 14;
      let top = event.clientY - box.height - 12;
      if (left + box.width > card.right - pad) left = event.clientX - box.width - 14;
      left = Math.max(card.left + pad, Math.min(left, card.right - pad - box.width));
      if (top < card.top + pad) top = event.clientY + 14;
      top = Math.max(card.top + pad, Math.min(top, card.bottom - pad - box.height));
      tip.style.left = Math.round(left) + 'px';
      tip.style.top = Math.round(top) + 'px';
    });
    hover.addEventListener('mouseleave', () => { tip.hidden = true; });
  }

  function paintOdds(pkSoon) {
    if (!oddsEl || !oddsList) return;
    const board = !pkSoon && oddsBoard && Array.isArray(oddsBoard.field) && oddsBoard.field.length >= 2
      ? oddsBoard
      : null;
    if (!board) {
      oddsEl.hidden = true;
      oddsEl.classList.remove('is-raid');
      oddsChartSig = '';
      return;
    }
    const raidBoard = board.kind === 'raid';
    oddsEl.classList.toggle('is-raid', raidBoard);
    const oddsKicker = oddsEl.querySelector('.wait-kicker');
    if (oddsKicker) oddsKicker.textContent = raidBoard ? 'Party' : 'To win';
    const priced = priceNight(board);
    const samples = nextAtMs && Date.now() - oddsTrendAt >= 20000 ? noteOddsTrend(priced) : readOddsTrend();
    const html = priced.map((row) => (
      '<tr><td>' + escapeHtml(row.name) + '</td>' +
      '<td>' + oddsGear(row.gear) + '</td>' +
      '<td>' + oddsNum(row.hp) + '</td>' +
      '<td>' + oddsNum(row.atk) + '</td>' +
      '<td>' + oddsNum(row.str) + '</td>' +
      '<td>' + oddsNum(row.def) + '</td>' +
      '<td>' + oddsNum(row.rng) + '</td>' +
      '<td>' + oddsNum(row.mag) + '</td>' +
      '<td>' + oddsNum(row.pry) + '</td>' +
      '<td class="odds-price">' + oddsAmerican(row.p) + '</td>' +
      '<td class="odds-trend">' + trendMark(oddsTrend(row.name, samples, row.p)) + '</td></tr>'
    )).join('');
    if (html !== oddsMarkup) {
      oddsMarkup = html;
      oddsList.innerHTML = html;
    }
    if (raidBoard) {
      oddsChartSig = '';
      if (oddsChart) oddsChart.innerHTML = '';
    } else {
      paintChart(board, priced);
    }
    oddsEl.hidden = false;
  }

  function tickCountdown() {
    if (worldFrozen) return;
    if (playing || introducing) {
      if (countdownEl) countdownEl.textContent = fightTitle;
      if (replayBtn) replayBtn.hidden = true;
      return;
    }
    const nowMs = worldMs();
    if (pkAtMs && pkAtMs > nowMs) {
      showPkWait(formatRemain(pkAtMs - nowMs));
      return;
    }
    if (pkAtMs && pkAtMs <= nowMs && !simMode && !playing && !fetchingNight && Date.now() >= retryAt) {
      retryAt = Date.now() + 15000;
      loadNight();
      return;
    }
    if (!nextAtMs) {
      countdownEl.classList.remove('is-pk');
      waitEl.classList.remove('is-pk');
      if (waitKicker) waitKicker.textContent = 'Next ' + nextTitle;
      countdownEl.textContent = 'Next ' + nextTitle;
      waitClock.textContent = '--:--:--';
      paintLobbyScene(false);
      return;
    }
    const remain = nextAtMs - nowMs;
    showNightWait(formatRemain(remain));
    if (!simMode && remain <= 0 && !playing && !fetchingNight && Date.now() >= retryAt) {
      retryAt = Date.now() + 20000;
      loadNight();
    }
  }

  function seenAt() {
    try { return localStorage.getItem(SEEN); } catch (err) { return null; }
  }

  function markSeen(at) {
    try { localStorage.setItem(SEEN, at); } catch (err) { /* private mode */ }
  }

  function seenPk() {
    try { return localStorage.getItem(SEEN_PK); } catch (err) { return null; }
  }

  function markPk(at) {
    try { localStorage.setItem(SEEN_PK, at); } catch (err) { /* private mode */ }
  }

  const SHOW = {
    titleIn: 550,
    titleHold: 5000,
    titleOut: 700,
    entrance: 2000,
    bye: 900,
    hold: 15000,
    versus: 2900,
    intro: 2000,
    call: 720,
    win: 700,
    advance: 900,
    after: 400,
    bestFlash: 1400,
    score: 3000,
    bracketHold: 3000,
    crown: 20000,
  };

  function removeTourneyDom() {
    ['tourney-scrim', 'tourney-card', 'tourney-vs', 'tourney-best', 'tourney-score', 'tourney-crown'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });
    const log = document.getElementById('arena-log');
    if (log) log.hidden = false;
    if (pit) pit.querySelectorAll('.tourney-wait').forEach((el) => el.remove());
  }

  function mountWaitBar(ms) {
    if (!pit) return null;
    pit.querySelectorAll('.tourney-wait').forEach((el) => el.remove());
    const count = Math.max(4, Math.min(14, Math.round(ms / 800)));
    const bar = document.createElement('div');
    bar.className = 'tourney-wait';
    bar.setAttribute('aria-hidden', 'true');
    const step = ms / count;
    for (let i = 0; i < count; i++) {
      const clump = document.createElement('i');
      clump.style.animationDelay = (step * i) + 'ms';
      clump.style.animationDuration = Math.max(120, step * 0.7) + 'ms';
      bar.appendChild(clump);
    }
    pit.appendChild(bar);
    return bar;
  }

  function tourneyWait(ms, token, bar) {
    const mark = bar ? mountWaitBar(ms) : null;
    return new Promise((resolve) => {
      window.setTimeout(() => {
        if (mark) mark.remove();
        resolve(token === tourneyToken);
      }, ms);
    });
  }

  function openingPlayers(rounds) {
    const slots = [];
    if (!rounds || !rounds.length) return slots;
    rounds[0].groups.forEach((group) => {
      group.slots.forEach((slot) => {
        if (slot.playerId) slots.push(slot);
      });
    });
    return slots;
  }

  async function runTournament(tourney, speed) {
    if (!tourney || !pit) return;
    removeTourneyDom();
    cancelAnimationFrame(raf);
    playing = false;
    introToken += 1;
    const token = ++tourneyToken;
    const pending = onFightDone;
    onFightDone = null;
    const alive = () => token === tourneyToken;
    tourneyBusy = true;
    introducing = true;
    playFightMusic(true);
    if (pending) pending();
    fightTitle = 'Tournament';
    if (statusEl) statusEl.textContent = 'Tournament';
    if (waitEl) waitEl.hidden = true;
    if (rosterEl) rosterEl.hidden = true;
    if (banner) banner.hidden = true;
    hideRecap();
    cancelAnimationFrame(raf);
    actors.clear();
    if (actorsEl) actorsEl.innerHTML = '';
    if (fxEl) fxEl.innerHTML = '';
    if (linesEl) linesEl.innerHTML = '';
    clearFeed();
    const castById = new Map((tourney.cast || []).map((entry) => [entry.id, entry]));
    const playSpeedPick = ((Number(speed) > 0 ? Number(speed) : ARENA_SPEED) * 2);

    function slotNode(id) {
      const scrim = document.getElementById('tourney-scrim');
      return scrim ? scrim.querySelector('[data-slot="' + id + '"]') : null;
    }

    function drawBody(body, player) {
      const canvas = body.querySelector('canvas');
      if (canvas && window.SpoopArt) {
        window.SpoopArt.drawSpoop(canvas, { name: player.name, equipped: player.equipped }, { clear: true });
      }
    }

    function paintPlayer(slot, player) {
      if (!slot || !player) return null;
      slot.dataset.player = player.id;
      let body = slot.querySelector('.tourney-body');
      if (!body) {
        body = document.createElement('div');
        body.className = 'tourney-body';
        slot.appendChild(body);
      }
      body.dataset.player = player.id;
      body.innerHTML = '<canvas width="22" height="30"></canvas><span class="tourney-label"></span>';
      body.querySelector('.tourney-label').textContent = player.name;
      body.title = player.name;
      drawBody(body, player);
      return body;
    }

    function dockBody(body) {
      body.classList.remove('is-tourney-fly');
      body.style.transition = '';
      body.style.position = '';
      body.style.left = '';
      body.style.top = '';
      body.style.transform = '';
      body.style.zIndex = '';
      body.style.opacity = '';
    }

    function scrimCenter() {
      const scrim = document.getElementById('tourney-scrim');
      const rect = scrim ? scrim.getBoundingClientRect() : pit.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.5 };
    }

    function weighRounds(rounds) {
      let outputs = [];
      rounds.forEach((round, index) => {
        if (!index) {
          round.groups.forEach((group) => {
            group.weight = Math.max(1, group.slots.length);
            group.slots.forEach((slot) => { slot.weight = 1; });
          });
        } else {
          let cursor = 0;
          round.groups.forEach((group) => {
            group.weight = 0;
            group.slots.forEach((slot) => {
              slot.weight = outputs[cursor] || 1;
              cursor += 1;
              group.weight += slot.weight;
            });
          });
        }
        outputs = round.groups.map((group) => group.weight);
      });
      return outputs.reduce((sum, weight) => sum + weight, 0) || 1;
    }

    function makeColumn(round, units, last) {
      const col = document.createElement('div');
      col.className = 'tourney-col' + (last ? ' is-last' : '');
      const label = document.createElement('p');
      label.className = 'tourney-col-label';
      label.textContent = round.name === 'Bye' ? '' : round.name;
      col.appendChild(label);
      const stack = document.createElement('div');
      stack.className = 'tourney-stack';
      stack.style.gridTemplateRows = 'repeat(' + units + ', minmax(0, 1fr))';
      let row = 1;
      round.groups.forEach((group) => {
        const pair = document.createElement('div');
        const single = group.bye || group.slots.length < 2;
        pair.className = single ? 'tourney-bye' : 'tourney-pair';
        pair.style.gridRow = row + ' / span ' + group.weight;
        row += group.weight;
        if (!single && group.slots.length === 2) {
          const top = group.slots[0].weight || 1;
          const bot = group.slots[1].weight || 1;
          const total = top + bot;
          pair.style.gridTemplateRows = top + 'fr ' + bot + 'fr';
          pair.style.setProperty('--join-top', ((top / 2) / total * 100).toFixed(2) + '%');
          pair.style.setProperty('--join-bot', ((top + bot / 2) / total * 100).toFixed(2) + '%');
        }
        group.slots.forEach((slot) => {
          const el = document.createElement('div');
          el.className = 'tourney-slot';
          el.dataset.slot = slot.id;
          pair.appendChild(el);
        });
        stack.appendChild(pair);
      });
      col.appendChild(stack);
      return col;
    }

    function buildBoard() {
      const scrim = document.createElement('div');
      scrim.id = 'tourney-scrim';
      scrim.className = 'tourney-scrim';
      const board = document.createElement('div');
      board.className = 'tourney-board';
      const leftRounds = tourney.sides && tourney.sides.left || [];
      const rightRounds = tourney.sides && tourney.sides.right || [];
      const leftUnits = weighRounds(leftRounds);
      const rightUnits = weighRounds(rightRounds);
      const left = document.createElement('div');
      left.className = 'tourney-side is-left';
      leftRounds.forEach((round, index) => left.appendChild(makeColumn(round, leftUnits, index === leftRounds.length - 1)));
      const right = document.createElement('div');
      right.className = 'tourney-side is-right';
      rightRounds.forEach((round, index) => right.appendChild(makeColumn(round, rightUnits, index === rightRounds.length - 1)));
      const center = document.createElement('div');
      center.className = 'tourney-center';
      center.innerHTML = '<p class="tourney-col-label">Final</p><div class="tourney-stack"></div>';
      const stack = center.querySelector('.tourney-stack');
      const finalLeft = document.createElement('div');
      finalLeft.className = 'tourney-slot';
      finalLeft.dataset.slot = tourney.center.left.id;
      const champ = document.createElement('div');
      champ.className = 'tourney-slot tourney-champ';
      champ.dataset.slot = tourney.center.champ.id;
      champ.innerHTML = '<span class="tourney-champ-kicker">Champion</span>';
      const finalRight = document.createElement('div');
      finalRight.className = 'tourney-slot';
      finalRight.dataset.slot = tourney.center.right.id;
      stack.append(finalLeft, champ, finalRight);
      board.append(left, center, right);
      scrim.appendChild(board);
      pit.appendChild(scrim);
      return scrim;
    }

    function hideScrim() {
      const scrim = document.getElementById('tourney-scrim');
      if (!scrim) return;
      scrim.hidden = true;
      scrim.classList.add('is-down');
      scrim.classList.remove('is-in');
    }

    function popScrim() {
      if (playing) return;
      const scrim = document.getElementById('tourney-scrim');
      if (!scrim) return;
      scrim.classList.remove('is-down');
      scrim.hidden = false;
      const log = document.getElementById('arena-log');
      if (log) log.hidden = true;
      scrim.classList.remove('is-in');
      void scrim.offsetWidth;
      scrim.classList.add('is-in');
    }

    async function enterSlot(slot) {
      const player = castById.get(slot.playerId);
      const node = slotNode(slot.id);
      const body = paintPlayer(node, player);
      if (!body) return alive();
      const center = scrimCenter();
      body.classList.add('is-tourney-fly');
      body.style.position = 'fixed';
      body.style.zIndex = '60';
      body.style.left = center.x + 'px';
      body.style.top = center.y + 'px';
      body.style.opacity = '0';
      body.style.transform = 'translate(-50%, -72%) scale(0.35)';
      void body.offsetWidth;
      body.style.transition = 'transform 0.18s cubic-bezier(.15, 1.3, .35, 1), opacity 0.18s linear';
      body.style.opacity = '1';
      body.style.transform = 'translate(-50%, -72%) scale(2.6)';
      playIntroSound();
      if (!await tourneyWait(1050, token)) return false;
      const dest = node.getBoundingClientRect();
      body.style.transition = 'left 0.9s cubic-bezier(.5, .05, .25, 1), top 0.9s cubic-bezier(.5, .05, .25, 1), transform 0.9s cubic-bezier(.5, .05, .25, 1)';
      body.style.left = (dest.left + dest.width / 2) + 'px';
      body.style.top = (dest.top + dest.height / 2) + 'px';
      body.style.transform = 'translate(-50%, -50%) scale(1)';
      if (!await tourneyWait(950, token)) return false;
      if (!alive()) return false;
      dockBody(body);
      return true;
    }

    async function flySlot(fromId, toId, playerId) {
      const player = castById.get(playerId);
      const from = slotNode(fromId);
      const to = slotNode(toId);
      if (!player || !to) return alive();
      const source = from && from.querySelector('.tourney-body');
      if (!source) {
        paintPlayer(to, player);
        return alive();
      }
      const flyer = source.cloneNode(true);
      flyer.classList.add('is-tourney-fly');
      const scrim = document.getElementById('tourney-scrim');
      scrim.appendChild(flyer);
      drawBody(flyer, player);
      const start = source.getBoundingClientRect();
      flyer.style.position = 'fixed';
      flyer.style.zIndex = '61';
      flyer.style.left = (start.left + start.width / 2) + 'px';
      flyer.style.top = (start.top + start.height / 2) + 'px';
      flyer.style.transform = 'translate(-50%, -50%) scale(1)';
      flyer.style.opacity = '1';
      vacateSlot(from);
      void flyer.offsetWidth;
      const dest = to.getBoundingClientRect();
      flyer.style.transition = 'left 0.9s cubic-bezier(.5, .05, .25, 1), top 0.9s cubic-bezier(.5, .05, .25, 1)';
      flyer.style.left = (dest.left + dest.width / 2) + 'px';
      flyer.style.top = (dest.top + dest.height / 2) + 'px';
      const stayed = await tourneyWait(SHOW.advance, token);
      if (flyer.parentNode) flyer.remove();
      if (!stayed) return false;
      paintPlayer(to, player);
      if (toId === (tourney.center && tourney.center.champ && tourney.center.champ.id)) {
        to.classList.add('is-champion');
      }
      return true;
    }

    function vacateSlot(slot) {
      if (!slot) return;
      slot.classList.remove('is-advanced', 'is-champion');
      slot.classList.add('is-vacant');
      delete slot.dataset.player;
      const body = slot.querySelector('.tourney-body');
      if (body) body.remove();
    }

    function fadePlayer(playerId) {
      const scrim = document.getElementById('tourney-scrim');
      if (!scrim) return;
      scrim.querySelectorAll('[data-player="' + playerId + '"]').forEach((el) => {
        const slot = el.classList.contains('tourney-slot') ? el : el.closest('.tourney-slot');
        if (!slot) return;
        slot.classList.remove('is-advanced', 'is-champion');
        slot.classList.add('is-out');
      });
    }

    async function showTitle() {
      const card = document.createElement('div');
      card.id = 'tourney-card';
      card.className = 'tourney-card';
      const inner = document.createElement('div');
      inner.className = 'tourney-card-inner';
      const word = document.createElement('p');
      word.className = 'tourney-word';
      word.textContent = 'Tournament';
      inner.appendChild(word);
      if (tourney.pot != null) {
        const label = document.createElement('p');
        label.className = 'tourney-pot-label';
        label.textContent = 'Prize pool';
        const gold = document.createElement('strong');
        gold.textContent = Number(tourney.pot).toLocaleString('en-US');
        inner.append(label, gold);
      }
      card.appendChild(inner);
      pit.appendChild(card);
      if (!await tourneyWait(SHOW.titleIn + SHOW.titleHold, token, true)) return false;
      card.classList.add('is-out');
      if (!await tourneyWait(SHOW.titleOut, token)) return false;
      card.remove();
      return true;
    }

    async function showVersus(match) {
      const a = castById.get(match.aId);
      const b = castById.get(match.bId);
      const card = document.createElement('div');
      card.id = 'tourney-vs';
      card.className = 'tourney-vs';
      const inner = document.createElement('div');
      inner.className = 'tourney-vs-inner';
      const round = document.createElement('p');
      round.className = 'tourney-vs-round';
      round.textContent = match.roundName || '';
      const line = document.createElement('p');
      line.className = 'tourney-vs-line';
      const left = document.createElement('strong');
      left.textContent = a ? a.name : '';
      const mid = document.createElement('span');
      mid.textContent = 'vs';
      const right = document.createElement('strong');
      right.textContent = b ? b.name : '';
      line.append(left, mid, right);
      inner.append(round, line);
      card.appendChild(inner);
      pit.appendChild(card);
      fightTitle = (match.roundName || 'Match') + ' · ' + (a ? a.name : '') + ' vs ' + (b ? b.name : '');
      if (statusEl) statusEl.textContent = fightTitle;
      const stayed = await tourneyWait(SHOW.versus, token, true);
      card.remove();
      return stayed;
    }

    function playMatch(match, bout, gameIndex, gameCount) {
      return new Promise((resolve) => {
        if (!alive()) {
          resolve(false);
          return;
        }
        onFightDone = () => resolve(alive());
        if (rosterEl) rosterEl.hidden = false;
        const log = document.getElementById('arena-log');
        if (log) log.hidden = false;
        hideScrim();
        arm(bout || match.bout, 'Spoopfight');
        playSpeed = playSpeedPick;
        const a = castById.get(match.aId);
        const b = castById.get(match.bId);
        const gameNote = match.bestOf && gameCount > 1 ? ' · Game ' + (gameIndex + 1) : '';
        fightTitle = (match.roundName || 'Match') + gameNote + ' · ' + (a ? a.name : '') + ' vs ' + (b ? b.name : '');
        if (statusEl) statusEl.textContent = fightTitle;
        beginFight(true);
      });
    }

    async function showBestOf() {
      const card = document.createElement('div');
      card.id = 'tourney-best';
      card.className = 'tourney-best';
      const word = document.createElement('p');
      word.className = 'tourney-word';
      word.textContent = 'Best 2 of 3';
      card.appendChild(word);
      pit.appendChild(card);
      fightTitle = 'Best 2 of 3';
      if (statusEl) statusEl.textContent = fightTitle;
      const stayed = await tourneyWait(SHOW.bestFlash, token, true);
      card.remove();
      return stayed;
    }

    async function showScore(match, tally) {
      const a = castById.get(match.aId);
      const b = castById.get(match.bId);
      const card = document.createElement('div');
      card.id = 'tourney-score';
      card.className = 'tourney-score';
      function side(player, wins) {
        const col = document.createElement('div');
        col.className = 'tourney-score-side';
        const name = document.createElement('strong');
        name.textContent = player ? player.name : '';
        const num = document.createElement('span');
        num.textContent = String(wins || 0);
        col.append(name, num);
        return col;
      }
      card.append(side(a, tally.get(match.aId)), side(b, tally.get(match.bId)));
      pit.appendChild(card);
      const leftName = a ? a.name : '';
      const rightName = b ? b.name : '';
      fightTitle = leftName + ' ' + (tally.get(match.aId) || 0) + '–' + (tally.get(match.bId) || 0) + ' ' + rightName;
      if (statusEl) statusEl.textContent = fightTitle;
      const stayed = await tourneyWait(SHOW.score, token, true);
      card.remove();
      return stayed;
    }

    async function showCrown() {
      const scrim = document.getElementById('tourney-scrim');
      if (scrim) scrim.remove();
      actors.clear();
      if (actorsEl) actorsEl.innerHTML = '';
      if (fxEl) fxEl.innerHTML = '';
      if (linesEl) linesEl.innerHTML = '';
      clearFeed();
      if (banner) banner.hidden = true;
      const champ = castById.get(tourney.championId);
      const card = document.createElement('div');
      card.id = 'tourney-crown';
      card.className = 'tourney-card';
      const inner = document.createElement('div');
      inner.className = 'tourney-card-inner tourney-crown-inner';
      const kicker = document.createElement('p');
      kicker.className = 'tourney-pot-label';
      kicker.textContent = 'Champion';
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 128;
      canvas.className = 'tourney-crown-art';
      const name = document.createElement('strong');
      name.textContent = champ ? champ.name : 'Champion';
      inner.append(kicker, canvas, name);
      if (tourney.championGold != null) {
        const earnLabel = document.createElement('p');
        earnLabel.className = 'tourney-pot-label';
        earnLabel.textContent = 'Earnings';
        const gold = document.createElement('b');
        gold.className = 'tourney-crown-gold';
        gold.textContent = Number(tourney.championGold).toLocaleString('en-US') + ' gold';
        inner.append(earnLabel, gold);
      }
      card.appendChild(inner);
      pit.appendChild(card);
      if (champ && window.SpoopArt) {
        window.SpoopArt.drawSpoop(canvas, { name: champ.name, equipped: champ.equipped }, { clear: true });
      }
      fightTitle = (champ ? champ.name : 'Champion') + ' wins the Tournament';
      if (statusEl) statusEl.textContent = fightTitle;
      playVictoryMusic();
      const stayed = await tourneyWait(SHOW.crown, token, true);
      card.remove();
      return stayed;
    }

    async function playSeries(match) {
      const games = match.games && match.games.length ? match.games : [{ bout: match.bout, winnerId: match.winnerId }];
      hideScrim();
      if (rosterEl) rosterEl.hidden = true;
      if (!await showVersus(match)) return false;
      if (match.bestOf && !await showBestOf()) return false;
      const tally = new Map([[match.aId, 0], [match.bId, 0]]);
      for (let g = 0; g < games.length; g++) {
        const game = games[g];
        if (!await playMatch(match, game.bout, g, games.length)) return false;
        tally.set(game.winnerId, (tally.get(game.winnerId) || 0) + 1);
        if (g < games.length - 1) {
          if (banner) banner.hidden = true;
          if (!await showScore(match, tally)) return false;
        } else if (!await tourneyWait(SHOW.win, token)) return false;
      }
      if (banner) banner.hidden = true;
      if (rosterEl) rosterEl.hidden = true;
      popScrim();
      fadePlayer(match.loserId);
      if (!await flySlot(match.winnerFrom, match.winnerTo, match.winnerId)) return false;
      return true;
    }

    let finished = false;
    try {
      if (!await showTitle()) return;
      buildBoard();
      popScrim();
      const entrants = openingPlayers(tourney.sides && tourney.sides.left)
        .concat(openingPlayers(tourney.sides && tourney.sides.right));
      for (const slot of entrants) {
        if (!await enterSlot(slot)) return;
      }
      const byes = tourney.byes || [];
      if (byes.length) {
        const moved = await Promise.all(byes.map((bye) => flySlot(bye.from, bye.to, bye.playerId)));
        if (moved.some((ok) => !ok)) return;
      }
      fightTitle = 'Tournament';
      if (statusEl) statusEl.textContent = 'Tournament';
      if (!await tourneyWait(SHOW.hold, token, true)) return;
      const matches = tourney.matches || [];
      for (let i = 0; i < matches.length; i++) {
        if (!await playSeries(matches[i])) return;
        const last = i === matches.length - 1;
        if (last) {
          if (!await tourneyWait(SHOW.bracketHold, token, true)) return;
          if (!await showCrown()) return;
        } else if (!await tourneyWait(SHOW.after, token)) return;
      }
      finished = true;
    } finally {
      if (token === tourneyToken) {
        tourneyBusy = false;
        introducing = false;
        if (finished) {
          const done = nightDone;
          nightDone = null;
          if (done) done();
        }
      }
    }
  }

  let worldFrozen = false;

  async function loadNight() {
    if (worldFrozen) return;
    fetchingNight = true;
    lastFetchAt = Date.now();
    try {
      const res = await fetch('/api/arena');
      const data = await res.json().catch(() => ({}));
      if (window.SpoopFrozen && window.SpoopFrozen.is(data)) {
        worldFrozen = true;
        window.SpoopFrozen.show(data);
        if (statusEl) statusEl.textContent = 'Training is paused.';
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Could not load the Spoopfight');
      worldNowMs = Date.parse(data.now);
      simMode = !!data.useSim;
      const serverNowMs = Date.parse(data.serverNow || '');
      clockOffset = (Number.isFinite(serverNowMs) ? serverNowMs : worldNowMs) - Date.now();
      nextAtMs = data.nextAt ? Date.parse(data.nextAt) : 0;
      nextLabel = data.nextLabel || '';
      nextTitle = data.nextTitle || 'Tournament';
      nextKind = data.nextKind || '';
      nextDetail = data.nextDetail || '';
      oddsBoard = data.odds || null;
      oddsTrail = Array.isArray(data.oddsTrail) ? data.oddsTrail : [];
      await hydrateReplay(data, false);
      const duelAside = !!(data.pk && data.pk.staked);
      pkAtMs = duelAside || !data.pk || !data.pk.fightAt ? 0 : Date.parse(data.pk.fightAt);
      pkA = duelAside || !data.pk ? '' : (data.pk.a || '');
      pkB = duelAside || !data.pk ? '' : (data.pk.b || '');
      pkReason = duelAside || !data.pk ? '' : (data.pk.reason || '');
      pkStaked = !duelAside && !!(data.pk && data.pk.staked);
      if (tourneyBusy || playing) return;
      const last = data.last;
      upcomingPot = data.pot || null;
      lastPot = last && last.pot != null
        ? { gold: last.pot, avgLevel: last.avgLevel, count: (last.results || []).length }
        : null;
      paintPot(upcomingPot);
      const lastPk = data.lastPk;
      replayLast = last && (last.bout || last.tournament || last.raid || last.hasReplay) ? last : null;
      const waiting = !!(pkAtMs && worldMs() < pkAtMs);
      const pkLive = !!(lastPk && !lastPk.staked && lastPk.bout && !waiting && holdPk !== lastPk.at && seenPk() !== lastPk.at && liveFor(Date.parse(lastPk.at), lastPk.bout, PK_SPEED));
      const showMs = last && last.tournament ? last.tournament.showMs : (last && last.showMs) || 0;
      const nightLive = !!(last && (last.tournament || last.bout || last.raid) && !waiting && !pkLive && holdNight !== last.at && seenAt() !== last.at && liveFor(Date.parse(last.at), last.bout, ARENA_SPEED, showMs));
      if (pkLive) {
        resultsEl.hidden = true;
        waitEl.hidden = true;
        lastPk.bout.pkNote = lastPk.staked
          ? Number(lastPk.stake || 0).toLocaleString() + ' gold each'
          : (lastPk.gold > 0
            ? 'Took ' + Number(lastPk.gold).toLocaleString() + ' gold'
            : (lastPk.item ? 'Took ' + lastPk.item : ''));
        nightDone = function () {
          holdPk = lastPk.at;
          markPk(lastPk.at);
          restPit();
          statusEl.textContent = (lastPk.winner || 'Someone') + (lastPk.staked ? ' won the duel.' : ' won the PK.');
          syncReplay();
          tickCountdown();
          loadNight();
        };
        arm(lastPk.bout, lastPk.staked ? 'Duel' : 'PK');
        beginFight(worldMs() - Date.parse(lastPk.at) < 15000);
      } else if (nightLive && last.raid) {
        markSeen(last.at);
        window.location.href = '/raid.html?live=1';
        return;
      } else if (nightLive && last.tournament) {
        resultsEl.hidden = true;
        waitEl.hidden = true;
        nightDone = function () {
          holdNight = last.at;
          markSeen(last.at);
          restPit();
          statusEl.textContent = (last.winner || 'Champion') + ' won the Tournament.';
          syncReplay();
          tickCountdown();
        };
        paintPot(lastPot || upcomingPot);
        runTournament(last.tournament);
      } else if (nightLive) {
        resultsEl.hidden = true;
        waitEl.hidden = true;
        nightDone = function () {
          holdNight = last.at;
          markSeen(last.at);
          presentRecap(last);
        };
        paintPot(lastPot || upcomingPot);
        arm(last.bout, 'Spoopfight');
        beginFight(worldMs() - Date.parse(last.at) < 15000);
      } else if (waiting) {
        restPit();
        statusEl.textContent = pkA + ' vs ' + pkB;
        syncReplay();
        tickCountdown();
      } else if (recapAt && last && last.at === recapAt) {
        syncReplay();
        tickCountdown();
      } else {
        restPit();
        statusEl.textContent = last && last.kind === 'raid'
          ? (last.cleared ? 'The party cleared the last raid.' : 'The last raid ended.')
          : last && last.winner
            ? last.winner + (last.tournament ? ' won the last Tournament.' : ' won the last Spoopfight.')
            : 'Waiting for 9:00pm ET.';
        syncReplay();
        tickCountdown();
      }
    } catch (err) {
      statusEl.textContent = err.message;
    } finally {
      fetchingNight = false;
    }
  }

  const labPage = document.body.getAttribute('data-page');
  if (labPage === 'pit' || labPage === 'raid' || labPage === 'duel') {
    window.ArenaPit = {
      play(fight, speed, done, seekSec) {
        if (waitEl) waitEl.hidden = true;
        nightDone = typeof done === 'function' ? done : null;
        const title = labPage === 'raid' ? (fight && fight.bossName) || 'Raid' : (labPage === 'duel' ? 'Duel' : 'Test fight');
        arm(fight, title);
        const next = Number(speed);
        playSpeed = next > 0 ? next : ARENA_SPEED;
        const seek = Number(seekSec) || 0;
        if (seek > 0) {
          beginFight(false);
          playFrom = seek;
          return;
        }
        beginFight(labPage !== 'raid');
      },
      playTournament(tourney, speed) {
        if (waitEl) waitEl.hidden = true;
        const champ = (tourney.cast || []).find((entry) => entry.id === tourney.championId);
        nightDone = function () {
          if (statusEl) statusEl.textContent = (champ ? champ.name : 'Champion') + ' won the Tournament.';
        };
        runTournament(tourney, speed);
      },
    };
    return;
  }

  if (replayBtn) replayBtn.addEventListener('click', playReplay);
  if (recapEl) recapEl.addEventListener('click', function (ev) {
    const action = ev.target.closest('[data-recap]');
    if (!action) return;
    if (action.getAttribute('data-recap') === 'replay') playReplay();
    if (action.getAttribute('data-recap') === 'close') leaveRecap();
  });

  function nextPollMs() {
    const now = worldMs();
    const targets = [nextAtMs, pkAtMs].filter((t) => t > 0);
    for (let i = 0; i < targets.length; i++) {
      if (Math.abs(targets[i] - now) < 3 * 60 * 1000) return 15000;
    }
    return 120000;
  }

  window.setInterval(tickCountdown, 250);
  window.setInterval(() => {
    if (worldFrozen || playing || fetchingNight || introducing) return;
    if (Date.now() - lastFetchAt < nextPollMs()) return;
    loadNight();
  }, 5000);
  loadNight();
})();
