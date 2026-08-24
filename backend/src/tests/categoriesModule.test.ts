import { categoryService } from '../services/category.service.js';
import { measurementService } from '../services/measurement.service.js';
import { databaseService } from '../services/database.service.js';
import { prisma } from '../config/prisma.js';

async function runCategoriesModuleTests() {
  console.log('🧪 Starting Categories & Measurements Module Integration Tests...\n');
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

    // 2. Create Category
    console.log('\nTest 2: Create Category');
    const timestamp = Date.now();
    const cat1 = await categoryService.createCategory({
      name: `Test Category ${timestamp}`,
      description: 'Formal garments for testing',
      status: 'Active',
    });
    assert(!!cat1.id, 'Category created with valid ID');
    assert(cat1.name === `Test Category ${timestamp}`, 'Category name matches payload');

    // 3. Search Category
    console.log('\nTest 3: Search Categories');
    const searchRes = await categoryService.getAllCategories({ search: `Test Category ${timestamp}` });
    assert(searchRes.length > 0 && searchRes[0].id === cat1.id, 'Category found searching by name');

    // 4. Sort Categories
    console.log('\nTest 4: Sort Categories');
    const sortedCats = await categoryService.getAllCategories({ sortBy: 'nameAsc' });
    const names = sortedCats.map((c) => c.name);
    const isSorted = names.slice(0, -1).every((n, i) => n.localeCompare(names[i + 1]) <= 0);
    assert(isSorted, 'Categories sorted alphabetically');

    // 5. Update Category
    console.log('\nTest 5: Update Category');
    const updatedCat = await categoryService.updateCategory(cat1.id, {
      description: 'Updated description for testing',
    });
    assert(updatedCat.description === 'Updated description for testing', 'Category description updated');

    // 6. Create Measurement belonging to Category
    console.log('\nTest 6: Create Measurement');
    const meas1 = await measurementService.createMeasurement({
      categoryId: cat1.id,
      name: 'Chest',
      valueType: 'NUMBER',
      unit: 'inches',
      required: true,
      sortOrder: 1,
    });
    assert(!!meas1.id, 'Measurement created with valid ID');
    assert(meas1.categoryId === cat1.id, 'Measurement linked to Category ID');

    // 7. Reject Invalid Category ID for Measurement Creation
    console.log('\nTest 7: Reject Invalid Category ID');
    let caughtError = false;
    try {
      await measurementService.createMeasurement({
        categoryId: 'non-existent-category-uuid',
        name: 'Invalid Meas',
      });
    } catch (err: unknown) {
      caughtError = true;
    }
    assert(caughtError === true, 'Measurement creation rejected for non-existent Category ID');

    // 8. Filter Measurements by Category
    console.log('\nTest 8: Filter Measurements by Category');
    const catMeas = await measurementService.getMeasurementsByCategory(cat1.id);
    assert(catMeas.length === 1 && catMeas[0].name === 'Chest', 'Fetched measurements for specific Category');

    // 9. Search Measurements
    console.log('\nTest 9: Search Measurements');
    const searchMeas = await measurementService.getAllMeasurements({ search: 'Chest' });
    assert(searchMeas.some((m) => m.name === 'Chest'), 'Found measurement searching by name "Chest"');

    // 10. Measurement Image Upload (Base64)
    console.log('\nTest 10: Measurement Image Upload');
    const sampleBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const measWithImg = await measurementService.createMeasurement({
      categoryId: cat1.id,
      name: 'Shoulder Diagram',
      valueType: 'NUMBER',
      imageBase64: sampleBase64,
    });
    assert(!!measWithImg.imagePath, 'Measurement reference image saved');
    assert(Boolean(measWithImg.imagePath?.startsWith('assets/measurements/')), 'Asset saved in relative assets/measurements/ path');

    // 11. Measurement Image Replacement
    console.log('\nTest 11: Measurement Image Replacement');
    const sampleBase64New = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const measReplaced = await measurementService.updateMeasurement(measWithImg.id, {
      imageBase64: sampleBase64New,
    });
    assert(measReplaced.imagePath !== measWithImg.imagePath, 'Image path updated to new asset');

    // 12. Measurement Image Deletion
    console.log('\nTest 12: Measurement Image Deletion');
    const measImgDeleted = await measurementService.updateMeasurement(measReplaced.id, {
      imagePath: null,
    });
    assert(measImgDeleted.imagePath === null, 'Measurement reference image deleted safely');

    // 13. Soft Delete Measurement
    console.log('\nTest 13: Soft Delete Measurement');
    await measurementService.softDeleteMeasurement(meas1.id);
    const postDeleteMeas = await measurementService.getAllMeasurements({ categoryId: cat1.id });
    assert(!postDeleteMeas.some((m) => m.id === meas1.id), 'Soft-deleted measurement excluded from active queries');

    // 14. Soft Delete Category
    console.log('\nTest 14: Soft Delete Category');
    await categoryService.softDeleteCategory(cat1.id);
    const postDeleteCat = await categoryService.getAllCategories({ search: `Test Category ${timestamp}` });
    assert(postDeleteCat.length === 0, 'Soft-deleted category excluded from active queries');

    console.log(`\n----------------------------------------`);
    console.log(`📊 Test Summary: ${passed} Passed, ${failed} Failed`);
    console.log(`----------------------------------------\n`);
  } catch (err: unknown) {
    console.error('Fatal error during category/measurement module tests:', err);
  } finally {
    await prisma.$disconnect();
  }
}

runCategoriesModuleTests();
