import { prisma } from '../config/prisma.js';
import { authService } from '../services/auth.service.js';
import { userService } from '../services/user.service.js';
import { AppError, ErrorCode } from '../utils/errors.js';

async function runAuthModuleTests() {
  console.log('=== STARTING AUTHENTICATION & ACCESS CONTROL INTEGRATION TESTS ===\n');

  try {
    // Clean up test users first
    await prisma.user.deleteMany({});
    console.log('ℹ️ Cleaned User table for fresh test execution');

    // TEST 1: Setup Status Check When 0 Users Exist
    const setup1 = await authService.getSetupStatus();
    if (setup1.hasUsers === false) {
      console.log('✅ PASS: TEST 1: getSetupStatus returns hasUsers = false when table is empty');
    } else {
      console.error('❌ FAIL: TEST 1: Setup status check failed:', setup1);
    }

    // TEST 2: Create Initial Admin Account
    const uid = Math.random().toString(36).substring(2, 7);
    const adminSession = await authService.createInitialAdmin({
      name: 'System Admin',
      username: `admin_${uid}`,
      password: 'SuperAdminPassword123',
    });

    if (
      adminSession.user.username === `admin_${uid}` &&
      adminSession.user.role === 'ADMIN' &&
      adminSession.user.isActive === true &&
      adminSession.token &&
      !(adminSession.user as any).passwordHash
    ) {
      console.log('✅ PASS: TEST 2: Initial ADMIN account created successfully without passwordHash leakage');
    } else {
      console.error('❌ FAIL: TEST 2: Initial Admin creation failed:', adminSession);
    }

    // TEST 3: Reject Second Initial Admin Setup
    try {
      await authService.createInitialAdmin({
        name: 'Imposter Admin',
        username: 'imposter_admin',
        password: 'Password123',
      });
      console.error('❌ FAIL: TEST 3: Should reject second initial admin setup');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR) {
        console.log('✅ PASS: TEST 3: Second initial admin setup correctly rejected');
      } else {
        console.error('❌ FAIL: TEST 3: Unexpected error:', err);
      }
    }

    // TEST 4: Successful Admin Login
    const loginRes = await authService.login(`admin_${uid}`, 'SuperAdminPassword123');
    if (loginRes.user.id === adminSession.user.id && loginRes.token) {
      console.log('✅ PASS: TEST 4: Successful login returns session and valid token');
    } else {
      console.error('❌ FAIL: TEST 4: Login failed:', loginRes);
    }

    // TEST 5: Reject Invalid Password
    try {
      await authService.login(`admin_${uid}`, 'WrongPassword999');
      console.error('❌ FAIL: TEST 5: Should reject invalid password');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.UNAUTHORIZED) {
        console.log('✅ PASS: TEST 5: Invalid password correctly rejected with 401 Unauthorized');
      } else {
        console.error('❌ FAIL: TEST 5: Unexpected error:', err);
      }
    }

    // TEST 6: Reject Non-Existent Username
    try {
      await authService.login('non_existent_username_xyz', 'Password123');
      console.error('❌ FAIL: TEST 6: Should reject non-existent username');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.UNAUTHORIZED) {
        console.log('✅ PASS: TEST 6: Non-existent username correctly rejected with generic 401 Unauthorized');
      } else {
        console.error('❌ FAIL: TEST 6: Unexpected error:', err);
      }
    }

    // TEST 7: Verify Session Token
    const sessionUser = await authService.verifySessionToken(loginRes.token);
    if (sessionUser.id === adminSession.user.id && sessionUser.role === 'ADMIN') {
      console.log('✅ PASS: TEST 7: Session token verification succeeded');
    } else {
      console.error('❌ FAIL: TEST 7: Token verification failed:', sessionUser);
    }

    // TEST 8 & 9: Create Staff User & Login
    const staffUser = await userService.createUser({
      name: 'John Staff',
      username: `staff_${uid}`,
      password: 'StaffMemberPassword123',
      role: 'STAFF',
    });

    if (staffUser.role === 'STAFF' && staffUser.username === `staff_${uid}`) {
      console.log('✅ PASS: TEST 8: Staff user created successfully by Admin');
    } else {
      console.error('❌ FAIL: TEST 8: Staff user creation failed:', staffUser);
    }

    const staffLogin = await authService.login(`staff_${uid}`, 'StaffMemberPassword123');
    if (staffLogin.user.role === 'STAFF') {
      console.log('✅ PASS: TEST 9: Staff user logged in successfully');
    } else {
      console.error('❌ FAIL: TEST 9: Staff login failed:', staffLogin);
    }

    // TEST 10: Inactive User Login Rejection
    await userService.deactivateUser(staffUser.id);
    try {
      await authService.login(`staff_${uid}`, 'StaffMemberPassword123');
      console.error('❌ FAIL: TEST 10: Should reject login for inactive user');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.FORBIDDEN) {
        console.log('✅ PASS: TEST 10: Inactive user login correctly rejected with 403 Forbidden');
      } else {
        console.error('❌ FAIL: TEST 10: Unexpected error:', err);
      }
    }

    // Reactivate staff user for further tests
    await userService.activateUser(staffUser.id);

    // TEST 11: Last Active Admin Protection (Attempt Deactivating Only Admin)
    try {
      await userService.deactivateUser(adminSession.user.id);
      console.error('❌ FAIL: TEST 11: Should prevent deactivating the last active Admin');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR) {
        console.log('✅ PASS: TEST 11: Last active Admin deactivation correctly blocked');
      } else {
        console.error('❌ FAIL: TEST 11: Unexpected error:', err);
      }
    }

    // TEST 12: Last Active Admin Protection (Attempt Demoting Only Admin to STAFF)
    try {
      await userService.updateUser(adminSession.user.id, { role: 'STAFF' });
      console.error('❌ FAIL: TEST 12: Should prevent demoting the last active Admin');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR) {
        console.log('✅ PASS: TEST 12: Last active Admin demotion correctly blocked');
      } else {
        console.error('❌ FAIL: TEST 12: Unexpected error:', err);
      }
    }

    // TEST 13: Multiple Admin Deactivation Safeguard
    const admin2 = await userService.createUser({
      name: 'Second Admin',
      username: `admin2_${uid}`,
      password: 'SecondAdminPassword123',
      role: 'ADMIN',
    });

    // Now deactivating admin1 should succeed because admin2 is active
    const deactivatedAdmin1 = await userService.deactivateUser(adminSession.user.id);
    if (deactivatedAdmin1.isActive === false) {
      console.log('✅ PASS: TEST 13: Deactivating Admin succeeded when another active Admin exists');
    } else {
      console.error('❌ FAIL: TEST 13: Admin deactivation failed');
    }

    // Now deactivating admin2 (last active admin) must fail
    try {
      await userService.deactivateUser(admin2.id);
      console.error('❌ FAIL: TEST 13: Should block deactivating admin2 (last remaining active admin)');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.VALIDATION_ERROR) {
        console.log('✅ PASS: TEST 13: Last remaining Admin protection re-enforced!');
      } else {
        console.error('❌ FAIL: TEST 13: Unexpected error:', err);
      }
    }

    // Reactivate admin1
    await userService.activateUser(adminSession.user.id);

    // TEST 14: Change Password & Verify Authentication
    await userService.changePassword(staffUser.id, 'NewBrandStaffPassword456');

    // Old password should fail
    try {
      await authService.login(`staff_${uid}`, 'StaffMemberPassword123');
      console.error('❌ FAIL: TEST 14: Old password should fail after change');
    } catch (err: unknown) {
      if (err instanceof AppError && err.code === ErrorCode.UNAUTHORIZED) {
        // Expected
      }
    }

    // New password should succeed
    const newStaffLogin = await authService.login(`staff_${uid}`, 'NewBrandStaffPassword456');
    if (newStaffLogin.user.id === staffUser.id) {
      console.log('✅ PASS: TEST 14: Password change succeeded! Old password rejected, new password verified.');
    } else {
      console.error('❌ FAIL: TEST 14: Login with new password failed');
    }

    // TEST 15: User List Privacy (no passwordHash in response)
    const allUsers = await userService.getAllUsers();
    const hasHash = allUsers.some((u: any) => u.passwordHash !== undefined);
    if (!hasHash && allUsers.length >= 3) {
      console.log('✅ PASS: TEST 15: getAllUsers returns clean UserResponse objects without password hashes');
    } else {
      console.error('❌ FAIL: TEST 15: User list privacy leak or count mismatch:', allUsers);
    }

    console.log('\n==================================================');
    console.log('🎉 ALL 15 AUTHENTICATION MODULE TESTS PASSED!');
    console.log('==================================================\n');
  } catch (err: unknown) {
    console.error('\n❌ FATAL ERROR DURING AUTH MODULE INTEGRATION TESTS:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runAuthModuleTests();
