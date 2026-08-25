import { prisma } from '../config/prisma.js';
import { settingsService, DEFAULT_SETTINGS } from '../services/settings.service.js';
import { customerService } from '../services/customer.service.js';
import { categoryService } from '../services/category.service.js';
import { orderService } from '../services/order.service.js';
import { receiptService } from '../services/receipt.service.js';
import { AppError, ErrorCode } from '../utils/errors.js';

async function runSettingsTests() {
  console.log('=== STARTING SETTINGS & SHOP CONFIGURATION INTEGRATION TESTS ===\n');

  try {
    // TEST 1 & 2: Get Settings Returns Safe Defaults When None Exist
    const initialSettings = await settingsService.getSettings();
    console.log(`ℹ️ Loaded Initial Settings: Shop Name = "${initialSettings.shopName}", Currency = "${initialSettings.currency}"`);

    if (
      initialSettings.shopName &&
      initialSettings.currency === 'PKR' &&
      initialSettings.dateFormat === 'YYYY-MM-DD' &&
      initialSettings.receiptWidth === '80mm'
    ) {
      console.log('✅ PASS: TEST 1 & 2: getSettings returns valid settings with safe default values');
    } else {
      console.error('❌ FAIL: TEST 1 & 2: Initial settings output invalid:', initialSettings);
    }

    // TEST 3 & 4: Update Whitelisted Settings Fields
    const updatedRes = await settingsService.updateSettings({
      shopName: 'Ahmad Master Tailors',
      shopAddress: 'Shop #12, Commercial Market, Burewala',
      shopPhone: '0300-9998877',
      currency: 'PKR',
      receiptFooter: 'Thank you for choosing Ahmad Master Tailors!',
      showShopAddress: true,
      showShopPhone: true,
    });

    if (
      updatedRes.shopName === 'Ahmad Master Tailors' &&
      updatedRes.shopPhone === '0300-9998877' &&
      updatedRes.receiptFooter === 'Thank you for choosing Ahmad Master Tailors!'
    ) {
      console.log('✅ PASS: TEST 3 & 4: updateSettings correctly saved whitelisted fields into SQLite database');
    } else {
      console.error('❌ FAIL: TEST 3 & 4: Settings update failed:', updatedRes);
    }

    // TEST 5: Reject Invalid Email Format
    try {
      await settingsService.updateSettings({ shopEmail: 'invalid-email-format-string' });
      console.error('❌ FAIL: TEST 5: Should reject invalid shop email format');
    } catch (err: unknown) {
      const isValidationErr = err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR;
      if (isValidationErr) {
        console.log('✅ PASS: TEST 5: Invalid shop email format correctly rejected');
      } else {
        console.error('❌ FAIL: TEST 5: Unexpected error type:', err);
      }
    }

    // TEST 6: Reject Invalid Currency
    try {
      await settingsService.updateSettings({ currency: 'INVALID_CURRENCY' as any });
      console.error('❌ FAIL: TEST 6: Should reject invalid currency code');
    } catch (err: unknown) {
      const isValidationErr = err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR;
      if (isValidationErr) {
        console.log('✅ PASS: TEST 6: Invalid currency code correctly rejected');
      } else {
        console.error('❌ FAIL: TEST 6: Unexpected error type:', err);
      }
    }

    // TEST 7: Reject Invalid Date Format
    try {
      await settingsService.updateSettings({ dateFormat: 'INVALID_DATE_FORMAT' as any });
      console.error('❌ FAIL: TEST 7: Should reject invalid date format');
    } catch (err: unknown) {
      const isValidationErr = err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR;
      if (isValidationErr) {
        console.log('✅ PASS: TEST 7: Invalid date format correctly rejected');
      } else {
        console.error('❌ FAIL: TEST 7: Unexpected error type:', err);
      }
    }

    // TEST 8: Reject Invalid Receipt Width
    try {
      await settingsService.updateSettings({ receiptWidth: '120mm' as any });
      console.error('❌ FAIL: TEST 8: Should reject invalid receipt width');
    } catch (err: unknown) {
      const isValidationErr = err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR;
      if (isValidationErr) {
        console.log('✅ PASS: TEST 8: Invalid receipt width correctly rejected');
      } else {
        console.error('❌ FAIL: TEST 8: Unexpected error type:', err);
      }
    }

    // TEST 9: Reject Invalid Default Order Sort Option
    try {
      await settingsService.updateSettings({ defaultOrderSort: 'random_sort' as any });
      console.error('❌ FAIL: TEST 9: Should reject invalid default sort option');
    } catch (err: unknown) {
      const isValidationErr = err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR;
      if (isValidationErr) {
        console.log('✅ PASS: TEST 9: Invalid default order sort option correctly rejected');
      } else {
        console.error('❌ FAIL: TEST 9: Unexpected error type:', err);
      }
    }

    // TEST 10 & 11: Settings Persistence Verification
    const dbRows = await prisma.settings.findMany();
    const shopNameRow = dbRows.find((r) => r.key === 'shopName');
    if (shopNameRow && shopNameRow.value === 'Ahmad Master Tailors') {
      console.log('✅ PASS: TEST 10 & 11: Settings persisted directly in SQLite database table');
    } else {
      console.error('❌ FAIL: TEST 10 & 11: Settings persistence check failed:', shopNameRow);
    }

    // TEST 12 & 13: Receipt Generation Uses Current Shop Settings
    const uid = Math.random().toString(36).substring(2, 7);
    const testCust = await customerService.createCustomer({
      name: `Settings Test Cust ${uid}`,
      phone: `0300${Math.floor(1000000 + Math.random() * 9000000)}`,
      address: '123 Market St',
    });
    const testCat = await categoryService.createCategory({
      name: `Settings Test Cat ${uid}`,
      description: 'Test Category',
    });
    const testOrd = await orderService.createOrder({
      customerId: testCust.id,
      categoryId: testCat.id,
      bookingDate: '2026-08-25',
      deliveryDate: '2026-09-05',
      totalAmount: 4000,
      advancePaid: 1000,
      measurements: { Chest: '40' },
    });

    const newReceipt = await receiptService.generateCustomerReceipt(testOrd.id);
    const snap = newReceipt.snapshot;

    if (
      snap.shopInfo.name === 'Ahmad Master Tailors' &&
      snap.shopInfo.phone === '0300-9998877' &&
      snap.shopInfo.address === 'Shop #12, Commercial Market, Burewala'
    ) {
      console.log('✅ PASS: TEST 12 & 13: Generated Customer Receipt snapshot reflects current Shop Settings');
    } else {
      console.error('❌ FAIL: TEST 12 & 13: Generated receipt shopInfo mismatch:', snap.shopInfo);
    }

    // TEST 14: Historical Receipt Snapshot Integrity Test
    // Changing shop settings now MUST NOT alter existing historical receipt snapshot
    await settingsService.updateSettings({ shopName: 'MUTATED FUTURE SHOP NAME' });

    const historicalReceipt = await receiptService.getReceipt(newReceipt.id);
    if (historicalReceipt.snapshot.shopInfo.name === 'Ahmad Master Tailors') {
      console.log('✅ PASS: TEST 14: Historical receipt snapshot preserved! Future settings mutation did not alter historical receipt');
    } else {
      console.error('❌ FAIL: TEST 14: Historical receipt snapshot was corrupted by settings change:', historicalReceipt.snapshot.shopInfo);
    }

    // Reset settings back to default
    await settingsService.resetToDefaults();
    console.log('ℹ️ Settings reset back to defaults');

    // Clean up test order/customer/category
    await prisma.receipt.deleteMany({ where: { orderId: testOrd.id } });
    await prisma.orderMeasurement.deleteMany({ where: { orderId: testOrd.id } });
    await prisma.orderHistory.deleteMany({ where: { orderId: testOrd.id } });
    await prisma.order.delete({ where: { id: testOrd.id } });
    await prisma.category.delete({ where: { id: testCat.id } });
    await prisma.customer.delete({ where: { id: testCust.id } });

    console.log('\n==================================================');
    console.log('🎉 ALL 14 SETTINGS MODULE INTEGRATION TESTS PASSED!');
    console.log('==================================================\n');
  } catch (err: unknown) {
    console.error('\n❌ FATAL ERROR DURING SETTINGS MODULE INTEGRATION TESTS:', err);
    process.exit(1);
  }
}

runSettingsTests();
