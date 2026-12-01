'use strict';

const iconPaths = {
 trophy:'M8 4h8v6a4 4 0 0 1-8 0zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v6m-4 0h8',
 flag:'M5 21V4c5-4 8 4 14 0v9c-6 4-9-4-14 0',
 play:'m9 5 11 7L9 19z',
 pause:'M8 5v14m8-14v14',
 first:'M5 5v14m13-14L8 12l10 7z',
 previous:'M6 5v14m12-14L8 12l10 7z',
 next:'M18 5v14M6 5l10 7-10 7z',
 last:'M19 5v14M6 5l10 7-10 7z',
 swap:'M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4',
 users:'M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-6 9v-2a6 6 0 0 1 12 0v2m2-14a3 3 0 0 1 0 6m2 3a5 5 0 0 1 2 4v1',
 book:'M12 6v15m0-15C9 3 5 3 3 4v15c3-1 6-1 9 2 3-3 6-3 9-2V4c-2-1-6-1-9 2Z',
 calc:'M5 3h14v18H5zM8 7h8m-8 5h.1m3.9 0h.1m3.9 0h.1M8 16h.1m3.9 0h.1m3.9 0h.1',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2',
 rooms:'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z',
 leave:'M11 4H4v16h7m3-12 4 4-4 4m-6-4h10',
 settings:'m9 3-1 3-3 1-2 4 2 3v3l4 3 3-1 3 1 4-3v-3l2-3-2-4-3-1-1-3zm3 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
 folder:'M3 7h7l2 2h9v11H3z',
 home:'m3 11 9-8 9 8M5 10v10h14V10m-9 10v-6h4v6',
 chat:'M3 4h18v12H11l-5 4v-4H3zm5 6h.1m3.9 0h.1m3.9 0h.1',
 star:'m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
 team:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h6m6 0h6m-9-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
 general:'M4 5h16v14H4zM8 9h3m-3 5h8',
 stats:'M4 19V5m0 14h16M8 15v-4m5 4V8m5 7v-6',
 moves:'m13 2-8 12h6l-1 8 9-12h-6z',
 details:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 8v5m0-8v.1',
 ability:'m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z',
 item:'M9 7V4h6v3m1 0H8l-4 6v5l3 2h10l3-2v-5z',
 nature:'M5 19c1-8 6-13 15-15-1 9-6 14-13 13m-3 3 9-9',
 tera:'m12 2 8 7-8 13L4 9zM4 9h16m-8-7 4 7-4 13-4-13z',
 edit:'m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4',
 menu:'M5 12h.1m6.9 0h.1m6.9 0h.1',
 back:'m14 6-6 6 6 6',
 check:'m5 12 4 4L19 6',
 plus:'M12 5v14M5 12h14',
 water:'M12 3c-1 4-6 7-6 12a6 6 0 0 0 12 0c0-5-5-8-6-12Z',
 heart:'M12 20 4.5 12.5a4.5 4.5 0 0 1 7.5-4.8 4.5 4.5 0 0 1 7.5 4.8Z',
 shield:'m12 3 7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z',
 speed:'M3 7h18M5 12h14m-10 5h6',
 training:'M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12',
 reset:'M4 9a8 8 0 1 1 0 6M4 4v5h5',
 forward:'m9 6 6 6-6 6',
 level:'M5 19h14M12 16V4m-5 5 5-5 5 5',
 search:'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm4.5 10.5 5 5',
 copy:'M8 8h12v12H8zM16 8V4H4v12h4',
 upload:'M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4',
 download:'M12 4v12m-4-4 4 4 4-4M4 16v4h16v-4',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6',
};
function glyph(name) {
 const namespace='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(namespace,'svg');
 svg.setAttribute('class','menu-icon');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('focusable','false');
 const path=document.createElementNS(namespace,'path');
 path.setAttribute('d',iconPaths[name] || iconPaths.details);
 svg.append(path);
 return svg;
}
window.okayuMenuIcon = glyph;

