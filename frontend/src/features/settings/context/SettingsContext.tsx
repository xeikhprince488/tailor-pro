import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { toast } from 'sonner';
import { settingsService } from '@/services/settingsService';
import type { ShopSettings, CurrencyOption, DateFormatOption, ReceiptWidthOption, DefaultSortOption, ThemeOption } from '@/types';

export const defaultSettings: ShopSettings = {
  shopName: 'Ahmad Tailors',
  shopAddress: 'Main Bazar, Burewala',
  shopPhone: '0300-1234567',
  shopEmail: 'contact@ahmadtailors.com',
  city: 'Burewala',
  logoUrl: null,

  theme: 'Light' as ThemeOption,
  currency: 'PKR' as CurrencyOption,
  dateFormat: 'YYYY-MM-DD' as DateFormatOption,
  defaultOrderSort: 'newest' as DefaultSortOption,

  receiptWidth: '80mm' as ReceiptWidthOption,
  receiptFooter: 'Thank you for visiting Ahmad Tailors.',
  showShopAddress: true,
  showShopPhone: true,
  showShopLogo: true,
  showPaymentSummary: true,
  showPaymentStatus: true,
  showWorkerName: true,

  customerReceiptShowName: true,
  customerReceiptShowAddress: true,
  customerReceiptShowPhone: true,
  customerReceiptShowOrderNumber: true,
  customerReceiptShowCustomerNumber: true,
  customerReceiptShowCustomerName: true,
  customerReceiptShowCustomerPhone: true,
  customerReceiptShowBookingDate: true,
  customerReceiptShowDeliveryDate: true,
  customerReceiptShowCategory: true,
  customerReceiptShowPriority: true,
  customerReceiptShowStatus: true,
  customerReceiptShowTotalAmount: true,
  customerReceiptShowDiscount: true,
  customerReceiptShowAdvance: true,
  customerReceiptShowRemainingBalance: true,
  customerReceiptShowFooterMessage: true,
};

interface SettingsContextValue {
  settings: ShopSettings;
  draftSettings: ShopSettings;
  loading: boolean;
  saving: boolean;
  hasUnsavedChanges: boolean;
  updateDraftSettings: (partial: Partial<ShopSettings>) => void;
  toggleTheme: () => Promise<void>;
  saveSettings: () => Promise<ShopSettings>;
  discardChanges: () => void;
  resetSettingsToDefault: () => Promise<ShopSettings>;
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
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await settingsService.getSettings();
      setSavedSettings(data);
      setDraftSettings(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load settings from database';
      toast.error('Unable to load settings', { description: msg });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  useEffect(() => {
    const isDark =
      draftSettings.theme === 'Dark' ||
      (draftSettings.theme === 'System' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [draftSettings.theme]);

  const hasUnsavedChanges = JSON.stringify(savedSettings) !== JSON.stringify(draftSettings);

  const updateDraftSettings = useCallback((partial: Partial<ShopSettings>) => {
    setDraftSettings((prev: ShopSettings) => ({ ...prev, ...partial }));
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextTheme: ThemeOption = draftSettings.theme === 'Dark' ? 'Light' : 'Dark';
    setDraftSettings((prev: ShopSettings) => ({ ...prev, theme: nextTheme }));
    try {
      const updated = await settingsService.updateSettings({ theme: nextTheme });
      setSavedSettings(updated);
      setDraftSettings(updated);
      toast.success(`Switched to ${nextTheme} Mode`);
    } catch {
      // Toast handled by service if error
    }
  }, [draftSettings.theme]);

  const saveSettings = useCallback(async (): Promise<ShopSettings> => {
    try {
      setSaving(true);
      const updated = await settingsService.updateSettings(draftSettings);
      setSavedSettings(updated);
      setDraftSettings(updated);
      toast.success('Settings saved successfully.');
      return updated;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save settings';
      toast.error('Save Failed', { description: msg });
      throw err;
    } finally {
      setSaving(false);
    }
  }, [draftSettings]);

  const discardChanges = useCallback(() => {
    setDraftSettings(savedSettings);
    toast.info('Unsaved changes discarded');
  }, [savedSettings]);

  const resetSettingsToDefault = useCallback(async (): Promise<ShopSettings> => {
    try {
      setSaving(true);
      const defaults = await settingsService.resetSettings();
      setSavedSettings(defaults);
      setDraftSettings(defaults);
      toast.success('Settings reset to factory defaults.');
      return defaults;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reset settings';
      toast.error('Reset Failed', { description: msg });
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings: savedSettings,
        draftSettings,
        loading,
        saving,
        hasUnsavedChanges,
        updateDraftSettings,
        toggleTheme,
        saveSettings,
        discardChanges,
        resetSettingsToDefault,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}
