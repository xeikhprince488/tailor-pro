import { authService } from './services/auth.service.js';
import { prisma } from './config/prisma.js';

async function main() {
  const users = await prisma.user.findMany();
  console.log('=== CURRENT SYSTEM USERS ===');
  for (const u of users) {
    console.log(`- ID: ${u.id} | Name: "${u.name}" | Username: "${u.username}" | Role: ${u.role}`);
  }

  console.log('\n--- Testing Login with dreamCatcher1230 ---');
  try {
    const session = await authService.login('dreamCatcher1230', 'dream12309');
    console.log('✅ LOGIN SUCCESSFUL! Token generated for:', session.user.username);
  } catch (err: unknown) {
    console.error('❌ LOGIN ERROR:', err);
  }
}

main().finally(() => prisma.$disconnect());
