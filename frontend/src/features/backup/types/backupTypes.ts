export interface BackupStats {
  customersCount: number;
  ordersCount: number;
  workersCount: number;
  categoriesCount: number;
  measurementsCount: number;
  assetsCount: number;
}

export interface BackupMetadata {
  applicationName: string;
  applicationVersion: string;
  backupVersion: string;
  databaseVersion: string;
  backupType: 'full';
  createdAt: string;
  platform: string;
  assetVersion: string;
  stats: BackupStats;
}

export interface BackupValidationResult {
  isValid: boolean;
  errorReason?: string;
  metadata?: BackupMetadata;
  fileSize?: number;
  databaseValid?: boolean;
  assetsValid?: boolean;
  configValid?: boolean;
}

export interface BackupHistoryItem {
  id: string;
  date: string;
  filename: string;
  type: 'Full Backup';
  size: string;
  status: 'Successful' | 'Failed';
  createdAt: string;
}

export interface BackupRestoreResult {
  success: boolean;
  message?: string;
  restoredStats?: BackupStats;
}
