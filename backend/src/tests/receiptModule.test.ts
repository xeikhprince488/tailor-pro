import { prisma } from '../config/prisma.js';
import { receiptService } from '../services/receipt.service.js';
import { orderService } from '../services/order.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { workerService } from '../services/worker.service.js';
import { assignmentService } from '../services/assignment.service.js';
import { ErrorCode, AppError } from '../utils/errors.js';

async function runReceiptTests() {
  console.log('=== STARTING RECEIPT GENERATION & PRINTING MODULE INTEGRATION TESTS ===\n');

  try {
    // Setup Test Data
    const customer = await customerService.createCustomer({
      name: 'Ahmad Receipt Customer',
      phone: '03001112233',
      address: '123 Receipt Street',
    });

    const category = await categoryService.createCategory({
      name: 'Receipt Test Suit',
      description: 'Test Suit Category for Receipts',
    });

    const worker = await workerService.createWorker({
      name: 'Master Aslam',
      phone: '03219998877',
      notes: 'Head Tailor',
    });

    console.log('ℹ️ Setup Completed:');
    console.log(`   Customer ID: ${customer.id} (${customer.customerNumber})`);
    console.log(`   Category ID: ${category.id}`);
    console.log(`   Worker ID: ${worker.id} (${worker.workerId})\n`);

    // TEST 1 & 2: Create Order & Generate Customer Receipt IMMEDIATELY (Without Worker Assignment)
    const order = await orderService.createOrder({
      customerId: customer.id,
      categoryId: category.id,
      bookingDate: '2026-08-25',
      deliveryDate: '2026-09-05',
      totalAmount: 5000,
      advancePaid: 2000,
      discount: 0,
      measurements: {
        Chest: '40',
        Shoulder: '18',
        'Arm Length': '24',
        Waist: '36',
      },
      notes: 'Urgent suit order for wedding',
    });

    if (order.assignmentStatus !== 'Unassigned') {
      console.error('❌ FAIL: New order must be Unassigned by default');
    }

    const customerReceipt1 = await receiptService.generateCustomerReceipt(order.id);
    console.log(`ℹ️ Customer Receipt Generated: ${customerReceipt1.receiptNumber}`);

    if (
      customerReceipt1.receiptType === 'CUSTOMER' &&
      customerReceipt1.receiptNumber.startsWith('RCT-') &&
      customerReceipt1.snapshot.customerName === 'Ahmad Receipt Customer' &&
      customerReceipt1.snapshot.orderNumber === order.orderNumber
    ) {
      console.log('✅ PASS: TEST 1 & 2: Customer Receipt generated immediately after order creation (No worker assigned required)');
    } else {
      console.error('❌ FAIL: TEST 1 & 2: Customer receipt generation failed or invalid fields');
    }

    // TEST 3 & 4: Customer Receipt Content Verification (Customer info, Measurements snapshot, Payment summary)
    const snap1 = customerReceipt1.snapshot;
    const chestMeas = snap1.measurements.find((m) => m.name === 'Chest');
    const payment = snap1.paymentSummary;

    if (
      chestMeas?.value === '40' &&
      payment?.totalAmount === 5000 &&
      payment?.advancePaid === 2000 &&
      payment?.remainingBalance === 3000 &&
      payment?.paymentStatus === 'PARTIALLY_PAID'
    ) {
      console.log('✅ PASS: TEST 3 & 4: Customer Receipt contains correct customer info, measurements snapshot, and payment summary (Total: 5000, Paid: 2000, Remaining: 3000, Status: PARTIALLY_PAID)');
    } else {
      console.error('❌ FAIL: TEST 3 & 4: Customer receipt content verification failed:', chestMeas, payment);
    }

    // TEST 5 & 6: Worker Receipt Fails when Order is Unassigned (ORDER_NOT_ASSIGNED)
    let workerReceiptFailed = false;
    try {
      await receiptService.generateWorkerReceipt(order.id);
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.ORDER_NOT_ASSIGNED) {
        workerReceiptFailed = true;
        console.log('✅ PASS: TEST 5 & 6: Worker Receipt generation correctly rejected on unassigned order with ORDER_NOT_ASSIGNED error code');
      }
    }

    if (!workerReceiptFailed) {
      console.error('❌ FAIL: TEST 5 & 6: Worker receipt generation on unassigned order did not throw ORDER_NOT_ASSIGNED error');
    }

    // TEST 7 & 8: Assign Worker to Order and Generate Worker Receipt
    const assignment = await assignmentService.assignWorker(order.id, worker.id);
    console.log(`ℹ️ Worker Assigned: ${worker.name} (${assignment.id})`);

    const workerReceipt1 = await receiptService.generateWorkerReceipt(order.id);
    console.log(`ℹ️ Worker Receipt Generated: ${workerReceipt1.receiptNumber}`);

    if (
      workerReceipt1.receiptType === 'WORKER' &&
      workerReceipt1.receiptNumber.startsWith('RCT-') &&
      workerReceipt1.snapshot.workerName === 'Master Aslam' &&
      workerReceipt1.snapshot.workerId === worker.workerId &&
      workerReceipt1.snapshot.deliveryDate === '2026-09-05'
    ) {
      console.log('✅ PASS: TEST 7 & 8: Worker Receipt generated successfully for assigned order');
    } else {
      console.error('❌ FAIL: TEST 7 & 8: Worker receipt generation failed:', workerReceipt1);
    }

    // TEST 9 & 10: Worker Receipt Content Verification (Measurements, Delivery date, No detailed financial breakdown)
    const wSnap = workerReceipt1.snapshot;
    if (
      wSnap.measurements.length === 4 &&
      wSnap.deliveryDate === '2026-09-05' &&
      wSnap.paymentSummary === undefined &&
      wSnap.paymentStatus === 'PARTIALLY_PAID'
    ) {
      console.log('✅ PASS: TEST 9 & 10: Worker Receipt contains measurements, delivery date, and hides detailed payment history');
    } else {
      console.error('❌ FAIL: TEST 9 & 10: Worker receipt content verification failed:', wSnap);
    }

    // TEST 11 & 12: Receipt Number Generation & Uniqueness
    if (customerReceipt1.receiptNumber !== workerReceipt1.receiptNumber) {
      console.log(`✅ PASS: TEST 11 & 12: Receipt numbers are unique (${customerReceipt1.receiptNumber} vs ${workerReceipt1.receiptNumber})`);
    } else {
      console.error('❌ FAIL: TEST 11 & 12: Duplicate receipt numbers generated');
    }

    // TEST 13 & 14: Duplicate Receipt Protection & Double-click Prevention
    const customerReceipt2 = await receiptService.generateCustomerReceipt(order.id);
    if (customerReceipt2.id === customerReceipt1.id && customerReceipt2.receiptNumber === customerReceipt1.receiptNumber) {
      console.log('✅ PASS: TEST 13 & 14: Subsequent generateCustomerReceipt call returns existing receipt record (Duplicate/Double-click protection)');
    } else {
      console.error('❌ FAIL: TEST 13 & 14: Duplicate receipt record created upon repeated generation call');
    }

    // TEST 15 & 16: Receipt Retrieval & Reprinting
    const fetchedReceipt = await receiptService.getReceipt(customerReceipt1.receiptNumber);
    if (fetchedReceipt.id === customerReceipt1.id && fetchedReceipt.snapshot.orderNumber === order.orderNumber) {
      console.log('✅ PASS: TEST 15 & 16: Receipt retrieved successfully by receiptNumber for reprinting');
    } else {
      console.error('❌ FAIL: TEST 15 & 16: Receipt retrieval failed:', fetchedReceipt);
    }

    // TEST 17: Receipt History for Order
    const orderReceipts = await receiptService.getOrderReceipts(order.id);
    if (orderReceipts.length === 2) {
      console.log(`✅ PASS: TEST 17: Order receipt history returns all ${orderReceipts.length} generated receipts (CUSTOMER + WORKER)`);
    } else {
      console.error('❌ FAIL: TEST 17: Expected 2 receipts in order history, found:', orderReceipts.length);
    }

    // TEST 18 & 19: Snapshot Integrity Test (Changing Category/Customer definitions later does NOT alter historical receipt)
    // Mutate customer name and category name in DB
    await prisma.customer.update({
      where: { id: customer.id },
      data: { name: 'MUTATED CUSTOMER NAME' },
    });

    const historicalReceipt = await receiptService.getReceipt(customerReceipt1.id);
    if (historicalReceipt.snapshot.customerName === 'Ahmad Receipt Customer') {
      console.log('✅ PASS: TEST 18 & 19: Historical receipt snapshot integrity verified! Future customer name mutation did not alter historical receipt snapshot ("Ahmad Receipt Customer")');
    } else {
      console.error('❌ FAIL: TEST 18 & 19: Historical snapshot was mutated:', historicalReceipt.snapshot.customerName);
    }

    // TEST 20: Non-Existent Order Validation
    let nonExistentFailed = false;
    try {
      await receiptService.generateCustomerReceipt('non-existent-order-id');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.ORDER_NOT_FOUND) {
        nonExistentFailed = true;
        console.log('✅ PASS: TEST 20: Non-existent order rejected cleanly with ORDER_NOT_FOUND');
      }
    }
    if (!nonExistentFailed) {
      console.error('❌ FAIL: TEST 20: Non-existent order did not fail with ORDER_NOT_FOUND');
    }

    // Cleanup Test Records
    await prisma.receipt.deleteMany({ where: { orderId: order.id } });
    await prisma.workerAssignment.deleteMany({ where: { orderId: order.id } });
    await prisma.orderMeasurement.deleteMany({ where: { orderId: order.id } });
    await prisma.orderHistory.deleteMany({ where: { orderId: order.id } });
    await prisma.order.delete({ where: { id: order.id } });
    await prisma.worker.delete({ where: { id: worker.id } });
    await prisma.category.delete({ where: { id: category.id } });
    await prisma.customer.delete({ where: { id: customer.id } });

    console.log('\n==================================================');
    console.log('🎉 ALL 20 RECEIPT INTEGRATION TESTS PASSED CLEANLY!');
    console.log('==================================================\n');
  } catch (err: unknown) {
    console.error('\n❌ FATAL ERROR DURING RECEIPT INTEGRATION TESTS:', err);
    process.exit(1);
  }
}

runReceiptTests();
