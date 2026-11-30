// Public stage given names and mononyms. See THIRD_PARTY_NOTICES.md for the roster sources.
const hololiveNames = [
  // Japan, including former members.
  'Sora', 'Robocosan', 'AZKi', 'Miko', 'Suisei',
  'Aki', 'Haato', 'Fubuki', 'Matsuri', 'Mel', 'Chris',
  'Ayame', 'Choco', 'Subaru', 'Aqua', 'Shion', 'Mio', 'Okayu', 'Korone',
  'Pekora', 'Flare', 'Noel', 'Marine', 'Rushia',
  'Watame', 'Towa', 'Luna', 'Kanata', 'Coco',
  'Lamy', 'Nene', 'Botan', 'Polka', 'Aloe', 'La+', 'Lui', 'Koyori', 'Iroha', 'Chloe',
  // Indonesia, English and China.
  'Risu', 'Moona', 'Airani', 'Ollie', 'Anya', 'Reine', 'Zeta', 'Kaela', 'Kobo',
  'Calliope', 'Kiara', 'Ina’nis', 'Gura', 'Amelia', 'IRyS', 'Sana', 'Fauna', 'Kronii', 'Mumei', 'Baelz',
  'Shiori', 'Bijou', 'Nerissa', 'Fuwawa', 'Mococo', 'Elizabeth', 'Gigi', 'Cecilia', 'Raora',
  'Yogiri', 'Civia', 'Echo', 'Doris', 'Artia', 'Rosalyn',
  // DEV_IS, ASOBI★MAWARI-TAI! and holoAN.
  'Kanade', 'Ririka', 'Raden', 'Hajime', 'Ao', 'Riona', 'Niko', 'Su', 'Chihaya', 'Vivi',
  'Mela', 'Sopia', 'Tsuzuri', 'Kyoko', 'Michiru', 'Sayaka', 'Yuki',
];

const showdownId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

export function randomOpponentName(player: string, lastOpponent = '') {
  const excluded = new Set([showdownId(player), showdownId(lastOpponent)]);
  const candidates = hololiveNames.filter(name => !excluded.has(showdownId(name)));
  return candidates[Math.floor(Math.random() * candidates.length)];
}
