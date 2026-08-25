import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '../context/OrdersContext';
import { useSettingsContext } from '@/features/settings/context/SettingsContext';
import { formatCustomerNumber, formatCurrency } from '@/utils/formatters';
import type { Order, Receipt } from '@/types';

interface CustomerReceiptModalProps {
  order?: Order;
  receipt?: Receipt;
  onClose: () => void;
}

export function CustomerReceiptModal({ order, receipt, onClose }: CustomerReceiptModalProps) {
  const { logTimelineEvent } = useOrdersContext();
  const { settings } = useSettingsContext();
  const loggedRef = useRef(false);

  // Derive display values from receipt snapshot (if provided) or fallback to live order
  const snap = receipt?.snapshot;

  const orderId = snap?.orderId || order?.id || '';
  const orderNumber = snap?.orderNumber || order?.orderNumber || '';
  const customerNumber = snap?.customerNumber ?? order?.customerNumber ?? 0;
  const customerName = snap?.customerName || order?.customerName || '';
  const customerPhone = snap?.customerPhone || order?.customerPhone || '';
  const categoryName = snap?.categoryName || order?.categoryName || '';
  const bookingDate = snap?.bookingDate || order?.bookingDate || '';
  const deliveryDate = snap?.deliveryDate || order?.deliveryDate || '';
  const priority = snap?.priority || order?.priority || 'Normal';
  const status = snap?.status || order?.status || 'Pending';
  const receiptNum = receipt?.receiptNumber || 'NEW';

  // Measurements
  const measurements: Array<{ name: string; value: string; unit?: string }> = snap?.measurements
    ? snap.measurements
    : order?.measurements
    ? Object.entries(order.measurements).map(([k, v]) => ({ name: k, value: String(v) }))
    : [];

  // Payment summary
  const totalAmount = snap?.paymentSummary?.totalAmount ?? order?.totalAmount ?? 0;
  const advancePaid = snap?.paymentSummary?.advancePaid ?? order?.advancePaid ?? 0;
  const discount = snap?.paymentSummary?.discount ?? order?.discount ?? 0;
  const remainingBalance = snap?.paymentSummary?.remainingBalance ?? Math.max(0, totalAmount - advancePaid - discount);
  const paymentStatus = snap?.paymentSummary?.paymentStatus ?? order?.paymentStatus ?? 'UNPAID';

  // Shop info
  const shopName = snap?.shopInfo?.name || settings.shopName || 'TAILOR PRO';
  const shopAddress = snap?.shopInfo?.address || settings.shopAddress || '';
  const shopPhone = snap?.shopInfo?.phone || settings.shopPhone || '';
  const shopCity = snap?.shopInfo?.city || settings.city || 'Burewala';
  const logoUrl = snap?.shopInfo?.logoUrl || settings.logoUrl;

  useEffect(() => {
    if (!loggedRef.current && orderId) {
      loggedRef.current = true;
      logTimelineEvent(orderId, 'Customer Receipt Printed', `Customer Receipt (${receiptNum}) viewed/printed`);
    }
  }, [orderId, receiptNum, logTimelineEvent]);

  const handlePrint = () => {
    toast.success('Printing Customer Receipt...');
    window.print();
  };

  const containerWidthClass = settings.receiptWidth === '58mm' ? 'max-w-[340px]' : 'max-w-md';

  return (
    <>
      {/* Print CSS to isolate thermal receipt during window.print() */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-customer-receipt, #printable-customer-receipt * {
            visibility: visible !important;
          }
          #printable-customer-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 80mm !important;
            padding: 8px !important;
            margin: 0 !important;
            background: white !important;
            color: black !important;
            font-family: monospace !important;
            font-size: 11px !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Backdrop */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] no-print" onClick={onClose} />

      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-[71] flex items-center justify-center p-4" onClick={onClose}>
        <div className={`bg-white rounded-2xl w-full ${containerWidthClass} p-5 shadow-2xl space-y-3.5 max-h-[90vh] flex flex-col font-sans transition-all`} onClick={(e) => e.stopPropagation()}>
          
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 flex-shrink-0 no-print">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#0D3791] text-white font-semibold text-xs flex items-center justify-center overflow-hidden">
                {logoUrl ? (
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <span>{shopName.substring(0, 2).toUpperCase()}</span>
                )}
              </div>
              <div>
                <h3 className="font-semibold text-[#0D3791] text-xs">Customer Receipt ({receiptNum})</h3>
                <p className="text-[10px] text-slate-400 font-normal">{settings.receiptWidth} Thermal Slip</p>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={17} /></button>
          </div>

          {/* Printable Receipt Container */}
          <div id="printable-customer-receipt" className="flex-1 overflow-y-auto p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3 font-mono text-xs text-slate-800">
            
            {/* Shop Header */}
            <div className="text-center border-b border-slate-200 pb-2.5 space-y-0.5">
              {settings.showShopLogo && logoUrl && (
                <img src={logoUrl} alt="Shop Logo" className="w-10 h-10 object-contain mx-auto mb-1 rounded-lg" />
              )}
              <p className="font-bold text-sm text-[#0D3791] tracking-wider uppercase">
                {shopName}
              </p>
              {settings.showShopAddress && shopAddress && (
                <p className="text-[10px] text-slate-500 font-sans">{shopAddress}{shopCity ? `, ${shopCity}` : ''}</p>
              )}
              {settings.showShopPhone && shopPhone && (
                <p className="text-[10px] text-slate-500 font-sans">Ph: {shopPhone}</p>
              )}
              
              <div className="pt-1.5 border-t border-dashed border-slate-200 mt-1">
                <p className="text-xs font-bold text-slate-800 font-sans tracking-wide">
                  CUSTOMER RECEIPT
                </p>
                <p className="text-[10px] text-slate-500 font-sans">Receipt #: {receiptNum}</p>
              </div>
            </div>

            {/* Order & Customer Info */}
            <div className="space-y-1 border-b border-slate-200 pb-2">
              {settings.customerReceiptShowOrderNumber !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Order #:</span>
                  <span className="font-bold text-[#0D3791]">{orderNumber}</span>
                </div>
              )}
              {settings.customerReceiptShowCustomerNumber !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer #:</span>
                  <span className="font-bold text-[#0D3791]">{formatCustomerNumber(customerNumber)}</span>
                </div>
              )}
              {settings.customerReceiptShowCustomerName !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer:</span>
                  <span className="font-semibold">{customerName}</span>
                </div>
              )}
              {settings.customerReceiptShowCustomerPhone !== false && customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span>{customerPhone}</span>
                </div>
              )}
              {settings.customerReceiptShowCategory !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Category:</span>
                  <span className="font-semibold">{categoryName}</span>
                </div>
              )}
              {settings.customerReceiptShowBookingDate !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Date:</span>
                  <span>{bookingDate}</span>
                </div>
              )}
              {settings.customerReceiptShowDeliveryDate !== false && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery Date:</span>
                  <span className="font-bold text-amber-700">{deliveryDate}</span>
                </div>
              )}
            </div>

            {/* Measurements Section */}
            {measurements.length > 0 && (
              <div className="space-y-1 border-b border-slate-200 pb-2 font-sans">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Measurements Snapshot</p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs font-mono">
                  {measurements.map((m, idx) => (
                    <div key={idx} className="flex justify-between border-b border-slate-100 py-0.5">
                      <span className="text-slate-500">{m.name}:</span>
                      <span className="font-bold text-slate-800">{m.value} {m.unit || ''}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Payment Section */}
            {settings.showPaymentSummary !== false && (
              <div className="space-y-1 border-b border-slate-200 pb-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-sans mb-1">Payment Summary</p>
                {settings.customerReceiptShowTotalAmount !== false && (
                  <div className="flex justify-between">
                    <span>Total Amount:</span>
                    <span className="font-semibold">{formatCurrency(totalAmount, settings.currency)}</span>
                  </div>
                )}
                {settings.customerReceiptShowDiscount !== false && discount > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Discount:</span>
                    <span>- {formatCurrency(discount, settings.currency)}</span>
                  </div>
                )}
                {settings.customerReceiptShowAdvance !== false && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Paid Amount:</span>
                    <span>{formatCurrency(advancePaid, settings.currency)}</span>
                  </div>
                )}
                {settings.customerReceiptShowRemainingBalance !== false && (
                  <div className="flex justify-between text-red-600 font-bold text-xs pt-1 border-t border-dashed border-slate-200">
                    <span>Remaining:</span>
                    <span>{formatCurrency(remainingBalance, settings.currency)}</span>
                  </div>
                )}
                {settings.showPaymentStatus !== false && (
                  <div className="flex justify-between text-[11px] font-sans pt-0.5">
                    <span className="text-slate-500">Payment Status:</span>
                    <span className="font-semibold text-[#0D3791]">{paymentStatus}</span>
                  </div>
                )}
              </div>
            )}

            {/* Footer */}
            {settings.customerReceiptShowFooterMessage !== false && (
              <div className="text-center pt-1 text-[10px] text-slate-500 font-sans space-y-0.5">
                <p className="font-semibold text-slate-700">{settings.receiptFooter || 'Thank you for choosing us!'}</p>
                <p>Please present this customer receipt upon collection.</p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-1 flex-shrink-0 no-print">
            <button onClick={handlePrint} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-[#0D3791] text-white rounded-xl font-medium text-xs hover:bg-[#0a2a6e] transition-all shadow-xs">
              <Printer size={14} /> Print Customer Receipt
            </button>
            <button onClick={onClose} className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-medium text-xs hover:bg-slate-50">
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
