import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export interface ShopSettings {
  // 1. Shop Info
  shopName: string;
  shopPhone: string;
  alternativePhone: string;
  shopAddress: string;
  city: string;
  email: string;
  website: string;
  footerMessage: string;
  logoUrl: string | null;

  // 2. Receipt Settings
  receiptWidth: '58mm' | '80mm';
  showShopLogo: boolean;
  showShopPhone: boolean;
  showShopAddress: boolean;
  showCustomerPhone: boolean;
  showOrderNumber: boolean;
  showCustomerNumber: boolean;
  showPaymentSummary: boolean;
  showFooterMessage: boolean;

  // Customer Receipt specific
  customerReceiptShowLogo: boolean;
  customerReceiptShowName: boolean;
  customerReceiptShowAddress: boolean;
  customerReceiptShowPhone: boolean;
  customerReceiptShowCustomerNumber: boolean;
  customerReceiptShowCustomerName: boolean;
  customerReceiptShowCustomerPhone: boolean;
  customerReceiptShowOrderNumber: boolean;
  customerReceiptShowBookingDate: boolean;
  customerReceiptShowDeliveryDate: boolean;
  customerReceiptShowCategory: boolean;
  customerReceiptShowTotalAmount: boolean;
  customerReceiptShowDiscount: boolean;
  customerReceiptShowAdvance: boolean;
  customerReceiptShowRemainingBalance: boolean;
  customerReceiptShowPriority: boolean;
  customerReceiptShowStatus: boolean;
  customerReceiptShowFooterMessage: boolean;

  // Worker Receipt specific
  workerReceiptShowLogo: boolean;
  workerReceiptShowShopName: boolean;
  workerReceiptShowOrderNumber: boolean;
  workerReceiptShowCustomerNumber: boolean;
  workerReceiptShowCustomerName: boolean;
  workerReceiptShowWorkerId: boolean;
  workerReceiptShowWorkerName: boolean;
  workerReceiptShowCategory: boolean;
  workerReceiptShowBookingDate: boolean;
  workerReceiptShowDeliveryDate: boolean;
  workerReceiptShowPriority: boolean;
  workerReceiptShowMeasurements: boolean;
  workerReceiptShowDesignInfo: boolean;
  workerReceiptShowSpecialInstructions: boolean;
  workerReceiptShowFooterMessage: boolean;

  // 3. Order Settings
  orderPrefix: string;
  customerPrefix: string;
  workerPrefix: string;
  startingOrderNumber: number;

  // 4. Customer Settings
  requireCustomerName: boolean;
  requirePhoneNumber: boolean;
  allowAlternativePhone: boolean;
  allowAddress: boolean;
  allowCity: boolean;
  allowNotes: boolean;
  enableSearchByCustomerNumber: boolean;
  enableSearchByName: boolean;
  enableSearchByPhone: boolean;

  // 5. Worker Settings
  requireWorkerPhone: boolean;
  allowWorkerNotes: boolean;
  defaultWorkerStatus: 'Active' | 'Inactive';

  // 6. Appearance
  theme: 'System' | 'Light' | 'Dark';
  sidebarCollapsed: boolean;
}

export const defaultSettings: ShopSettings = {
  // 1. Shop Info
  shopName: 'Tailor Pro',
  shopPhone: '+92 300 1234567',
  alternativePhone: '+92 321 7654321',
  shopAddress: 'Main Commercial Market, Block B, Suite 102',
  city: 'Lahore',
  email: 'contact@tailorpro.com',
  website: 'www.tailorpro.com',
  footerMessage: 'Thank you for choosing Tailor Pro. We value your trust.',
  logoUrl: null,

  // 2. Receipt Settings
  receiptWidth: '80mm',
  showShopLogo: true,
  showShopPhone: true,
  showShopAddress: true,
  showCustomerPhone: true,
  showOrderNumber: true,
  showCustomerNumber: true,
  showPaymentSummary: true,
  showFooterMessage: true,

  customerReceiptShowLogo: true,
  customerReceiptShowName: true,
  customerReceiptShowAddress: true,
  customerReceiptShowPhone: true,
  customerReceiptShowCustomerNumber: true,
  customerReceiptShowCustomerName: true,
  customerReceiptShowCustomerPhone: true,
  customerReceiptShowOrderNumber: true,
  customerReceiptShowBookingDate: true,
  customerReceiptShowDeliveryDate: true,
  customerReceiptShowCategory: true,
  customerReceiptShowTotalAmount: true,
  customerReceiptShowDiscount: true,
  customerReceiptShowAdvance: true,
  customerReceiptShowRemainingBalance: true,
  customerReceiptShowPriority: true,
  customerReceiptShowStatus: true,
  customerReceiptShowFooterMessage: true,

  workerReceiptShowLogo: true,
  workerReceiptShowShopName: true,
  workerReceiptShowOrderNumber: true,
  workerReceiptShowCustomerNumber: true,
  workerReceiptShowCustomerName: true,
  workerReceiptShowWorkerId: true,
  workerReceiptShowWorkerName: true,
  workerReceiptShowCategory: true,
  workerReceiptShowBookingDate: true,
  workerReceiptShowDeliveryDate: true,
  workerReceiptShowPriority: true,
  workerReceiptShowMeasurements: true,
  workerReceiptShowDesignInfo: true,
  workerReceiptShowSpecialInstructions: true,
  workerReceiptShowFooterMessage: true,

  // 3. Order Settings
  orderPrefix: 'ORD',
  customerPrefix: 'CUS',
  workerPrefix: 'WRK',
  startingOrderNumber: 1,

  // 4. Customer Settings
  requireCustomerName: true,
  requirePhoneNumber: true,
  allowAlternativePhone: true,
  allowAddress: true,
  allowCity: true,
  allowNotes: true,
  enableSearchByCustomerNumber: true,
  enableSearchByName: true,
  enableSearchByPhone: true,

  // 5. Worker Settings
  requireWorkerPhone: true,
  allowWorkerNotes: true,
  defaultWorkerStatus: 'Active',

  // 6. Appearance
  theme: 'Light',
  sidebarCollapsed: false,
};

interface SettingsContextValue {
  settings: ShopSettings;
  draftSettings: ShopSettings;
  hasUnsavedChanges: boolean;
  updateDraftSettings: (partial: Partial<ShopSettings>) => void;
  saveSettings: () => void;
  discardChanges: () => void;
  resetSettingsToDefault: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettingsContext(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettingsContext must be inside SettingsProvider');
  return ctx;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [savedSettings, setSavedSettings] = useState<ShopSettings>(defaultSettings);
  const [draftSettings, setDraftSettings] = useState<ShopSettings>(defaultSettings);

  const hasUnsavedChanges = JSON.stringify(savedSettings) !== JSON.stringify(draftSettings);

  const updateDraftSettings = useCallback((partial: Partial<ShopSettings>) => {
    setDraftSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const saveSettings = useCallback(() => {
    setSavedSettings(draftSettings);
  }, [draftSettings]);

  const discardChanges = useCallback(() => {
    setDraftSettings(savedSettings);
  }, [savedSettings]);

  const resetSettingsToDefault = useCallback(() => {
    setSavedSettings(defaultSettings);
    setDraftSettings(defaultSettings);
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings: savedSettings,
        draftSettings,
        hasUnsavedChanges,
        updateDraftSettings,
        saveSettings,
        discardChanges,
        resetSettingsToDefault,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}
