import { Db, MongoClient } from 'mongodb';

let client: MongoClient | null = null;
let cachedDb: Db | null = null;
let connectingPromise: Promise<Db> | null = null;

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI;
  return typeof uri === 'string' && uri.trim().length > 0;
}

export function getMongoDbName(): string {
  const raw = process.env.MONGODB_DB_NAME?.trim();
  if (raw && /^[a-zA-Z0-9_-]{1,64}$/.test(raw)) {
    return raw;
  }
  return 'nutrilens';
}

export async function getDb(): Promise<Db> {
  if (!isMongoConfigured()) {
    throw new Error('MONGODB_URI is not configured on the server.');
  }

  if (cachedDb) return cachedDb;
  if (connectingPromise) return connectingPromise;

  const uri = process.env.MONGODB_URI!.trim();
  const dbName = getMongoDbName();

  connectingPromise = (async () => {
    const newClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
    });
    await newClient.connect();
    await newClient.db(dbName).command({ ping: 1 });
    client = newClient;
    cachedDb = newClient.db(dbName);
    return cachedDb;
  })();

  try {
    return await connectingPromise;
  } catch (err) {
    connectingPromise = null;
    cachedDb = null;
    client = null;
    throw err;
  }
}

export async function closeDb(): Promise<void> {
  if (client) {
    await client.close();
  }
  client = null;
  cachedDb = null;
  connectingPromise = null;
}
