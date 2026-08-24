import { databaseService } from '../services/database.service.js';
import { numberSequenceService } from '../services/numberSequence.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { orderService } from '../services/order.service.js';
import { workerService } from '../services/worker.service.js';
import { assignmentService } from '../services/assignment.service.js';
import { paymentService } from '../services/payment.service.js';
import { prisma } from '../config/prisma.js';

async function runBackendTests() {
  console.log('🧪 Starting Backend Hardening & Data Integrity Tests...\n');
  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, testName: string) => {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  };

  try {
    // Test 1: Database Integrity Check
    console.log('Test 1: SQLite PRAGMA Integrity Check');
    const integrity = await databaseService.checkIntegrity();
    assert(integrity.isHealthy === true, 'Database integrity check returned [ok]');

    // Test 2: Number Sequence Uniqueness
    console.log('\nTest 2: Atomic Business Number Sequence Generation');
    const cust1 = await numberSequenceService.getNextSequence('CUSTOMER');
    const cust2 = await numberSequenceService.getNextSequence('CUSTOMER');
    assert(cust1.seq + 1 === cust2.seq, 'Customer sequence increments atomically without gaps');
    assert(cust1.formatted !== cust2.formatted, 'Customer formatted business numbers are unique');

    // Test 3: Customer Creation
    console.log('\nTest 3: Customer Service Creation');
    const testCust = await customerService.createCustomer({
      name: 'Test Customer Unit',
      phone: '+92 300 0001122',
      address: 'Test Address',
      city: 'Lahore',
    });
    assert(!!testCust.id && testCust.customerNumber.startsWith('CUS-'), 'Customer created with CUS- prefix');

    // Test 4: Category Creation
    console.log('\nTest 4: Category & Measurement Creation');
    const testCat = await categoryService.createCategory({
      name: `Test Suit Category ${Date.now()}`,
      description: 'Test Category',
    });
    assert(!!testCat.id, 'Category created');

    // Test 5: Order Creation & Measurement Snapshot
    console.log('\nTest 5: Atomic Order Creation Transaction');
    const testOrder = await orderService.createOrder({
      customerId: testCust.id,
      categoryId: testCat.id,
      bookingDate: '2026-08-24',
      deliveryDate: '2026-08-30',
      totalAmount: 10000,
      advancePaid: 3000,
      measurements: { Chest: 40, Shoulder: 18 },
    });
    assert(testOrder.orderNumber.startsWith('ORD-'), 'Order created with ORD- prefix');
    assert(testOrder.remainingBalance === 7000, 'Order remaining balance correctly calculated (10000 - 3000 = 7000)');
    assert(testOrder.measurements.length === 2, 'Historical measurement snapshot created with 2 fields');

    // Test 6: Payment Transaction & Balance Recalculation
    console.log('\nTest 6: Payment Transaction & Balance Recalculation');
    await paymentService.createPayment({
      orderId: testOrder.id,
      amount: 4000,
      paymentType: 'PARTIAL',
    });
    const refreshedOrder = await orderService.getOrderById(testOrder.id);
    assert(refreshedOrder.advancePaid === 7000, 'Total advance/paid updated to 7000 (3000 + 4000)');
    assert(refreshedOrder.remainingBalance === 3000, 'Remaining balance updated to 3000 (10000 - 7000)');

    // Test 7: Worker Assignment & Reassignment History
    console.log('\nTest 7: Worker Assignment & Reassignment History');
    const workerA = await workerService.createWorker({ name: 'Tailor A', phone: '+92 300 1111111' });
    const workerB = await workerService.createWorker({ name: 'Tailor B', phone: '+92 300 2222222' });

    await assignmentService.assignWorker(testOrder.id, workerA.id);
    let orderAfterAssign = await orderService.getOrderById(testOrder.id);
    assert(orderAfterAssign.assignmentStatus === 'Assigned', 'Order assignmentStatus is Assigned');

    await assignmentService.assignWorker(testOrder.id, workerB.id);
    let orderAfterReassign = await orderService.getOrderById(testOrder.id);
    assert(orderAfterReassign.assignments.length === 2, 'Assignment history contains 2 records (1 active, 1 historical)');

    // Test 8: Valid & Invalid Status Transitions
    console.log('\nTest 8: Order Status State Machine Rules');
    // Valid: Pending -> In Progress
    const updatedStatus1 = await orderService.updateOrder(testOrder.id, { status: 'In Progress' });
    assert(updatedStatus1.status === 'In Progress', 'Valid status transition Pending -> In Progress succeeded');

    // Invalid: Delivered -> In Progress (Should throw AppError)
    let caughtInvalidError = false;
    try {
      orderService.validateStatusTransition('Delivered', 'In Progress');
    } catch (err: any) {
      caughtInvalidError = true;
    }
    assert(caughtInvalidError === true, 'Invalid status transition Delivered -> In Progress rejected');

    console.log(`\n----------------------------------------`);
    console.log(`📊 Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`----------------------------------------\n`);
  } catch (err) {
    console.error('Fatal error during test run:', err);
  } finally {
    await prisma.$disconnect();
  }
}

runBackendTests();
