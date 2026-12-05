// Desktop surfaces for the shared Moemon renderer. Missing art keeps the
// current Showdown resolver, including any optional browser add-ons.
(() => {
  const {PS, Dex, okayuMoemon: moemon} = window;
  if (!PS || !Dex || !moemon || window.okayuDesktopMoemon) return;
  const key = 'okayu.desktop.moemon.v1';
  let settings = {enabled: false, beta: false};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    settings = {enabled: saved?.enabled === true, beta: saved?.beta === true};
  } catch {}
  const label = (en, es) => Dex.text?.getLanguage?.() === 'es' ? es : en;
  const create = (tag, klass, text = '') => {
    const element = document.createElement(tag);
    element.className = klass;
    if (text) element.textContent = text;
    return element;
  };
  function button(_icon, text, action) {
    const element = create('button', 'button', text);
    element.type = 'button';
    element.onclick = action;
    return element;
  }
  window.okayuRoomSurfaces = {
    phrase: label,
    makeTitle(title, subtitle) {
      const block = create('div', 'okayu-desktop-moemon-heading');
      block.append(create('h2', '', title));
      if (subtitle) block.append(create('p', '', subtitle));
      return block;
    },
    button,
    footer(control) {
      const footer = create('footer', 'okayu-desktop-moemon-footer');
      footer.append(control);
      return footer;
    },
  };

  const original = Dex.getSpriteData;
  const originalPreview = Dex.getTeambuilderSprite;
  function neutral(name) {
    return Dex.species.get(name).id === 'xerneas' ? 'Xerneas-Neutral' : name;
  }
  function preview(name, options) {
    const species = neutral(name);
    const art = original.call(Dex, species, true, {...options, noScale: true});
    const member = {getSpeciesForme: () => species, shiny: !!art.shiny, volatiles: {}};
    return moemon.sprite(member, true, art, {...options, noScale: true}, false);
  }
  // The shared design picker uses this hook for neutral forms and its preview.
  window.okayuSpritePreview ??= {form: neutral, get: preview};
  Dex.getSpriteData = function (pokemon, front, options) {
    const base = original.call(this, pokemon, front, options);
    return moemon.sprite(pokemon, !!front, base, options) || base;
  };
  if (originalPreview) {
    Dex.getTeambuilderSprite = function (pokemon, mod, x = 0, y = 0) {
      const art = pokemon?.species && preview(pokemon.species, {
        gen: mod?.gen, shiny: pokemon.shiny, gender: pokemon.gender,
      });
      if (!art) return originalPreview.call(this, pokemon, mod, x, y);
      const scale = 84 / Math.max(art.w, art.h);
      const w = art.w * scale, h = art.h * scale;
      return 'background-image:url("' + art.url + '");background-size:' + w + 'px ' + h +
        'px;background-position:' + (x + (96 - w) / 2) + 'px ' + (y + (88 - h) / 2) +
        'px;background-repeat:no-repeat;image-rendering:pixelated';
    };
  }

  const battleButton = button('', label('Moemon designs', 'Diseños Moemon'), () => moemon.open());
  battleButton.classList.add('okayu-desktop-moemon-battle');
  moemon.mount(battleButton);
  let frame = 0;
  let invalidateTeam = false;
  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const room = PS.panel || PS.room;
      const panel = room && document.getElementById('room-' + room.id);
      const dock = panel?.querySelector('.overlay-controls') || panel?.querySelector('.battle-controls');
      if (room?.battle && dock && battleButton.parentElement !== dock) dock.append(battleButton);
      if (!room?.battle || !dock) battleButton.remove();
      moemon.sync(room?.battle ? room : null);
      const pad = room?.team && panel?.querySelector('.team-pad');
      if (pad) {
        let selector = pad.querySelector('.okayu-desktop-moemon-team');
        if (moemon.canChooseTeam() && !selector) {
          selector = button('', label('Moemon designs', 'Diseños Moemon'), () => {
            moemon.openTeam(Teams.unpack(room.team.packedTeam), selector);
          });
          selector.classList.add('okayu-desktop-moemon-team');
          pad.append(selector);
        } else if (!moemon.canChooseTeam()) {
          selector?.remove();
        }
        if (invalidateTeam) room.update(null);
      }
      invalidateTeam = false;
    });
  }
  PS.subscribe(schedule);
  new MutationObserver(schedule).observe(document.getElementById('ps-frame') || document.body, {childList: true, subtree: true});
  addEventListener('okayu:sprite-styles', () => { invalidateTeam = true; schedule(); });

  async function apply() {
    await moemon.setPreference('moemonBeta', settings.beta);
    await moemon.setPreference('moemonEnabled', settings.enabled);
    schedule();
  }

  let menu;
  function openSettings() {
    if (menu?.open) return true;
    const previous = document.activeElement;
    menu = create('dialog', 'okayu-desktop-moemon-settings');
    const heading = label('Moemon sprites', 'Sprites de Moemon');
    menu.setAttribute('aria-label', heading);
    menu.append(window.okayuRoomSurfaces.makeTitle(heading));
    const enabled = create('input', '');
    const beta = create('input', '');
    enabled.type = beta.type = 'checkbox';
    enabled.checked = settings.enabled;
    beta.checked = settings.beta;
    beta.disabled = !enabled.checked;
    for (const [field, name] of [[enabled, label('Use Moemon sprites', 'Usar sprites de Moemon')], [beta, 'Moemon Beta']]) {
      const row = create('label', 'okayu-desktop-moemon-row');
      row.append(create('span', '', name), field);
      menu.append(row);
    }
    const feedback = create('p', 'okayu-desktop-moemon-feedback');
    feedback.setAttribute('role', 'status');
    menu.append(feedback, window.okayuRoomSurfaces.footer(button('', label('Close', 'Cerrar'), () => menu.close())));
    let saving = Promise.resolve();
    enabled.onchange = beta.onchange = () => {
      beta.disabled = !enabled.checked;
      settings = {enabled: enabled.checked, beta: beta.checked};
      try { localStorage.setItem(key, JSON.stringify(settings)); } catch {}
      saving = saving.then(apply).then(() => feedback.textContent = label('Saved', 'Guardado'))
        .catch(() => feedback.textContent = label('Could not load the sprite pack.', 'No se pudo cargar el paquete.'));
    };
    menu.addEventListener('close', () => { menu.remove(); previous?.focus(); }, {once:true});
    document.body.append(menu);
    menu.showModal();
    return true;
  }

  window.okayuDesktopMoemon = {openSettings};
  void apply().catch(error => console.error('Moemon:', error.message));
  schedule();
})();
