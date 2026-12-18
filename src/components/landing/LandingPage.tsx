import React, { useEffect } from 'react';
import { MasterLandingView } from './MasterLandingView';
import {
  getPendingIntent,
  persistPendingIntent,
  syncIntentInLandingUrl,
} from '../../utils/intentRouting';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'signup', intent?: string) => void;
  onExploreDemoStore: (slug: string) => void;
  onOpenMasterAdmin?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth, onOpenMasterAdmin }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <MasterLandingView
      onOpenAuth={(mode, intent) => {
        const effectiveIntent = intent
          ? persistPendingIntent(intent)
          : getPendingIntent();
        if (intent && effectiveIntent) {
          syncIntentInLandingUrl(effectiveIntent);
        }
        onOpenAuth(mode, effectiveIntent || undefined);
      }}
      onOpenMasterAdmin={onOpenMasterAdmin}
    />
  );
};
