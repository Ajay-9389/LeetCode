
const { createClient } = require('redis');

const client = createClient({
    username: 'default',
    password: process.env.REDIS_PASS,
    socket: {
        host: 'toes-extensible-ennobling-90248.db.redis.io',
        port: 19935
    }
});

client.on('error', (err) => {
    console.log('Redis Error:', err);
});

module.exports = client;
