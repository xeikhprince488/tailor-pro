export interface BackupStats {
  customersCount: number;
  ordersCount: number;
  workersCount: number;
  categoriesCount: number;
  measurementsCount: number;
  paymentsCount: number;
  receiptsCount: number;
  assignmentsCount: number;
}

export interface BackupManifest {
  backupId: string;
  backupVersion: number;
  applicationVersion: string;
  schemaVersion: string;
  databaseVersion: string;
  createdAt: string;
  databaseFileName: string;
  assetCount: number;
  stats: BackupStats;
}

export interface BackupValidationResult {
  isValid: boolean;
  errorReason?: string;
  manifest?: BackupManifest;
  fileSize?: number;
  integrityCheckPassed?: boolean;
}

export interface BackupResult {
  success: boolean;
  filename: string;
  filePath: string;
  sizeFormatted: string;
  manifest: BackupManifest;
}

export interface RestoreResult {
  success: boolean;
  message: string;
  safetyBackupPath?: string;
  manifest?: BackupManifest;
}

export interface BackupStatusInfo {
  lastBackupDate: string | null;
  databaseSizeFormatted: string;
  assetsCount: number;
  isHealthy: boolean;
}
