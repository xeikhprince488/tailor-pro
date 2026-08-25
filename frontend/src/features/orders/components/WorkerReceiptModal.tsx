import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { X, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { useOrdersContext } from '../context/OrdersContext';
import { useSettingsContext } from '@/features/settings/context/SettingsContext';
import { formatCustomerNumber } from '@/utils/formatters';
import type { Order, Receipt } from '@/types';

interface WorkerReceiptModalProps {
  order?: Order;
  receipt?: Receipt;
  onClose: () => void;
}

export function WorkerReceiptModal({ order, receipt, onClose }: WorkerReceiptModalProps) {
  const { logTimelineEvent } = useOrdersContext();
  const { settings } = useSettingsContext();
  const loggedRef = useRef(false);

  // Derive values from receipt snapshot or fallback to order prop
  const snap = receipt?.snapshot;

  const orderId = snap?.orderId || order?.id || '';
  const orderNumber = snap?.orderNumber || order?.orderNumber || '';
  const customerNumber = snap?.customerNumber ?? order?.customerNumber ?? 0;
  const customerName = snap?.customerName || order?.customerName || '';
  const categoryName = snap?.categoryName || order?.categoryName || '';
  const workerIdCode = snap?.workerId || order?.workerCode || 'WRK-0001';
  const workerName = snap?.workerName || order?.workerName || 'Assigned Tailor';
  const bookingDate = snap?.bookingDate || order?.bookingDate || '';
  const deliveryDate = snap?.deliveryDate || order?.deliveryDate || '';
  const assignedAt = snap?.assignedAt ? new Date(snap.assignedAt).toLocaleDateString() : order?.assignedAt || bookingDate;
  const receiptNum = receipt?.receiptNumber || 'NEW';
  const designNotes = snap?.designNotes || order?.designNotes || '';
  const specialInstructions = snap?.specialInstructions || order?.specialInstructions || '';
  const notes = snap?.notes || order?.otherInstructions || '';
  const paymentStatus = snap?.paymentStatus || order?.paymentStatus || 'UNPAID';

  // Measurements snapshot
  const measurements: Array<{ name: string; value: string; unit?: string }> = snap?.measurements
    ? snap.measurements
    : order?.measurements
    ? Object.entries(order.measurements).map(([k, v]) => ({ name: k, value: String(v) }))
    : [];

  const shopName = snap?.shopInfo?.name || settings.shopName || 'TAILOR PRO';
  const shopAddress = snap?.shopInfo?.address || settings.shopAddress || '';
  const shopPhone = snap?.shopInfo?.phone || settings.shopPhone || '';
  const logoUrl = snap?.shopInfo?.logoUrl || settings.logoUrl;

  useEffect(() => {
    if (!loggedRef.current && orderId) {
      loggedRef.current = true;
      logTimelineEvent(orderId, 'Worker Receipt Printed', `Worker Receipt (${receiptNum}) for ${workerName} printed`);
    }
  }, [orderId, receiptNum, workerName, logTimelineEvent]);

  const handlePrint = () => {
    toast.success(`Printing Worker Slip for ${workerName}...`);
    window.print();
  };

  const containerWidthClass = settings.receiptWidth === '58mm' ? 'max-w-[340px]' : 'max-w-md';

  return (
    <>
      {/* Print CSS for Thermal Printer Isolation */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-worker-receipt, #printable-worker-receipt * {
            visibility: visible !important;
          }
          #printable-worker-receipt {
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
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 flex-shrink-0 no-print">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-slate-800 text-white font-semibold text-xs flex items-center justify-center">
                WRK
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 text-xs">Worker / Stitcher Receipt</h3>
                <p className="text-[10px] text-slate-400 font-normal">{settings.receiptWidth} Workshop Slip ({receiptNum})</p>
              </div>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={17} /></button>
          </div>

          {/* Printable Worker Receipt Content */}
          <div id="printable-worker-receipt" className="flex-1 overflow-y-auto p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3 font-mono text-xs text-slate-800">
            {/* Header */}
            <div className="text-center border-b border-slate-200 pb-2 space-y-0.5">
              {settings.showShopLogo && logoUrl && (
                <img src={logoUrl} alt="Logo" className="w-9 h-9 object-contain mx-auto mb-1 rounded-lg" />
              )}
              <p className="font-bold text-sm text-slate-800 tracking-wider uppercase">
                {shopName}
              </p>
              {settings.showShopAddress && shopAddress && (
                <p className="text-[10px] text-slate-500 font-sans">{shopAddress}</p>
              )}
              {settings.showShopPhone && shopPhone && (
                <p className="text-[10px] text-slate-500 font-sans">Ph: {shopPhone}</p>
              )}
              <div className="pt-1 border-t border-dashed border-slate-200 mt-1">
                <p className="text-xs font-bold text-slate-800 font-sans tracking-wide">
                  WORKER / STITCHER RECEIPT
                </p>
                <p className="text-[10px] text-slate-500 font-sans">Receipt #: {receiptNum}</p>
              </div>
            </div>

            {/* Order & Assigned Worker Info */}
            <div className="space-y-1 border-b border-slate-200 pb-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Order #:</span>
                <span className="font-bold text-[#0D3791]">{orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer #:</span>
                <span className="font-bold text-[#0D3791]">{formatCustomerNumber(customerNumber)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer Name:</span>
                <span className="font-semibold">{customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Category:</span>
                <span className="font-semibold">{categoryName}</span>
              </div>
              {settings.showWorkerName !== false && (
                <div className="flex justify-between bg-blue-50/80 p-1 rounded font-sans text-xs">
                  <span className="text-slate-600 font-medium">Assigned Worker:</span>
                  <span className="font-bold text-[#0D3791]">{workerName} ({workerIdCode})</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Assignment Date:</span>
                <span>{assignedAt}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Booking Date:</span>
                <span>{bookingDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Date:</span>
                <span className="font-bold text-amber-700">{deliveryDate}</span>
              </div>
              {settings.showPaymentStatus !== false && (
                <div className="flex justify-between text-[11px] font-sans pt-0.5">
                  <span className="text-slate-500">Payment Status:</span>
                  <span className="font-semibold text-slate-700">{paymentStatus}</span>
                </div>
              )}
            </div>

            {/* Measurements Section */}
            {measurements.length > 0 && (
              <div className="space-y-1 border-b border-slate-200 pb-2 font-sans">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Stitching Measurements</p>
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

            {/* Design & Instructions */}
            {(designNotes || specialInstructions || notes) && (
              <div className="space-y-1 font-sans text-xs pt-0.5">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Instructions & Design</p>
                {designNotes && <p className="text-slate-700"><span className="font-medium text-slate-500">Design:</span> {designNotes}</p>}
                {specialInstructions && <p className="text-slate-700"><span className="font-medium text-slate-500">Special:</span> {specialInstructions}</p>}
                {notes && <p className="text-slate-700"><span className="font-medium text-slate-500">Notes:</span> {notes}</p>}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex gap-2 pt-1 flex-shrink-0 no-print">
            <button onClick={handlePrint} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-slate-800 text-white rounded-xl font-medium text-xs hover:bg-slate-900 transition-all shadow-xs">
              <Printer size={14} /> Print Worker Slip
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
