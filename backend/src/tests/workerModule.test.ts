import { workerService } from '../services/worker.service.js';
import { databaseService } from '../services/database.service.js';
import { prisma } from '../config/prisma.js';

async function runWorkerModuleTests() {
  console.log('🧪 Starting Workers Module Integration Tests...\n');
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
    // 1. Startup Check
    console.log('Test 1: Database Startup Check');
    await databaseService.performStartupCheck();
    assert(true, 'Database startup check succeeded');

    // 2. Create Worker
    console.log('\nTest 2: Create Worker & Backend WRK- Number Generation');
    const timestamp = Date.now();
    const wrk1 = await workerService.createWorker({
      name: `Aslam Tailor ${timestamp}`,
      phone: '+92 300 5551122',
      status: 'Active',
      notes: 'Master suit tailor',
    });
    assert(!!wrk1.id, 'Worker created with valid UUID');
    assert(wrk1.workerId.startsWith('WRK-'), 'Worker ID generated with WRK- prefix');
    assert(wrk1.workerNumber > 0, 'Worker sequence number is positive integer');

    // 3. Create Second Worker
    console.log('\nTest 3: Unique Worker ID Sequence');
    const wrk2 = await workerService.createWorker({
      name: `Tariq Master ${timestamp}`,
      phone: '+92 321 6667788',
      status: 'Active',
    });
    assert(wrk2.workerId !== wrk1.workerId, 'Generated worker IDs are unique');
    assert(wrk2.workerNumber === wrk1.workerNumber + 1, 'Worker sequence increments by 1');

    // 4. Get All Workers
    console.log('\nTest 4: Get All Workers');
    const listRes = await workerService.getAllWorkers();
    assert(listRes.workers.length >= 2, 'Fetched worker list containing newly created workers');

    // 5. Search Worker by Name
    console.log('\nTest 5: Search Worker by Name');
    const searchName = await workerService.getAllWorkers({ search: `Aslam Tailor ${timestamp}` });
    assert(searchName.workers.some((w) => w.id === wrk1.id), 'Found worker searching by name');

    // 6. Search Worker by Phone
    console.log('\nTest 6: Search Worker by Phone');
    const searchPhone = await workerService.getAllWorkers({ search: '5551122' });
    assert(searchPhone.workers.some((w) => w.id === wrk1.id), 'Found worker searching by phone snippet');

    // 7. Search Worker by Worker ID (Formatted & Numeric)
    console.log('\nTest 7: Search Worker by Worker ID');
    const searchFormatted = await workerService.getAllWorkers({ search: wrk1.workerId });
    assert(searchFormatted.workers.some((w) => w.id === wrk1.id), 'Found worker searching by full WRK- ID');

    const searchNumeric = await workerService.getAllWorkers({ search: String(wrk1.workerNumber) });
    assert(searchNumeric.workers.some((w) => w.id === wrk1.id), 'Found worker searching by numeric sequence');

    // 8. Sorting Workers
    console.log('\nTest 8: Sort Workers');
    const sortAsc = await workerService.getAllWorkers({ sortBy: 'nameAsc' });
    const names = sortAsc.workers.map((w) => w.name);
    const isSorted = names.slice(0, -1).every((n, i) => n.localeCompare(names[i + 1]) <= 0);
    assert(isSorted, 'Workers sorted alphabetically by nameAsc');

    // 9. Filter Workers by Status
    console.log('\nTest 9: Filter Workers by Status');
    await workerService.updateWorker(wrk2.id, { status: 'Inactive' });
    const activeWorkers = await workerService.getAllWorkers({ status: 'Active' });
    assert(!activeWorkers.workers.some((w) => w.id === wrk2.id), 'Inactive worker excluded when status=Active');

    const inactiveWorkers = await workerService.getAllWorkers({ status: 'Inactive' });
    assert(inactiveWorkers.workers.some((w) => w.id === wrk2.id), 'Inactive worker returned when status=Inactive');

    // 10. Paginate Workers
    console.log('\nTest 10: Paginate Workers');
    const paginated = await workerService.getAllWorkers({ page: 1, limit: 1 });
    assert(paginated.workers.length === 1, 'Pagination limit=1 returned exactly 1 record');
    assert(paginated.pagination.totalPages >= 2, 'Total pages calculated correctly');

    // 11. Get Worker by ID
    console.log('\nTest 11: Get Worker by ID');
    const foundById = await workerService.getWorkerById(wrk1.id);
    assert(foundById.name === `Aslam Tailor ${timestamp}`, 'Retrieved exact worker by ID');

    // 12. Update Worker
    console.log('\nTest 12: Update Worker');
    const updated = await workerService.updateWorker(wrk1.id, {
      name: `Aslam Master ${timestamp}`,
    });
    assert(updated.name === `Aslam Master ${timestamp}`, 'Worker name updated');
    assert(updated.workerId === wrk1.workerId, 'Worker ID remained immutable');

    // 13. Soft Delete Worker
    console.log('\nTest 13: Soft Delete Worker');
    await workerService.softDeleteWorker(wrk2.id);
    const postDelete = await workerService.getAllWorkers({ search: wrk2.name });
    assert(postDelete.workers.length === 0, 'Soft-deleted worker excluded from active list queries');

    console.log(`\n----------------------------------------`);
    console.log(`📊 Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`----------------------------------------\n`);
  } catch (err: unknown) {
    console.error('Fatal error during worker module tests:', err);
  } finally {
    await prisma.$disconnect();
  }
}

runWorkerModuleTests();
