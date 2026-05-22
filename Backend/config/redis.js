const redis = require('redis');

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
const client = redis.createClient({
  url: redisUrl
});

client.on('error', (err) => {
  // Catch but don't crash
  console.warn('Redis Client Connection Warning:', err.message || err);
});

client.on('connect', () => {
  console.log('Connected to Redis');
});

// Connect to redis asynchronously
(async () => {
  try {
    await client.connect();
  } catch (err) {
    console.warn('Could not establish connection with Redis. Using in-memory fallback for token revocation.');
  }
})();

// In-memory fallback map for token blacklisting if Redis is unavailable
const fallbackBlacklist = new Map();

const redisClientWrapper = {
  exists: async (key) => {
    if (client.isOpen) {
      try {
        const val = await client.exists(key);
        return val === 1 || val === true;
      } catch (err) {
        console.warn('Redis exists command failed, falling back to memory store.');
      }
    }
    return fallbackBlacklist.has(key);
  },
  set: async (key, value) => {
    if (client.isOpen) {
      try {
        return await client.set(key, value);
      } catch (err) {
        console.warn('Redis set command failed, falling back to memory store.');
      }
    }
    fallbackBlacklist.set(key, value);
  },
  expireAt: async (key, timestamp) => {
    if (client.isOpen) {
      try {
        return await client.expireAt(key, timestamp);
      } catch (err) {
        console.warn('Redis expireAt command failed, falling back to memory store.');
      }
    }
    // timestamp is in seconds (unix epoch)
    const msDelay = (timestamp * 1000) - Date.now();
    if (msDelay > 0) {
      setTimeout(() => {
        fallbackBlacklist.delete(key);
      }, msDelay);
    } else {
      fallbackBlacklist.delete(key);
    }
  }
};

module.exports = redisClientWrapper;
