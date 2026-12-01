import { useCallback, useEffect, useState } from 'react';
import {
  Database,
  LayoutDashboard,
  Package,
  Users,
  Wallet,
} from 'lucide-react';
import { BackupSettingsView } from './components/BackupSettingsView';
import { DashboardView } from './components/DashboardView';
import { PackagesView } from './components/PackagesView';
import { PaymentsOverviewView } from './components/PaymentsOverviewView';
import { TraineeDetailView } from './components/TraineeDetailView';
import { TraineeFormModal, type TraineeFormSubmitData } from './components/TraineeFormModal';
import { TraineesListView } from './components/TraineesListView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { coachRepository } from './storage/indexedDbRepository';
import type { FullAppState } from './storage/repository';
import type {
  AppBackupPayload,
  ConsentFormFile,
  PackageTemplate,
  PaymentRecord,
  SessionRecord,
  Trainee,
  TraineePackage,
  WeightRecord,
} from './types/models';
import { generateId } from './utils/format';
import { formatIsoToJalali, todayIsoDate } from './utils/jalali';

type MainTab = 'dashboard' | 'trainees' | 'packages' | 'payments' | 'backup';

const EMPTY_STATE: FullAppState = {
  packageTemplates: [],
  trainees: [],
  traineePackages: [],
  sessions: [],
  payments: [],
  weights: [],
  consentForms: [],
};

