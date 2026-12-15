const { PrismaClient } = require('@prisma/client');

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.__prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__prisma = prisma;
}

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI environment variable is not defined');
    }

    await prisma.$connect();
    // Verify MongoDB responsiveness with a lightweight ping command
    await prisma.$runCommandRaw({ ping: 1 });
    console.log('Prisma connected to MongoDB Atlas successfully');
    return prisma;
  } catch (error) {
    console.error('PRISMA DATABASE CONNECTION FAILED:', error.message);
    return null;
  }
};

const checkDBHealth = async () => {
  try {
    await prisma.$runCommandRaw({ ping: 1 });
    return true;
  } catch {
    return false;
  }
};

process.on('SIGINT', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});

module.exports = {
  prisma,
  connectDB,
  checkDBHealth,
};
