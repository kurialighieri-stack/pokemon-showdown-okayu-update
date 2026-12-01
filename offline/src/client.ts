import {difficulties, type BattleMode, type GameType, type Match, type Result, type Ruleset} from './protocol.ts';
import {RoomTransport, type Showdown} from './transport.ts';
import {OfflineStore} from './store.ts';
import {randomOpponentName} from './opponent-names.ts';
import {defaultRules, loadRules, renderRules} from './rules-view.ts';
import type * as Media from './media.ts';

type BallMember = {species: string; name?: string; pokeball?: string; shiny?: boolean};

interface AppWindow extends Window {
  PS?: Showdown;
  Teams?: {unpack(team: string): BallMember[] | null};
  okayuMenuIcon?: (name: string) => SVGElement;
  BattleSound?: {getSound(url: string): HTMLAudioElement | undefined; muted: boolean; bgmVolume: number};
  Dex?: {
    text: {getLanguage(): string};
    species: {get(name: string): {name: string; types: string[]; spriteid?: string}};
    getPokemonIconNum(name: string, isFemale?: boolean, facingLeft?: boolean): number;
    getSpriteData(pokemon: string | {speciesForme?: string; getSpeciesForme?(): string}, ...args: unknown[]): {url: string; cryurl: string; w: number; h: number; y: number; pixelated: boolean; shiny?: boolean};
  };
  okayuGamepad?: {configure(swap: boolean): void};
  okayuMoemon?: {
    sprite(pokemon: unknown, front: boolean, original: object, options?: unknown):
      ReturnType<NonNullable<AppWindow['Dex']>['getSpriteData']> | undefined;
  };
  okayuBridge?: {request(method: string, value: unknown): Promise<unknown>};
  okayuOffline?: {open(): void; active(id: string): boolean; plusAsset(url:string): boolean; ballTeam(id: string, side: string): BallMember[] | undefined};
}

const app = window as AppWindow;
const t = (en: string, es: string) => app.Dex?.text.getLanguage() === 'es' ? es : en;
const icons = {custom: 'team', random: 'moves', trainers: 'flag', tower: 'trophy'} as const;
const headings = () => ({
  custom: t('Custom battle', 'Combate personalizado'), random: t('Random battle', 'Combate aleatorio'),
  trainers: t('Trainer challenge', 'Desafío de entrenadores'), tower: t('Battle Tower', 'Torre de batalla'),
});
const levels = () => [
  t('Beginner', 'Principiante'), t('Easy', 'Fácil'), t('Normal', 'Normal'), t('Hard', 'Difícil'), t('Expert', 'Experto'),
];
const gameName = (mode: Match['game']) => mode === 'singles' ? t('Singles', 'Individual') : t('Doubles', 'Dobles');
const outcomeName = (result: Result['outcome']) =>
  result === 'win' ? t('Victory', 'Victoria') : result === 'loss' ? t('Defeat', 'Derrota') : t('Draw', 'Empate');

function node<K extends keyof HTMLElementTagNameMap>(tag: K, klass = '', label = '') {
  const element = document.createElement(tag);
  element.className = klass;
  element.textContent = label;
  return element;
}

function button(label: string, action: () => void, klass = '') {
  const control = node('button', 'offline-button ' + klass, label);
  control.type = 'button';
  control.onclick = action;
  return control;
}

function select(label: string, options: ReadonlyArray<readonly [string, string]>, selected = '') {
  const row = node('label', 'offline-row');
  const input = node('select', 'offline-select');
  for (const [value, name] of options) input.add(new Option(name, value));
  if (options.some(([value]) => value === selected)) input.value = selected;
  row.append(node('span', '', label), input);
  return {row, input};
}

