import React, { Suspense } from 'react';
import { TenantsDirectory } from '@/components/tenants/TenantsDirectory';

export default function TenantsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#9FB0C4]">Loading tenant registry...</div>}>
      <TenantsDirectory />
    </Suspense>
  );
}
