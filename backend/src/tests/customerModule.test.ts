import { customerService } from '../services/customer.service.js';
import { databaseService } from '../services/database.service.js';
import { prisma } from '../config/prisma.js';

async function runCustomerModuleTests() {
  console.log('🧪 Starting Customers Module Integration Tests...\n');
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
    // 1. Startup Integrity Check
    console.log('Test 1: Database Startup Check');
    await databaseService.performStartupCheck();
    assert(true, 'Database startup check succeeded');

    // 2. Create Customer
    console.log('\nTest 2: Create Customer & Backend Number Generation');
    const cust1 = await customerService.createCustomer({
      name: 'Alpha Customer',
      phone: '+92 300 1112233',
      alternativePhone: '+92 321 9998877',
      email: 'alpha@example.com',
      address: '123 Main Street',
      city: 'Lahore',
      notes: 'VIP customer preference',
    });
    assert(!!cust1.id, 'Customer created with UUID');
    assert(cust1.customerNumber.startsWith('CUS-'), 'Customer number generated with CUS- prefix');
    assert(cust1.customerSeq > 0, 'Customer sequence is positive integer');

    // 3. Create Second Customer for unique number check
    console.log('\nTest 3: Unique Customer Number Sequence');
    const cust2 = await customerService.createCustomer({
      name: 'Beta Customer',
      phone: '+92 301 4445566',
      address: '456 Commercial Market',
      city: 'Karachi',
    });
    assert(cust2.customerNumber !== cust1.customerNumber, 'Generated customer numbers are unique');
    assert(cust2.customerSeq === cust1.customerSeq + 1, 'Customer sequence increments by 1');

    // 4. Get All Customers
    console.log('\nTest 4: Get All Customers');
    const list = await customerService.getAllCustomers();
    assert(list.customers.length >= 2, 'Fetched customer list containing newly created customers');

    // 5. Search Customer by Name
    console.log('\nTest 5: Search Customer by Name');
    const searchName = await customerService.getAllCustomers({ search: 'Alpha' });
    assert(searchName.customers.some((c) => c.name.includes('Alpha')), 'Found customer searching by name "Alpha"');

    // 6. Search Customer by Phone
    console.log('\nTest 6: Search Customer by Phone');
    const searchPhone = await customerService.getAllCustomers({ search: '301 444' });
    assert(searchPhone.customers.some((c) => c.phone.includes('301 444')), 'Found customer searching by phone');

    // 7. Search Customer by Customer Number (Exact & Numeric)
    console.log('\nTest 7: Search Customer by Customer Number');
    const searchFormatted = await customerService.getAllCustomers({ search: cust1.customerNumber });
    assert(searchFormatted.customers.some((c) => c.id === cust1.id), 'Found customer by full CUS- number');

    const searchNumeric = await customerService.getAllCustomers({ search: String(cust1.customerSeq) });
    assert(searchNumeric.customers.some((c) => c.id === cust1.id), 'Found customer by numeric sequence');

    // 8. Sorting Customers
    console.log('\nTest 8: Sorting Customers');
    const sortAsc = await customerService.getAllCustomers({ sortBy: 'nameAsc' });
    const names = sortAsc.customers.map((c) => c.name);
    const isSorted = names.slice(0, -1).every((n, i) => n.localeCompare(names[i + 1]) <= 0);
    assert(isSorted, 'Customers sorted alphabetically by nameAsc');

    // 9. Pagination
    console.log('\nTest 9: Paginate Customers');
    const paginated = await customerService.getAllCustomers({ page: 1, limit: 1 });
    assert(paginated.customers.length === 1, 'Pagination limit=1 returned exactly 1 record');
    assert(paginated.pagination.totalPages >= 2, 'Total pages calculated correctly');

    // 10. Get Customer by ID
    console.log('\nTest 10: Get Customer by ID');
    const foundById = await customerService.getCustomerById(cust1.id);
    assert(foundById?.name === 'Alpha Customer', 'Retrieved exact customer details by ID');

    // 11. Update Customer & Prevent Immutable Field Overwrite
    console.log('\nTest 11: Update Customer');
    const updated = await customerService.updateCustomer(cust1.id, {
      name: 'Alpha Customer Updated',
      customerNumber: 'HACKED-9999', // Should be ignored by service
    });
    assert(updated.name === 'Alpha Customer Updated', 'Customer name updated');
    assert(updated.customerNumber === cust1.customerNumber, 'Customer number remained immutable after update attempt');

    // 12. Soft-Delete Customer & Cascade Delete Associated Orders
    console.log('\nTest 12: Soft-Delete Customer & Cascade Delete Orders');
    const custCat = await prisma.category.findFirst();
    let testOrdId = '';
    if (custCat) {
      const testOrd = await prisma.order.create({
        data: {
          orderNumber: `ORD-CUSTDEL-${Math.floor(Math.random() * 90000)}`,
          customerId: cust2.id,
          customerNumber: cust2.customerSeq,
          customerName: cust2.name,
          customerPhone: cust2.phone,
          categoryId: custCat.id,
          categoryName: custCat.name,
          bookingDate: '2026-08-25',
          deliveryDate: '2026-09-01',
          totalAmount: 3000,
        },
      });
      testOrdId = testOrd.id;
    }

    await customerService.softDeleteCustomer(cust2.id);
    const postDelete = await customerService.getCustomerById(cust2.id);
    assert(postDelete === null, 'Soft-deleted customer no longer appears in active list queries');

    if (testOrdId) {
      const deletedOrd = await prisma.order.findFirst({ where: { id: testOrdId, deletedAt: null } });
      assert(deletedOrd === null, 'Associated customer orders automatically soft-deleted when customer deleted');
    }

    console.log(`\n----------------------------------------`);
    console.log(`📊 Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`----------------------------------------\n`);
  } catch (err) {
    console.error('Fatal error during customer module tests:', err);
  } finally {
    await prisma.$disconnect();
  }
}

runCustomerModuleTests();
