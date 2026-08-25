export type CurrencyOption = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'INR' | 'AED' | 'SAR';
export type DateFormatOption = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
export type ReceiptWidthOption = '80mm' | '58mm';
export type DefaultSortOption = 'newest' | 'oldest' | 'orderNumberAsc' | 'orderNumberDesc';
export type ThemeOption = 'Light' | 'Dark' | 'System';

export interface ShopSettings {
  // 1. Shop Info
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  shopEmail: string;
  city: string;
  logoUrl?: string | null;

  // 2. Application Preferences
  theme: ThemeOption;
  currency: CurrencyOption;
  dateFormat: DateFormatOption;
  defaultOrderSort: DefaultSortOption;

  // 3. Receipt Settings
  receiptWidth: ReceiptWidthOption;
  receiptFooter: string;
  showShopAddress: boolean;
  showShopPhone: boolean;
  showShopLogo: boolean;
  showPaymentSummary: boolean;
  showPaymentStatus: boolean;
  showWorkerName: boolean;

  // Customer receipt specific toggles
  customerReceiptShowName: boolean;
  customerReceiptShowAddress: boolean;
  customerReceiptShowPhone: boolean;
  customerReceiptShowOrderNumber: boolean;
  customerReceiptShowCustomerNumber: boolean;
  customerReceiptShowCustomerName: boolean;
  customerReceiptShowCustomerPhone: boolean;
  customerReceiptShowBookingDate: boolean;
  customerReceiptShowDeliveryDate: boolean;
  customerReceiptShowCategory: boolean;
  customerReceiptShowPriority: boolean;
  customerReceiptShowStatus: boolean;
  customerReceiptShowTotalAmount: boolean;
  customerReceiptShowDiscount: boolean;
  customerReceiptShowAdvance: boolean;
  customerReceiptShowRemainingBalance: boolean;
  customerReceiptShowFooterMessage: boolean;
}

export type UpdateSettingsInput = Partial<ShopSettings>;
