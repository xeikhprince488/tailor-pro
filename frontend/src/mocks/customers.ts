import type { Customer } from '@/types';

const firstNames = ['Muhammad','Ahmed','Ali','Hassan','Usman','Bilal','Imran','Asif','Zain','Hamza','Fahad','Umer','Tariq','Shahid','Kamran','Ayesha','Fatima','Zainab','Maryam','Sana','Hina','Nadia','Rida','Amna','Waleed','Salman','Faisal','Adnan','Junaid','Awais','Nabeel','Raza','Taha','Waqar','Kashif','Nadeem','Rizwan','Shehbaz','Yasir','Ahsan','Saad','Naeem','Zahid','Waseem','Shoaib'];
const lastNames = ['Khan','Ahmed','Malik','Qureshi','Butt','Chaudhry','Iqbal','Cheema','Shah','Siddiqui','Ansari','Mirza','Sheikh','Rizvi','Hashmi','Baig','Abbasi','Javed','Arshad','Nawaz'];
const cities = ['Lahore','Karachi','Islamabad','Rawalpindi','Faisalabad','Multan','Gujranwala','Sialkot','Gujrat','Peshawar'];
const areas = ['Model Town','Gulberg III','DHA Phase 4','Johar Town','Bahria Town','Garden Town','Township','Allama Iqbal Town','Wapda Town','Cantt'];
const refs = ['Walk-in','Friend Referral','Social Media','Returning Customer','Family Referral','Online','Local Advertisement'];

function phone() { return `03${Math.floor(10+Math.random()*89)}${Math.floor(1000000+Math.random()*9000000)}`; }
function date(daysAgo: number) { const d = new Date(); d.setDate(d.getDate()-daysAgo); return d.toISOString().split('T')[0]; }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random()*arr.length)]; }

export const mockCustomers: Customer[] = Array.from({ length: 50 }, (_, i) => {
  const fn = pick(firstNames);
  const ln = pick(lastNames);
  const lastVisitDays = Math.floor(Math.random() * 90);
  return {
    id: `cust-${String(i+1).padStart(3,'0')}`,
    customerNumber: i + 1,          // sequential 1-50
    name: `${fn} ${ln}`,
    phone: phone(),
    alternativePhone: Math.random() > 0.6 ? phone() : undefined,
    email: Math.random() > 0.7 ? `${fn.toLowerCase()}.${ln.toLowerCase()}@gmail.com` : undefined,
    address: `${Math.floor(10+Math.random()*990)} ${pick(areas)}, ${pick(cities)}`,
    city: pick(cities),
    reference: Math.random() > 0.4 ? pick(refs) : undefined,
    notes: Math.random() > 0.7 ? 'Prefers slim fit. Allergic to synthetic fabric.' : undefined,
    createdAt: date(Math.floor(30+Math.random()*720)),
    lastVisit: date(lastVisitDays),
  };
});
