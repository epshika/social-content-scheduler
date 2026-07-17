require('dotenv').config();
const { Worker } = require('bullmq');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const { createRedisConnection } = require('../config/redis');
const { QUEUE_NAME } = require('../queues/publishQueue');
const { STATUS_CHANNEL } = require('../queues/statusChannel');
const Post = require('../models/Post');
const AuditLog = require('../models/AuditLog');

const publisherConnection = createRedisConnection(); // used to PUBLISH status events

async function publishStatus(workspaceId, payload) {
  await publisherConnection.publish(STATUS_CHANNEL, JSON.stringify({ workspaceId, ...payload }));
}

/**
 * Simulates calling a real provider's publish API. ~20% of attempts fail on
 * purpose so the retry/backoff path in this project actually gets
 * exercised, the same way a flaky third-party API would in production.
 */
async function simulatePublish() {
  await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 1500));
  if (Math.random() < 0.2) {
    throw new Error('Provider API returned a transient 503');
  }
  return { externalId: `mock_${Date.now()}` };
}

async function processJob(job) {
  const { postId, accountId } = job.data;
  const post = await Post.findById(postId);
  if (!post) throw new Error(`Post ${postId} no longer exists`);

  const target = post.targets.find((t) => t.account.toString() === accountId);
  if (!target) throw new Error(`Target account ${accountId} not found on post ${postId}`);

  target.status = 'processing';
  target.attempts += 1;
  post.status = 'publishing';
  await post.save();
  await publishStatus(post.workspace, { postId: post._id, accountId, status: 'processing', attempt: target.attempts });

  try {
    await simulatePublish();

    target.status = 'published';
    target.publishedAt = new Date();
    target.lastError = null;
  } catch (err) {
    target.status = 'failed';
    target.lastError = err.message;
    throw err; // let BullMQ retry with backoff; final failure is handled in the 'failed' listener
  } finally {
    // Recompute the parent post status from its targets.
    const allDone = post.targets.every((t) => ['published', 'failed'].includes(t.status));
    const anyFailed = post.targets.some((t) => t.status === 'failed');
    if (allDone) post.status = anyFailed ? 'failed' : 'published';
    await post.save();
  }

  await AuditLog.create({
    workspace: post.workspace,
    actor: null,
    action: 'post.publish.succeeded',
    target: post._id.toString(),
    meta: { accountId, attempts: target.attempts },
  });

  await publishStatus(post.workspace, { postId: post._id, accountId, status: 'published', postStatus: post.status });

  return { ok: true };
}

async function main() {
  await connectDB();

  const worker = new Worker(QUEUE_NAME, processJob, {
    connection: createRedisConnection(),
    concurrency: 5,
  });

  worker.on('completed', (job) => {
    console.log(`[worker] job ${job.id} completed (post ${job.data.postId} -> account ${job.data.accountId})`);
  });

  worker.on('failed', async (job, err) => {
    console.warn(`[worker] job ${job.id} failed attempt ${job.attemptsMade}/${job.opts.attempts}: ${err.message}`);

    const isFinalAttempt = job.attemptsMade >= job.opts.attempts;
    if (isFinalAttempt) {
      const post = await Post.findById(job.data.postId);
      if (post) {
        await AuditLog.create({
          workspace: post.workspace,
          actor: null,
          action: 'post.publish.failed',
          target: post._id.toString(),
          meta: { accountId: job.data.accountId, error: err.message },
        });
        await publishStatus(post.workspace, {
          postId: post._id,
          accountId: job.data.accountId,
          status: 'failed',
          error: err.message,
        });
      }
    }
  });

  console.log('[worker] publish worker started, waiting for jobs...');

  process.on('SIGTERM', async () => {
    await worker.close();
    await mongoose.connection.close();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error('[worker] fatal error', err);
  process.exit(1);
});
