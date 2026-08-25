import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Initialising Tailor Shop database defaults...');

    // ── Default Settings (upsert — never overwrites existing user-set values) ──
    const defaults = [
        { key: 'shopName',         value: 'My Tailor Shop' },
        { key: 'shopPhone',        value: '' },
        { key: 'alternativePhone', value: '' },
        { key: 'shopAddress',      value: '' },
        { key: 'city',             value: '' },
        { key: 'email',            value: '' },
        { key: 'website',          value: '' },
        { key: 'footerMessage',    value: 'Thank you for your visit.' },
        { key: 'receiptWidth',     value: '80mm' },
        { key: 'showShopLogo',     value: 'true' },
        { key: 'showShopPhone',    value: 'true' },
        { key: 'showShopAddress',  value: 'true' },
        { key: 'orderPrefix',      value: 'ORD' },
        { key: 'customerPrefix',   value: 'CUS' },
        { key: 'workerPrefix',     value: 'WRK' },
        { key: 'theme',            value: 'Light' },
    ];

    for (const setting of defaults) {
        await prisma.settings.upsert({
            where:  { key: setting.key },
            update: {},
            create: setting,
        });
    }

    // ── Default Admin User (upsert — safe to re-run) ──────────────────────────
    const passwordHash = await bcrypt.hash('admin12345', 10);

    await prisma.user.upsert({
        where:  { username: 'admin123' },
        update: {},                       // never overwrite if already exists
        create: {
            name:        'Admin',
            username:    'admin123',
            passwordHash,
            role:        'ADMIN',
            isActive:    true,
            lastLoginAt: new Date(),
        },
    });

    console.log('✅ Default settings ready.');
    console.log('✅ Admin user ready  →  username: admin123  |  password: admin12345');
}

main()
    .catch((e) => {
        console.error('❌ Seed error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
