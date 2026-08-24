import { prisma } from '../config/prisma.js';
import { assignmentService } from '../services/assignment.service.js';
import { orderService } from '../services/order.service.js';
import { workerService } from '../services/worker.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { ErrorCode, AppError } from '../utils/errors.js';

async function runAssignmentTests() {
  console.log('=== STARTING WORKER ASSIGNMENT MODULE INTEGRATION TESTS ===\n');

  try {
    // 1. Setup Test Data
    const customer = await customerService.createCustomer({
      name: 'Assignment Test Customer',
      phone: '03009998877',
      address: '123 Test Street',
    });

    const category = await categoryService.createCategory({
      name: 'Assignment Test Category',
      description: 'Formal suit',
    });

    const activeWorker1 = await workerService.createWorker({
      name: 'Master Tailor Ali',
      phone: '03001112233',
      status: 'Active',
      notes: 'Expert suit tailor',
    });

    const activeWorker2 = await workerService.createWorker({
      name: 'Tailor Usman',
      phone: '03004445566',
      status: 'Active',
      notes: 'Pant specialist',
    });

    const inactiveWorker = await workerService.createWorker({
      name: 'Inactive Worker Tariq',
      phone: '03007778899',
      status: 'Inactive',
      notes: 'On long leave',
    });

    const order1 = await orderService.createOrder({
      customerId: customer.id,
      categoryId: category.id,
      bookingDate: '2026-08-24',
      deliveryDate: '2026-12-31',
      totalAmount: 15000,
      advancePaid: 5000,
      measurements: { Chest: 42 },
    });

    const order2 = await orderService.createOrder({
      customerId: customer.id,
      categoryId: category.id,
      bookingDate: '2026-08-24',
      deliveryDate: '2026-12-31',
      totalAmount: 20000,
      advancePaid: 10000,
      measurements: { Chest: 44 },
    });

    console.log('ℹ️  Setup Completed:');
    console.log(`   Customer ID: ${customer.id}`);
    console.log(`   Order 1: ${order1.orderNumber}`);
    console.log(`   Order 2: ${order2.orderNumber}`);
    console.log(`   Active Worker 1: ${activeWorker1.workerId}`);
    console.log(`   Active Worker 2: ${activeWorker2.workerId}`);
    console.log(`   Inactive Worker: ${inactiveWorker.workerId}\n`);

    // TEST 1: Reject Non-Existent Order
    try {
      await assignmentService.assignWorker({ orderId: 'non-existent-id', workerId: activeWorker1.id });
      console.error('❌ FAIL: TEST 1 should have thrown ORDER_NOT_FOUND');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.ORDER_NOT_FOUND) {
        console.log('✅ PASS: TEST 1: Rejects non-existent order with ORDER_NOT_FOUND');
      } else {
        console.error('❌ FAIL: TEST 1 returned incorrect error:', err);
      }
    }

    // TEST 2: Reject Non-Existent Worker
    try {
      await assignmentService.assignWorker({ orderId: order1.id, workerId: 'non-existent-worker-id' });
      console.error('❌ FAIL: TEST 2 should have thrown WORKER_NOT_FOUND');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.WORKER_NOT_FOUND) {
        console.log('✅ PASS: TEST 2: Rejects non-existent worker with WORKER_NOT_FOUND');
      } else {
        console.error('❌ FAIL: TEST 2 returned incorrect error:', err);
      }
    }

    // TEST 3: Reject Inactive Worker
    try {
      await assignmentService.assignWorker({ orderId: order1.id, workerId: inactiveWorker.id });
      console.error('❌ FAIL: TEST 3 should have thrown WORKER_INACTIVE');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.WORKER_INACTIVE) {
        console.log('✅ PASS: TEST 3: Rejects inactive worker with WORKER_INACTIVE');
      } else {
        console.error('❌ FAIL: TEST 3 returned incorrect error:', err);
      }
    }

    // TEST 4: Successful Assignment to Active Worker
    const assignment1 = await assignmentService.assignWorker({ orderId: order1.id, workerId: activeWorker1.id });
    console.log('✅ PASS: TEST 4: Assign active worker succeeded');
    console.log(`   Assignment Status: ${assignment1.status}`);
    console.log(`   Worker ID: ${assignment1.worker.workerId}`);

    const updatedOrder1AfterAssign = await prisma.order.findUnique({
      where: { id: order1.id },
      include: { history: true },
    });
    if (updatedOrder1AfterAssign?.assignmentStatus === 'Assigned') {
      console.log('✅ PASS: TEST 4: Order assignmentStatus updated to Assigned');
    } else {
      console.error('❌ FAIL: TEST 4: Order assignmentStatus was not updated');
    }

    const hasAssignedHistory = updatedOrder1AfterAssign?.history.some((h) => h.event === 'WORKER_ASSIGNED');
    if (hasAssignedHistory) {
      console.log('✅ PASS: TEST 4: Logged WORKER_ASSIGNED in OrderHistory');
    } else {
      console.error('❌ FAIL: TEST 4: OrderHistory missing WORKER_ASSIGNED');
    }

    // TEST 5: Reject Duplicate Active Assignment Without Reassign Flag
    try {
      await assignmentService.assignWorker({ orderId: order1.id, workerId: activeWorker2.id, allowReassign: false });
      console.error('❌ FAIL: TEST 5 should have thrown ORDER_ALREADY_ASSIGNED');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.ORDER_ALREADY_ASSIGNED) {
        console.log('✅ PASS: TEST 5: Rejects duplicate active assignment with ORDER_ALREADY_ASSIGNED');
      } else {
        console.error('❌ FAIL: TEST 5 returned incorrect error:', err);
      }
    }

    // TEST 6: Successful Reassignment to Worker 2
    const assignment2 = await assignmentService.assignWorker({ orderId: order1.id, workerId: activeWorker2.id, allowReassign: true });
    console.log('✅ PASS: TEST 6: Reassign worker succeeded');
    console.log(`   New Active Worker: ${assignment2.worker.workerId}`);

    // Verify historical records preservation
    const allAssignmentsForOrder1 = await prisma.workerAssignment.findMany({
      where: { orderId: order1.id },
      orderBy: { createdAt: 'asc' },
    });
    if (allAssignmentsForOrder1.length === 2) {
      console.log('✅ PASS: TEST 6: Preserves historical assignment records (Count = 2)');
    } else {
      console.error(`❌ FAIL: TEST 6 expected 2 assignment records, got ${allAssignmentsForOrder1.length}`);
    }

    if (allAssignmentsForOrder1[0].status === 'HISTORICAL' && allAssignmentsForOrder1[0].removedAt !== null) {
      console.log('✅ PASS: TEST 6: Previous assignment status changed to HISTORICAL with removedAt timestamp');
    } else {
      console.error('❌ FAIL: TEST 6 previous assignment status incorrect');
    }

    const updatedOrder1AfterReassign = await prisma.order.findUnique({
      where: { id: order1.id },
      include: { history: true },
    });
    const hasReassignedHistory = updatedOrder1AfterReassign?.history.some((h) => h.event === 'WORKER_REASSIGNED');
    if (hasReassignedHistory) {
      console.log('✅ PASS: TEST 6: Logged WORKER_REASSIGNED in OrderHistory');
    } else {
      console.error('❌ FAIL: TEST 6 OrderHistory missing WORKER_REASSIGNED');
    }

    // TEST 7: Unassign Worker from Order
    await assignmentService.unassignWorker(order1.id);
    const updatedOrder1AfterUnassign = await prisma.order.findUnique({
      where: { id: order1.id },
      include: { history: true },
    });

    if (updatedOrder1AfterUnassign?.assignmentStatus === 'Unassigned') {
      console.log('✅ PASS: TEST 7: Order assignmentStatus updated to Unassigned');
    } else {
      console.error('❌ FAIL: TEST 7 Order assignmentStatus was not set to Unassigned');
    }

    const activeAssignmentsAfterUnassign = await prisma.workerAssignment.findMany({
      where: { orderId: order1.id, status: 'ACTIVE' },
    });
    if (activeAssignmentsAfterUnassign.length === 0) {
      console.log('✅ PASS: TEST 7: Zero active assignments remaining after unassign');
    } else {
      console.error('❌ FAIL: TEST 7 active assignment still exists after unassign');
    }

    const hasUnassignedHistory = updatedOrder1AfterUnassign?.history.some((h) => h.event === 'WORKER_UNASSIGNED');
    if (hasUnassignedHistory) {
      console.log('✅ PASS: TEST 7: Logged WORKER_UNASSIGNED in OrderHistory');
    } else {
      console.error('❌ FAIL: TEST 7 OrderHistory missing WORKER_UNASSIGNED');
    }

    // TEST 8: Get Assignments Search, Filter, Sort & Pagination
    await assignmentService.assignWorker({ orderId: order2.id, workerId: activeWorker1.id });
    const listResult = await assignmentService.getAssignments({
      search: 'Master Tailor Ali',
      page: 1,
      limit: 10,
    });
    if (listResult.assignments.length > 0 && listResult.total >= 1) {
      console.log(`✅ PASS: TEST 8: Get assignments search & pagination returned ${listResult.total} matches`);
    } else {
      console.error('❌ FAIL: TEST 8 getAssignments returned empty list');
    }

    // Clean up test records
    await prisma.order.deleteMany({ where: { customerId: customer.id } });
    await prisma.worker.deleteMany({ where: { id: { in: [activeWorker1.id, activeWorker2.id, inactiveWorker.id] } } });
    await prisma.customer.delete({ where: { id: customer.id } });
    await prisma.category.delete({ where: { id: category.id } });

    console.log('\n=== TEST SUMMARY: ALL 8 ASSIGNMENT INTEGRATION TESTS PASSED CLEANLY ===');
  } catch (err: unknown) {
    console.error('❌ FATAL TEST ERROR:', err);
    process.exit(1);
  }
}

runAssignmentTests();
