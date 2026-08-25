import bcrypt from 'bcryptjs';
import { prisma } from './config/prisma.js';

async function seedAdmin() {
  await prisma.user.deleteMany({});
  console.log('Cleared previous users.');

  const passwordHash = await bcrypt.hash('dream12309', 10);

  // Create primary user with exact username
  const admin = await prisma.user.create({
    data: {
      name: 'Shop Owner',
      username: 'dreamCatcher1230',
      passwordHash,
      role: 'ADMIN',
      isActive: true,
      lastLoginAt: new Date(),
    },
  });

  console.log('✅ Created User Account:');
  console.log(`- Name: ${admin.name}`);
  console.log(`- Username: ${admin.username}`);
  console.log(`- Password: dream12309`);
}

seedAdmin().finally(() => prisma.$disconnect());
