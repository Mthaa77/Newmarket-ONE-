import React, { Suspense } from 'react';
import { MaintenanceWorkspace } from '@/components/maintenance/MaintenanceWorkspace';

export default function MaintenancePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#9FB0C4]">Loading maintenance work orders...</div>}>
      <MaintenanceWorkspace />
    </Suspense>
  );
}
