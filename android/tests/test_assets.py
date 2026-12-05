import base64,hashlib,json,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'app/src/main/assets/client'
class PackagedClient(unittest.TestCase):
 def test_all_packaged_hashes(self):
  manifest=json.loads((ASSETS/'provenance.json').read_text())
  for name,expected in manifest['files'].items():
   with self.subTest(name=name):self.assertEqual(hashlib.sha256((ASSETS/name).read_bytes()).hexdigest(),expected)
 def test_no_desktop_runtime_or_glass(self):
  html=(ASSETS/'index.html').read_text()
  for forbidden in ['electron','streamer-mode','okayu-glass','file://','chrome-extension://']:self.assertNotIn(forbidden,html)
  self.assertIn('/showdex/main.js',html);self.assertIn('/okayu/plus-loader.js',html)
 def test_local_data_matches_lock(self):
  for name,expected in json.loads((ROOT/'client-data.lock.json').read_text()).items():
   with self.subTest(name=name):
    # Packaging verifies the upstream graphics archive before applying Android adapters.
    base=ROOT/'build/data-cache' if name=='/data/graphics.js' else ASSETS
    self.assertEqual(hashlib.sha256((base/name.lstrip('/')).read_bytes()).hexdigest(),expected)
 def test_offline_entry_and_worker_are_packaged(self):
  html=(ASSETS/'index.html').read_text()
  self.assertIn('/okayu/offline/client.js',html)
  offline=ASSETS/'okayu/offline'
  for name in ['client.js','worker.js','screen.css','trainers.json','formats.json']:self.assertTrue((offline/name).is_file(),name)
  self.assertGreater(len(json.loads((offline/'trainers.json').read_text())),0)
  catalog=json.loads((offline/'formats.json').read_text())
  self.assertTrue({'gen3ou','gen9ou','gen9doublesou','gen9nationaldex','gen9vgc2025regi','gen9randombattle'}<={entry['id'] for entry in catalog})
 def test_inventory_and_pokemon_icons_are_available_offline(self):
  for name in ['itemicons-sheet.png','pokemonicons-sheet.png']:
   self.assertTrue((ASSETS/'sprites'/name).read_bytes().startswith(b'\x89PNG'))
 def test_mechanic_icons_are_available_offline(self):
  icons=ASSETS/'okayu/mechanic-icons'
  for name in ['max.png','mega.png','terastal.png','zmove.png']:
   self.assertTrue((icons/name).read_bytes().startswith(b'\x89PNG'))
  self.assertTrue((icons/'LICENSE-MPL-2.0.txt').is_file())
 def test_moemon_adapter_is_packaged(self):
  html=(ASSETS/'index.html').read_text()
  for name in ['moemon.js','moemon.css']:
   self.assertIn('/okayu/'+name,html)
   self.assertTrue((ASSETS/'okayu'/name).is_file())
  pack=json.loads((ASSETS/'okayu/moemon-pack.json').read_text())
  self.assertEqual(pack['schema'],'okayu-moemon-1')
  self.assertTrue({'manaphy','alomomola','empoleon','toxapex','samurotthisui','gastrodoneast','unowng'}<=set(pack['species']))
  self.assertGreater(len(pack['species']['charizard']),6)
  self.assertTrue(any(int.from_bytes(base64.b64decode(v['frames'][2])[16:20],'big')>64
                      for v in pack['species']['porygonz']))
  for variants in pack['species'].values():
   for variant in variants:
    frames=[base64.b64decode(frame,validate=True) for frame in variant['frames']]
    self.assertEqual(len(frames),4)
    self.assertEqual(hashlib.sha256(b''.join(frames)).hexdigest(),variant['sha256'])
 def test_unleashed_catalog_and_frames(self):
  bundle=(ASSETS/'okayu/moemon-unleashed.json').read_bytes()
  self.assertEqual(bundle,(ROOT/'moemon/Moemon-Unleashed.json').read_bytes())
  pack=json.loads(bundle)
  expected_counts={
   'orbeetle':1,'orbeetlegmax':1,'indeedee':2,'indeedeef':2,
   'zarude':1,'zarudedada':1,'glastrier':2,'calyrexice':2,'enamorus':2,'enamorustherian':1,
   'squawkabilly':1,'squawkabillyblue':1,'squawkabillyyellow':1,'squawkabillywhite':1,
   'bramblin':2,'brambleghast':2,'wiglett':1,'wugtrio':1,
   'terapagos':2,'terapagosterastal':2,'terapagosstellar':3,
   'ironleaves':2,'ironboulder':2,'ironcrown':2,
   'pikachualola':1,'pikachucosplay':1,'pikachugmax':1,'garchompmegaz':1,'zaciancrowned':1,
   'tatsugiridroopy':1,'tatsugiristretchy':1,'tatsugiricurlymega':1,'tatsugiridroopymega':1,
   'tatsugiristretchymega':1,'gimmighoulroaming':1,'urshifugmax':1,'urshifurapidstrikegmax':1,
  }
  self.assertEqual(pack['schema'],'okayu-moemon-1')
  self.assertEqual({key:len(variants) for key,variants in pack['species'].items()},expected_counts)
  original=json.loads((ASSETS/'okayu/moemon-pack.json').read_text())['species']
  self.assertTrue({'urshifu','urshifurapidstrike'}<=original.keys())
  self.assertFalse(original.keys() & pack['species'].keys())
  ids=set()
  for key,variants in pack['species'].items():
   with self.subTest(key=key):
    self.assertEqual([variant['number'] for variant in variants],list(range(1,expected_counts[key]+1)))
    for variant in variants:
     self.assertNotIn(variant['id'],ids)
     ids.add(variant['id'])
     frames=[base64.b64decode(frame,validate=True) for frame in variant['frames']]
     self.assertEqual(len(frames),4)
     self.assertTrue(all(frame.startswith(b'\x89PNG\r\n\x1a\n') for frame in frames))
     self.assertEqual(hashlib.sha256(b''.join(frames)).hexdigest(),variant['sha256'])
 def test_mechanic_activations_are_packaged(self):
  html=(ASSETS/'index.html').read_text()
  for name in ['activation-effects.js','activation-effects.css']:
   self.assertIn('/okayu/'+name,html)
   self.assertTrue((ASSETS/'okayu'/name).is_file(),name)
  for mechanic in ['mega','dynamax','tera','z']:
   data=(ASSETS/'okayu'/f'activation-{mechanic}.wav').read_bytes()
   self.assertEqual((data[:4],data[8:12]),(b'RIFF',b'WAVE'))
 def test_battle_audio_fallback_is_packaged(self):
  self.assertTrue((ASSETS/'audio/okayu-arena.ogg').read_bytes().startswith(b'OggS'))
  for name in ['battle-extras.js','battle-extras.css']:
   self.assertTrue((ASSETS/'okayu'/name).is_file(),name)