window.mountOkayuTeam = function mountOkayuTeam(root, live = null) {
const params = new URLSearchParams(location.search);
const palettes = window.okayuThemes.palettes;
const tabs = {general: 'General', stats: 'Estadísticas', moves: 'Movimientos', details: 'Detalles'};
const labels = {
 species: 'Especie', move: 'Movimientos', item: 'Objeto', ability: 'Habilidad',
 nature: 'Naturaleza', tera: 'Teratipo',
};
const types = {
 Veneno:'#8542aa', Agua:'#1877ae', Fuego:'#b43e24', Normal:'#676778', Planta:'#367a35',
 Hielo:'#28798d', Eléctrico:'#8b6505', Psíquico:'#a72964', Lucha:'#982f42',
 Tierra:'#896336', Volador:'#555d98', Bicho:'#607323', Roca:'#796834',
 Fantasma:'#654687', Dragón:'#5637ab', Siniestro:'#564853', Acero:'#42656e', Hada:'#a93478',
};
const entry = (name, detail, description, type) => ({name, detail, description, type});
const catalog = {
 species: [
  entry('Toxapex','Veneno / Agua · #748','Defensa 152 · Defensa Especial 142', 'Veneno'),
  entry('Mareanie','Veneno / Agua · #747','Evoluciona a Toxapex.', 'Veneno'),
  entry('Alomomola','Agua · #594','Pokémon de apoyo con mucha salud.', 'Agua'),
  entry('Ceruledge','Fuego / Fantasma · #937','Especialista en ataques físicos.', 'Fuego'),
  entry('Slowbro','Agua / Psíquico · #080','Pokémon resistente a ataques físicos.', 'Agua'),
  entry('Clodsire','Veneno / Tierra · #980','Especialista en defensa especial.', 'Veneno'),
 ],
 move: [
  entry('Búnker','Estado · 16 PP','Protege al usuario y envenena a quienes lo golpeen por contacto.', 'Veneno'),
  entry('Recuperación','Estado · 8 PP','Recupera hasta la mitad de los PS máximos del usuario.', 'Normal'),
  entry('Tóxico','Estado · 16 PP','Envenena gravemente al objetivo. Precisión 90%.', 'Veneno'),
  entry('Niebla','Estado · 48 PP','Elimina todos los cambios de características del campo.', 'Hielo'),
  entry('Hidrobomba','Especial · 8 PP','Potencia 110 · Precisión 80%.', 'Agua'),
  entry('Lanzamugre','Físico · 8 PP','Potencia 120 · Precisión 80%. Puede envenenar.', 'Veneno'),
  entry('Protección','Estado · 16 PP','Protege al usuario de ataques durante el turno.', 'Normal'),
  entry('Ventisca','Especial · 8 PP','Potencia 110 · Precisión 70%. Puede congelar.', 'Hielo'),
 ],
 item: [
  entry('Lodo Negro','Recuperación','Recupera PS de un Pokémon de tipo Veneno cada turno. Daña a los demás.'),
  entry('Restos','Recuperación','Recupera una parte de los PS máximos cada turno.'),
  entry('Botas Gruesas','Protección','Evita los efectos de las trampas al entrar al campo.'),
  entry('Casco Dentado','Daño por contacto','Causa daño a quien golpee al portador por contacto.'),
  entry('Hierba Mental','Consumible','Cura ciertos efectos que limitan la elección de movimientos.'),
  entry('Sin objeto','', 'Deja libre el espacio de objeto.'),
 ],
 ability: [
  entry('Regeneración','Oculta','Recupera un tercio de los PS máximos al salir del campo.'),
  entry('Ensañamiento','Normal','Asesta golpes críticos contra objetivos envenenados.'),
  entry('Flexibilidad','Normal','Impide que el Pokémon quede paralizado.'),
 ],
 nature: [
  entry('Osada','↑ Defensa · ↓ Ataque','Favorece la Defensa física.'),
  entry('Serena','↑ Def. Esp. · ↓ Ataque','Favorece la Defensa Especial.'),
  entry('Agitada','↑ Defensa · ↓ At. Esp.','Favorece la Defensa física.'),
  entry('Cauta','↑ Def. Esp. · ↓ At. Esp.','Favorece la Defensa Especial.'),
  entry('Miedosa','↑ Velocidad · ↓ Ataque','Favorece la Velocidad.'),
  entry('Fuerte','Neutra','Mantiene todas las estadísticas sin modificadores.'),
 ],
 tera: Object.keys(types).map(type => entry(type, 'Teratipo', 'Cambia el tipo defensivo a ' + type + ' al teracristalizar.', type)),
};
const roster = live ? live.roster : [
 {species:'Alomomola', nickname:'', types:['Agua']},
 {species:'Ceruledge', nickname:'', types:['Fuego','Fantasma']},
 {species:'Toxapex', nickname:'Pink Venom', types:['Veneno','Agua'], shiny:true},
 null, null, null,
];
const statNames = ['PS','Ataque','Defensa','At. Esp.','Def. Esp.','Velocidad'];
const base = [50,63,152,53,142,35];
let slot = live ? 0 : 2, moveSlot = 3, selectedMove = 0, reorderFrom = null;
let theme = live ? live.theme() : palettes[params.get('theme')] ? params.get('theme') : 'okayu';
let moveFilters={type:'',category:'',order:'name'};
let page = 'team', origin = 'general', picker = null, candidate, filter = '', query = '';
const sampleSet = {ability:'Regeneración', item:'Lodo Negro', nature:'Osada', tera:'Agua', level:100, gender:'Femenino', shiny:true, happiness:255, ball:'Poké Ball'};
function sampleEditor(pokemon) {
 return {
  set:{...sampleSet, shiny:!!pokemon?.shiny, tera:pokemon?.types[0] || sampleSet.tera},
  moves:catalog.move.slice(0,4),
  training:{evs:[252,0,252,0,4,0], ivs:[31,0,31,31,31,31]},
 };
}
const editorBySlot = live ? live.slots : roster.map(sampleEditor);
let {set, moves, training} = editorBySlot[slot];
let draft;
let textSession;
function selectSlot(index) {
 slot=index;
 ({set, moves, training}=editorBySlot[slot]);
 selectedMove=0;
}
const current = () => roster[slot];
const node = (tag, cls, content) => {
 const el = document.createElement(tag);
 if (cls) el.className = cls;
 if (content != null) el.textContent = content;
 return el;
};
const english = {
 'Filtrar':'Filter','Filtrar movimientos':'Filter moves','Aplicar filtros':'Apply filters','Tipo':'Type','Clase':'Category','Orden':'Sort','Todas':'All','Alfabético':'Alphabetical','Mayor potencia':'Highest power',
 'Equipo':'Team','Editar Pokémon':'Edit Pokémon','Entrenamiento':'Training','General':'General',
 'Estadísticas':'Stats','Movimientos':'Moves','Detalles':'Details','Especie':'Species',
 'Mote':'Nickname','Habilidad':'Ability','Objeto':'Item','Teratipo':'Tera Type','Naturaleza':'Nature',
 'Nivel':'Level','Sexo':'Gender','Variocolor':'Shiny','Amistad':'Happiness','Poké Ball':'Poké Ball',
 'Anterior':'Previous','Siguiente':'Next','Más acciones':'More actions','Validar':'Validate',
 'Editor de texto':'Text editor','Editar equipo':'Edit team','Equipo anterior':'Previous team','Siguiente equipo':'Next team',
 'Renombrar':'Rename','Nuevo equipo':'New team','Eliminar equipo':'Delete team','Copiar':'Copy','Pegar':'Paste',
 'Cambios guardados.':'Changes saved.','Texto copiado.':'Text copied.','El portapapeles está vacío.':'Clipboard is empty.',
 '¿Descartar los cambios de texto?':'Discard the text changes?','No se pudo leer el archivo.':'Could not read the file.',
 'No se pudo usar el portapapeles.':'Could not use the clipboard.','No se pudo exportar el texto.':'Could not export the text.',
 'Introduce exactamente un Pokémon válido.':'Enter exactly one valid Pokémon.',
 'Introduce entre uno y seis Pokémon válidos.':'Enter one to six valid Pokémon.',
 'El equipo cambió mientras editabas.':'The team changed while you were editing.',
 'Editor clásico':'Classic editor','Volver':'Back','Editar Pokémon →':'Edit Pokémon →',
 'Añadir Pokémon':'Add Pokémon','Añade un Pokémon para empezar.':'Add a Pokémon to get started.',
 'Editar entrenamiento':'Edit training','Distribución de EV':'EV distribution','Característica':'Stat',
 'Final':'Final','Restablecer EV':'Reset EVs','IV al máximo':'Max IVs','Aplicar cambios':'Apply changes',
 'Mover movimiento seleccionado':'Reorder selected move','Elige el destino o cancela':'Choose a destination or cancel',
 'Mostrar más':'Show more','Sin resultados':'No results','Selección':'Selection','Elige una opción':'Choose an option',
 'Confirmar selección':'Confirm selection','Todos':'All','Tipos originales':'Original types',
 'Físico':'Physical','Especial':'Special','Estado':'Status','Neutra':'Neutral','Normal':'Normal','Oculta':'Hidden',
 'Recuperación':'Recovery','Protección':'Protection','Sin objeto':'(no item)','Sin habilidad':'(no ability)',
 'Femenino':'Female','Masculino':'Male','Aleatorio':'Random','Sí':'Yes','No':'No',
 'Copiar / mover':'Copy / move','Importar':'Import','Exportar':'Export','Eliminar':'Delete',
 'Elige una acción del equipo.':'Choose a team action.','EV utilizados':'EVs used',
 'Set de Showdown':'Showdown set','Set exportado':'Exported set','Aplicar importación':'Apply import',
 'Pega exactamente un set válido.':'Paste exactly one valid set.',
 'Selecciona un formato en el editor clásico.':'Select a format in the classic editor.',
 'Sin movimiento':'No move','Elige un movimiento para este espacio.':'Choose a move for this slot.',
 'Sin selección':'None','Deja este campo vacío.':'Leave this field empty.',
 'PS':'HP','Ataque':'Attack','Defensa':'Defense','At. Esp.':'Sp. Atk','Def. Esp.':'Sp. Def','Velocidad':'Speed',
 'Potencia':'Power','Precisión':'Accuracy','Nv.':'Lv.','máx.':'max.',
};
function t(label) {
 return live ? live.translate(english[label]||label,label) : label;
}
const levelText = level=>t('Nv.')+' '+level;
function withIcon(control,name) {
 control.prepend(glyph(name));
 return control;
}
function button(label, action, cls = '', pressed = null) {
 const el = node('button', cls, t(label));
 el.type = 'button';
 if (pressed !== null) el.setAttribute('aria-pressed', pressed);
 el.addEventListener('click', action);
 return el;
}
const elements = {
 Normal:'Normal',Fuego:'Fire',Agua:'Water',Eléctrico:'Electric',Planta:'Grass',Hielo:'Ice',Lucha:'Fighting',
 Veneno:'Poison',Tierra:'Ground',Volador:'Flying',Psíquico:'Psychic',Bicho:'Bug',Roca:'Rock',Fantasma:'Ghost',
 Dragón:'Dragon',Siniestro:'Dark',Acero:'Steel',Hada:'Fairy',Astral:'Stellar',
};
function typeIcon(type) {
 const key=elements[type]||(Object.values(elements).includes(type)?type:null);
 if(!key)return null;
 const image=node('img','element-icon');
 image.src=(live?'/okayu/type-icons/':'../../app/src/main/assets/android/type-icons/')+key+'.png';
 image.alt='';
 image.draggable=false;
 return image;
}
function typeBadge(type) {
 const badge = node('span','badge',live?.elementName(type)||type);
 const icon=typeIcon(type);
 if(icon)badge.prepend(icon);
 badge.style.setProperty('--element',types[type] || types.Normal);
 return badge;
}
function sprite(species, shiny, cls) {
 const img = node('img',cls);
 img.alt = species;
 const id = species.toLowerCase();
 img.dataset.species = id;
 const suffix = shiny ? '-shiny' : '';
 try {
  const art = Dex.getSpriteData(species,true,{gen:9,shiny,noScale:true});
  img.src = new URL(art.url,'https://play.pokemonshowdown.com/').href;
 } catch {
  img.src = 'https://play.pokemonshowdown.com/sprites/ani' + suffix + '/' + id + '.gif';
 }
 img.addEventListener('error', () => {
  img.src = 'https://play.pokemonshowdown.com/sprites/gen5' + suffix + '/' + id + '.png';
 }, {once:true});
 return img;
}
function title(text, subtitle) {
 if (live && subtitle.includes('Equipo de muestra')) subtitle = live.label;
 const header = node('header','heading');
 const copy=node('div','heading-copy');
 copy.append(node('h1','',t(text)),node('p','',t(subtitle)));
 header.append(glyph(page==='picker'?picker:page==='training'?'training':page==='text'?'general':page),copy);
 return header;
}
function go(next) {
 if (next !== 'moves') reorderFrom = null;
 page = next;
 render();
 root.querySelector('h1')?.focus();
}
function openPicker(kind, returnTo = page) {
 if (live) catalog[kind] = live.catalog(kind, slot, moveSlot);
 origin = returnTo;
 picker = kind;
 const name = kind === 'move' ? moves[moveSlot]?.name : kind === 'species' ? current()?.species : set[kind];
 candidate = catalog[kind].find(item => item.name === name || item.value === name) || catalog[kind][0];
 query = filter = '';
 if(kind==='move')moveFilters={type:'',category:'',order:'name'};
 go('picker');
}
function back() {
 if (page === 'text') {if(allowTextExit()){const destination=textSession.origin;textSession=null;go(destination);}return;}
 if (page === 'picker') {if (!current()) selectSlot(Math.max(0,roster.findIndex(Boolean)));go(origin);}
 else if (page === 'training') go('stats');
 else if (page !== 'team') go('team');
 else live?.exit();
}
function stage() {
 const part = node('section','stage');
 const figure = node('div','sprite-frame');
 figure.append(sprite(current().species,page === 'details' ? set.shiny : current().shiny,'hero-sprite'));
 const badges = node('div','badges');
 badges.append(...current().types.map(typeBadge));
 part.append(figure,node('h2','',live?.display('species',current().species)||current().species),node('p','', [current().nickname,levelText(set.level)].filter(Boolean).join(' · ')),badges);
 return part;
}
const fieldIcons={'Mote':'edit','Nivel':'level','Sexo':'details','Variocolor':'ability','Amistad':'heart','Poké Ball':'team'};
const statIcons=['heart','moves','shield','ability','shield','speed'];
const statColors=['#319a58','#a77000','#c56a12','#8350c4','#367cb8','#bd4689'];
function statLabel(name,i) {
 const label=withIcon(node('span','stat-name',t(name.trimEnd().replace(/ [↑↓]$/,''))+(name.match(/ [↑↓]$/)?.[0]||'')),statIcons[i]);
 label.style.setProperty('--stat-color',statColors[i]);
 return label;
}
function field(label, control) {
 const row = node('label','field');
 row.append(withIcon(node('span','field-label',t(label)),fieldIcons[label]),control);
 return row;
}
function selectorField(kind, value) {
 const row = node('div','field');
 const control = button('',()=>openPicker(kind),'pill field-value');
 const element=kind==='tera'?(live?.typeLabel(value)||value):null;
 control.append(element?typeBadge(element):node('span','selector-value',live?.display(kind,value)||value),glyph('forward'));
 control.dataset.field=kind;
 control.setAttribute('aria-label',t(labels[kind]) + ' · ' + (live?.display(kind,value)||value));
 row.append(withIcon(node('span','field-label',labels[kind]),kind==='species'?'team':kind),control);
 return row;
}
function input(value, type, update, attrs={}) {
 const el = node('input','field-value');
 el.type = type;
 el.value = value;
 for (const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
 el.addEventListener('change',()=>update(el.value));
 return el;
}
function select(value, values, update) {
 const el = node('select','field-value');
 for (const option of values) {
  const [name,label]=Array.isArray(option)?option:[option,t(option)];
  el.append(new Option(label,name,false,name===value));
 }
 el.addEventListener('change',()=>update(el.value));
 return el;
}
function toggle(checked, update) {
 const el = node('input','field-value');
 el.type = 'checkbox';
 el.setAttribute('role','switch');
 el.checked = checked;
 el.addEventListener('change',()=>update(el.checked));
 return el;
}
function editor(left, right) {
 const nav = node('nav','tabs');
 Object.entries(tabs).forEach(([id,name])=>{
  const el = button(name,()=>go(id),'tab',page===id);
  withIcon(el,id);
  nav.append(el);
 });
 left.append(title('Editar Pokémon','Gen 9 · Equipo de muestra'),nav);
 if (live) {
  const neighbors=node('nav','neighbors');
  const previous=withIcon(button('Anterior',()=>{selectSlot(slot-1);render();},'pill'),'back');
  const next=button('Siguiente',()=>{selectSlot(slot+1);render();},'pill');
  next.append(glyph('forward'));
  previous.disabled=!roster[slot-1];
  next.disabled=!roster[slot+1];
  neighbors.append(previous,next);
  right.append(neighbors);
 }
 const portrait=stage();
 right.append(portrait);
 if (page === 'general') {
  left.append(selectorField('species',current().species),
   field('Mote',input(current().nickname,'text',v=>{current().nickname=v;live?.edit(slot,'name',v);right.querySelector('.stage').replaceWith(stage());},{maxlength:24})),
   selectorField('ability',set.ability),selectorField('item',set.item),selectorField('tera',set.tera),selectorField('nature',set.nature));
 } else if (page === 'details') {
  const balls=live?.ballOptions?.(set.ball)||{value:set.ball,choices:['Poké Ball','Super Ball','Ultra Ball','Honor Ball']};
  left.append(
   field('Nivel',input(set.level,'number',v=>{set.level=Math.min(100,Math.max(1,+v||1));live?.edit(slot,'level',set.level);render();},{min:1,max:100})),
   field('Sexo',select(set.gender,['Femenino','Masculino','Aleatorio'],v=>{set.gender=v;live?.edit(slot,'gender',v);})),
   field('Variocolor',toggle(set.shiny,v=>{current().shiny=set.shiny=v;live?.edit(slot,'shiny',set.shiny);right.querySelector('.stage').replaceWith(stage());})),
   field('Amistad',input(set.happiness,'number',v=>{set.happiness=Math.min(255,Math.max(0,+v));live?.edit(slot,'happiness',set.happiness);render();},{min:0,max:255})),
   field('Poké Ball',select(balls.value,balls.choices,v=>{set.ball=v;live?.edit(slot,'pokeball',v);})));
 } else if (page === 'moves') {
  moves.forEach((move,i)=>{const card=moveCard(move,i,()=>{
   if (reorderFrom !== null) {
    [moves[reorderFrom],moves[i]] = [moves[i],moves[reorderFrom]];
    live?.saveMoves(slot,moves);
    reorderFrom = null;
    selectedMove = i;
    render();
   } else {
    selectedMove = moveSlot = i;
    openPicker('move');
   }
   });
   card.addEventListener('okayu:preview',()=>{
    if(selectedMove===i)return;
    selectedMove=i;
    for(const [index,row] of [...left.querySelectorAll('.move-card')].entries())row.setAttribute('aria-pressed',String(index===i));
    left.querySelector('.description').replaceWith(info(move));
   });
   left.append(card);
  });
  left.append(info(moves[selectedMove]),withIcon(button(reorderFrom === null ? 'Mover movimiento seleccionado' : 'Elige el destino o cancela',()=>{
   reorderFrom = reorderFrom === null ? selectedMove : null;
   render();
  },'pill secondary'),'moves'));
 } else {
  const panel = node('section','radar-panel');
  const overview=node('div','stat-overview');
  const values=stats(training);
  const scale=Math.max(450,...values);
  statNames.forEach((name,i)=>{
   const row=node('div','stat-overview-row');
   const meter=node('progress');
   meter.max=scale;meter.value=values[i];
   meter.style.setProperty('--meter-color',statColors[i]);
   meter.setAttribute('aria-label',t(name));
   row.append(statLabel(name,i),node('strong','',values[i]),meter);
   overview.append(row);
  });
  const points=node('div','stat-budget');
  const budgetBar=node('progress');
  budgetBar.max=510;budgetBar.value=budget(training);
  budgetBar.setAttribute('aria-label',t('EV utilizados'));
  points.append(node('strong','',budget(training)+' / 510 EV'),budgetBar);
  overview.append(points);
  const open=withIcon(button('Editar entrenamiento',()=>{
   draft=structuredClone(training);go('training');
  },'pill primary'),'training');
  panel.append(radar(),overview,open);
  left.append(panel);
 }
}
function moveCard(move,i,action) {
 const el = button('',action,'move-card pill',i===selectedMove);
 const [category,pp] = move.detail.split(' · ');
 el.style.setProperty('--move-color',types[move.type]||types.Normal);
 el.append(typeBadge(move.type),node('strong','',move.name),node('small','',t(category)),node('span','pp',pp));
 return el;
}
function budget(model) { return model.evs.reduce((sum,value)=>sum+value,0); }
function stats(model) {
 if (live) return live.stats(slot, model);
 const nature = catalog.nature.find(item=>item.name===set.nature)?.detail || '';
 const dexStats=window.Dex?.species.get(current().species).baseStats;
 const statsBase=dexStats?['hp','atk','def','spa','spd','spe'].map(key=>dexStats[key]):base;
 return statsBase.map((value,i)=>{
  const raw=Math.floor((2*value+model.ivs[i]+Math.floor(model.evs[i]/4))*set.level/100);
  const fullNames=['PS','Ataque','Defensa','At. Esp.','Def. Esp.','Velocidad'];
  return i===0 ? raw+set.level+10 : Math.floor((raw+5)*(nature.includes('↑ '+fullNames[i]) ? 1.1 : nature.includes('↓ '+fullNames[i]) ? .9 : 1));
 });
}
function radar() {
 const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 320 208');
 svg.setAttribute('role','img');
 const values=stats(training);
 svg.setAttribute('aria-label',statNames.map((name,i)=>t(name)+' '+values[i]).join(', '));
 const point = (i,r) => [160+Math.sin(i*Math.PI/3)*r,104-Math.cos(i*Math.PI/3)*r];
 function shape(tag,attrs) {
  const el=document.createElementNS(svg.namespaceURI,tag);
  for(const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
  svg.append(el);
  return el;
 }
 for(const r of [24,48,72]) shape('polygon',{class:'radar-grid',points:statNames.map((_,i)=>point(i,r).join(',')).join(' ')});
 statNames.forEach((name,i)=>{
  const [x,y]=point(i,72),[lx,ly]=point(i,93);
  shape('line',{class:'radar-grid',x1:160,y1:104,x2:x,y2:y});
  shape('text',{x:lx,y:ly,'text-anchor':'middle'}).textContent=t(name)+' '+values[i];
 });
 const scale=Math.max(450,...values);
 shape('polygon',{class:'radar-value',points:values.map((v,i)=>point(i,72*v/scale).join(',')).join(' ')});
 return svg;
}
function trainingView(left,right) {
 left.append(title('Entrenamiento','EV · IV · '+(live?.display('species',current().species)||current().species)));
 const box=node('div','training-summary');
 const total=node('strong','budget');
 const bar=node('progress'); bar.max=510;bar.setAttribute('aria-label',t('EV utilizados'));
 const update=()=>{
  total.textContent=budget(draft)+' / 510 EV';
  bar.value=budget(draft);
  remaining.textContent=live ? live.available(510-budget(draft)) : (510-budget(draft))+' puntos disponibles';
  const values=stats(draft);
  right.querySelectorAll('.final-stat').forEach((el,i)=>{el.textContent=values[i];});
  right.querySelectorAll('.ev-bar').forEach((el,i)=>{
   el.value=draft.evs[i];
   el.style.setProperty('--ev-fill',(100*draft.evs[i]/252)+'%');
  });
  right.querySelectorAll('[data-stat^="evs-"]').forEach((el,i)=>{el.value=draft.evs[i];});
 };
 const remaining=node('p');
 box.append(node('h2','',t('Distribución de EV')),total,remaining,bar);
 left.append(box,selectorField('nature',set.nature),
  withIcon(button('Restablecer EV',()=>{draft.evs.fill(0);render();},'pill secondary'),'reset'),
  withIcon(button('IV al máximo',()=>{draft.ivs.fill(31);render();},'pill secondary'),'ability'));
 const table=node('section','training-table');
 const header=node('div','training-row training-head');
 for(const label of ['Característica','EV','IV','Final']) header.append(node('strong','column-title',t(label)));
 table.append(header);
 statNames.forEach((name,i)=>{
  const detail=node('div','stat-label');
  const trend=catalog.nature.find(item=>item.name===set.nature)?.detail||'';
  const mark=live ? live.natureTrend(set.nature,i) : trend.includes('↑ '+name)?' ↑':trend.includes('↓ '+name)?' ↓':'';
  const progress=node('input','ev-bar');
  progress.type='range';progress.min=0;progress.max=252;progress.step=1;
  progress.style.setProperty('--meter-color',statColors[i]);
  progress.setAttribute('aria-label','EV · '+t(name));
  const setEV=value=>{
   const limit=Math.max(0,Math.min(252,510-budget(draft)+draft.evs[i]));
   draft.evs[i]=Math.max(0,Math.min(limit,Math.trunc(+value)||0));
   update();
  };
  progress.addEventListener('input',()=>setEV(progress.value));
  detail.append(statLabel(name+mark,i),progress);
  const row=node('div','training-row');
  row.append(detail);
  table.append(row);
  for(const key of ['evs','ivs']){
   const max=key==='evs'?252:31;
   const control=input(draft[key][i],'number',v=>{
    if(key==='evs'){setEV(v);return;}
    draft.ivs[i]=Math.max(0,Math.min(max,Math.trunc(+v)||0));
    control.value=draft[key][i];
    update();
   },{min:0,max,'aria-label':key.toUpperCase()+' '+t(name),'data-stat':key+'-'+i});
   row.append(control);
  }
  row.append(node('output','final-stat'));
 });
 const compact=node('div','training-pokemon');
 const text=node('div','training-identity');
 text.append(node('strong','',live?.display('species',current().species)||current().species),node('span','',levelText(set.level)),...current().types.map(typeBadge));
 compact.append(sprite(current().species,current().shiny,'mini'),text);
 right.append(compact,table,withIcon(button('Aplicar cambios',()=>{editorBySlot[slot].training=training=draft;live?.saveTraining(slot,draft);go('stats');},'pill primary'),'check'));
 update();
}
function info(item) {
 const box=node('div','description');
 const head=node('div','description-head');
 head.append(node('strong','',item.name));
 if(item.category) {
  head.append(node('span','category-chip',t(item.category)),
   node('span','pp',item.pp+' PP'+(item.maxPP>item.pp?' · '+t('máx.')+' '+item.maxPP:'')));
  head.style.setProperty('--move-color',types[item.type]||types.Normal);
 }
 box.append(head,node('p','',item.description));
 return box;
}
function teamView(left,right) {
 left.append(title('Equipo','Gen 9 · Equipo de muestra'));
 roster.forEach((pokemon,i)=>{
  const el=button('',()=>{
   if (pokemon){selectSlot(i);go('team');}
   else {selectSlot(i);openPicker('species','team');}
  },'pill roster',i===slot);
  if(pokemon) {
   const portrait=node('span','roster-portrait');
   portrait.append(sprite(pokemon.species,pokemon.shiny,'mini'));
   el.append(portrait,node('strong','',pokemon.nickname||live?.display('species',pokemon.species)||pokemon.species),
    node('small','roster-level',levelText(editorBySlot[i].set.level)));
  } else el.append(glyph('plus'),node('strong','',t('Añadir Pokémon')));
  el.addEventListener('okayu:preview',()=>{
   if(slot===i)return;
   selectSlot(i);
   for(const [index,row] of [...left.querySelectorAll('.roster')].entries())row.setAttribute('aria-pressed',String(index===i));
   right.replaceChildren();
   teamSummary(right);
  });
  left.append(el);
 });
 teamSummary(right);
}
function teamSummary(right) {
 if (!current()) {right.append(node('p','feedback',t('Añade un Pokémon para empezar.')));return;}
 right.append(stage());
 const summary=node('div','identity');
 for(const key of ['ability','item','nature']) {
  const detail=node('div','identity-card');
  const copy=node('div','identity-copy');
  copy.append(node('span','',t(labels[key])),node('strong','',live?.display(key,set[key])||set[key]));
  const sprite=key==='item'&&live?.itemIcon(set[key]);
  const emblem=sprite?node('span','item-sprite'):glyph(key);
  if(sprite)emblem.style.cssText=sprite;
  detail.append(emblem,copy);
  summary.append(detail);
 }
 const actions=node('div','team-actions');
 actions.append(withIcon(button('Editar Pokémon →',()=>go('general'),'pill primary'),'edit'));
 right.append(summary,actions);
}
function applyCandidate() {
 if (!candidate) return;
 if (live) {
  const nextSlot = live.apply(slot,picker,candidate,moveSlot);
  selectSlot(nextSlot);
  go(origin);
  return;
 }
 if(picker==='species'){
  const types=candidate.detail.split(' · ')[0].split(' / ');
  const previous=current();
  roster[slot]={species:candidate.name,nickname:previous?.nickname || '',types,shiny:set.shiny};
 } else if(picker==='move') moves[moveSlot]=candidate;
 else set[picker]=candidate.name;
 go(origin);
}
const normalized = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function pickerView(left,right) {
 left.append(title(labels[picker],'Elige una opción'));
 const currentSelection=node('div','selection');
 left.append(node('span','eyebrow',t('Selección')),currentSelection);
 if(picker==='move') moves.forEach((move,i)=>left.append(moveCard(move,i,()=>{
  moveSlot=selectedMove=i;candidate=moves[i];render();
 })));
 else if(current()) left.append(stage());
 const search=node('input','search');
 search.type='search';search.placeholder=live ? live.searchLabel(t(labels[picker])) : 'Buscar '+labels[picker].toLowerCase()+'…';search.value=query;
 search.setAttribute('aria-label',search.placeholder);
 const filters=node('div','filters');
 const options={ability:['Normal','Oculta'],nature:['Neutra'],tera:['Tipos originales'], species:['Agua','Veneno','Fuego'],item:['Recuperación','Protección','Sin objeto']};
 const results=node('div','results'+(picker==='tera'?' type-grid':''));
 let limit=80;
 const description=node('div','picker-detail');
 function refresh(){
  const match=catalog[picker].filter(item=>{
   const haystack=normalized(item.name+' '+item.detail+' '+(item.id||''));
   if(picker==='move'){
    const category=item.moveClass||({Físico:'Physical',Especial:'Special',Estado:'Status'})[item.detail.split(' · ')[0]];
    return haystack.includes(normalized(query))&&(!moveFilters.type||item.type===moveFilters.type)&&
     (!moveFilters.category||category===moveFilters.category);
   }
   const filtered=filter==='Tipos originales'?current()?.types.includes(item.type):!filter||normalized(haystack+' '+(item.type||'')).includes(normalized(filter));
   return haystack.includes(normalized(query))&&filtered;
  });
  if(picker==='move'){
   const power=item=>item.basePower||Number(item.description.match(/Potencia (\d+)/)?.[1])||0;
   match.sort((a,b)=>{
    if(live&&(a.value===''||b.value===''))return Number(a.value==='')-Number(b.value==='');
    return (moveFilters.order==='power'?power(b)-power(a):0)||a.name.localeCompare(b.name);
   });
   if(!match.includes(candidate))candidate=match[0];
  }
  results.replaceChildren(...match.slice(0,limit).map(item=>{
   const row=button('',()=>{
    candidate=item;refresh();
    results.querySelector('[aria-pressed=true]')?.focus();
   },'pill result',item===candidate);
   if(item.type) row.style.setProperty('--element',types[item.type]);
   row.addEventListener('okayu:preview',()=>{
    if(candidate===item)return;
    candidate=item;
    for(const result of results.querySelectorAll('.result'))result.setAttribute('aria-pressed',String(result===row));
    updateCandidate();
   });
   row.dataset.resultId=item.id||'';
   if(item.type&&['move','tera'].includes(picker)){const icon=typeIcon(item.type);if(icon)row.append(icon);}
   row.append(node('strong','',item.name));
   if(picker!=='tera') row.append(node('small','',item.detail));
   return row;
  }));
  if(match.length>limit) results.append(button('Mostrar más',()=>{
   const previous=limit;
   limit+=80;refresh();
   results.children[previous]?.focus();
  },'pill'));
  if(!match.length) results.append(node('p','empty',t('Sin resultados')));
  updateCandidate();
  filters.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.filter===filter));
 }
 function updateCandidate(){
  currentSelection.textContent=candidate?.name || '—';
  description.replaceChildren();
  if (candidate) description.append(info(candidate),withIcon(button('Confirmar selección',applyCandidate,'pill primary'),'check'));
 }
 if(picker==='move'){
  const dialog=node('dialog','move-filter-dialog');
  dialog.setAttribute('aria-label',t('Filtrar movimientos'));
  const selectFilter=(label,entries,value)=>{
   const control=node('select','field-value');control.setAttribute('aria-label',t(label));
   for(const [key,name] of entries)control.append(new Option(name,key,false,key===value));
   dialog.append(field(label,control));
   return control;
  };
  dialog.append(node('h2','',t('Filtrar movimientos')));
  const type=selectFilter('Tipo',[['',t('Todos')],...Object.keys(elements).map(name=>[name,live?.elementName(name)||name])],moveFilters.type);
  const category=selectFilter('Clase',[['',t('Todas')],['Physical',t('Físico')],['Special',t('Especial')],['Status',t('Estado')]],moveFilters.category);
  const order=selectFilter('Orden',[['name',t('Alfabético')],['power',t('Mayor potencia')]],moveFilters.order);
  const bar=node('footer','footer');
  bar.append(button('Volver',()=>dialog.close(),'back'),button('Aplicar filtros',()=>{
   moveFilters={type:type.value,category:category.value,order:order.value};
   limit=80;refresh();dialog.close();
  },'pill primary'));
  dialog.append(bar);
  const filterButton=withIcon(button('Filtrar',()=>{
   type.value=moveFilters.type;category.value=moveFilters.category;order.value=moveFilters.order;
   dialog.showModal();
  },'pill'),'search');
  filterButton.setAttribute('aria-haspopup','dialog');
  filters.append(filterButton,dialog);
 } else for(const name of ['',...options[picker]]){

  const el=button(name||'Todos',()=>{filter=name;limit=80;refresh();},'pill');
  el.dataset.filter=name;
  filters.append(el);
 }
 search.addEventListener('input',()=>{query=search.value;limit=80;refresh();});
 const searchBox=withIcon(node('label','search-card'),'search');
 searchBox.append(search);
 right.append(searchBox,filters,results,description);
 refresh();
}
function allowTextExit() {
 return !textSession || textSession.value===textSession.saved || confirm(t('¿Descartar los cambios de texto?'));
}
function openText(scope) {
 if(!live)return;
 const value=live.exportText(scope,slot);
 textSession={scope,origin:page,slot,value,saved:value};
 go('text');
}
function textEditor(left,right) {
 const session=textSession;
 const whole=session.scope==='team';
 const manage=(label,icon,action)=>withIcon(button(label,action,'pill text-action'),icon);
 left.append(title(whole?'Editar equipo':'Editor de texto',whole?live.label:(current().nickname||current().species)));
 const name=whole?node('input','text-team-name'):null;
 if(name) {
  name.value=live.teamName();
  name.maxLength=80;
  name.setAttribute('aria-label',t('Renombrar'));
  name.addEventListener('change',()=>{
   const value=name.value.trim();
   if(value)live.rename(value);
   name.value=live.teamName();
   left.querySelector('.heading-copy p').textContent=live.label;
  });
 }
 const field=node('textarea','showdown-text');
 field.value=session.value;
 field.maxLength=65536;
 field.spellcheck=false;
 field.autocapitalize='off';
 field.setAttribute('aria-label',t('Editor de texto'));
 const liveStatus=node('span','text-status');
 liveStatus.setAttribute('role','status');
 const apply=manage('Aplicar cambios','check',()=>{
  if(field.value===session.saved)return;
  const error=live.applyText(session.scope,session.slot,field.value);
  if(error){liveStatus.textContent=t(error);return;}
  if(whole)selectSlot(Math.min(slot,roster.filter(Boolean).length-1));
  else selectSlot(session.slot);
  session.saved=session.value=live.exportText(session.scope,session.slot);
  render();
  root.querySelector('.text-status').textContent=t('Cambios guardados.');
 });
 apply.disabled=session.value===session.saved;
 field.addEventListener('input',()=>{session.value=field.value;apply.disabled=session.value===session.saved;liveStatus.textContent='';});
 function replace(value) {
  field.value=value;
  field.dispatchEvent(new Event('input'));
 }
 const upload=node('input');
 upload.type='file';
 upload.accept='.txt,text/plain';
 upload.hidden=true;
 upload.addEventListener('change',async()=>{
  const file=upload.files[0];
  try {
   if(file) {
    if(file.size>65536)throw Error();
    const value=await file.text();
    if(textSession===session)replace(value);
   }
  } catch {liveStatus.textContent=t('No se pudo leer el archivo.');}
  upload.value='';
 });
 left.append(
  manage('Copiar / mover','copy',()=>{if(allowTextExit())live.copyMove(session.scope,session.slot);}),
  manage('Importar','upload',()=>upload.click()),
  manage('Exportar','download',async()=>{
   try {await live.exportFile(field.value,session.scope,session.slot);}
   catch {liveStatus.textContent=t('No se pudo exportar el texto.');}
  }),
  manage(whole?'Eliminar equipo':'Eliminar','trash',()=>{
   if(!allowTextExit()||!live.remove(session.scope,session.slot))return;
   textSession=null;
   if(!whole){selectSlot(Math.min(slot,Math.max(0,roster.filter(Boolean).length-1)));go('team');}
  }),upload);
 if(whole) {
  left.append(manage('Nuevo equipo','plus',()=>{if(allowTextExit())live.createTeam();}),
   manage('Renombrar','edit',()=>{name.focus();name.select();}));
  const heading=node('nav','text-team-nav');
  const previous=manage('Equipo anterior','back',()=>{if(allowTextExit())live.neighbor(-1);});
  const next=manage('Siguiente equipo','forward',()=>{if(allowTextExit())live.neighbor(1);});
  previous.disabled=!live.hasNeighbor(-1);next.disabled=!live.hasNeighbor(1);
  heading.append(previous,name,next);
  const cards=node('div','text-roster');
  for(const [i,pokemon] of roster.entries()) {
   const card=node('div','text-member');
   if(pokemon) {
    card.append(sprite(pokemon.species,pokemon.shiny,'mini'),
     node('strong','',pokemon.nickname||live.display('species',pokemon.species)),
     node('small','',levelText(editorBySlot[i].set.level)),typeBadge(pokemon.types[0]));
   } else {
    card.append(glyph('team'),node('span','','—'));
   }
   cards.append(card);
  }
  right.append(heading,cards);
 } else right.append(stage());
 const tools=node('div','text-tools');
 tools.append(liveStatus,
  manage('Copiar','copy',async()=>{
   try {await window.okayuBridge.request('clipboard.copy',field.value);liveStatus.textContent=t('Texto copiado.');}
   catch {field.focus();field.select();liveStatus.textContent=t('No se pudo usar el portapapeles.');}
  }),
  manage('Pegar','general',async()=>{
   try {
    const value=await window.okayuBridge.request('clipboard.paste');
    if(textSession!==session)return;
    if(value)replace(value);
    else liveStatus.textContent=t('El portapapeles está vacío.');
   } catch {liveStatus.textContent=t('No se pudo usar el portapapeles.');}
  }));
 const card=node('section','text-card');
 card.append(tools,field,apply);
 right.append(card);
}
function render(){
 const palette=palettes[live?.theme() || theme] || palettes.okayu;
 for(const [role,key] of [['banner','banner'],['paper','paper'],['ink','bg'],['accent','accent']]){
  root.style.setProperty('--okayu-theme-'+role,palette[key]);
 }
 root.style.setProperty('--banner-text',palette.bannerText||'#fff');
 root.toggleAttribute('data-light-banner',!!palette.bannerText);
 root.dataset.page=page;
 root.dataset.picker=page==='picker'?picker:'';
 const frame=node('div','frame');
 const left=node('section','left'),right=node('section','right');
 if(page==='team') teamView(left,right);
 else if(page==='training') trainingView(left,right);
 else if(page==='picker') pickerView(left,right);
 else if(page==='text') textEditor(left,right); else editor(left,right);
 frame.append(left,right);
 const footer=node('footer','footer');
 if(page!=='team'||live) footer.append(withIcon(button('Volver',back,'back'),'back'));
 else footer.append(node('span','','Teambuilder'));
 const chooseTheme=select(theme,Object.keys(palettes),value=>{theme=value;render();});
 chooseTheme.setAttribute('aria-label','Tema');
 for(const opt of chooseTheme.options) opt.textContent=palettes[opt.value].name;
 if (live) {
  const controls=node('div','team-actions');
  if (page==='team') {
   const status=node('span','validation-status');
   status.setAttribute('role','status');
   const validate=withIcon(button('Validar',()=>live.validate(validate,status),'back'),'check');
   validate.dataset.okayuValidate='';
   controls.append(status,validate);
  }
  if(page!=='text') controls.append(withIcon(button('Editor de texto',()=>openText(page==='team'||!current()?'team':'set'),'back'),'general'));
  footer.append(controls);
 } else footer.append(chooseTheme);
 root.replaceChildren(frame,footer);
 const heading=root.querySelector('h1');
 heading.tabIndex=-1;
}
const route=live ? null : params.get('screen');
if(route?.startsWith('picker-')&&catalog[route.slice(7)]) openPicker(route.slice(7));
else {
 if(route==='training') draft=structuredClone(training);
 if(route && Object.hasOwn({...tabs,team:true,training:true},route)) page=route;
 render();
}
root.addEventListener('keydown',event=>{
 if(event.key==='Escape') {event.preventDefault();event.stopPropagation();back();}
});
return {back,openTeamText(){openText('team');}};
};
const demo = document.querySelector('html[data-okayu-preview] #preview');
if (demo) window.mountOkayuTeam(demo);
