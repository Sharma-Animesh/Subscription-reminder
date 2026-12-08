import { setServers } from "node:dns";
import mongoose from "mongoose";
import { DB_URI, NODE_ENV } from '../config/env.js';

if (!DB_URI) {
  throw new Error('DB_URI is required. Set it in the deployment environment or the local environment file.');
}

const connectToDatabase = async () => {
  try {
    const localDnsServer = process.env.MONGODB_DNS_SERVER;
    if ((NODE_ENV || 'development') === 'development' && localDnsServer) {
      setServers([localDnsServer]);
    }
    await mongoose.connect(DB_URI);
    console.log(`Connected to database in ${NODE_ENV || 'development'} mode`);
  } catch (error) {
    const topology = error.reason;
    const summary = {
      name: error.name,
      code: error.code ?? error.cause?.code,
      topology: topology?.type,
      servers: Array.from(topology?.servers ?? [], ([address, server]) => ({
        address,
        type: server.type,
        error: server.error?.name,
        code: server.error?.code,
        codeName: server.error?.codeName,
        cause: server.error?.cause?.code ?? server.error?.cause?.name,
      })),
    };
    console.error('MongoDB connection failed:', JSON.stringify(summary));
    process.exit(1);
  }
};

export default connectToDatabase;
