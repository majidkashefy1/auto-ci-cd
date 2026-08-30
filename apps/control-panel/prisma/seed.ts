/** Seed: initial admin user + default environments. Run: npm run db:seed */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminEmail = (process.env['ADMIN_EMAIL'] ?? 'admin@example.com').toLowerCase();
  const adminPassword = process.env['ADMIN_PASSWORD'] ?? 'ChangeMe!1234567890';

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: 'Admin',
      role: 'admin',
      passwordHash,
    },
  });
  console.log(`admin user ready: ${adminEmail}`);

  const registryRepo = process.env['DEFAULT_REGISTRY_REPO'] ?? 'majidkashefy1/sample-service';
  const count = await prisma.environment.count();
  if (count === 0) {
    await prisma.environment.createMany({
      data: [
        {
          name: 'staging',
          namespace: 'auto-cicd-staging',
          registryRepo,
          ingressHost: 'sample-service.staging.example.com',
          canaryEnabled: false,
        },
        {
          name: 'production',
          namespace: 'auto-cicd-production',
          registryRepo,
          ingressHost: 'sample-service.example.com',
          canaryEnabled: true,
        },
      ],
    });
    console.log('default environments created: staging, production');
  } else {
    console.log(`environments already exist (${count}), skipping`);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
