/* Original color palettes inspired by the requested characters; no third-party artwork. */
(()=>{
 const palettes={
  okayu:{name:'Okayu',bg:'#23142d',panel:'#382048',raised:'#4f2b62',border:'#b454cc',accent:'#dc74f4',text:'#fff3ff',muted:'#e7c9f2',banner:'#ac4cc4',paper:'#f7eaff'},
  gura:{name:'Gura',bg:'#111d34',panel:'#1a2d4d',raised:'#233c64',border:'#5d81c7',accent:'#86a9f0',text:'#f2f7ff',muted:'#c7d9f1',banner:'#3a69b2',paper:'#edf4ff'},
  raora:{name:'Raora',bg:'#351323',panel:'#4d1c34',raised:'#652745',border:'#e75786',accent:'#f087a9',text:'#fff3f7',muted:'#f8c9da',banner:'#e75786',paper:'#fff0f5',bannerText:'#351323'},
  cecilia:{name:'Ceci',bg:'#0b2418',panel:'#153828',raised:'#1c4932',border:'#119a5c',accent:'#119a5c',text:'#effbf3',muted:'#c3e6d0',banner:'#137a42',paper:'#edf9f0'},
  baelz:{name:'Bae',bg:'#2d1110',panel:'#471816',raised:'#60221c',border:'#ec2414',accent:'#ff5d4b',text:'#fff4ef',muted:'#f5c8bf',banner:'#bc2414',paper:'#fff0eb'},
  amelia:{name:'Ame',bg:'#2a2014',panel:'#3c2d1b',raised:'#533e25',border:'#c59b54',accent:'#f8db92',text:'#fff8e6',muted:'#ead4a9',banner:'#f2bd36',paper:'#fff4d7',bannerText:'#2a2014'},
 };
 const elemental = {
 Veneno:'#8542aa', Agua:'#1877ae', Fuego:'#b43e24', Normal:'#676778', Planta:'#367a35',
 Hielo:'#28798d', Eléctrico:'#8b6505', Psíquico:'#a72964', Lucha:'#982f42',
 Tierra:'#896336', Volador:'#555d98', Bicho:'#607323', Roca:'#796834',
 Fantasma:'#654687', Dragón:'#5637ab', Siniestro:'#564853', Acero:'#42656e', Hada:'#a93478',
};
 function applyElemental(element, primary, secondary, dark) {
  element.style.setProperty('--summary-accent',elemental[primary]||elemental.Normal);
  element.style.setProperty('--summary-secondary',elemental[secondary]||elemental[primary]||elemental.Normal);
  element.toggleAttribute('data-summary-dark',dark);
 }
 const entries=Object.entries(palettes).map(([key,p])=>[key,p.name]);
 function sync(){const key=PS.prefs.theme,p=palettes[key]||palettes.gura,root=document.documentElement;root.dataset.okayuTheme=palettes[key]?key:key==='pro'?'gura':key;root.toggleAttribute('data-okayu-light-banner',!!p.bannerText);
  for(const role of ['bg','panel','raised','border','accent','text','muted']){root.style.setProperty('--pro-color-'+role,p[role]);const h=p[role];root.style.setProperty('--pro-color-'+role+'-rgb',[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(','));}
  root.style.setProperty('--pro-color-ink',p.bg);root.style.setProperty('--pro-color-shadow',p.bg);for(const role of ['ink','shadow'])root.style.setProperty('--pro-color-'+role+'-rgb',[1,3,5].map(i=>parseInt(p.bg.slice(i,i+2),16)).join(','));
  root.style.setProperty('--okayu-theme-accent',p.accent);root.style.setProperty('--okayu-theme-banner',p.banner);root.style.setProperty('--okayu-theme-banner-text',p.bannerText||'#fff');root.style.setProperty('--okayu-theme-paper',p.paper);root.style.setProperty('--okayu-theme-ink',p.bg);for(const [role,hex] of [['paper',p.paper],['banner',p.banner],['ink',p.bg]])root.style.setProperty('--okayu-theme-'+role+'-rgb',[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(','));
 }
 window.okayuThemes={entries,palettes,elemental,applyElemental,sync};
 function start(){if(!window.PS?.prefs){setTimeout(start,50);return;}if(!Object.hasOwn(palettes,PS.prefs.theme))PS.prefs.set('theme',PS.prefs.theme==='pro'?'gura':'okayu');PS.prefs.subscribe(key=>{if(!key||key==='theme')sync();});sync();}if(!document.documentElement.hasAttribute("data-okayu-preview"))start();
})();