function setup(ps: Showdown) {
  const store = new OfflineStore(localStorage);
  const dialog = node('dialog', 'okayu-offline');
  const resultsButton = button(t('Results', 'Resultados'), showResult, 'offline-float');
  resultsButton.id = 'okayu-offline-results';
  resultsButton.hidden = true;
  let selected: Match | undefined;
  let ballTeams: Partial<Record<string, BallMember[]>> = {};
  const thisSessionRules = new Map<string, Ruleset>();
  let outcome: Result | undefined;
  let screen = 'home';
  let returnFocus: HTMLElement | null = null;
  let returnRules: (() => void) | undefined;
  let waiting = false;
  let lastNativeMode = 'online';
  let resultPending = false;
  let plusIdle = new Set<string>();
  let plusActions = new Set<string>();
  let canDownloadSprites = false;
  const spriteFallbacks = new Map<string, string>();
  let savingPlus = false;
  let iconSheet: HTMLImageElement | undefined;
  let iconSheetReady: Promise<void> | undefined;
  function loadIconSheet() {
    return iconSheetReady ??= new Promise(resolve => {
      const sheet = new Image();
      sheet.onload = () => { iconSheet = sheet; resolve(); };
      sheet.onerror = () => resolve();
      sheet.src = new URL('../../sprites/pokemonicons-sheet.png', import.meta.url).href;
    });
  }
  async function readPlus() {
    const list = await app.okayuBridge?.request('offline.spriteIndex', null) as {idle: string[]; actions: string[]; online: boolean} | undefined;
    if (list) {
      plusIdle = new Set(list.idle);
      plusActions = new Set(list.actions);
      canDownloadSprites = list.online;
    }
  }
  let pack: Awaited<ReturnType<typeof Media.readPack>>;
  let packURLs = new Map<string, string>();
  let mediaRead: Promise<typeof pack> | undefined;
  function getMedia() {
    return mediaRead ??= import('./media.ts').then(media => media.readPack()).then(value => pack = value);
  }
  function setMedia(value: typeof pack) {
    for (const url of packURLs.values()) URL.revokeObjectURL(url);
    packURLs = new Map();
    pack = value;
    mediaRead = Promise.resolve(value);
  }
  function mediaURL(asset: string) {
    const blob = pack?.assets[asset];
    if (!blob) return undefined;
    if (!packURLs.has(asset)) packURLs.set(asset, URL.createObjectURL(blob));
    return packURLs.get(asset);
  }
  let fallbackAssets = new Map<string, string>();

  const transport = new RoomTransport(ps, new URL('./worker.js', import.meta.url), {
    ready() {
      waiting = false;
      dialog.close();
      dialog.dataset.localFight = 'true';
      sync();
    },
    error(message) {
      waiting = false;
      delete dialog.dataset.localFight;
      if (!dialog.open) open();
      displayError(message);
    },
    result(result) {
      outcome = result;
      if (selected && transport.id) {
        try { store.record(transport.id, selected, result); }
        catch { dialog.dataset.storageUnavailable = 'true'; }
      }
      resultPending = true;
      sync();
    },
  });

  function localFocused() {
    return !!transport.id && [ps.panel?.id, ps.room?.id].includes(transport.id);
  }

  function sync() {
    const mode = localFocused() ? 'battle' : dialog.open ? 'menu' : 'online';
    if (lastNativeMode !== mode) {
      lastNativeMode = mode;
      void app.okayuBridge?.request('offline.resources', mode).catch(() => {});
    }
    document.documentElement.toggleAttribute('data-okayu-local-battle', localFocused());
    resultsButton.hidden = !localFocused() || !outcome || dialog.open;
    const battle = transport.id ? ps.rooms[transport.id]?.battle : undefined;
    if (resultPending && localFocused() && battle?.ended && battle.atQueueEnd && !dialog.open && !document.querySelector('dialog[open]')) {
      resultPending = false;
      showResult();
    }
  }

  function show() {
    if (!dialog.open) dialog.showModal();
    sync();
  }

  function open() {
    returnFocus = document.activeElement as HTMLElement;
    if (outcome && localFocused()) showResult();
    else menu();
  }

  function back() {
    if (screen === 'rules' && returnRules) { returnRules(); return; }
    if (waiting) {
      waiting = false;
      transport.close();
      configure(selected?.mode ?? 'custom');
    } else if (screen === 'home' || screen === 'result') dialog.close();
    else menu();
  }

  function frame(title: string, subtitle: string) {
    dialog.setAttribute('aria-label', title);
    const header = node('header', 'offline-head');
    const sign = node('span', 'offline-sign');
    sign.append(app.okayuMenuIcon?.('team') || node('span', '', '◈'));
    header.append(sign, node('div', 'offline-heading'));
    header.lastElementChild!.append(node('h1', '', title), node('p', '', subtitle));
    const body = node('section', 'offline-body');
    const footer = node('footer', 'offline-footer');
    const backButton = button('‹  ' + t('Back', 'Volver'), back);
    backButton.dataset.okayuOfflineBack = '';
    footer.append(backButton);
    dialog.replaceChildren(header, body, footer);
    return {body, footer};
  }

  function menu() {
    screen = 'home';
    const {body, footer} = frame(t('Offline battle', 'Combate offline'), t('Play locally with an AI opponent', 'Juega en local contra la IA'));
    body.className += ' offline-grid';
    const descriptions = [
      t('Play with two saved teams', 'Enfrenta dos equipos guardados'),
      t('Play with generated teams', 'Juega con equipos generados'),
      t('Browse trainers by game and region', 'Explora entrenadores por juego y región'),
      t('Play for your longest winning streak', 'Supera tu mejor racha de victorias'),
    ];
    const modes = Object.keys(icons) as BattleMode[];
    for (const [index, mode] of modes.entries()) {
      const card = button('', () => mode === 'trainers' ? void catalog() : configure(mode), 'offline-card');
      const icon = node('span', 'offline-card-icon');
      icon.append(app.okayuMenuIcon?.(icons[mode]) || node('span', '', '◈'));
      card.append(icon, node('strong', '', headings()[mode]), node('small', '', descriptions[index]));
      body.append(card);
    }
    footer.append(button(t('History', 'Historial'), history), button(t('Resources', 'Recursos'), () => void resources()),
      button(t('Controls', 'Mandos'), controls));
    show();
  }

  function history() {
    screen = 'history';
    const {body} = frame(t('Battle history', 'Historial de combates'), t('Local results', 'Resultados locales'));
    body.classList.add('offline-history');
    for (const entry of store.history) {
      body.append(node('p', 'offline-message', outcomeName(entry.result) + ' · ' + headings()[entry.mode] +
        ' · ' + gameName(entry.game) + ' · ' + new Date(entry.at).toLocaleDateString()));
    }
    if (!store.history.length) body.append(node('p', 'offline-message', t('No battles yet.', 'Todavía no hay combates.')));
    show();
  }

  async function resources() {
    screen = 'resources';
    const {body} = frame(t('Offline resources', 'Recursos offline'), t('Optional visuals and audio', 'Recursos visuales y audio opcionales'));
    const status = node('p', 'offline-message');
    status.setAttribute('aria-live', 'polite');
    const setStatus = () => { status.textContent = pack ? pack.title + ' · ' + pack.version : t('Basic resources installed', 'Recursos básicos instalados'); };
    setStatus();
    const file = node('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    const remove = button(t('Remove package', 'Quitar paquete'), async () => {
      try {
        const media = await import('./media.ts');
        await media.removePack();
        setMedia(undefined);
        remove.disabled = true;
        setStatus();
      } catch { status.textContent = t('Could not remove the package.', 'No se pudo quitar el paquete.'); }
    });
    remove.disabled = !pack;
    const choose = button(t('Import media package', 'Importar paquete multimedia'), () => file.click());
    file.onchange = async () => {
      const selectedFile = file.files?.[0];
      if (!selectedFile) return;
      choose.disabled = remove.disabled = true;
      status.textContent = t('Checking package…', 'Comprobando el paquete…');
      try {
        const media = await import('./media.ts');
        setMedia(await media.installPack(selectedFile));
        setStatus();
      } catch {
        status.textContent = t('Invalid package. Your installed resources were kept.',
          'El paquete no es válido. Se conservaron los recursos instalados.');
      } finally {
        file.value = '';
        choose.disabled = false;
        remove.disabled = !pack;
      }
    };
    const plusStatus = node('p', 'offline-message');
    plusStatus.setAttribute('aria-live','polite');
    const refreshPlus = () => {
      plusStatus.textContent = t('Showdown+ sprites available offline', 'Sprites de Showdown+ disponibles offline') + ' · ' + plusIdle.size;
    };
    const save = button(t('Save Showdown+ sprites for my teams', 'Guardar sprites de Showdown+ de mis equipos'), async () => {
      if (savingPlus) return;
      const paths = new Set<string>();
      for (const entry of ps.teams.list) {
        if (entry.isBox) continue;
        for (const pokemon of app.Teams?.unpack(entry.packedTeam) || []) {
          const sprite = app.Dex?.species.get(pokemon.species).spriteid;
          if (!sprite) continue;
          for (const side of ['', '-back']) paths.add('/sprites/ani'+side+(pokemon.shiny?'-shiny':'')+'/'+sprite+'.gif');
        }
      }
      if (!paths.size) {
        plusStatus.textContent = t('Save a team first.', 'Guarda un equipo primero.');
        return;
      }
      savingPlus = true;
      save.disabled = true;
      const requestedPaths = [...paths].slice(0, 80);
      let available = 0;
      let requested = 0;
      try {
        for (let i = 0; i < requestedPaths.length; i += 2) {
          plusStatus.textContent = t('Saving Showdown+ sprites', 'Guardando sprites de Showdown+') + ' · ' + i + '/' + requestedPaths.length;
          const batch = await app.okayuBridge?.request('offline.saveSprites', requestedPaths.slice(i, i+2)) as
            {available: number; requested: number} | undefined;
          available += batch?.available || 0;
          requested += batch?.requested || 0;
        }
        await readPlus();
        plusStatus.textContent = t('Files available', 'Archivos disponibles') + ' · ' + available + '/' + requested;
      } catch {
        plusStatus.textContent = t('Download interrupted. Saved files remain available.', 'Descarga interrumpida. Se conservaron los archivos guardados.');
      } finally {
        savingPlus = false;
        save.disabled = false;
      }
    });
    save.disabled = !app.okayuBridge || savingPlus;
    refreshPlus();
    void readPlus().then(refreshPlus).catch(() => {});
    body.append(plusStatus, save, status, choose, remove, file);
    show();
    try { await getMedia(); setStatus(); remove.disabled = !pack; } catch { /* Basic resources are available. */ }
  }

  function controls() {
    screen = 'controls';
    const {body} = frame(t('Controller settings', 'Configuración del mando'), t('Android gamepad', 'Mando de Android'));
    const saved = store.controls;
    const dead = select(t('Stick activation threshold', 'Umbral del stick'),
      [['.45','45%'],['.60','60%'],['.75','75%']], saved.threshold.toFixed(2).replace(/^0/, ''));
    const order = select(t('Confirm and back', 'Confirmar y volver'), [
      ['default',t('Controller default', 'Convención del mando')], ['reverse',t('Swap buttons', 'Intercambiar botones')],
    ], saved.swap ? 'reverse' : 'default');
    const changed = () => {
      const config = {threshold: Number(dead.input.value), swap: order.input.value === 'reverse'};
      store.setControls(config);
      app.okayuGamepad?.configure(config.swap);
      void app.okayuBridge?.request('controller.config', config).catch(() => {});
    };
    dead.input.onchange = order.input.onchange = changed;
    body.append(dead.row, order.row);
    show();
  }

  function start(setup: Match) {
    const match = setup.mode === 'trainers' ? setup : {
      ...setup,
      opponent: {...setup.opponent, name: randomOpponentName(setup.player.name, selected?.opponent.name)},
    };
    selected = match;
    const unpack = (team: string | null) => team ? app.Teams?.unpack(team) ?? undefined : undefined;
    ballTeams = {p1: unpack(match.player.team), p2: unpack(match.opponent.team)};
    spriteFallbacks.clear();
    outcome = undefined;
    resultPending = false;
    waiting = true;
    const message = t('Preparing the battle…', 'Preparando el combate…');
    screen = 'loading';
    const rule = thisSessionRules.get(match.mode + match.game);
    const generation = (match.trainerFormat || match.ruleset)?.match(/^gen([1-9])/)?.[1] || '9';
    const subtitle = ['Gen ' + generation, gameName(match.game), rule?.id && rule.id === match.ruleset ? rule.name : ''].filter(Boolean);
    const {body} = frame(headings()[match.mode], subtitle.join(' · '));
    body.append(node('p', 'offline-message', message));
    show();
    void Promise.allSettled([getMedia(), loadIconSheet(), readPlus()]).then(() => {
      if (!waiting || selected !== match) return;
      try { transport.start(match); } catch (error) {
        waiting = false;
        displayError(error instanceof Error ? error.message : String(error));
      }
    });
  }

  function displayError(message: string) {
    screen = 'error';
    const mode = selected?.mode ?? 'custom';
    const {body, footer} = frame(t('Could not start the battle', 'No se pudo iniciar el combate'), headings()[mode]);
    body.append(node('pre', 'offline-error', message));
    footer.append(button(t('Edit setup', 'Editar configuración'),
      () => mode === 'trainers' ? void catalog() : configure(mode), 'offline-primary'));
  }

  function configure(mode: BattleMode, trainer?: TrainerSelection) {
    screen = 'setup';
    const {body, footer} = frame(headings()[mode], 'Gen ' + (trainer?.format?.[3] || '9'));
    const subtitle = dialog.querySelector<HTMLElement>('.offline-heading p');
    const teams = ps.teams.list.filter(team => !team.isBox && team.packedTeam);
    const teamOptions = teams.map(team => [team.key, team.name] as const);
    const single = trainer?.layout === 'singles';
    const pair = trainer?.layout === 'doubles';
    const gameOptions = (['singles', 'doubles'] as const).filter(game => single ? game === 'singles' : !pair || game === 'doubles');
    const game = select(t('Battle type', 'Tipo de combate'), gameOptions.map(game => [game, gameName(game)]));
    const random = ['', t('Random team', 'Equipo aleatorio')] as const;
    const player = select(t('Your team', 'Tu equipo'),
      mode === 'random' || mode === 'trainers' ? [random, ...teamOptions] : teamOptions);
    const opponent = select(t('Opponent’s team', 'Equipo del rival'), mode === 'random' ? [random, ...teamOptions] : teamOptions, teams[1]?.key);
    if (mode === 'random') opponent.input.value = '';
    const difficulty = select(t('Difficulty', 'Dificultad'), difficulties.map((option, i) => [option, levels()[i]]), store.difficulty);
    body.append(game.row);
    const randomMode = mode === 'random';
    let rules = defaultRules(game.input.value as GameType, randomMode, t);
    if (!trainer && (mode === 'custom' || randomMode)) {
      const ruleButton = button(rules.name, () => { void chooseRules(); });
      ruleButton.dataset.offlineRulesButton = '';
      const rulesRow = node('div', 'offline-row offline-rules-entry');
      rulesRow.append(node('span', '', t('Ruleset', 'Reglamento')), ruleButton);
      body.append(rulesRow);
      const setRules = (value: Ruleset) => {
        rules = value;
        ruleButton.textContent = value.name;
        ruleButton.setAttribute('aria-label', t('Ruleset', 'Reglamento') + ' · ' + value.name);
        if (subtitle) subtitle.textContent = 'Gen ' + value.generation;
        const generated = value.group === 'random';
        player.input.disabled = opponent.input.disabled = generated;
        if (generated) player.input.value = opponent.input.value = '';
      };
      const saved = thisSessionRules.get(mode + game.input.value);
      if (saved) setRules(saved);
      game.input.onchange = () => setRules(thisSessionRules.get(mode + game.input.value) ||
        defaultRules(game.input.value as GameType, randomMode, t));

      async function chooseRules() {
        const setup = [...dialog.children];
        screen = 'rules';
        const picker = frame(t('Choose ruleset', 'Elegir reglamento'), gameName(game.input.value as GameType));
        picker.body.classList.add('offline-rules-body');
        picker.body.append(node('p', 'offline-message', t('Loading rulesets…', 'Cargando reglamentos…')));
        const confirm = button(t('Use ruleset', 'Usar reglamento'), () => {}, 'offline-primary');
        confirm.disabled = true;
        picker.footer.append(confirm);
        returnRules = () => {
          dialog.replaceChildren(...setup);
          dialog.setAttribute('aria-label', headings()[mode]);
          screen = 'setup';
          returnRules = undefined;
          ruleButton.focus();
        };
        const available = await loadRules(game.input.value as GameType, randomMode, t);
        if (screen !== 'rules' || !picker.body.isConnected) return;
        renderRules(picker.body, confirm, available, rules, choice => {
          thisSessionRules.set(mode + game.input.value, choice);
          setRules(choice);
          returnRules?.();
        }, {t, node, button, icon: app.okayuMenuIcon});
      }
    }
    body.append(player.row);
    if (mode === 'custom' || mode === 'random') body.append(opponent.row);
    if (mode !== 'tower') body.append(difficulty.row);
    if (trainer) body.prepend(node('p', 'offline-message', trainer.name + ' · ' + trainer.label));
    if (mode === 'tower') {
      body.prepend(node('p', 'offline-message', t('Records', 'Récords') + ' · ' +
        gameName('singles') + ' ' + (store.records.singles || 0) + ' · ' + gameName('doubles') + ' ' + (store.records.doubles || 0)));
      if (store.tower) {
        const tower = store.tower;
        body.prepend(button(t('Resume', 'Continuar') + ' · ' + tower.name + ' · ' + tower.streak, nextTower));
      }
    }
    const needsTeam = mode === 'custom' || mode === 'tower';
    if (needsTeam && !teams.length) body.append(node('p', 'offline-message',
      t('Save a team in the Teambuilder to use it here.', 'Guarda un equipo en el editor para usarlo aquí.')));
    const play = button(t('Start battle', 'Empezar combate'), () => {
      const gameType = game.input.value as Match['game'];
      const chosen = teams.find(value => value.key === player.input.value);
      const rival = teams.find(value => value.key === opponent.input.value);
      const playerName = ps.user?.name?.replace(/^Guest\s*\d+$/i, '') || t('Player', 'Jugador');
      if (mode === 'tower' && chosen) {
        store.beginTower({key: chosen.key, team: chosen.packedTeam, name: chosen.name, game: gameType});
        nextTower();
        return;
      }
      start({mode, game: gameType, difficulty: difficulty.input.value as Match['difficulty'],
        player: {name: playerName, team: chosen?.packedTeam ?? null},
        opponent: {name: trainer?.name || '',
          team: trainer?.team ?? (mode === 'custom' || mode === 'random' ? rival?.packedTeam : null) ?? null},
        ...(trainer?.format ? {trainerFormat: trainer.format} : {}),
        ...(rules.id ? {ruleset: rules.id} : {}),
      });
    }, 'offline-primary');
    play.disabled = (needsTeam && !teams.length) || (mode === 'tower' && !!store.tower);
    footer.append(play);
    show();
  }

  function nextTower() {
    const tower = store.tower;
    if (!tower) return configure('tower');
    start({mode: 'tower', game: tower.game, difficulty: store.towerDifficulty(),
      player: {name: ps.user?.name || t('Player', 'Jugador'), team: tower.team},
      opponent: {name: '', team: null}});
  }

  function showResult() {
    if (!outcome || !selected) return menu();
    screen = 'result';
    const match = selected;
    const {body, footer} = frame(t('Battle results', 'Resultados del combate'), headings()[match.mode]);
    body.append(node('strong', 'offline-outcome', outcomeName(outcome.outcome)),
      node('p', 'offline-message', match.opponent.name + ' · ' + outcome.turns + ' ' + t('turns', 'turnos')));
    if (match.mode === 'tower') body.append(node('p', 'offline-message', t('Streak', 'Racha') + ' ' +
      (store.tower?.streak || 0) + ' · ' + t('Record', 'Récord') + ' ' + (store.records[match.game] || 0)));
    if (dialog.dataset.storageUnavailable) body.append(node('p', 'offline-message',
      t('The result could not be saved.', 'No se pudo guardar el resultado.')));
    footer.append(button(t('Offline menu', 'Menú offline'), () => {
      outcome = undefined;
      transport.close();
      ps.focusRoom('');
      menu();
    }));
    footer.append(button(match.mode === 'tower' && store.tower ? t('Next battle', 'Siguiente combate') : t('Play again', 'Repetir'),
      () => match.mode === 'tower' ? nextTower() : start(match), 'offline-primary'));
    show();
  }

  type TrainerSelection = {name: string; team: string; label: string; format?: string; layout?: Match['game']};
  async function catalog() {
    screen = 'catalog';
    const {body} = frame(headings().trainers, t('Trainer catalog', 'Catálogo de entrenadores'));
    body.append(node('p', 'offline-message', t('Loading…', 'Cargando…')));
    show();
    try {
      const response = await fetch(new URL('./trainers.json', import.meta.url));
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (screen !== 'catalog' || !dialog.open) return;
      const {renderCatalog} = await import('./catalog-view.ts');
      if (screen === 'catalog' && dialog.open) renderCatalog(body, data, {t, node, button, select, choose: configure});
    } catch {
      if (screen === 'catalog') body.replaceChildren(node('p', 'offline-message',
        t('The local catalog could not be loaded.', 'No se pudo cargar el catálogo local.')));
    }
  }

  dialog.addEventListener('cancel', event => { event.preventDefault(); back(); });
  dialog.addEventListener('close', () => {
    if (!localFocused()) returnFocus?.focus();
    sync();
  });
  document.body.append(dialog, resultsButton);
  ps.subscribe(sync);
  const watcher = new MutationObserver(sync);
  watcher.observe(document.getElementById('ps-frame') || document.body, {childList: true, subtree: true});

  function refreshSpriteAvailability() {
    if (transport.id) void readPlus().catch(() => {});
  }
  addEventListener('online', refreshSpriteAvailability);
  addEventListener('offline', refreshSpriteAvailability);
  addEventListener('okayu:resume', refreshSpriteAvailability);
  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.closest('.battle') || !localFocused()) return;
    const backup = spriteFallbacks.get(image.src.split('#')[0]);
    if (backup) image.src = backup;
  }, true);

  const dex = app.Dex;
  if (dex) {
    const original = dex.getSpriteData;
    dex.getSpriteData = function (pokemon, ...args) {
      const sprite = original.call(this, pokemon, ...args);
      const moemon = app.okayuMoemon?.sprite(pokemon, !!args[0], sprite, args[1]);
      if (moemon) return moemon;
      if (!localFocused()) return sprite;
      const name = typeof pokemon === 'string' ? pokemon : pokemon?.getSpeciesForme?.() || pokemon?.speciesForme || '';
      const species = dex.species.get(name);
      const asset = (args[0] ? 'front' : 'back') + (sprite.shiny ? '-shiny' : '') + '/' +
        (species.spriteid || species.name.toLowerCase().replaceAll(/[^a-z0-9-]/g, ''));
      const localSprite = mediaURL(asset);
      const cryurl = mediaURL(sprite.cryurl || '') ? sprite.cryurl : '';
      if (localSprite) return {...sprite, url: localSprite, cryurl};
      const path = '/sprites/ani' + (args[0] ? '' : '-back') + (sprite.shiny ? '-shiny' : '') + '/' + species.spriteid + '.gif';
      const key = species.name + '|' + sprite.url;
      let uri = fallbackAssets.get(key);
      if (!uri) {
        if (fallbackAssets.size > 160) fallbackAssets = new Map();
        uri = placeholder(species.name || name, species.types[0], iconSheet, dex.getPokemonIconNum(species.spriteid || name));
        fallbackAssets.set(key, uri);
      }
      if (species.spriteid && (plusIdle.has(path) || canDownloadSprites)) {
        const url = 'https://play.pokemonshowdown.com' + path;
        spriteFallbacks.set(url, uri);
        return {...sprite, url, cryurl};
      }
      return {...sprite, url: uri, cryurl, w: 68, h: 68, y: 0, pixelated: false};
    };
  }
  const sound = app.BattleSound;
  if (sound) {
    const getSound = sound.getSound;
    sound.getSound = function (url) {
      if (!localFocused()) return getSound.call(this, url);
      const source = mediaURL(url);
      if (source) return new Audio(source);
      if (!/^audio\/(dpp|hgss|bw2?|xy|oras|sm|xd|colosseum|spl)-[a-z0-9-]+\.mp3$/.test(url)) return undefined;
      const fallback = new URL('../../audio/okayu-arena.ogg', import.meta.url).href;
      const audio = new Audio(canDownloadSprites ? 'https://play.pokemonshowdown.com/' + url : fallback);
      if (!canDownloadSprites) audio.loop = true;
      else audio.addEventListener('error', () => {
        audio.src = fallback;
        audio.loop = true;
        const battle = transport.id && ps.rooms[transport.id]?.battle;
        if (battle && !battle.paused && !battle.ended && localFocused() && !sound.muted && sound.bgmVolume) {
          void audio.play().catch(() => {});
        }
      }, {once: true});
      return audio;
    };
  }
  app.okayuGamepad?.configure(store.controls.swap);
  void app.okayuBridge?.request('controller.config', store.controls).catch(() => {});
  app.okayuOffline = {open, ballTeam: (id, side) => id === transport.id ? ballTeams[side] : undefined, active: id => id === transport.id, plusAsset: url => !localFocused() || canDownloadSprites || plusActions.has(url)};
}

