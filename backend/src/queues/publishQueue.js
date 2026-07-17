const { Queue } = require('bullmq');
const { createRedisConnection } = require('../config/redis');

const QUEUE_NAME = 'post-publish';

const publishQueue = new Queue(QUEUE_NAME, { connection: createRedisConnection() });

/**
 * Enqueues one job per (post, target account) pair so each social account
 * publish attempt succeeds or fails independently, and can be retried on
 * its own.
 */
async function enqueuePublishJob({ postId, accountId, delayMs = 0 }) {
  return publishQueue.add(
    'publish-to-account',
    { postId: postId.toString(), accountId: accountId.toString() },
    {
      delay: Math.max(delayMs, 0),
      attempts: 4,
      backoff: { type: 'exponential', delay: 3000 }, // 3s, 6s, 12s, 24s
      removeOnComplete: 200,
      removeOnFail: 500,
    }
  );
}

module.exports = { publishQueue, enqueuePublishJob, QUEUE_NAME };