export function App() {
  const [state, setState] = useState<FullAppState>(EMPTY_STATE);
  const [loading, setLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string | null>(null);
  const [traineeModalOpen, setTraineeModalOpen] = useState(false);
  const [editingTrainee, setEditingTrainee] = useState<Trainee | null>(null);

  const reload = useCallback(async () => {
    const next = await coachRepository.loadAll();
    setState(next);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await coachRepository.init();
      const loaded = await coachRepository.loadAll();
      if (mounted) {
        setState(loaded);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleOpenNewTrainee = () => {
    setEditingTrainee(null);
    setTraineeModalOpen(true);
  };

  const handleSaveTraineeForm = async (data: TraineeFormSubmitData) => {
    const isNew = !editingTrainee;
    await coachRepository.saveTrainee(data.trainee);

    if (isNew) {
      const today = todayIsoDate();
      const now = new Date().toISOString();

      if (data.trainee.initialWeightKg != null) {
        await coachRepository.saveWeight({
          id: generateId('wgt'),
          traineeId: data.trainee.id,
          weightKg: data.trainee.initialWeightKg,
          date: today,
          notes: 'وزن زمان ثبت‌نام',
          createdAt: now,
        });
      }

      if (data.initialPackageTemplateId) {
        const tpl = state.packageTemplates.find((t) => t.id === data.initialPackageTemplateId);
        if (tpl) {
          await coachRepository.saveTraineePackage({
            id: generateId('tpkg'),
            traineeId: data.trainee.id,
            templateId: tpl.id,
            packageName: tpl.name,
            totalSessions: tpl.totalSessions,
            price: data.initialPackagePrice ?? tpl.price,
            startDate: today,
            status: 'active',
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      if (data.initialFormFile) {
        await coachRepository.saveConsentForm({
          id: generateId('frm'),
          traineeId: data.trainee.id,
          title: data.initialFormFile.title,
          fileName: data.initialFormFile.fileName,
          mimeType: data.initialFormFile.mimeType,
          sizeBytes: data.initialFormFile.sizeBytes,
          dataUrl: data.initialFormFile.dataUrl,
          uploadedAt: now,
        });
      }
    }

    await reload();
    if (isNew) {
      setSelectedTraineeId(data.trainee.id);
    }
  };

  const handleDeleteTrainee = async (traineeId: string) => {
    await coachRepository.deleteTraineeCascade(traineeId);
    setSelectedTraineeId(null);
    await reload();
  };

  const handleSaveTemplate = async (tpl: PackageTemplate) => {
    await coachRepository.savePackageTemplate(tpl);
    await reload();
  };

  const handleDeleteTemplate = async (id: string) => {
    await coachRepository.deletePackageTemplate(id);
    await reload();
  };

  const handleAssignPackage = async (pkg: TraineePackage) => {
    await coachRepository.saveTraineePackage(pkg);
    await reload();
  };

  const handleDeletePackage = async (id: string) => {
    await coachRepository.deleteTraineePackage(id);
    await reload();
  };

  const handleAddSession = async (session: SessionRecord) => {
    await coachRepository.saveSession(session);
    await reload();
  };

  const handleDeleteSession = async (id: string) => {
    await coachRepository.deleteSession(id);
    await reload();
  };

  const handleAddPayment = async (payment: PaymentRecord) => {
    await coachRepository.savePayment(payment);
    await reload();
  };

  const handleDeletePayment = async (id: string) => {
    await coachRepository.deletePayment(id);
    await reload();
  };

  const handleAddWeight = async (weight: WeightRecord) => {
    await coachRepository.saveWeight(weight);
    await reload();
  };

  const handleDeleteWeight = async (id: string) => {
    await coachRepository.deleteWeight(id);
    await reload();
  };

  const handleAddForm = async (form: ConsentFormFile) => {
    await coachRepository.saveConsentForm(form);
    await reload();
  };

  const handleDeleteForm = async (id: string) => {
    await coachRepository.deleteConsentForm(id);
    await reload();
  };

  const handleImportBackup = async (payload: AppBackupPayload) => {
    await coachRepository.importBackup(payload);
    setSelectedTraineeId(null);
    await reload();
  };

  const selectedTrainee = selectedTraineeId
    ? state.trainees.find((t) => t.id === selectedTraineeId) ?? null
    : null;

  const navItems: { id: MainTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'داشبورد', icon: LayoutDashboard },
    { id: 'trainees', label: 'شاگردان', icon: Users },
    { id: 'packages', label: 'پکیج‌ها', icon: Package },
    { id: 'payments', label: 'مالی', icon: Wallet },
    { id: 'backup', label: 'پشتیبان', icon: Database },
  ];

  const handleNavClick = (tabId: MainTab) => {
    setSelectedTraineeId(null);
    setActiveTab(tabId);
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--gray-100)',
          color: 'var(--royal-800)',
          fontWeight: 700,
        }}
      >
        در حال بارگذاری اطلاعات...
      </div>
    );
  }

  return (
    <div className="app-shell">
      {showSplash && <WelcomeScreen onComplete={() => setShowSplash(false)} />}

      {/* Top Bar for Mobile & Portrait Tablet */}
      <header className="topbar">
        <div className="topbar-brand">
          <span className="brand-badge">
            <img src="./logo.png" alt="EMS by NEG" className="brand-logo-img" />
          </span>
          <span dir="ltr">EMS by NEG</span>
        </div>
        <div className="topbar-date">{formatIsoToJalali(todayIsoDate(), true)}</div>
      </header>

      <div className="app-body">
        {/* Side Rail for Landscape Tablet & Laptop */}
        <aside className="sidebar">
          <div className="sidebar-header">
            <div className="sidebar-title">
              <span className="brand-badge">
                <img src="./logo.png" alt="EMS by NEG" className="brand-logo-img" />
              </span>
              <span dir="ltr">EMS by NEG</span>
            </div>
            <div className="sidebar-sub">{formatIsoToJalali(todayIsoDate(), true)}</div>
          </div>

          <nav className="sidebar-nav">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = !selectedTrainee && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main View */}
        <main className="main-content">
          {selectedTrainee ? (
            <TraineeDetailView
              trainee={selectedTrainee}
              packageTemplates={state.packageTemplates}
              packages={state.traineePackages.filter((p) => p.traineeId === selectedTrainee.id)}
              sessions={state.sessions.filter((s) => s.traineeId === selectedTrainee.id)}
              payments={state.payments.filter((p) => p.traineeId === selectedTrainee.id)}
              weights={state.weights.filter((w) => w.traineeId === selectedTrainee.id)}
              forms={state.consentForms.filter((f) => f.traineeId === selectedTrainee.id)}
              onBack={() => setSelectedTraineeId(null)}
              onEditTrainee={() => {
                setEditingTrainee(selectedTrainee);
                setTraineeModalOpen(true);
              }}
              onDeleteTrainee={handleDeleteTrainee}
              onAssignPackage={handleAssignPackage}
              onDeletePackage={handleDeletePackage}
              onAddSession={handleAddSession}
              onDeleteSession={handleDeleteSession}
              onAddPayment={handleAddPayment}
              onDeletePayment={handleDeletePayment}
              onAddWeight={handleAddWeight}
              onDeleteWeight={handleDeleteWeight}
              onAddForm={handleAddForm}
              onDeleteForm={handleDeleteForm}
            />
          ) : activeTab === 'dashboard' ? (
            <DashboardView
              trainees={state.trainees}
              traineePackages={state.traineePackages}
              sessions={state.sessions}
              payments={state.payments}
              onOpenNewTrainee={handleOpenNewTrainee}
              onSelectTrainee={(id) => setSelectedTraineeId(id)}
              onQuickLogSession={handleAddSession}
            />
          ) : activeTab === 'trainees' ? (
            <TraineesListView
              trainees={state.trainees}
              traineePackages={state.traineePackages}
              sessions={state.sessions}
              payments={state.payments}
              consentForms={state.consentForms}
              onOpenNewTrainee={handleOpenNewTrainee}
              onSelectTrainee={(id) => setSelectedTraineeId(id)}
            />
          ) : activeTab === 'packages' ? (
            <PackagesView
              templates={state.packageTemplates}
              onSaveTemplate={handleSaveTemplate}
              onDeleteTemplate={handleDeleteTemplate}
            />
          ) : activeTab === 'payments' ? (
            <PaymentsOverviewView
              trainees={state.trainees}
              traineePackages={state.traineePackages}
              payments={state.payments}
              onSelectTrainee={(id) => setSelectedTraineeId(id)}
            />
          ) : (
            <BackupSettingsView
              stats={{
                trainees: state.trainees.length,
                packages: state.packageTemplates.length,
                sessions: state.sessions.length,
                payments: state.payments.length,
                weights: state.weights.length,
                forms: state.consentForms.length,
              }}
              onExportBackup={() => coachRepository.exportBackup()}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>
      </div>

      {/* Bottom Bar for Mobile & Portrait Tablet */}
      <nav className="bottom-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = !selectedTrainee && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <TraineeFormModal
        open={traineeModalOpen}
        editingTrainee={editingTrainee}
        packageTemplates={state.packageTemplates}
        onClose={() => setTraineeModalOpen(false)}
        onSubmit={handleSaveTraineeForm}
      />
    </div>
  );
}

export default App;
