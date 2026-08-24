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
