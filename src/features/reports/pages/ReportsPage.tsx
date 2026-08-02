import React from 'react';
import { BarChart2 } from 'lucide-react';
import { ComingSoonPage } from '@/components/common/ComingSoonPage';

export function ReportsPage() {
  return (
    <ComingSoonPage
      title="Reports & Analytics"
      description="View detailed analytics, revenue reports, and business insights for your tailor shop."
      icon={<BarChart2 size={28} className="text-emerald-500" />}
      features={[
        'Monthly & yearly revenue reports',
        'Order volume analytics',
        'Customer acquisition trends',
        'Category-wise performance',
        'Export reports as PDF',
        'Custom date range filters',
      ]}
    />
  );
}
