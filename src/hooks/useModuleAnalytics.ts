import { useEffect, useRef, useCallback } from 'react';
import { CanonicalAnalyticsEventType } from '../types';
import { trackEvent } from '../utils/analytics';

interface UseModuleAnalyticsOptions {
  businessId?: string;
  moduleName: string;
  viewEventType?: CanonicalAnalyticsEventType;
  viewMetadata?: Record<string, any>;
  disableAutoView?: boolean;
}

export function useModuleAnalytics({
  businessId,
  moduleName,
  viewEventType,
  viewMetadata,
  disableAutoView = false,
}: UseModuleAnalyticsOptions) {
  const hasTrackedView = useRef(false);

  // Automatic view event tracking on mount with deduplication
  useEffect(() => {
    if (!businessId || disableAutoView || !viewEventType || hasTrackedView.current) {
      return;
    }

    hasTrackedView.current = true;
    trackEvent(businessId, viewEventType, {
      module: moduleName,
      ...viewMetadata,
    });
  }, [businessId, moduleName, viewEventType, disableAutoView, JSON.stringify(viewMetadata)]);

  // Generic canonical event logger
  const logEvent = useCallback(
    async (eventType: CanonicalAnalyticsEventType, metadata: Record<string, any> = {}) => {
      if (!businessId) return;
      await trackEvent(businessId, eventType, {
        module: moduleName,
        ...metadata,
      });
    },
    [businessId, moduleName]
  );

  // Canonical 'profile_view' event tracker
  const trackProfileView = useCallback(
    async (metadata: Record<string, any> = {}) => {
      if (!businessId) return;
      await trackEvent(businessId, 'profile_view', {
        module: moduleName,
        ...metadata,
      });
    },
    [businessId, moduleName]
  );

  // Canonical 'module_click' event tracker
  const trackModuleClick = useCallback(
    async (targetNameOrMetadata: string | Record<string, any>, extraMetadata: Record<string, any> = {}) => {
      if (!businessId) return;
      const metadata = typeof targetNameOrMetadata === 'string'
        ? { target: targetNameOrMetadata, ...extraMetadata }
        : { ...targetNameOrMetadata, ...extraMetadata };

      await trackEvent(businessId, 'module_click', {
        module: moduleName,
        ...metadata,
      });
    },
    [businessId, moduleName]
  );

  // Canonical 'conversion' event tracker
  const trackConversion = useCallback(
    async (goalOrMetadata: string | Record<string, any>, extraMetadata: Record<string, any> = {}) => {
      if (!businessId) return;
      const metadata = typeof goalOrMetadata === 'string'
        ? { goal: goalOrMetadata, ...extraMetadata }
        : { ...goalOrMetadata, ...extraMetadata };

      await trackEvent(businessId, 'conversion', {
        module: moduleName,
        ...metadata,
      });
    },
    [businessId, moduleName]
  );

  return {
    logEvent,
    trackProfileView,
    trackModuleClick,
    trackConversion,
  };
}

export function useGrowthModuleAnalytics(
  businessId: string | undefined,
  moduleKey: import('../types').GrowthModuleKey,
  options?: { disableAutoView?: boolean }
) {
  const hasTrackedView = useRef(false);
  const disableAutoView = Boolean(options?.disableAutoView);

  useEffect(() => {
    if (!businessId || disableAutoView || hasTrackedView.current) return;
    hasTrackedView.current = true;

    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const isQrScan =
      params?.get('src') === 'qr' ||
      params?.get('utm_source') === 'qr' ||
      params?.get('qr') === '1';

    trackEvent(businessId, 'growth_module_view', {
      moduleKey,
      module: moduleKey,
      viaQr: isQrScan,
    });

    if (isQrScan) {
      trackEvent(businessId, 'growth_module_qr_scan', {
        moduleKey,
        module: moduleKey,
      });
    }
  }, [businessId, moduleKey, disableAutoView]);

  const trackAction = useCallback(
    async (actionName: string, extraMetadata: Record<string, any> = {}) => {
      if (!businessId) return;
      await trackEvent(businessId, 'growth_module_action', {
        moduleKey,
        module: moduleKey,
        action: actionName,
        ...extraMetadata,
      });
    },
    [businessId, moduleKey]
  );

  const trackRedemption = useCallback(
    async (actionName: string, extraMetadata: Record<string, any> = {}) => {
      if (!businessId) return;
      await trackEvent(businessId, 'growth_module_redemption', {
        moduleKey,
        module: moduleKey,
        action: actionName,
        ...extraMetadata,
      });
    },
    [businessId, moduleKey]
  );

  return {
    trackAction,
    trackRedemption,
  };
}


