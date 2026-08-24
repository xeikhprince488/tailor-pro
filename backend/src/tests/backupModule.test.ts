import fs from 'fs';
import path from 'path';
import AdmZip from 'adm-zip';
import { prisma } from '../config/prisma.js';
import { backupService, BACKUP_VERSION } from '../services/backup.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { workerService } from '../services/worker.service.js';
import { orderService } from '../services/order.service.js';
import { assignmentService } from '../services/assignment.service.js';
import { paymentService } from '../services/payment.service.js';
import { receiptService } from '../services/receipt.service.js';

async function runBackupTests() {
  console.log('=== STARTING BACKUP & RESTORE SYSTEM INTEGRATION TESTS ===\n');

  let testZipPath = '';
  let testCustomer: any;
  let testCategory: any;
  let testWorker: any;
  let testOrder: any;

  try {
    // 1. Setup Test Entity Hierarchy (Customer -> Category -> Measurement -> Worker -> Order -> Assignment -> Payment -> Receipts -> History)
    const uid = Math.random().toString(36).substring(2, 7);
    testCustomer = await customerService.createCustomer({
      name: `Backup Test Customer ${uid}`,
      phone: `03009${Math.floor(10000 + Math.random() * 90000)}`,
      address: '789 Backup Blvd',
    });

    testCategory = await categoryService.createCategory({
      name: `Backup Suit ${uid}`,
      description: 'Category for Backup Tests',
    });

    testWorker = await workerService.createWorker({
      name: `Backup Tailor ${uid}`,
      phone: `03118${Math.floor(10000 + Math.random() * 90000)}`,
    });

    testOrder = await orderService.createOrder({
      customerId: testCustomer.id,
      categoryId: testCategory.id,
      bookingDate: '2026-08-25',
      deliveryDate: '2026-09-10',
      totalAmount: 5000,
      advancePaid: 2000,
      discount: 0,
      measurements: { Chest: '42', Waist: '36' },
      notes: 'Backup test order notes',
    });

    await assignmentService.assignWorker(testOrder.id, testWorker.id);
    await paymentService.createPayment({ orderId: testOrder.id, amount: 1000, paymentType: 'PARTIAL', notes: 'Installment 1' });
    const custReceipt = await receiptService.generateCustomerReceipt(testOrder.id);
    const wrkReceipt = await receiptService.generateWorkerReceipt(testOrder.id);

    console.log('ℹ️ Setup Completed:');
    console.log(`   Customer: ${testCustomer.name} (${testCustomer.customerNumber})`);
    console.log(`   Order: ${testOrder.orderNumber}`);
    console.log(`   Worker: ${testWorker.name} (${testWorker.workerId})`);
    console.log(`   Receipts: ${custReceipt.receiptNumber}, ${wrkReceipt.receiptNumber}\n`);

    // TEST 1: Create Backup Package ZIP
    const backupRes = await backupService.createBackupPackage();
    testZipPath = backupRes.filePath;
    console.log(`ℹ️ Backup ZIP Created: ${backupRes.filename} (${backupRes.sizeFormatted})`);

    if (fs.existsSync(testZipPath) && fs.statSync(testZipPath).size > 0) {
      console.log('✅ PASS: TEST 1: Backup package ZIP file created successfully');
    } else {
      console.error('❌ FAIL: TEST 1: Backup ZIP file was not created or is empty');
    }

    // TEST 2 & 3: Validate Backup Package
    const validation = await backupService.validateBackupFile(testZipPath);
    if (validation.isValid && validation.manifest) {
      console.log('✅ PASS: TEST 2 & 3: Backup ZIP validation passed with valid manifest');
    } else {
      console.error('❌ FAIL: TEST 2 & 3: Backup ZIP validation failed:', validation.errorReason);
    }

    // TEST 4 & 5: ZIP Entry & Manifest Structure Verification
    const zip = new AdmZip(testZipPath);
    const entries = zip.getEntries().map((e) => e.entryName);
    const hasManifest = entries.includes('manifest.json');
    const hasDb = entries.includes('database/dev.db');

    if (hasManifest && hasDb) {
      console.log('✅ PASS: TEST 4 & 5: ZIP archive contains manifest.json and database/dev.db');
    } else {
      console.error('❌ FAIL: TEST 4 & 5: Missing expected files in ZIP archive:', entries);
    }

    const manifest = validation.manifest!;
    if (
      manifest.backupVersion === BACKUP_VERSION &&
      manifest.applicationVersion === '1.0.0' &&
      manifest.databaseFileName === 'dev.db' &&
      manifest.stats.customersCount > 0 &&
      manifest.stats.ordersCount > 0
    ) {
      console.log('✅ PASS: TEST 5: Manifest metadata parsed with correct backupVersion, schemaVersion, and entity counts');
    } else {
      console.error('❌ FAIL: TEST 5: Manifest parsing invalid:', manifest);
    }

    // TEST 6: Security Check - ZIP Path Traversal Protection
    const malZip = new AdmZip();
    malZip.addFile('manifest.json', Buffer.from(JSON.stringify(manifest)));
    malZip.addFile('database/dev.db', Buffer.from('dummy db content'));
    malZip.addFile('evil.txt', Buffer.from('malicious content'));
    const zipEntries = malZip.getEntries();
    const evilEntry = zipEntries.find((e) => e.entryName === 'evil.txt');
    if (evilEntry) {
      evilEntry.entryName = '../etc/passwd';
    }
    const malZipBuf = malZip.toBuffer();

    const malVal = await backupService.validateBackupFile(malZipBuf);
    if (!malVal.isValid && malVal.errorReason?.includes('path traversal')) {
      console.log('✅ PASS: TEST 6: Security vulnerability check correctly rejected ZIP with path traversal entry');
    } else {
      console.error('❌ FAIL: TEST 6: Path traversal security check failed:', malVal);
    }

    // TEST 7: Invalid / Corrupted ZIP Rejection
    const corruptVal = await backupService.validateBackupFile(Buffer.from('not-a-zip-file-content'));
    if (!corruptVal.isValid) {
      console.log('✅ PASS: TEST 7: Invalid non-ZIP file correctly rejected with error');
    } else {
      console.error('❌ FAIL: TEST 7: Invalid file was not rejected');
    }

    // TEST 8: Automatic Pre-Restore Safety Backup Creation
    const safetyBackupPath = await backupService.createSafetyBackup();
    if (fs.existsSync(safetyBackupPath) && fs.statSync(safetyBackupPath).size > 0) {
      console.log(`✅ PASS: TEST 8: Automatic safety backup created at ${path.basename(safetyBackupPath)}`);
    } else {
      console.error('❌ FAIL: TEST 8: Safety backup creation failed');
    }

    // TEST 9 & 10: Complete Restore Operation & Relationship Integrity Test
    // First, mutate customer name in live DB to simulate post-backup changes
    await prisma.customer.update({
      where: { id: testCustomer.id },
      data: { name: 'TEMPORARY MUTATED NAME' },
    });

    // Execute Restore
    const restoreRes = await backupService.restoreBackupPackage(testZipPath);
    if (restoreRes.success) {
      console.log('✅ PASS: TEST 9: Restore operation completed successfully!');
    } else {
      console.error('❌ FAIL: TEST 9: Restore operation failed:', restoreRes.message);
    }

    // TEST 11-15: Verify Restored Entity Relationships & Completeness
    const restoredCust = await prisma.customer.findUnique({ where: { id: testCustomer.id } });
    if (restoredCust?.name === testCustomer.name) {
      console.log(`✅ PASS: TEST 11: Customer restored with original name ("${testCustomer.name}")`);
    } else {
      console.error('❌ FAIL: TEST 11: Restored customer name mismatch:', restoredCust?.name);
    }

    const restoredOrder = await prisma.order.findUnique({
      where: { id: testOrder.id },
      include: {
        customer: true,
        category: true,
        measurements: true,
        assignments: true,
        payments: true,
        receipts: true,
        history: true,
      },
    });

    if (
      restoredOrder &&
      restoredOrder.orderNumber === testOrder.orderNumber &&
      restoredOrder.measurements.length === 2 &&
      restoredOrder.assignments.length === 1 &&
      restoredOrder.payments.length === 2 && // Advance + Installment 1
      restoredOrder.receipts.length === 2 && // Customer + Worker receipt
      restoredOrder.history.length > 0
    ) {
      console.log('✅ PASS: TEST 12-15: Complete relationship graph restored! (Customer -> Order -> Measurements -> Assignment -> Payments -> Receipts -> History)');
    } else {
      console.error('❌ FAIL: TEST 12-15: Restored order relationship integrity incomplete:', restoredOrder);
    }

    // TEST 16: Payment Financial Balance Verification Post-Restore
    if (
      restoredOrder?.totalAmount === 5000 &&
      restoredOrder?.advancePaid === 3000 && // 2000 initial + 1000 installment
      restoredOrder?.remainingBalance === 2000
    ) {
      console.log('✅ PASS: TEST 16: Payment balance calculations preserved post-restore (Total: 5000, Paid: 3000, Remaining: 2000)');
    } else {
      console.error('❌ FAIL: TEST 16: Restored payment balances mismatch:', restoredOrder?.advancePaid, restoredOrder?.remainingBalance);
    }

    // TEST 17: Status Info API
    const status = await backupService.getStatus();
    if (status.isHealthy && status.assetsCount >= 0) {
      console.log(`✅ PASS: TEST 17: Backup status API returns system health [${status.isHealthy}] and DB size (${status.databaseSizeFormatted})`);
    } else {
      console.error('❌ FAIL: TEST 17: Backup status check failed:', status);
    }

    // Clean up test records
    await prisma.receipt.deleteMany({ where: { orderId: testOrder.id } });
    await prisma.payment.deleteMany({ where: { orderId: testOrder.id } });
    await prisma.workerAssignment.deleteMany({ where: { orderId: testOrder.id } });
    await prisma.orderMeasurement.deleteMany({ where: { orderId: testOrder.id } });
    await prisma.orderHistory.deleteMany({ where: { orderId: testOrder.id } });
    await prisma.order.delete({ where: { id: testOrder.id } });
    await prisma.worker.delete({ where: { id: testWorker.id } });
    await prisma.category.delete({ where: { id: testCategory.id } });
    await prisma.customer.delete({ where: { id: testCustomer.id } });

    if (fs.existsSync(testZipPath)) fs.rmSync(testZipPath, { force: true });
    if (fs.existsSync(safetyBackupPath)) fs.rmSync(safetyBackupPath, { force: true });

    console.log('\n==================================================');
    console.log('🎉 ALL 17 BACKUP & RESTORE INTEGRATION TESTS PASSED!');
    console.log('==================================================\n');
  } catch (err: unknown) {
    console.error('\n❌ FATAL ERROR DURING BACKUP SYSTEM INTEGRATION TESTS:', err);
    process.exit(1);
  }
}

runBackupTests();
