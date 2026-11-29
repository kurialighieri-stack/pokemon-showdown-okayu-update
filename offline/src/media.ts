interface PackFile {path: string; mime: string; data: string; sha256: string}
interface InstalledPack {version: string; title: string; assets: Record<string, Blob>}
const maximumPack = 40 * 1024 * 1024;
const keys = /^(?:(?:front|back)(?:-shiny)?\/[a-z0-9-]+|audio\/cries\/[a-z0-9-]+\.mp3)$/;

function connect() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('okayu.offline.media', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('packs');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

async function transaction<T>(mode: IDBTransactionMode, execute: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await connect();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('packs', mode);
      const request = execute(tx.objectStore('packs'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export function readPack() {
  return transaction<InstalledPack | undefined>('readonly', store => store.get('active'));
}

export function removePack() { return transaction('readwrite', store => store.delete('active')); }

function validHeader(bytes: Uint8Array, mime: string) {
  const text = (start: number, length: number) => String.fromCharCode(...bytes.slice(start, start + length));
  if (mime === 'image/png') return bytes[0] === 0x89 && text(1, 3) === 'PNG';
  if (mime === 'image/gif') return text(0, 6) === 'GIF87a' || text(0, 6) === 'GIF89a';
  if (mime === 'image/webp') return text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP';
  return text(0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
}

export async function installPack(file: File) {
  if (file.size > maximumPack) throw new Error('Package exceeds 40 MiB.');
  const manifest = JSON.parse(await file.text());
  if (manifest.schema !== 1 || typeof manifest.title !== 'string' || typeof manifest.version !== 'string' ||
      !Array.isArray(manifest.files) || !manifest.files.length || manifest.files.length > 1500) {
    throw new Error('Invalid media package.');
  }
  const assets: Record<string, Blob> = Object.create(null);
  for (const {path, mime, data, sha256} of manifest.files as PackFile[]) {
    const audio = typeof path === 'string' && path.startsWith('audio/');
    const types = audio ? ['audio/mpeg'] : ['image/png', 'image/gif', 'image/webp'];
    if (typeof path !== 'string' || !keys.test(path) || assets[path] || !types.includes(mime) ||
        typeof data !== 'string' || data.length > 3 * 1024 * 1024 || !/^[a-f0-9]{64}$/.test(sha256)) {
      throw new Error('Invalid media asset.');
    }
    const bytes = Uint8Array.from(atob(data), char => char.charCodeAt(0));
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    if (digest !== sha256 || !validHeader(bytes, mime)) throw new Error('Media integrity check failed.');
    assets[path] = new Blob([bytes], {type: mime});
  }
  const pack = {version: manifest.version.slice(0, 64), title: manifest.title.slice(0, 96), assets};
  await transaction('readwrite', store => store.put(pack, 'active'));
  return pack;
}
