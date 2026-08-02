import React from 'react';
import { Database } from 'lucide-react';
import { ComingSoonPage } from '@/components/common/ComingSoonPage';

export function BackupPage() {
  return (
    <ComingSoonPage
      title="Backup & Restore"
      description="Securely back up your tailor shop data and restore it when needed. Supports local and cloud backups."
      icon={<Database size={28} className="text-indigo-500" />}
      features={[
        'Local database backup',
        'Scheduled automatic backups',
        'Restore from backup file',
        'Export data to CSV/Excel',
        'Backup history & logs',
      ]}
    />
  );
}
