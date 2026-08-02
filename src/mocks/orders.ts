import type { Order, OrderStatus, OrderPriority } from '@/types';
import { mockCustomers } from './customers';

const statuses: OrderStatus[] = ['Pending','In Progress','Ready','Delivered','Cancelled'];
const priorities: OrderPriority[] = ['Normal','Urgent','Express'];
const statusWeights = [35,25,15,20,5]; // % chance each

const fabricColors = ['Navy Blue','Black','Charcoal','Dark Brown','Ivory','White','Maroon','Bottle Green','Steel Grey','Camel'];
const fabricTypes = ['Wash & Wear','Lawn','Khaddar','Linen','Silk','Wool','Chiffon','Cotton','Polyester','Shamray'];
const designNotes = [
  'Single button closure. Lapel collar.','Double button. No pocket on chest.',
  'Full embroidery on collar and cuffs.','Plain with contrast lining.',
  'Slim fit with side vents.','Classic cut. No alterations.',
  'Matching waistcoat required.','Extra length +2 inches.',
];

// Category IDs from categories mock + their measurement templates
const categoryTemplates: Record<string, Record<string, number|string>> = {
  'cat-001': { Chest:42, Shoulder:17, 'Arm Length':24, Neck:15, Waist:36, Hip:40, 'Pocket Style':'single', 'Collar Style':'normal' },
  'cat-002': { Chest:40, Shoulder:16, 'Kameez Length':42, Sleeve:23, Neck:14, 'Shalwar Length':40, 'Shalwar Width':20, 'Collar Style':'round' },
  'cat-003': { Waist:34, Hip:38, Thigh:22, Knee:16, Length:40, 'Bottom Width':8, 'Pant Style':'straight' },
  'cat-004': { Chest:42, Shoulder:17, Length:50, 'Arm Length':24, Neck:15, Waist:36, 'Embroidery Style':'half' },
  'cat-005': { Chest:40, Shoulder:16, Length:24, Waist:34 },
  'sub-001': { Chest:40, Shoulder:16, Waist:32, Hip:36 },
  'sub-002': { Chest:42, Shoulder:17, Waist:36, 'Jacket Length':30 },
  'sub-003': { Chest:38, Shoulder:15, Length:40, Sleeve:22, Waist:32, Hip:36 },
};

const categoryNames: Record<string, string> = {
  'cat-001':'Suit','cat-002':'Shalwar Kameez','cat-003':'Pant',
  'cat-004':'Sherwani','cat-005':'Ladies Wear','sub-001':'Slim Fit Suit',
  'sub-002':'Three Piece Suit','sub-003':'Ladies Suit',
};
const catIds = Object.keys(categoryTemplates);

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random()*arr.length)]; }
function pickWeighted(arr: OrderStatus[], weights: number[]): OrderStatus {
  const total = weights.reduce((a,b)=>a+b,0);
  let r = Math.random()*total;
  for(let i=0;i<arr.length;i++){ r-=weights[i]; if(r<=0) return arr[i]; }
  return arr[0];
}
function addDays(base: string, days: number) {
  const d = new Date(base); d.setDate(d.getDate()+days); return d.toISOString().split('T')[0];
}
function subtractDays(days: number) {
  const d = new Date(); d.setDate(d.getDate()-days); return d.toISOString().split('T')[0];
}

let orderCounter = 1;

export const mockOrders: Order[] = Array.from({ length: 100 }, (_, i) => {
  const customer = mockCustomers[i % mockCustomers.length];
  const catId = pick(catIds);
  const bookingDate = subtractDays(Math.floor(Math.random()*180));
  const deliveryDays = Math.floor(7+Math.random()*21);
  const deliveryDate = addDays(bookingDate, deliveryDays);
  const status = pickWeighted(statuses, statusWeights);
  const total = Math.floor(2000+Math.random()*18000);
  const advance = Math.floor(total * (0.3+Math.random()*0.5));
  const discount = Math.random()>0.7 ? Math.floor(100+Math.random()*500) : 0;
  const num = String(orderCounter++).padStart(4,'0');

  // Add slight variation to measurements
  const baseMeasurements = { ...(categoryTemplates[catId] ?? {}) };
  const measurements: Record<string,number|string> = {};
  for(const [k,v] of Object.entries(baseMeasurements)){
    if(typeof v === 'number') measurements[k] = v + Math.floor((Math.random()-0.5)*4);
    else measurements[k] = v;
  }

  return {
    id: `ord-${String(i+1).padStart(4,'0')}`,
    orderNumber: `ORD-2024-${num}`,
    customerId: customer.id,
    customerName: customer.name,
    customerPhone: customer.phone,
    categoryId: catId,
    categoryName: categoryNames[catId] ?? catId,
    measurements,
    bookingDate,
    deliveryDate,
    priority: pick(priorities),
    status,
    totalAmount: total,
    advancePaid: advance,
    discount,
    designNotes: Math.random()>0.5 ? pick(designNotes) : undefined,
    fabricColor: Math.random()>0.4 ? pick(fabricColors) : undefined,
    fabricType: Math.random()>0.4 ? pick(fabricTypes) : undefined,
    createdAt: bookingDate,
    updatedAt: bookingDate,
  };
});
