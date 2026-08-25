export function formatCustomerNumber(num: number): string {
  return `CUS-${String(num).padStart(4, '0')}`;
}

export function formatWorkerId(num: number): string {
  return `WRK-${String(num).padStart(4, '0')}`;
}

export function formatOrderNumber(num: number | string, year: number = 2026): string {
  if (typeof num === 'string') {
    if (num.startsWith('ORD-')) return num;
    const extracted = parseInt(num.replace(/\D/g, ''), 10);
    if (!isNaN(extracted)) return `ORD-${year}-${String(extracted).padStart(4, '0')}`;
    return num;
  }
  return `ORD-${year}-${String(num).padStart(4, '0')}`;
}

export function formatCurrency(amount: number | null | undefined, currency: string = 'PKR'): string {
  const val = amount || 0;
  const numStr = val.toLocaleString();

  switch (currency.toUpperCase()) {
    case 'PKR':
      return `Rs ${numStr}`;
    case 'USD':
      return `$${numStr}`;
    case 'EUR':
      return `€${numStr}`;
    case 'GBP':
      return `£${numStr}`;
    case 'INR':
      return `₹${numStr}`;
    case 'AED':
      return `AED ${numStr}`;
    case 'SAR':
      return `SAR ${numStr}`;
    default:
      return `${currency} ${numStr}`;
  }
}

export function formatDate(dateInput: string | Date | null | undefined, dateFormat: string = 'YYYY-MM-DD'): string {
  if (!dateInput) return '';

  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) {
    return String(dateInput);
  }

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');

  switch (dateFormat) {
    case 'DD/MM/YYYY':
      return `${day}/${month}/${year}`;
    case 'MM/DD/YYYY':
      return `${month}/${day}/${year}`;
    case 'YYYY-MM-DD':
    default:
      return `${year}-${month}-${day}`;
  }
}
