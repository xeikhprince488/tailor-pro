import { orderService } from '../services/order.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { prisma } from '../config/prisma.js';
import { AppError, ErrorCode } from '../utils/errors.js';

async function runOrderModuleTests() {
  console.log('=== STARTING ORDERS MODULE INTEGRATION TESTS ===\n');
  let passedCount = 0;
  let failedCount = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passedCount++;
    } else {
      console.error(`❌ FAIL: ${testName} ${detail ? `- ${detail}` : ''}`);
      failedCount++;
    }
  }

  try {
    // Cleanup prior test records cleanly
    await prisma.orderMeasurement.deleteMany({});
    await prisma.orderHistory.deleteMany({});
    await prisma.workerAssignment.deleteMany({});
    await prisma.payment.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.measurement.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.customer.deleteMany({});

    // Setup Test Customer
    const testCust = await customerService.createCustomer({
      name: 'Ahmad Fareed',
      phone: '03001234567',
      address: '123 Main St, Lahore',
    });

    // Setup Test Category & Measurements
    const testCat = await categoryService.createCategory({
      name: 'Suits',
      description: 'Formal 2-piece and 3-piece suits',
      status: 'Active',
    });

    await prisma.measurement.createMany({
      data: [
        { categoryId: testCat.id, name: 'Chest', valueType: 'NUMBER', required: true, sortOrder: 1 },
        { categoryId: testCat.id, name: 'Shoulder', valueType: 'NUMBER', required: true, sortOrder: 2 },
        { categoryId: testCat.id, name: 'Fitting', valueType: 'OPTION', options: 'Slim Fit, Regular Fit', required: false, sortOrder: 3 },
      ],
    });

    // TEST 1: Customer Validation Failure
    try {
      await orderService.createOrder({
        customerId: 'non-existent-cust-id',
        categoryId: testCat.id,
        bookingDate: '2026-03-01',
        deliveryDate: '2026-03-10',
        totalAmount: 5000,
        measurements: { Chest: 40, Shoulder: 18 },
      });
      assert(false, 'TEST 1: Should reject non-existent customer');
    } catch (err: unknown) {
      const isCustNotFound = err instanceof AppError && err.code === ErrorCode.CUSTOMER_NOT_FOUND;
      assert(isCustNotFound, 'TEST 1: Customer validation correctly rejects non-existent customer');
    }

    // TEST 2: Category Validation Failure
    try {
      await orderService.createOrder({
        customerId: testCust.id,
        categoryId: 'non-existent-cat-id',
        bookingDate: '2026-03-01',
        deliveryDate: '2026-03-10',
        totalAmount: 5000,
        measurements: { Chest: 40, Shoulder: 18 },
      });
      assert(false, 'TEST 2: Should reject non-existent category');
    } catch (err: unknown) {
      const isCatNotFound = err instanceof AppError && err.code === ErrorCode.CATEGORY_NOT_FOUND;
      assert(isCatNotFound, 'TEST 2: Category validation correctly rejects non-existent category');
    }

    // TEST 3: Required Measurement Missing
    try {
      await orderService.createOrder({
        customerId: testCust.id,
        categoryId: testCat.id,
        bookingDate: '2026-03-01',
        deliveryDate: '2026-03-10',
        totalAmount: 5000,
        measurements: { Shoulder: 18 }, // Chest missing
      });
      assert(false, 'TEST 3: Should reject missing required measurement');
    } catch (err: unknown) {
      const isReqMissing = err instanceof AppError && err.code === ErrorCode.REQUIRED_MEASUREMENT_MISSING;
      assert(isReqMissing, 'TEST 3: Required measurement validation correctly catches missing Chest');
    }

    // TEST 4: Non-numeric Value for Number Measurement Type
    try {
      await orderService.createOrder({
        customerId: testCust.id,
        categoryId: testCat.id,
        bookingDate: '2026-03-01',
        deliveryDate: '2026-03-10',
        totalAmount: 5000,
        measurements: { Chest: 'Forty-Inches', Shoulder: 18 }, // Invalid number
      });
      assert(false, 'TEST 4: Should reject invalid numeric measurement');
    } catch (err: unknown) {
      const isInvalidNum = err instanceof AppError && err.code === ErrorCode.INVALID_MEASUREMENT;
      assert(isInvalidNum, 'TEST 4: Number measurement type validation rejects non-numeric string');
    }

    // TEST 5: Create Valid Order & Verify Atomic Order Number Generation
    const order1 = await orderService.createOrder({
      customerId: testCust.id,
      categoryId: testCat.id,
      bookingDate: '2026-03-01',
      deliveryDate: '2026-03-10',
      priority: 'Normal',
      totalAmount: 12000,
      advancePaid: 2000,
      discount: 500,
      measurements: { Chest: 40, Shoulder: 18, Fitting: 'Slim Fit' },
      notes: 'Customer requested slim fitting',
    });

    assert(order1.orderNumber.startsWith('ORD-'), 'TEST 5: Generated Order Number starts with ORD-');
    assert(order1.status === 'Pending', 'TEST 5: Initial order status is Pending');
    assert(order1.assignmentStatus === 'Unassigned', 'TEST 5: Initial assignment status is Unassigned');
    assert(order1.remainingBalance === 9500, 'TEST 5: Calculated remaining balance is 9500 (12000 - 2000 - 500)');
    assert(order1.measurements.length === 3, 'TEST 5: Snapshot measurements count is 3');

    // TEST 6: Unique Sequential Order Number Generation
    const order2 = await orderService.createOrder({
      customerId: testCust.id,
      categoryId: testCat.id,
      bookingDate: '2026-03-02',
      deliveryDate: '2026-03-12',
      priority: 'Urgent',
      totalAmount: 15000,
      measurements: { Chest: 42, Shoulder: 19 },
    });

    assert(order2.orderNumber !== order1.orderNumber, 'TEST 6: Second order receives a distinct order number');
    assert(order2.orderSeq === order1.orderSeq + 1, 'TEST 6: Order sequence increments sequentially');

    // TEST 7: Historical Measurement Snapshot Preservation
    // Modify category definition (e.g. rename or update requirement)
    await prisma.measurement.updateMany({
      where: { categoryId: testCat.id, name: 'Chest' },
      data: { name: 'Chest Circumference', unit: 'cm' },
    });

    const historicalOrder = await orderService.getOrderById(order1.id);
    const chestSnapshot = historicalOrder.measurements.find((m) => m.measurementName === 'Chest');
    assert(!!chestSnapshot && chestSnapshot.value === '40', 'TEST 7: Historical order measurement snapshot preserves original "Chest = 40" despite Category definition changes');

    // TEST 8: Order History Creation
    const historyEvents = historicalOrder.history.map((h) => h.event);
    assert(historyEvents.includes('ORDER_CREATED'), 'TEST 8: Order creation logged in OrderHistory');

    // TEST 9: Flexible Status Transition Rules (Allow transition from any status to any status)
    const directDelivered = await orderService.updateOrderStatus(order1.id, 'Delivered');
    assert(directDelivered.status === 'Delivered', 'TEST 9: Flexible transition Pending -> Delivered succeeded');
    await orderService.updateOrderStatus(order1.id, 'Pending'); // Reset back to Pending for TEST 10

    // TEST 10: Valid Status Transition Sequence
    const updatedStatus1 = await orderService.updateOrderStatus(order1.id, 'In Progress');
    assert(updatedStatus1.status === 'In Progress', 'TEST 10: Valid transition Pending -> In Progress succeeded');

    const updatedStatus2 = await orderService.updateOrderStatus(order1.id, 'Ready');
    assert(updatedStatus2.status === 'Ready', 'TEST 10: Valid transition In Progress -> Ready succeeded');

    const updatedStatus3 = await orderService.updateOrderStatus(order1.id, 'Delivered');
    assert(updatedStatus3.status === 'Delivered', 'TEST 10: Valid transition Ready -> Delivered succeeded');

    // TEST 11: Get Orders with Search by Order Number
    const searchRes1 = await orderService.getAllOrders({ search: order1.orderNumber });
    assert(searchRes1.orders.length === 1 && searchRes1.orders[0].id === order1.id, 'TEST 11: Search by full Order Number works');

    // TEST 12: Get Orders with Search by Customer Name
    const searchRes2 = await orderService.getAllOrders({ search: 'Ahmad' });
    assert(searchRes2.orders.length >= 2, 'TEST 12: Search by customer name "Ahmad" returns matching orders');

    // TEST 13: Filter Orders by Status
    const filterStatusRes = await orderService.getAllOrders({ status: 'Delivered' });
    assert(filterStatusRes.orders.every((o) => o.status === 'Delivered'), 'TEST 13: Filter by status "Delivered" returns only delivered orders');

    // TEST 14: Pagination Meta
    const paginatedRes = await orderService.getAllOrders({ page: 1, limit: 1 });
    assert(paginatedRes.orders.length === 1 && paginatedRes.total >= 2 && paginatedRes.totalPages >= 2, 'TEST 14: Pagination returns correct page, limit, total, and totalPages');

    // TEST 15: Soft Delete Order
    await orderService.softDeleteOrder(order2.id);
    const postDeleteRes = await orderService.getAllOrders({ search: order2.orderNumber });
    assert(postDeleteRes.orders.length === 0, 'TEST 15: Soft deleted order is excluded from getAllOrders list');

    // TEST 16: Transaction Rollback Test
    const ordersBeforeRollback = await prisma.order.count();
    try {
      await prisma.$transaction(async (tx) => {
        await tx.order.create({
          data: {
            orderNumber: 'ORD-TEMP-9999',
            orderSeq: 9999,
            customerId: testCust.id,
            customerNumber: testCust.customerSeq,
            customerName: testCust.name,
            customerPhone: testCust.phone,
            categoryId: testCat.id,
            categoryName: testCat.name,
            bookingDate: '2026-03-01',
            deliveryDate: '2026-03-10',
            totalAmount: 1000,
            remainingBalance: 1000,
          },
        });
        // Intentionally throw error to trigger rollback
        throw new Error('Forced failure inside transaction for rollback test');
      });
    } catch (e: unknown) {
      // Expect exception
    }
    const ordersAfterRollback = await prisma.order.count();
    assert(ordersBeforeRollback === ordersAfterRollback, 'TEST 16: Failed transaction completely rolls back without leaving orphan order');

    console.log(`\n=== TEST SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED ===`);
    if (failedCount > 0) {
      process.exit(1);
    }
  } catch (err: unknown) {
    console.error('Fatal test runner error:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runOrderModuleTests();
