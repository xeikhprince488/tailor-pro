import { prisma } from '../config/prisma.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import type {
  ShopSettings,
  UpdateSettingsInput,
  CurrencyOption,
  DateFormatOption,
  ReceiptWidthOption,
  DefaultSortOption,
} from '../types/settings.types.js';

export const ALLOWED_CURRENCIES: CurrencyOption[] = ['PKR', 'USD', 'EUR', 'GBP', 'INR', 'AED', 'SAR'];
export const ALLOWED_DATE_FORMATS: DateFormatOption[] = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY'];
export const ALLOWED_RECEIPT_WIDTHS: ReceiptWidthOption[] = ['80mm', '58mm'];
export const ALLOWED_DEFAULT_SORTS: DefaultSortOption[] = ['newest', 'oldest', 'orderNumberAsc', 'orderNumberDesc'];
export const ALLOWED_THEMES: Array<'Light' | 'Dark' | 'System'> = ['Light', 'Dark', 'System'];

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'Ahmad Tailors',
  shopAddress: 'Main Bazar, Burewala',
  shopPhone: '0300-1234567',
  shopEmail: 'info-[#0D3791]@tailors.com',
  city: 'Burewala',
  logoUrl: null,

  theme: 'Light',
  currency: 'PKR',
  dateFormat: 'YYYY-MM-DD',
  defaultOrderSort: 'newest',

  receiptWidth: '80mm',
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

export class SettingsService {
  /**
   * Helper to parse string values from DB back into typed ShopSettings
   */
  private parseSettingValue(key: keyof ShopSettings, val: string): unknown {
    const defaultVal = DEFAULT_SETTINGS[key];
    if (typeof defaultVal === 'boolean') {
      return val === 'true';
    }
    if (val === 'null' || val === 'undefined') return null;
    return val;
  }

  /**
   * Get complete shop settings (combines DB records with defaults)
   */
  async getSettings(): Promise<ShopSettings> {
    const records = await prisma.settings.findMany();
    const settingsMap: Record<string, string> = {};
    records.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    const result: Partial<ShopSettings> = {};
    (Object.keys(DEFAULT_SETTINGS) as Array<keyof ShopSettings>).forEach((key) => {
      if (settingsMap[key] !== undefined) {
        (result as Record<string, unknown>)[key] = this.parseSettingValue(key, settingsMap[key]);
      } else {
        (result as Record<string, unknown>)[key] = DEFAULT_SETTINGS[key];
      }
    });

    return result as ShopSettings;
  }

  /**
   * Validate settings updates
   */
  private validateInput(data: UpdateSettingsInput): void {
    if (data.shopName !== undefined) {
      if (typeof data.shopName !== 'string' || data.shopName.trim().length === 0) {
        throw new AppError('Shop name cannot be empty', ErrorCode.VALIDATION_ERROR, 400);
      }
      if (data.shopName.length > 100) {
        throw new AppError('Shop name cannot exceed 100 characters', ErrorCode.VALIDATION_ERROR, 400);
      }
    }

    if (data.shopAddress !== undefined && data.shopAddress !== null) {
      if (typeof data.shopAddress === 'string' && data.shopAddress.length > 250) {
        throw new AppError('Shop address cannot exceed 250 characters', ErrorCode.VALIDATION_ERROR, 400);
      }
    }

    if (data.shopPhone !== undefined && data.shopPhone !== null) {
      if (typeof data.shopPhone === 'string' && data.shopPhone.length > 50) {
        throw new AppError('Shop phone cannot exceed 50 characters', ErrorCode.VALIDATION_ERROR, 400);
      }
    }

    if (data.shopEmail !== undefined && data.shopEmail !== null && data.shopEmail.trim() !== '') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(data.shopEmail)) {
        throw new AppError('Invalid shop email format', ErrorCode.VALIDATION_ERROR, 400);
      }
    }

    if (data.theme !== undefined) {
      if (!ALLOWED_THEMES.includes(data.theme)) {
        throw new AppError(
          `Invalid theme option. Allowed options: ${ALLOWED_THEMES.join(', ')}`,
          ErrorCode.VALIDATION_ERROR,
          400
        );
      }
    }

    if (data.currency !== undefined) {
      if (!ALLOWED_CURRENCIES.includes(data.currency)) {
        throw new AppError(
          `Invalid currency. Allowed currencies: ${ALLOWED_CURRENCIES.join(', ')}`,
          ErrorCode.VALIDATION_ERROR,
          400
        );
      }
    }

    if (data.dateFormat !== undefined) {
      if (!ALLOWED_DATE_FORMATS.includes(data.dateFormat)) {
        throw new AppError(
          `Invalid date format. Allowed formats: ${ALLOWED_DATE_FORMATS.join(', ')}`,
          ErrorCode.VALIDATION_ERROR,
          400
        );
      }
    }

    if (data.receiptWidth !== undefined) {
      if (!ALLOWED_RECEIPT_WIDTHS.includes(data.receiptWidth)) {
        throw new AppError(
          `Invalid receipt width. Allowed widths: ${ALLOWED_RECEIPT_WIDTHS.join(', ')}`,
          ErrorCode.VALIDATION_ERROR,
          400
        );
      }
    }

    if (data.defaultOrderSort !== undefined) {
      if (!ALLOWED_DEFAULT_SORTS.includes(data.defaultOrderSort)) {
        throw new AppError(
          `Invalid default order sort option. Allowed options: ${ALLOWED_DEFAULT_SORTS.join(', ')}`,
          ErrorCode.VALIDATION_ERROR,
          400
        );
      }
    }

    if (data.receiptFooter !== undefined && data.receiptFooter !== null) {
      if (typeof data.receiptFooter === 'string' && data.receiptFooter.length > 200) {
        throw new AppError('Receipt footer text cannot exceed 200 characters', ErrorCode.VALIDATION_ERROR, 400);
      }
    }
  }

  /**
   * Update shop settings (Whitelisted fields only)
   */
  async updateSettings(data: UpdateSettingsInput): Promise<ShopSettings> {
    this.validateInput(data);

    const validKeys = Object.keys(DEFAULT_SETTINGS) as Array<keyof ShopSettings>;
    const updatesToPerform: Array<{ key: string; value: string }> = [];

    for (const key of validKeys) {
      if (data[key] !== undefined) {
        const val = data[key];
        const valStr = val === null || val === undefined ? '' : String(val);
        updatesToPerform.push({ key, value: valStr });
      }
    }

    if (updatesToPerform.length === 0) {
      return this.getSettings();
    }

    // Atomic transaction upserts
    await prisma.$transaction(
      updatesToPerform.map((item) =>
        prisma.settings.upsert({
          where: { key: item.key },
          update: { value: item.value, category: 'general' },
          create: { key: item.key, value: item.value, category: 'general' },
        })
      )
    );

    logger.info(`Updated ${updatesToPerform.length} shop settings in SQLite database`);
    return this.getSettings();
  }

  /**
   * Reset settings back to safe factory defaults
   */
  async resetToDefaults(): Promise<ShopSettings> {
    await this.updateSettings(DEFAULT_SETTINGS);
    logger.info('Reset shop settings to factory defaults');
    return this.getSettings();
  }
}

export const settingsService = new SettingsService();
