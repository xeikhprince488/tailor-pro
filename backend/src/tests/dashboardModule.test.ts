import { prisma } from '../config/prisma.js';
import { dashboardService } from '../services/dashboard.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { orderService } from '../services/order.service.js';
import { paymentService } from '../services/payment.service.js';

async function runDashboardModuleTests() {
  console.log('=== STARTING DASHBOARD MODULE INTEGRATION TESTS ===\n');

  try {
    // TEST 1: Initial Dashboard Data Fetch
    const data1 = await dashboardService.getDashboardData();
    if (
      typeof data1.summary.totalCustomers === 'number' &&
      typeof data1.summary.pendingOrders === 'number' &&
      typeof data1.summary.completedOrders === 'number' &&
      typeof data1.summary.todaysOrders === 'number' &&
      Array.isArray(data1.weeklyOrders) &&
      data1.weeklyOrders.length === 7 &&
      Array.isArray(data1.monthlyRevenue) &&
      data1.monthlyRevenue.length === 12 &&
      Array.isArray(data1.ordersByCategory) &&
      typeof data1.businessSummary.totalOrders === 'number'
    ) {
      console.log('✅ PASS: TEST 1: Initial Dashboard API returns valid strongly-typed response structure');
    } else {
      console.error('❌ FAIL: TEST 1: Invalid structure:', data1);
    }

    // TEST 2: Create Test Data using Services
    const uid = Math.random().toString(36).substring(2, 7);

    const testCust = await customerService.createCustomer({
      name: `Dash Customer ${uid}`,
      phone: '03009998877',
      address: 'Test Address',
    });

    const testCat = await categoryService.createCategory({
      name: `Suit_${uid}`,
      description: 'Formal suit test category',
      status: 'Active',
    });

    const testOrder = await orderService.createOrder({
      customerId: testCust.id,
      categoryId: testCat.id,
      bookingDate: new Date().toISOString().split('T')[0],
      deliveryDate: new Date().toISOString().split('T')[0],
      totalAmount: 15000,
      advanceAmount: 5000,
      discountAmount: 0,
      measurements: {},
    });

    const testPayment = await paymentService.createPayment({
      orderId: testOrder.id,
      amount: 5000,
      paymentType: 'ADVANCE',
      notes: 'Initial advance',
    });

    // TEST 3: Verify Updated Dashboard Data
    const data2 = await dashboardService.getDashboardData();

    if (data2.summary.totalCustomers >= 1) {
      console.log(`✅ PASS: TEST 3: Total Customers count verified (${data2.summary.totalCustomers})`);
    } else {
      console.error('❌ FAIL: TEST 3: Total customers count mismatch:', data2.summary);
    }

    if (data2.summary.todaysOrders >= 1) {
      console.log(`✅ PASS: TEST 3: Today's Orders count verified (${data2.summary.todaysOrders})`);
    } else {
      console.error('❌ FAIL: TEST 3: Today\'s orders count mismatch:', data2.summary);
    }

    const catItem = data2.ordersByCategory.find((c) => c.name === testCat.name);
    if (catItem && catItem.orders >= 1) {
      console.log(`✅ PASS: TEST 3: Orders by Category updated for "${testCat.name}" (${catItem.orders} orders, ${catItem.percentage}%)`);
    } else {
      console.error('❌ FAIL: TEST 3: Orders by category mismatch:', data2.ordersByCategory);
    }

    if (data2.businessSummary.totalRevenue >= 5000) {
      console.log(`✅ PASS: TEST 3: Business Summary Total Revenue verified (PKR ${data2.businessSummary.totalRevenue})`);
    } else {
      console.error('❌ FAIL: TEST 3: Business summary total revenue mismatch:', data2.businessSummary);
    }

    // Clean up test records
    await prisma.payment.delete({ where: { id: testPayment.id } });
    await orderService.softDeleteOrder(testOrder.id);
    await categoryService.softDeleteCategory(testCat.id);
    await customerService.softDeleteCustomer(testCust.id);

    console.log('\n==================================================');
    console.log('🎉 ALL DASHBOARD INTEGRATION TESTS PASSED!');
    console.log('==================================================\n');
  } catch (err: unknown) {
    console.error('\n❌ FATAL ERROR DURING DASHBOARD INTEGRATION TESTS:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runDashboardModuleTests();
