const { Redis } = require('ioredis');

function createRedisConnection() {
  return new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT) || 6379,
    maxRetriesPerRequest: null, // required by BullMQ
  });
}

module.exports = { createRedisConnection };
