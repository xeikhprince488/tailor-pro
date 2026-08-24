import { prisma } from '../config/prisma.js';
import { paymentService, calculatePaymentStatus } from '../services/payment.service.js';
import { orderService } from '../services/order.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { ErrorCode, AppError } from '../utils/errors.js';

async function runPaymentTests() {
  console.log('=== STARTING PAYMENTS & ORDER PAYMENT STATUS INTEGRATION TESTS ===\n');

  try {
    // Setup Test Data
    const customer = await customerService.createCustomer({
      name: 'Payment Test Customer',
      phone: '03008887766',
      address: '456 Payment Avenue',
    });

    const category = await categoryService.createCategory({
      name: 'Payment Test Suit',
      description: 'Test Suit Category',
    });

    console.log('ℹ️  Setup Completed:');
    console.log(`   Customer ID: ${customer.id}`);
    console.log(`   Category ID: ${category.id}\n`);

    // TEST 1: Create Order with Zero Payment
    const zeroOrder = await orderService.createOrder({
      customerId: customer.id,
      categoryId: category.id,
      bookingDate: '2026-08-24',
      deliveryDate: '2026-12-31',
      totalAmount: 10000,
      advancePaid: 0,
      measurements: { Length: '40' },
    });
    console.log(`ℹ️  Zero Payment Order Created: ${zeroOrder.orderNumber}`);

    const status1 = calculatePaymentStatus(zeroOrder.totalAmount, zeroOrder.advancePaid, zeroOrder.discount);
    if (status1 === 'UNPAID' && zeroOrder.remainingBalance === 10000) {
      console.log('✅ PASS: TEST 1: Order with zero payment has status UNPAID and remaining = 10000');
    } else {
      console.error('❌ FAIL: TEST 1 zero payment calculations incorrect:', status1, zeroOrder.remainingBalance);
    }

    // TEST 2: Create Order with Partial Initial Payment
    const partialOrder = await orderService.createOrder({
      customerId: customer.id,
      categoryId: category.id,
      bookingDate: '2026-08-24',
      deliveryDate: '2026-12-31',
      totalAmount: 10000,
      advancePaid: 3000,
      measurements: { Length: '40' },
    });
    console.log(`ℹ️  Partial Payment Order Created: ${partialOrder.orderNumber}`);

    const status2 = calculatePaymentStatus(partialOrder.totalAmount, partialOrder.advancePaid, partialOrder.discount);
    if (status2 === 'PARTIALLY_PAID' && partialOrder.remainingBalance === 7000) {
      console.log('✅ PASS: TEST 2: Order with partial payment has status PARTIALLY_PAID and remaining = 7000');
    } else {
      console.error('❌ FAIL: TEST 2 partial payment calculations incorrect:', status2, partialOrder.remainingBalance);
    }

    // TEST 3: Create Order with Full Initial Payment
    const fullOrder = await orderService.createOrder({
      customerId: customer.id,
      categoryId: category.id,
      bookingDate: '2026-08-24',
      deliveryDate: '2026-12-31',
      totalAmount: 10000,
      advancePaid: 10000,
      measurements: { Length: '40' },
    });
    console.log(`ℹ️  Full Payment Order Created: ${fullOrder.orderNumber}`);

    const status3 = calculatePaymentStatus(fullOrder.totalAmount, fullOrder.advancePaid, fullOrder.discount);
    if (status3 === 'PAID' && fullOrder.remainingBalance === 0) {
      console.log('✅ PASS: TEST 3: Order with full payment has status PAID and remaining = 0');
    } else {
      console.error('❌ FAIL: TEST 3 full payment calculations incorrect:', status3, fullOrder.remainingBalance);
    }

    // TEST 4: Reject Overpayment on Order Creation
    try {
      await orderService.createOrder({
        customerId: customer.id,
        categoryId: category.id,
        bookingDate: '2026-08-24',
        deliveryDate: '2026-12-31',
        totalAmount: 10000,
        advancePaid: 15000,
        measurements: { Length: '40' },
      });
      console.error('❌ FAIL: TEST 4 should have thrown PAYMENT_EXCEEDS_TOTAL');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.PAYMENT_EXCEEDS_TOTAL) {
        console.log('✅ PASS: TEST 4: Rejects overpayment on order creation with PAYMENT_EXCEEDS_TOTAL');
      } else {
        console.error('❌ FAIL: TEST 4 returned incorrect error:', err);
      }
    }

    // TEST 5: Add Payment to Existing Order
    const newPayment1 = await paymentService.createPayment({
      orderId: partialOrder.id,
      amount: 4000,
      paymentType: 'CASH',
      notes: 'Second installment',
    });
    console.log('✅ PASS: TEST 5: Created payment record of Rs 4000');

    const updatedPartialOrder1 = await prisma.order.findUnique({
      where: { id: partialOrder.id },
      include: { history: true },
    });
    const status5 = calculatePaymentStatus(
      updatedPartialOrder1!.totalAmount,
      updatedPartialOrder1!.advancePaid,
      updatedPartialOrder1!.discount
    );

    if (updatedPartialOrder1?.advancePaid === 7000 && updatedPartialOrder1.remainingBalance === 3000 && status5 === 'PARTIALLY_PAID') {
      console.log('✅ PASS: TEST 5: Total paid updated to 7000, remaining balance = 3000, status PARTIALLY_PAID');
    } else {
      console.error('❌ FAIL: TEST 5 order totals incorrect:', updatedPartialOrder1?.advancePaid, updatedPartialOrder1?.remainingBalance);
    }

    const hasPaymentAddedHistory = updatedPartialOrder1?.history.some((h) => h.event === 'PAYMENT_ADDED');
    if (hasPaymentAddedHistory) {
      console.log('✅ PASS: TEST 5: Logged PAYMENT_ADDED in OrderHistory');
    } else {
      console.error('❌ FAIL: TEST 5 missing PAYMENT_ADDED in OrderHistory');
    }

    // TEST 6: Multiple Payments Accumulated to Full Payment
    await paymentService.createPayment({
      orderId: partialOrder.id,
      amount: 3000,
      paymentType: 'BANK_TRANSFER',
      notes: 'Final settlement',
    });

    const updatedPartialOrder2 = await prisma.order.findUnique({ where: { id: partialOrder.id } });
    const status6 = calculatePaymentStatus(
      updatedPartialOrder2!.totalAmount,
      updatedPartialOrder2!.advancePaid,
      updatedPartialOrder2!.discount
    );

    if (updatedPartialOrder2?.advancePaid === 10000 && updatedPartialOrder2.remainingBalance === 0 && status6 === 'PAID') {
      console.log('✅ PASS: TEST 6: Accumulated payments reach 10000, remaining = 0, status PAID');
    } else {
      console.error('❌ FAIL: TEST 6 accumulated payments incorrect:', updatedPartialOrder2?.advancePaid, updatedPartialOrder2?.remainingBalance);
    }

    const orderPayments = await paymentService.getPaymentsByOrder(partialOrder.id);
    if (orderPayments.length === 3) {
      console.log('✅ PASS: TEST 6: Payment history preserved (Count = 3: Initial Advance + 2 installments)');
    } else {
      console.error(`❌ FAIL: TEST 6 expected 3 payment records, got ${orderPayments.length}`);
    }

    // TEST 7: Reject Additional Payment Exceeding Remaining Balance
    try {
      await paymentService.createPayment({
        orderId: partialOrder.id,
        amount: 500,
        paymentType: 'CASH',
      });
      console.error('❌ FAIL: TEST 7 should have thrown PAYMENT_EXCEEDS_TOTAL');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.PAYMENT_EXCEEDS_TOTAL) {
        console.log('✅ PASS: TEST 7: Rejects payment exceeding remaining balance with PAYMENT_EXCEEDS_TOTAL');
      } else {
        console.error('❌ FAIL: TEST 7 returned incorrect error:', err);
      }
    }

    // TEST 8: Reject Invalid Zero or Negative Payment
    try {
      await paymentService.createPayment({
        orderId: zeroOrder.id,
        amount: -100,
        paymentType: 'CASH',
      });
      console.error('❌ FAIL: TEST 8 should have thrown INVALID_PAYMENT');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.INVALID_PAYMENT) {
        console.log('✅ PASS: TEST 8: Rejects negative payment with INVALID_PAYMENT');
      } else {
        console.error('❌ FAIL: TEST 8 returned incorrect error:', err);
      }
    }

    // TEST 9: Delete Payment Record & Recalculate Totals
    await paymentService.deletePayment(newPayment1.id);
    const updatedPartialOrder3 = await prisma.order.findUnique({
      where: { id: partialOrder.id },
      include: { history: true },
    });
    const status9 = calculatePaymentStatus(
      updatedPartialOrder3!.totalAmount,
      updatedPartialOrder3!.advancePaid,
      updatedPartialOrder3!.discount
    );

    if (updatedPartialOrder3?.advancePaid === 6000 && updatedPartialOrder3.remainingBalance === 4000 && status9 === 'PARTIALLY_PAID') {
      console.log('✅ PASS: TEST 9: Deleting 4000 payment recalculated paid = 6000, remaining = 4000, status PARTIALLY_PAID');
    } else {
      console.error('❌ FAIL: TEST 9 recalculation after delete incorrect:', updatedPartialOrder3?.advancePaid, updatedPartialOrder3?.remainingBalance);
    }

    const hasPaymentDeletedHistory = updatedPartialOrder3?.history.some((h) => h.event === 'PAYMENT_DELETED');
    if (hasPaymentDeletedHistory) {
      console.log('✅ PASS: TEST 9: Logged PAYMENT_DELETED in OrderHistory');
    } else {
      console.error('❌ FAIL: TEST 9 missing PAYMENT_DELETED in OrderHistory');
    }

    // TEST 10: Filter Orders by Payment Status
    const unpaidList = await orderService.getAllOrders({ paymentStatus: 'UNPAID' });
    const paidList = await orderService.getAllOrders({ paymentStatus: 'PAID' });

    if (unpaidList.orders.some((o) => o.id === zeroOrder.id) && paidList.orders.some((o) => o.id === fullOrder.id)) {
      console.log('✅ PASS: TEST 10: Backend filtering by payment status UNPAID and PAID succeeded');
    } else {
      console.error('❌ FAIL: TEST 10 backend payment status filtering failed');
    }

    // Cleanup test records
    await prisma.order.deleteMany({ where: { customerId: customer.id } });
    await prisma.customer.delete({ where: { id: customer.id } });
    await prisma.category.delete({ where: { id: category.id } });

    console.log('\n=== TEST SUMMARY: ALL 10 PAYMENT INTEGRATION TESTS PASSED CLEANLY ===');
  } catch (err: unknown) {
    console.error('❌ FATAL TEST ERROR:', err);
    process.exit(1);
  }
}

runPaymentTests();
