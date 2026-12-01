export type SessionType = 'completed' | 'cancelled_deducted' | 'cancelled_free';

export type PaymentMethod = 'card_to_card' | 'pos' | 'cash' | 'other';

export interface PackageTemplate {
  id: string;
  name: string;
  totalSessions: number;
  price: number;
  validityDays?: number;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Trainee {
  id: string;
  fullName: string;
  age?: number;
  birthDateJalali?: string;
  phone: string;
  initialWeightKg?: number;
  heightCm?: number;
  medicalHistory?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TraineePackage {
  id: string;
  traineeId: string;
  templateId?: string;
  packageName: string;
  totalSessions: number;
  price: number;
  startDate: string; // ISO YYYY-MM-DD
  notes?: string;
  status: 'active' | 'completed' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface SessionRecord {
  id: string;
  traineeId: string;
  traineePackageId?: string;
  type: SessionType;
  date: string; // ISO YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  traineeId: string;
  traineePackageId?: string;
  amount: number;
  date: string; // ISO YYYY-MM-DD
  method: PaymentMethod;
  notes?: string;
  createdAt: string;
}

export interface WeightRecord {
  id: string;
  traineeId: string;
  weightKg: number;
  date: string; // ISO YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface ConsentFormFile {
  id: string;
  traineeId: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  packageTemplates: PackageTemplate[];
  trainees: Trainee[];
  traineePackages: TraineePackage[];
  sessions: SessionRecord[];
  payments: PaymentRecord[];
  weights: WeightRecord[];
  consentForms: ConsentFormFile[];
}
