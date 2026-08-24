import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding local SQLite Database for Tailor Shop System...');

  // Clear existing database tables
  await prisma.orderHistory.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.workerAssignment.deleteMany();
  await prisma.orderMeasurement.deleteMany();
  await prisma.order.deleteMany();
  await prisma.measurement.deleteMany();
  await prisma.category.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.worker.deleteMany();
  await prisma.settings.deleteMany();

  // 1. Seed Categories & Measurements
  console.log('📦 Seeding Categories & Measurement fields...');
  const suitCat = await prisma.category.create({
    data: {
      name: 'Suit',
      description: 'Formal two or three piece suits for men',
      status: 'Active',
      measurements: {
        create: [
          { name: 'Chest', valueType: 'NUMBER', unit: 'inches', sortOrder: 1 },
          { name: 'Shoulder', valueType: 'NUMBER', unit: 'inches', sortOrder: 2 },
          { name: 'Arm Length', valueType: 'NUMBER', unit: 'inches', sortOrder: 3 },
          { name: 'Neck', valueType: 'NUMBER', unit: 'inches', sortOrder: 4 },
          { name: 'Waist', valueType: 'NUMBER', unit: 'inches', sortOrder: 5 },
          { name: 'Hip', valueType: 'NUMBER', unit: 'inches', sortOrder: 6 },
          { name: 'Pocket Style', valueType: 'OPTION', options: 'Single,Double,Hidden', sortOrder: 7 },
          { name: 'Collar Style', valueType: 'OPTION', options: 'Normal,Chinese,Round', sortOrder: 8 },
        ],
      },
    },
  });

  const kameezCat = await prisma.category.create({
    data: {
      name: 'Shalwar Kameez',
      description: 'Traditional Pakistani shalwar kameez for men',
      status: 'Active',
      measurements: {
        create: [
          { name: 'Chest', valueType: 'NUMBER', unit: 'inches', sortOrder: 1 },
          { name: 'Shoulder', valueType: 'NUMBER', unit: 'inches', sortOrder: 2 },
          { name: 'Kameez Length', valueType: 'NUMBER', unit: 'inches', sortOrder: 3 },
          { name: 'Sleeve', valueType: 'NUMBER', unit: 'inches', sortOrder: 4 },
          { name: 'Neck', valueType: 'NUMBER', unit: 'inches', sortOrder: 5 },
          { name: 'Shalwar Length', valueType: 'NUMBER', unit: 'inches', sortOrder: 6 },
          { name: 'Shalwar Width', valueType: 'NUMBER', unit: 'inches', sortOrder: 7 },
        ],
      },
    },
  });

  const pantCat = await prisma.category.create({
    data: {
      name: 'Pant',
      description: 'Formal and casual trouser measurements',
      status: 'Active',
      measurements: {
        create: [
          { name: 'Waist', valueType: 'NUMBER', unit: 'inches', sortOrder: 1 },
          { name: 'Hip', valueType: 'NUMBER', unit: 'inches', sortOrder: 2 },
          { name: 'Thigh', valueType: 'NUMBER', unit: 'inches', sortOrder: 3 },
          { name: 'Knee', valueType: 'NUMBER', unit: 'inches', sortOrder: 4 },
          { name: 'Length', valueType: 'NUMBER', unit: 'inches', sortOrder: 5 },
          { name: 'Bottom Width', valueType: 'NUMBER', unit: 'inches', sortOrder: 6 },
        ],
      },
    },
  });

  const sherwaniCat = await prisma.category.create({
    data: {
      name: 'Sherwani',
      description: 'Traditional ceremonial long coat for weddings',
      status: 'Active',
      measurements: {
        create: [
          { name: 'Chest', valueType: 'NUMBER', unit: 'inches', sortOrder: 1 },
          { name: 'Shoulder', valueType: 'NUMBER', unit: 'inches', sortOrder: 2 },
          { name: 'Length', valueType: 'NUMBER', unit: 'inches', sortOrder: 3 },
          { name: 'Arm Length', valueType: 'NUMBER', unit: 'inches', sortOrder: 4 },
          { name: 'Neck', valueType: 'NUMBER', unit: 'inches', sortOrder: 5 },
          { name: 'Waist', valueType: 'NUMBER', unit: 'inches', sortOrder: 6 },
        ],
      },
    },
  });

  // 2. Seed Customers (NO customer photos!)
  console.log('👤 Seeding Customers...');
  const customer1 = await prisma.customer.create({
    data: {
      customerNumber: 'CUS-0001',
      customerSeq: 1,
      name: 'Muhammad Ali',
      phone: '+92 300 9876543',
      alternativePhone: '+92 321 5551234',
      email: 'ali@example.com',
      address: 'House #45, Block C, Model Town',
      city: 'Lahore',
      reference: 'Walk-in',
      notes: 'VIP customer. Prefers slim fit tailoring.',
    },
  });

  const customer2 = await prisma.customer.create({
    data: {
      customerNumber: 'CUS-0002',
      customerSeq: 2,
      name: 'Usman Khan',
      phone: '+92 321 4443322',
      email: 'usman@example.com',
      address: 'Street 12, Cavalry Ground',
      city: 'Lahore',
      notes: 'Regular order customer.',
    },
  });

  const customer3 = await prisma.customer.create({
    data: {
      customerNumber: 'CUS-0003',
      customerSeq: 3,
      name: 'Bilal Ahmad',
      phone: '+92 333 7778899',
      address: 'Flat 4B, Gulberg Heights',
      city: 'Lahore',
    },
  });

  // 3. Seed Workers (NO specialization fields!)
  console.log('✂️ Seeding Tailor Staff / Workers...');
  const worker1 = await prisma.worker.create({
    data: {
      workerId: 'WRK-0001',
      workerNumber: 1,
      name: 'Muhammad Aslam',
      phone: '+92 301 1112233',
      status: 'Active',
      notes: 'Senior Master Tailor - 15 years experience.',
    },
  });

  const worker2 = await prisma.worker.create({
    data: {
      workerId: 'WRK-0002',
      workerNumber: 2,
      name: 'Tariq Mahmood',
      phone: '+92 302 2223344',
      status: 'Active',
      notes: 'Coat & Waistcoat Stitching Specialist.',
    },
  });

  const worker3 = await prisma.worker.create({
    data: {
      workerId: 'WRK-0003',
      workerNumber: 3,
      name: 'Rashid Ahmad',
      phone: '+92 303 3334455',
      status: 'Active',
      notes: 'Trouser & Pant Stitcher.',
    },
  });

  // 4. Seed Orders (with OrderMeasurements, WorkerAssignments, Payments, OrderHistory)
  console.log('📋 Seeding Orders & Workflow records...');
  
  // Order 1: Assigned & In Progress
  await prisma.order.create({
    data: {
      orderNumber: 'ORD-2026-0001',
      orderSeq: 1,
      customerId: customer1.id,
      customerNumber: customer1.customerSeq,
      customerName: customer1.name,
      customerPhone: customer1.phone,
      categoryId: suitCat.id,
      categoryName: suitCat.name,
      bookingDate: '2026-08-20',
      deliveryDate: '2026-08-30',
      priority: 'Urgent',
      status: 'In Progress',
      assignmentStatus: 'Assigned',
      totalAmount: 14000,
      advancePaid: 6000,
      discount: 500,
      remainingBalance: 7500,
      fabricColor: 'Navy Blue',
      fabricType: 'Wash & Wear',
      collarStyle: 'Normal Collar',
      pocketStyle: 'Single Pocket',
      designNotes: 'Slim fit cut with double vent back.',

      measurements: {
        create: [
          { measurementName: 'Chest', value: '42' },
          { measurementName: 'Shoulder', value: '17.5' },
          { measurementName: 'Arm Length', value: '24.5' },
          { measurementName: 'Neck', value: '15.5' },
          { measurementName: 'Waist', value: '36' },
        ],
      },
      assignments: {
        create: [
          {
            workerId: worker1.id,
            assignedAt: new Date('2026-08-21T10:00:00Z'),
            status: 'ACTIVE',
          },
        ],
      },
      payments: {
        create: [
          {
            amount: 6000,
            paymentType: 'ADVANCE',
            paymentDate: '2026-08-20',
            notes: 'Advance booking payment',
          },
        ],
      },
      history: {
        create: [
          { event: 'ORDER_CREATED', description: 'Order created', timestamp: '2026-08-20 — 10:30 AM' },
          { event: 'CUSTOMER_RECEIPT_GENERATED', description: 'Receipt generated', timestamp: '2026-08-20 — 10:31 AM' },
          { event: 'WORKER_ASSIGNED', description: `Assigned to ${worker1.name}`, timestamp: '2026-08-21 — 11:20 AM' },
          { event: 'WORK_STARTED', description: 'Stitching started', timestamp: '2026-08-21 — 02:15 PM' },
        ],
      },
    },
  });

  // Order 2: Unassigned & Pending
  await prisma.order.create({
    data: {
      orderNumber: 'ORD-2026-0002',
      orderSeq: 2,
      customerId: customer2.id,
      customerNumber: customer2.customerSeq,
      customerName: customer2.name,
      customerPhone: customer2.phone,
      categoryId: kameezCat.id,
      categoryName: kameezCat.name,
      bookingDate: '2026-08-22',
      deliveryDate: '2026-09-02',
      priority: 'Normal',
      status: 'Pending',
      assignmentStatus: 'Unassigned',
      totalAmount: 4500,
      advancePaid: 2000,
      discount: 0,
      remainingBalance: 2500,
      fabricColor: 'White',
      fabricType: 'Lawn',

      measurements: {
        create: [
          { measurementName: 'Chest', value: '40' },
          { measurementName: 'Shoulder', value: '16.5' },
          { measurementName: 'Kameez Length', value: '42' },
          { measurementName: 'Sleeve', value: '23.5' },
        ],
      },
      payments: {
        create: [
          { amount: 2000, paymentType: 'ADVANCE', paymentDate: '2026-08-22', notes: 'Advance booking' },
        ],
      },
      history: {
        create: [
          { event: 'ORDER_CREATED', description: 'Order created', timestamp: '2026-08-22 — 04:15 PM' },
        ],
      },
    },
  });

  // 5. Seed Settings
  console.log('⚙️ Seeding Settings defaults...');
  const settings = [
    { key: 'shopName', value: 'Tailor Pro' },
    { key: 'shopPhone', value: '+92 300 1234567' },
    { key: 'alternativePhone', value: '+92 321 7654321' },
    { key: 'shopAddress', value: 'Main Commercial Market, Block B, Suite 102' },
    { key: 'city', value: 'Lahore' },
    { key: 'email', value: 'contact@tailorpro.com' },
    { key: 'website', value: 'www.tailorpro.com' },
    { key: 'footerMessage', value: 'Thank you for choosing Tailor Pro. We value your trust.' },
    { key: 'receiptWidth', value: '80mm' },
    { key: 'showShopLogo', value: 'true' },
    { key: 'showShopPhone', value: 'true' },
    { key: 'showShopAddress', value: 'true' },
    { key: 'orderPrefix', value: 'ORD' },
    { key: 'customerPrefix', value: 'CUS' },
    { key: 'workerPrefix', value: 'WRK' },
    { key: 'theme', value: 'Light' },
  ];

  for (const s of settings) {
    await prisma.settings.create({ data: s });
  }

  console.log('✅ SQLite Database Seeding Completed Successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
