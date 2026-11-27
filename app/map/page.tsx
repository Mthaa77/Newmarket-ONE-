import React, { Suspense } from 'react';
import { MallMapView } from '@/components/map/MallMapView';

export default function MapPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#9FB0C4]">Loading spatial floor plan...</div>}>
      <MallMapView />
    </Suspense>
  );
}
