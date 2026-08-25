import JSZip from 'jszip';
import type { BackupManifest, BackupValidationResult } from '@/types';

export interface BackupHistoryItem {
  id: string;
  filename: string;
  date: string;
  size: string;
  status: 'Success' | 'Failed';
  type: 'Manual' | 'Auto';
  stats: {
    customersCount: number;
    ordersCount: number;
    workersCount: number;
    categoriesCount: number;
    measurementsCount: number;
    assetsCount: number;
  };
}

export class BackupService {
  public formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  public generateBackupFilename(date: Date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = date.getFullYear();
    const mm = pad(date.getMonth() + 1);
    const dd = pad(date.getDate());
    const hh = pad(date.getHours());
    const min = pad(date.getMinutes());
    const ss = pad(date.getSeconds());
    return `TailorShop_Backup_${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}.zip`;
  }

  public async createBackupPackage(
    currentData: {
      customers: Array<Record<string, unknown>>;
      orders: Array<{ id?: string; orderReferenceImage?: string } & Record<string, unknown>>;
      workers: Array<Record<string, unknown>>;
      categories: Array<{ id?: string; measurementFields?: Array<{ id?: string; referenceImage?: string }> }>;
      settings: Record<string, unknown>;
    },
    onProgress?: (step: string, percent: number) => void
  ): Promise<{ filename: string; blob: Blob; sizeFormatted: string; historyItem: BackupHistoryItem }> {
    const zip = new JSZip();
    const now = new Date();
    const filename = this.generateBackupFilename(now);

    onProgress?.('Preparing Backup...', 10);
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Backing Up Database...', 25);
    const dbData = {
      customers: currentData.customers,
      orders: currentData.orders,
      workers: currentData.workers,
      categories: currentData.categories,
      exportedAt: now.toISOString(),
      version: '1.0',
    };
    zip.folder('database')?.file('database.json', JSON.stringify(dbData, null, 2));
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Collecting Assets...', 40);
    let assetsCount = 0;
    const assetsFolder = zip.folder('assets');

    if (typeof currentData.settings?.logoUrl === 'string') {
      assetsFolder?.folder('logo')?.file('shop-logo.png', currentData.settings.logoUrl);
      assetsCount++;
    }

    onProgress?.('Collecting Measurement Images...', 60);
    currentData.categories.forEach((cat) => {
      cat.measurementFields?.forEach((f) => {
        if (f.referenceImage) {
          assetsFolder?.folder('measurements')?.file(`measurement-${f.id || 'ref'}.png`, f.referenceImage);
          assetsCount++;
        }
      });
    });
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Collecting Order Images...', 75);
    currentData.orders.forEach((o) => {
      if (o.orderReferenceImage) {
        assetsFolder?.folder('orders')?.folder(String(o.id || 'order'))?.file('design-image.jpg', o.orderReferenceImage);
        assetsCount++;
      }
    });
    await new Promise((r) => setTimeout(r, 200));

    onProgress?.('Collecting Shop Configuration...', 85);
    zip.folder('config')?.file('settings.json', JSON.stringify(currentData.settings || {}, null, 2));

    const totalMeasurements = currentData.categories.reduce(
      (sum, c) => sum + (c.measurementFields?.length || 0),
      0
    );

    const manifest: BackupManifest = {
      backupId: `bk-${Date.now()}`,
      backupVersion: 1,
      applicationVersion: '1.0.0',
      schemaVersion: '1.0',
      databaseVersion: '1',
      createdAt: now.toISOString(),
      databaseFileName: 'dev.db',
      assetCount: assetsCount,
      stats: {
        customersCount: currentData.customers.length,
        ordersCount: currentData.orders.length,
        workersCount: currentData.workers.length,
        categoriesCount: currentData.categories.length,
        measurementsCount: totalMeasurements,
        paymentsCount: 0,
        receiptsCount: 0,
        assignmentsCount: 0,
      },
    };

    zip.file('backup.json', JSON.stringify(manifest, null, 2));

    onProgress?.('Creating ZIP Archive...', 95);
    const blob = await zip.generateAsync({ type: 'blob' });
    const sizeBytes = blob.size;
    const sizeFormatted = this.formatSize(sizeBytes);

    onProgress?.('Backup Complete', 100);

    const historyItem: BackupHistoryItem = {
      id: manifest.backupId,
      filename,
      date: now.toISOString(),
      size: sizeFormatted,
      status: 'Success',
      type: 'Manual',
      stats: {
        ...manifest.stats,
        assetsCount,
      },
    };

    return { filename, blob, sizeFormatted, historyItem };
  }

  public downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  public async validateBackupPackage(file: File): Promise<BackupValidationResult> {
    try {
      const zip = await JSZip.loadAsync(file);

      const manifestFile = zip.file('backup.json');
      if (!manifestFile) {
        return {
          isValid: false,
          errorReason: 'Missing backup.json manifest file in the archive.',
        };
      }

      const manifestText = await manifestFile.async('text');
      let manifest: BackupManifest;
      try {
        manifest = JSON.parse(manifestText);
      } catch {
        return {
          isValid: false,
          errorReason: 'Invalid JSON format in backup.json manifest.',
        };
      }

      if (!manifest.backupVersion || !manifest.stats) {
        return {
          isValid: false,
          errorReason: 'Manifest missing required metadata fields.',
        };
      }

      const dbFile = zip.file('database/database.json') || zip.file('database/dev.db');
      if (!dbFile) {
        return {
          isValid: false,
          errorReason: 'Missing database in archive.',
        };
      }

      return {
        isValid: true,
        manifest,
        integrityCheckPassed: true,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Backup failed';
      return {
        isValid: false,
        errorReason: `Failed to read ZIP file: ${msg || 'Corrupted or unreadable archive.'}`,
      };
    }
  }
}

export const backupService = new BackupService();
