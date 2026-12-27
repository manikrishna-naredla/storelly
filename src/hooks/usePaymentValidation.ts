import { useMemo } from 'react';
import { BusinessProfile } from '../types';
import { isValidPhoneNumber } from '../utils/phoneHelper';

export interface PaymentFormState {
  whatsapp: string;
  upiId: string;
  upiQrImage: string;
  enableOnlinePayment: boolean;
  enableCod: boolean;
  paymentInstructions: string;
}

export interface PaymentValidationResult {
  errors: Record<string, string>;
  warnings: string[];
  isValid: boolean;
  validateField: (field: keyof PaymentFormState, value: any) => string | null;
  getSanitizedPayload: (targetBusinessId: string) => Partial<BusinessProfile>;
}

const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z0-9.\-_]{2,32}$/;

/**
 * Clean multi-tenant payment validation scoped strictly to the active business.
 * Covers WhatsApp Order Number + optional Direct UPI ID / QR without gateway key clutter.
 */
export function usePaymentValidation(
  formState: PaymentFormState,
  business: BusinessProfile | null
): PaymentValidationResult {
  return useMemo(() => {
    const errors: Record<string, string> = {};
    const warnings: string[] = [];

    if (!business || !business.id) {
      errors.business = 'No valid page is currently selected.';
    }

    const trimmedWhatsapp = formState.whatsapp.trim();
    if (!trimmedWhatsapp) {
      errors.whatsapp = 'WhatsApp Order Number is required to receive customer orders.';
    } else if (!isValidPhoneNumber(trimmedWhatsapp)) {
      errors.whatsapp = 'Enter a valid 10-digit mobile / WhatsApp number (e.g. +91 9876543210).';
    }

    const trimmedUpi = formState.upiId.trim();
    if (trimmedUpi && !UPI_REGEX.test(trimmedUpi)) {
      errors.upiId = 'Invalid UPI ID format. Expected format: name@bank (e.g. yourstore@okaxis).';
    }

    if (formState.enableOnlinePayment && !trimmedUpi && !formState.upiQrImage.trim()) {
      warnings.push('Add a Direct UPI ID or QR image if you want UPI payment buttons shown at checkout.');
    }

    const validateField = (field: keyof PaymentFormState, value: any): string | null => {
      switch (field) {
        case 'whatsapp': {
          const clean = String(value || '').trim();
          if (!clean) return 'WhatsApp Order Number is required.';
          if (!isValidPhoneNumber(clean)) return 'Enter a valid 10-digit mobile / WhatsApp number.';
          return null;
        }
        case 'upiId': {
          const str = String(value || '').trim();
          if (str && !UPI_REGEX.test(str)) {
            return 'Invalid UPI ID format (e.g. name@bank).';
          }
          return null;
        }
        default:
          return null;
      }
    };

    const getSanitizedPayload = (targetBusinessId: string): Partial<BusinessProfile> => {
      if (!targetBusinessId || (business && business.id !== targetBusinessId)) {
        throw new Error('Tenant mismatch: payment settings can only be saved to the active page.');
      }

      const cleanUpi = formState.upiId.trim();
      const cleanQr = formState.upiQrImage.trim();

      return {
        whatsapp: formState.whatsapp.trim(),
        upiId: cleanUpi,
        upiQrImage: cleanQr || undefined,
        enableOnlinePayment: Boolean(formState.enableOnlinePayment && (cleanUpi || cleanQr)),
        enableCod: Boolean(formState.enableCod),
        paymentInstructions: formState.paymentInstructions.trim() || undefined,
      };
    };

    const isValid = Object.keys(errors).length === 0;

    return {
      errors,
      warnings,
      isValid,
      validateField,
      getSanitizedPayload,
    };
  }, [formState, business]);
}