function placeholder(name: string, type = 'Normal', sheet?: HTMLImageElement, icon = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const context = canvas.getContext('2d')!;
  const colors: Record<string,string> = {Water:'#1c78ba', Fire:'#b43e29', Grass:'#297552', Electric:'#8b6500', Psychic:'#b43871',
    Poison:'#80329b', Dragon:'#4946a9', Steel:'#485f76', Dark:'#493a4b', Ghost:'#554588', Ice:'#206e91', Fairy:'#a34678'};
  context.fillStyle = '#f9f5ff';
  context.beginPath();
  context.arc(96, 96, 78, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = context.fillStyle = colors[type] || '#6b4a77';
  context.lineWidth = 9;
  context.stroke();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  if (sheet && icon > 0) {
    const x = icon % 12 * 40;
    const y = Math.floor(icon / 12) * 30;
    context.imageSmoothingEnabled = false;
    context.drawImage(sheet, x, y, 40, 30, 20, 35, 152, 114);
  } else {
    context.font = 'bold 56px sans-serif';
    context.fillText(name.slice(0, 2).toUpperCase() || '·', 96, 91);
  }
  return canvas.toDataURL();
}

if (app.PS) setup(app.PS);
else addEventListener('load', () => { if (app.PS) setup(app.PS); }, {once: true});
