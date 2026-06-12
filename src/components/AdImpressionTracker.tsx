'use client';

import { useEffect } from 'react';
import { incrementAdImpressionAction } from '@/lib/actions';

interface AdImpressionTrackerProps {
  adId: string;
}

export default function AdImpressionTracker({ adId }: AdImpressionTrackerProps) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const sessionKey = `ad_viewed_${adId}`;
    const alreadyViewed = sessionStorage.getItem(sessionKey);

    if (!alreadyViewed) {
      sessionStorage.setItem(sessionKey, 'true');
      incrementAdImpressionAction(adId).catch((err) => {
        console.error('Reklam gösterim kaydı hatası (client):', err);
      });
    }
  }, [adId]);

  return null;
}
