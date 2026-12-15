const { PrismaClient } = require('@prisma/client');

/**
 * Mongoose automatically defaults to the "test" database when MONGODB_URI omits
 * a database name in the URL path, whereas Prisma/Atlas rejects an empty DB name
 * with Error code 8000 ("empty database name not allowed").
 * Ensure MONGODB_URI always carries an explicit database name before Prisma connects.
 */
function ensureMongoDatabaseName(uri, fallbackDb = process.env.MONGODB_DB || 'test') {
  if (!uri || typeof uri !== 'string') return uri;

  const trimmed = uri.trim();
  const match = trimmed.match(/^(mongodb(?:\+srv)?:\/\/[^/?]+)(?:\/([^?]*))?(\?.*)?$/i);
  if (!match) return trimmed;

  const [, authority, dbName = '', query = ''] = match;
  if (dbName.trim()) {
    return trimmed;
  }

  const cleanFallback = fallbackDb.replace(/^\/+/, '') || 'test';
  console.warn(`MONGODB_URI had no database name; defaulting to "/${cleanFallback}"`);
  return `${authority}/${cleanFallback}${query}`;
}

const resolvedUri = ensureMongoDatabaseName(process.env.MONGODB_URI);
if (resolvedUri && resolvedUri !== process.env.MONGODB_URI) {
  process.env.MONGODB_URI = resolvedUri;
}

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.__prisma ||
  new PrismaClient({
    datasources: resolvedUri ? { db: { url: resolvedUri } } : undefined,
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
  ensureMongoDatabaseName,
};
