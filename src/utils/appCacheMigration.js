/**
 * Güvenli uygulama önbellek geçişi.
 *
 * Eski sürümlerde sürüm etiketi değiştiğinde öğrencinin kitap, ödev ve sonuç
 * verileri localStorage'dan siliniyordu. Bu modül veriyi asla silmez; yalnızca
 * sürüm değişiminde tek seferlik IndexedDB yedeği alır ve gerekirse eski
 * anahtarlardaki kayıtları kayıpsız biçimde birleştirir.
 */

export const APP_CACHE_VERSION = 'v2026_12_24_safe_migration_v1';

const VERSION_KEY = 'eTestAppCacheVersion';
const BACKUP_DB = 'eTestStudentDataBackups';
const BACKUP_STORE = 'snapshots';

const STUDENT_DATA_KEYS = [
  'eTestTrackedBooks',
  'eTestTrackedBookTests',
  'eTestHomeworks',
  'eTestDeletedHomeworks',
  'eTestSubmissions',
  'eTestDeletedSubmissions',
];

function saveSnapshotToIndexedDb(version, snapshot) {
  if (typeof indexedDB === 'undefined') return;
  try {
    const request = indexedDB.open(BACKUP_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(BACKUP_STORE)) {
        db.createObjectStore(BACKUP_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      try {
        const db = request.result;
        const tx = db.transaction(BACKUP_STORE, 'readwrite');
        tx.objectStore(BACKUP_STORE).put({
          id: `before_${version}`,
          previousVersion: version,
          createdAt: new Date().toISOString(),
          data: snapshot,
        });
      } catch {}
    };
  } catch {}
}

function mergeLegacySubmissionKey() {
  // Eski istemciler bazı sonuçları küçük harfli anahtarda tutuyordu.
  // Kayıtları kaybetmeden birleştir, eski anahtarı silme.
  try {
    const legacyRaw = localStorage.getItem('etest_submissions');
    if (!legacyRaw) return;
    const legacy = JSON.parse(legacyRaw);
    if (!Array.isArray(legacy) || legacy.length === 0) return;
    const currentRaw = localStorage.getItem('eTestSubmissions');
    const current = currentRaw ? JSON.parse(currentRaw) : [];
    if (!Array.isArray(current)) return;
    const byId = new Map();
    [...legacy, ...current].forEach((item) => {
      if (item && item.id) byId.set(String(item.id), item);
    });
    localStorage.setItem('eTestSubmissions', JSON.stringify(Array.from(byId.values())));
  } catch {}
}

/**
 * Uygulama açılışında çağrılır. Öğrenci verisini silmez, yalnızca güvenli geçiş yapar.
 */
export function runSafeAppCacheMigration() {
  try {
    const previousVersion = localStorage.getItem(VERSION_KEY);
    if (previousVersion === APP_CACHE_VERSION) return;

    const snapshot = {};
    STUDENT_DATA_KEYS.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value !== null) snapshot[key] = value;
    });

    if (Object.keys(snapshot).length > 0) {
      saveSnapshotToIndexedDb(previousVersion || 'initial', snapshot);
    }

    mergeLegacySubmissionKey();
    localStorage.setItem(VERSION_KEY, APP_CACHE_VERSION);
  } catch {}
}
