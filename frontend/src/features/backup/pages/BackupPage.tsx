import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Database, Download, Upload, ShieldCheck, CheckCircle2, AlertTriangle, FileArchive,
  Folder, Clock, RefreshCw, HardDrive, Layers, Server, Lock
} from 'lucide-react';
import { toast } from 'sonner';
import { useCustomersContext } from '@/features/customers/context/CustomersContext';
import { useOrdersContext } from '@/features/orders/context/OrdersContext';
import { useWorkersContext } from '@/features/workers/context/WorkersContext';
import { useCategoriesContext } from '@/features/categories/context/CategoriesContext';
import { backupService } from '@/services/backupService';
import type { BackupStatusInfo, BackupValidationResult } from '@/types';

type BackupTab = 'create' | 'restore' | 'info' | 'history' | 'safety';

export function BackupPage() {
  const { fetchCustomers, customers } = useCustomersContext();
  const { fetchOrders, orders } = useOrdersContext();
  const { fetchWorkers, workers } = useWorkersContext();
  const { fetchCategories, categories } = useCategoriesContext();

  const [activeTab, setActiveTab] = useState<BackupTab>('create');
  const [statusInfo, setStatusInfo] = useState<BackupStatusInfo | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);

  // Export Backup States
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupStepText, setBackupStepText] = useState('');
  const [backupPercent, setBackupPercent] = useState(0);
  const [exportComplete, setExportComplete] = useState(false);

  // Restore Backup States
  const [selectedZipFile, setSelectedZipFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<BackupValidationResult | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreStepText, setRestoreStepText] = useState('');
  const [restorePercent, setRestorePercent] = useState(0);
  const [restoreComplete, setRestoreComplete] = useState(false);
  const [restoreConfirmModal, setRestoreConfirmModal] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      setLoadingStatus(true);
      const info = await backupService.getStatus();
      setStatusInfo(info);
    } catch {
      // Handled silently
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // Handler: Create & Download ZIP Backup
  const handleStartCreateBackup = async () => {
    try {
      setIsCreatingBackup(true);
      setExportComplete(false);

      setBackupStepText('Preparing database WAL checkpoint...');
      setBackupPercent(20);
      await new Promise((r) => setTimeout(r, 400));

      setBackupStepText('Collecting application assets...');
      setBackupPercent(45);
      await new Promise((r) => setTimeout(r, 400));

      setBackupStepText('Creating manifest & ZIP archive...');
      setBackupPercent(70);
      await new Promise((r) => setTimeout(r, 400));

      setBackupStepText('Downloading backup ZIP...');
      setBackupPercent(90);

      await backupService.exportBackup();

      setBackupPercent(100);
      setExportComplete(true);
      toast.success('Backup created successfully. Saved to Downloads folder.');
      await loadStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Backup export failed';
      toast.error('Export Error', { description: msg });
    } finally {
      setIsCreatingBackup(false);
    }
  };

  // Handler: Select & Validate ZIP File
  const handleFileSelect = async (file: File) => {
    if (!file.name.endsWith('.zip')) {
      toast.error('Invalid file type', { description: 'Please select a valid .zip backup package.' });
      return;
    }

    setSelectedZipFile(file);
    setIsValidating(true);
    setValidationResult(null);

    try {
      const result = await backupService.validateBackup(file);
      setValidationResult(result);

      if (result.isValid) {
        toast.success('Backup package validated successfully!');
      } else {
        toast.error('Invalid Backup Package', { description: result.errorReason || 'Backup file failed validation checks.' });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Validation failed';
      toast.error('Validation Error', { description: msg });
    } finally {
      setIsValidating(false);
    }
  };

  // Handler: Execute Restore
  const handleExecuteRestore = async () => {
    if (!selectedZipFile || !validationResult?.isValid) return;

    setRestoreConfirmModal(false);
    setIsRestoring(true);
    setRestorePercent(10);
    setRestoreStepText('Reading backup package...');

    try {
      await new Promise((r) => setTimeout(r, 300));
      setRestorePercent(30);
      setRestoreStepText('Creating automatic safety backup of current system...');

      await new Promise((r) => setTimeout(r, 400));
      setRestorePercent(60);
      setRestoreStepText('Restoring SQLite database and assets...');

      const result = await backupService.restoreBackup(selectedZipFile);

      setRestorePercent(90);
      setRestoreStepText('Reconnecting database & refreshing shop records...');

      // Refresh frontend stores
      await Promise.all([
        fetchCustomers(),
        fetchOrders(),
        fetchWorkers(),
        fetchCategories(),
        loadStatus(),
      ]);

      setRestorePercent(100);
      setRestoreComplete(true);
      toast.success(result.message || 'Restore completed successfully!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Restore operation failed';
      toast.error('Restore Error', { description: msg });
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1300px] font-sans">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-lg font-bold text-[#0D3791]">Backup & Restore System</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Single-ZIP database & asset migration package · 100% Offline & Portable
          </p>
        </div>

        {/* Database Health Status Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold">
          <ShieldCheck size={15} className="text-emerald-600" />
          <span>Database Integrity: {loadingStatus ? 'Checking...' : statusInfo?.isHealthy ? 'Healthy (Pass)' : 'Error'}</span>
        </div>
      </div>

      {/* Database Quick Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard title="Database Size" value={statusInfo?.databaseSizeFormatted || 'Loading...'} desc="Local SQLite database" />
        <StatCard title="Uploaded Assets" value={`${statusInfo?.assetsCount || 0} Files`} desc="Logo & measurement images" />
        <StatCard title="Last Backup Created" value={statusInfo?.lastBackupDate ? new Date(statusInfo.lastBackupDate).toLocaleDateString() : 'Never'} desc="Local ZIP archive" />
        <StatCard title="Storage Engine" value="SQLite (WAL)" desc="Crash-safe WAL mode" />
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 flex-wrap">
        {[
          { id: 'create', label: 'Create Backup', icon: <Download size={14} /> },
          { id: 'restore', label: 'Restore Backup', icon: <Upload size={14} /> },
          { id: 'info', label: 'Backup Information', icon: <Database size={14} /> },
          { id: 'safety', label: 'Safety Information', icon: <Lock size={14} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as BackupTab)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === tab.id
                ? 'bg-white text-[#0D3791] shadow-2xs border border-slate-200/60'
                : 'text-slate-600 hover:text-slate-900 font-medium'
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: CREATE BACKUP ── */}
      {activeTab === 'create' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-5">
            {!exportComplete && !isCreatingBackup ? (
              <div className="max-w-2xl space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0D3791] flex items-center justify-center flex-shrink-0">
                    <FileArchive size={20} />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-800">Export Complete Shop ZIP Backup</h2>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      Compiles database tables, settings, logo, and reference photos into ONE portable ZIP file saved automatically to your Downloads folder.
                    </p>
                  </div>
                </div>

                {/* Data Scope Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-slate-100 text-xs">
                  <div><span className="text-slate-400 block text-[10px] font-normal">Customers</span> <span className="font-semibold text-slate-800">{customers.length} records</span></div>
                  <div><span className="text-slate-400 block text-[10px] font-normal">Orders</span> <span className="font-semibold text-slate-800">{orders.length} records</span></div>
                  <div><span className="text-slate-400 block text-[10px] font-normal">Tailor Staff</span> <span className="font-semibold text-slate-800">{workers.length} staff</span></div>
                  <div><span className="text-slate-400 block text-[10px] font-normal">Categories</span> <span className="font-semibold text-slate-800">{categories.length} categories</span></div>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleStartCreateBackup}
                    className="flex items-center gap-1.5 px-5 py-2.5 bg-[#0D3791] text-white font-semibold text-xs rounded-xl hover:bg-[#0a2a6e] transition-all shadow-xs"
                  >
                    <Download size={16} /> Export Backup (ZIP)
                  </button>
                </div>
              </div>
            ) : isCreatingBackup ? (
              /* Progress Stepper */
              <div className="max-w-md mx-auto py-6 space-y-4 text-center">
                <div className="w-14 h-14 rounded-full bg-blue-50 text-[#0D3791] flex items-center justify-center mx-auto animate-pulse">
                  <RefreshCw size={24} className="animate-spin" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 text-xs">{backupStepText}</h3>
                  <p className="text-[11px] text-slate-400 font-normal mt-0.5">Creating ZIP backup file...</p>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
                  <motion.div
                    className="bg-[#0D3791] h-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${backupPercent}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <p className="text-xs font-semibold text-[#0D3791]">{backupPercent}% Completed</p>
              </div>
            ) : (
              /* Success Complete View */
              <div className="max-w-lg space-y-3.5">
                <div className="flex items-center gap-3 p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl text-emerald-900">
                  <CheckCircle2 size={24} className="text-emerald-600 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-xs text-emerald-900">Backup Created Successfully!</h3>
                    <p className="text-[11px] text-emerald-700 font-normal mt-0.5">
                      Your single-file backup package was generated and saved into your Windows Downloads folder.
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleStartCreateBackup}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-[#0D3791] text-white text-xs font-medium rounded-xl hover:bg-[#0a2a6e] transition-all"
                  >
                    <Download size={14} /> Export Backup Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportComplete(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-medium rounded-xl hover:bg-slate-50"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: RESTORE BACKUP ── */}
      {activeTab === 'restore' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center flex-shrink-0">
                <Upload size={18} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-800">Restore Shop Data from ONE ZIP File</h2>
                <p className="text-xs text-slate-400 font-normal mt-0.5">
                  Select or drag a .zip backup package to restore database tables, assets, and settings.
                </p>
              </div>
            </div>

            {/* File Upload Drag & Drop Zone */}
            {!restoreComplete && !isRestoring && (
              <div className="space-y-3.5">
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files[0];
                    if (file) handleFileSelect(file);
                  }}
                  className="border-2 border-dashed border-slate-300 hover:border-[#0D3791] bg-slate-50/50 rounded-xl p-6 text-center space-y-2.5 transition-all cursor-pointer"
                >
                  <FileArchive size={32} className="text-slate-400 mx-auto" />
                  <div>
                    <p className="text-xs font-semibold text-slate-700">Drag & Drop ONE .zip backup file here</p>
                    <p className="text-[11px] text-slate-400 font-normal mt-0.5">Accepts .zip backup packages only</p>
                  </div>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-medium rounded-xl hover:border-[#0D3791] hover:text-[#0D3791] transition-all cursor-pointer shadow-2xs">
                    <Folder size={13} /> Select Backup ZIP
                    <input
                      type="file"
                      accept=".zip"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileSelect(file);
                      }}
                    />
                  </label>
                </div>

                {/* Validation & Preview Card */}
                {isValidating && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center gap-2">
                    <RefreshCw size={13} className="animate-spin text-[#0D3791]" />
                    <span>Validating ZIP package structure & SQLite integrity...</span>
                  </div>
                )}

                {validationResult && !validationResult.isValid && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
                    <AlertTriangle size={15} className="text-red-600 flex-shrink-0" />
                    <span>Backup package is invalid or corrupted: {validationResult.errorReason}</span>
                  </div>
                )}

                {validationResult && validationResult.isValid && validationResult.manifest && (
                  <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl space-y-3 text-xs font-sans">
                    <div className="flex items-center justify-between border-b border-blue-200 pb-1.5">
                      <span className="font-semibold text-[#0D3791] text-xs">Backup Package Manifest Preview</span>
                      <span className="text-[10px] text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200 font-medium">
                        {selectedZipFile?.name}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div><span className="text-slate-500 text-[10px]">Created Date:</span> <p className="font-semibold text-slate-800">{new Date(validationResult.manifest.createdAt).toLocaleDateString()}</p></div>
                      <div><span className="text-slate-500 text-[10px]">App Version:</span> <p className="font-semibold text-slate-800">{validationResult.manifest.applicationVersion}</p></div>
                      <div><span className="text-slate-500 text-[10px]">Schema Version:</span> <p className="font-semibold text-slate-800">{validationResult.manifest.schemaVersion}</p></div>
                      <div><span className="text-slate-500 text-[10px]">Package Size:</span> <p className="font-semibold text-slate-800">{((validationResult.fileSize || 0) / (1024 * 1024)).toFixed(1)} MB</p></div>
                    </div>

                    <div className="p-2.5 bg-white border border-blue-200 rounded-lg space-y-1">
                      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Backup Entity Scope</p>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
                        <div><span className="text-slate-400">Customers:</span> <strong className="text-slate-700">{validationResult.manifest.stats.customersCount}</strong></div>
                        <div><span className="text-slate-400">Orders:</span> <strong className="text-slate-700">{validationResult.manifest.stats.ordersCount}</strong></div>
                        <div><span className="text-slate-400">Tailors:</span> <strong className="text-slate-700">{validationResult.manifest.stats.workersCount}</strong></div>
                        <div><span className="text-slate-400">Payments:</span> <strong className="text-slate-700">{validationResult.manifest.stats.paymentsCount}</strong></div>
                        <div><span className="text-slate-400">Receipts:</span> <strong className="text-slate-700">{validationResult.manifest.stats.receiptsCount}</strong></div>
                        <div><span className="text-slate-400">Assets:</span> <strong className="text-slate-700">{validationResult.manifest.assetCount}</strong></div>
                      </div>
                    </div>

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setRestoreConfirmModal(true)}
                        className="px-4 py-2 bg-[#0D3791] text-white font-medium text-xs rounded-xl hover:bg-[#0a2a6e] transition-all shadow-2xs flex items-center gap-1.5"
                      >
                        <Upload size={14} /> Proceed to Restore
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Restore Progress Stepper */}
            {isRestoring && (
              <div className="max-w-md mx-auto py-6 space-y-4 text-center font-sans">
                <div className="w-14 h-14 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center mx-auto animate-pulse">
                  <RefreshCw size={24} className="animate-spin" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 text-xs">{restoreStepText}</h3>
                  <p className="text-[11px] text-slate-400 font-normal mt-0.5">Restoring database tables and assets safely...</p>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
                  <motion.div
                    className="bg-purple-600 h-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${restorePercent}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <p className="text-xs font-semibold text-purple-700">{restorePercent}% Completed</p>
              </div>
            )}

            {/* Restore Complete Screen */}
            {restoreComplete && (
              <div className="max-w-lg space-y-3.5 font-sans">
                <div className="flex items-center gap-3 p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl text-emerald-900">
                  <CheckCircle2 size={24} className="text-emerald-600 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-xs text-emerald-900">Restore Completed Successfully!</h3>
                    <p className="text-[11px] text-emerald-700 font-normal mt-0.5">
                      All database records, payments, receipts, worker assignments, and assets have been restored.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setRestoreComplete(false);
                    setSelectedZipFile(null);
                    setValidationResult(null);
                  }}
                  className="w-full py-2 bg-[#0D3791] text-white text-xs font-medium rounded-xl hover:bg-[#0a2a6e]"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: BACKUP INFORMATION ── */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 font-sans">
          <InfoCard title="Primary Storage Location" icon={<HardDrive size={16} />} value="Windows Downloads Directory" description="ZIP packages save automatically into current user Downloads folder." />
          <InfoCard title="Single ZIP Package Architecture" icon={<Layers size={16} />} value="ZIP Archive (.zip)" description="Contains complete SQLite database (dev.db), assets directory, and manifest.json." />
          <InfoCard title="System Offline Status" icon={<Server size={16} />} value="100% Offline Capable" description="No internet connection required. Backups are completely self-contained." />
          <InfoCard title="Safety Protection" icon={<ShieldCheck size={16} />} value="Automatic Pre-Restore Safety Backup" description="Automatically creates a current snapshot backup before replacing database files." />
        </div>
      )}

      {/* ── TAB 4: SAFETY INFORMATION ── */}
      {activeTab === 'safety' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3 text-xs text-slate-700 font-sans">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5 text-[#0D3791]">
            <ShieldCheck size={18} />
            <h2 className="text-sm font-semibold">Backup & Migration Security Overview</h2>
          </div>

          <div className="space-y-2.5">
            <p className="font-semibold text-slate-800">1. Computer-to-Computer Migration Guide</p>
            <p className="text-slate-500 font-normal">
              To transfer your tailor shop management system from an old computer to a new computer:
            </p>
            <ol className="list-decimal pl-5 space-y-1 text-slate-600 font-normal">
              <li>Click <strong>Create Backup</strong> on your existing computer.</li>
              <li>Copy the resulting <code>.zip</code> file from your <strong>Downloads</strong> folder to a USB drive.</li>
              <li>Install Tailor System on your new computer.</li>
              <li>Go to <strong>Restore Backup</strong>, select the <code>.zip</code> file, and confirm restore.</li>
            </ol>

            <p className="font-semibold text-slate-800 pt-1.5">2. Offline Security Guarantee</p>
            <p className="text-slate-500 font-normal">
              Backups do not require cloud services, Firebase, AWS, or active internet connections. All database records and assets are packaged into a single portable zip container.
            </p>
          </div>
        </div>
      )}

      {/* Restore Safety Confirmation Modal */}
      <AnimatePresence>
        {restoreConfirmModal && validationResult?.manifest && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl max-w-lg w-full p-5 shadow-2xl space-y-3.5 font-sans"
            >
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-2.5">
                <AlertTriangle size={20} className="text-amber-600 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-slate-800 text-xs">Restore Complete Shop Backup?</h3>
                  <p className="text-[11px] text-slate-400 font-normal">Replacing current database and assets safely</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 font-normal">
                Restoring this backup package will update all current shop records with the selected backup file data. An automatic pre-restore safety backup of your current system will be created first.
              </p>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleExecuteRestore}
                  className="w-full py-2 bg-[#0D3791] text-white font-medium text-xs rounded-xl hover:bg-[#0a2a6e] transition-all shadow-2xs"
                >
                  Create Automatic Safety Backup & Restore Now
                </button>

                <button
                  type="button"
                  onClick={() => setRestoreConfirmModal(false)}
                  className="w-full py-1.5 border border-slate-200 text-slate-600 text-xs font-medium rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({ title, value, desc }: { title: string; value: string; desc: string }) {
  return (
    <div className="bg-white border border-slate-200/80 rounded-xl p-3 shadow-2xs font-sans">
      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{title}</p>
      <p className="text-sm font-bold text-[#0D3791] mt-0.5">{value}</p>
      <p className="text-[10px] text-slate-500 font-normal mt-0.5">{desc}</p>
    </div>
  );
}

function InfoCard({ title, icon, value, description }: { title: string; icon: React.ReactNode; value: string; description: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5 font-sans">
      <div className="flex items-center gap-2 text-[#0D3791]">
        {icon}
        <h3 className="font-semibold text-xs text-slate-700">{title}</h3>
      </div>
      <p className="font-semibold text-slate-800 text-xs">{value}</p>
      <p className="text-[11px] text-slate-400 font-normal">{description}</p>
    </div>
  );
}
