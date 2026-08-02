import React from 'react';
import { Settings } from 'lucide-react';
import { ComingSoonPage } from '@/components/common/ComingSoonPage';

export function SettingsPage() {
  return (
    <ComingSoonPage
      title="Settings"
      description="Configure your shop details, preferences, user accounts, and system settings."
      icon={<Settings size={28} className="text-slate-500" />}
      features={[
        'Shop profile & branding',
        'User account management',
        'Receipt & invoice templates',
        'Notification preferences',
        'Theme & display settings',
      ]}
    />
  );
}
