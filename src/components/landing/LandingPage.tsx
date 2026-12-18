import React, { useEffect } from 'react';
import { MasterLandingView } from './MasterLandingView';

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
        if (intent) {
          sessionStorage.setItem('pagebee_pending_intent', intent);
        }
        onOpenAuth(mode, intent);
      }}
      onOpenMasterAdmin={onOpenMasterAdmin}
    />
  );
};
