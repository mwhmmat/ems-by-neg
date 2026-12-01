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

export interface FullAppState {
  packageTemplates: PackageTemplate[];
  trainees: Trainee[];
  traineePackages: TraineePackage[];
  sessions: SessionRecord[];
  payments: PaymentRecord[];
  weights: WeightRecord[];
  consentForms: ConsentFormFile[];
}

export interface CoachDataRepository {
  init(): Promise<void>;
  loadAll(): Promise<FullAppState>;

  // Package templates
  savePackageTemplate(template: PackageTemplate): Promise<void>;
  deletePackageTemplate(id: string): Promise<void>;

  // Trainees
  saveTrainee(trainee: Trainee): Promise<void>;
  deleteTraineeCascade(traineeId: string): Promise<void>;

  // Trainee packages
  saveTraineePackage(pkg: TraineePackage): Promise<void>;
  deleteTraineePackage(id: string): Promise<void>;

  // Sessions & cancellations
  saveSession(session: SessionRecord): Promise<void>;
  deleteSession(id: string): Promise<void>;

  // Payments
  savePayment(payment: PaymentRecord): Promise<void>;
  deletePayment(id: string): Promise<void>;

  // Weights
  saveWeight(weight: WeightRecord): Promise<void>;
  deleteWeight(id: string): Promise<void>;

  // Consent & health forms
  saveConsentForm(form: ConsentFormFile): Promise<void>;
  deleteConsentForm(id: string): Promise<void>;

  // Backup / Restore (and future Cloud migration)
  exportBackup(): Promise<AppBackupPayload>;
  importBackup(payload: AppBackupPayload): Promise<void>;
}
