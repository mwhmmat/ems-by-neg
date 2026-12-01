import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AppBackupPayload,
  ConsentFormFile,
  PackageTemplate,
  PaymentRecord,
  SessionRecord,
  Trainee,
  TraineePackage,
  WeightRecord,
} from '../types/models';
import { DEFAULT_PACKAGE_TEMPLATES } from '../utils/domain';
import { generateId } from '../utils/format';
import type { CoachDataRepository, FullAppState } from './repository';

const DB_NAME = 'ems_coach_db';
const DB_VERSION = 1;

interface EmsCoachDbSchema extends DBSchema {
  packageTemplates: { key: string; value: PackageTemplate };
  trainees: { key: string; value: Trainee };
  traineePackages: { key: string; value: TraineePackage; indexes: { 'by-trainee': string } };
  sessions: { key: string; value: SessionRecord; indexes: { 'by-trainee': string } };
  payments: { key: string; value: PaymentRecord; indexes: { 'by-trainee': string } };
  weights: { key: string; value: WeightRecord; indexes: { 'by-trainee': string } };
  consentForms: { key: string; value: ConsentFormFile; indexes: { 'by-trainee': string } };
  meta: { key: string; value: { key: string; value: string } };
}

let dbPromise: Promise<IDBPDatabase<EmsCoachDbSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<EmsCoachDbSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<EmsCoachDbSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('packageTemplates')) {
          db.createObjectStore('packageTemplates', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('trainees')) {
          db.createObjectStore('trainees', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('traineePackages')) {
          const store = db.createObjectStore('traineePackages', { keyPath: 'id' });
          store.createIndex('by-trainee', 'traineeId');
        }
        if (!db.objectStoreNames.contains('sessions')) {
          const store = db.createObjectStore('sessions', { keyPath: 'id' });
          store.createIndex('by-trainee', 'traineeId');
        }
        if (!db.objectStoreNames.contains('payments')) {
          const store = db.createObjectStore('payments', { keyPath: 'id' });
          store.createIndex('by-trainee', 'traineeId');
        }
        if (!db.objectStoreNames.contains('weights')) {
          const store = db.createObjectStore('weights', { keyPath: 'id' });
          store.createIndex('by-trainee', 'traineeId');
        }
        if (!db.objectStoreNames.contains('consentForms')) {
          const store = db.createObjectStore('consentForms', { keyPath: 'id' });
          store.createIndex('by-trainee', 'traineeId');
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export class IndexedDbRepository implements CoachDataRepository {
  async init(): Promise<void> {
    const db = await getDb();
    const seeded = await db.get('meta', 'seeded_v1');
    if (!seeded) {
      const existingTemplates = await db.getAll('packageTemplates');
      if (existingTemplates.length === 0) {
        const now = new Date().toISOString();
        const tx = db.transaction(['packageTemplates', 'meta'], 'readwrite');
        for (const tpl of DEFAULT_PACKAGE_TEMPLATES) {
          await tx.objectStore('packageTemplates').put({
            ...tpl,
            id: generateId('tpl'),
            createdAt: now,
            updatedAt: now,
          });
        }
        await tx.objectStore('meta').put({ key: 'seeded_v1', value: 'true' });
        await tx.done;
      } else {
        await db.put('meta', { key: 'seeded_v1', value: 'true' });
      }
    }
  }

  async loadAll(): Promise<FullAppState> {
    const db = await getDb();
    const [
      packageTemplates,
      trainees,
      traineePackages,
      sessions,
      payments,
      weights,
      consentForms,
    ] = await Promise.all([
      db.getAll('packageTemplates'),
      db.getAll('trainees'),
      db.getAll('traineePackages'),
      db.getAll('sessions'),
      db.getAll('payments'),
      db.getAll('weights'),
      db.getAll('consentForms'),
    ]);

    return {
      packageTemplates,
      trainees,
      traineePackages,
      sessions,
      payments,
      weights,
      consentForms,
    };
  }

  async savePackageTemplate(template: PackageTemplate): Promise<void> {
    const db = await getDb();
    await db.put('packageTemplates', template);
  }

  async deletePackageTemplate(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('packageTemplates', id);
  }

  async saveTrainee(trainee: Trainee): Promise<void> {
    const db = await getDb();
    await db.put('trainees', trainee);
  }

  async deleteTraineeCascade(traineeId: string): Promise<void> {
    const db = await getDb();
    const tx = db.transaction(
      ['trainees', 'traineePackages', 'sessions', 'payments', 'weights', 'consentForms'],
      'readwrite'
    );

    await tx.objectStore('trainees').delete(traineeId);

    const indexedStores = [
      'traineePackages',
      'sessions',
      'payments',
      'weights',
      'consentForms',
    ] as const;

    for (const storeName of indexedStores) {
      const store = tx.objectStore(storeName);
      const keys = await store.index('by-trainee').getAllKeys(traineeId);
      for (const k of keys) {
        await store.delete(k);
      }
    }

    await tx.done;
  }

  async saveTraineePackage(pkg: TraineePackage): Promise<void> {
    const db = await getDb();
    await db.put('traineePackages', pkg);
  }

  async deleteTraineePackage(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('traineePackages', id);
  }

  async saveSession(session: SessionRecord): Promise<void> {
    const db = await getDb();
    await db.put('sessions', session);
  }

  async deleteSession(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('sessions', id);
  }

  async savePayment(payment: PaymentRecord): Promise<void> {
    const db = await getDb();
    await db.put('payments', payment);
  }

  async deletePayment(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('payments', id);
  }

  async saveWeight(weight: WeightRecord): Promise<void> {
    const db = await getDb();
    await db.put('weights', weight);
  }

  async deleteWeight(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('weights', id);
  }

  async saveConsentForm(form: ConsentFormFile): Promise<void> {
    const db = await getDb();
    await db.put('consentForms', form);
  }

  async deleteConsentForm(id: string): Promise<void> {
    const db = await getDb();
    await db.delete('consentForms', id);
  }

  async exportBackup(): Promise<AppBackupPayload> {
    const all = await this.loadAll();
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      ...all,
    };
  }

  async importBackup(payload: AppBackupPayload): Promise<void> {
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.trainees)) {
      throw new Error('فایل پشتیبان معتبر نیست.');
    }

    const db = await getDb();
    const tx = db.transaction(
      [
        'packageTemplates',
        'trainees',
        'traineePackages',
        'sessions',
        'payments',
        'weights',
        'consentForms',
        'meta',
      ],
      'readwrite'
    );

    await Promise.all([
      tx.objectStore('packageTemplates').clear(),
      tx.objectStore('trainees').clear(),
      tx.objectStore('traineePackages').clear(),
      tx.objectStore('sessions').clear(),
      tx.objectStore('payments').clear(),
      tx.objectStore('weights').clear(),
      tx.objectStore('consentForms').clear(),
    ]);

    for (const item of payload.packageTemplates ?? []) {
      await tx.objectStore('packageTemplates').put(item);
    }
    for (const item of payload.trainees ?? []) {
      await tx.objectStore('trainees').put(item);
    }
    for (const item of payload.traineePackages ?? []) {
      await tx.objectStore('traineePackages').put(item);
    }
    for (const item of payload.sessions ?? []) {
      await tx.objectStore('sessions').put(item);
    }
    for (const item of payload.payments ?? []) {
      await tx.objectStore('payments').put(item);
    }
    for (const item of payload.weights ?? []) {
      await tx.objectStore('weights').put(item);
    }
    for (const item of payload.consentForms ?? []) {
      await tx.objectStore('consentForms').put(item);
    }

    await tx.objectStore('meta').put({ key: 'seeded_v1', value: 'true' });
    await tx.done;
  }
}

export const coachRepository: CoachDataRepository = new IndexedDbRepository();
