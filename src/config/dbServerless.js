const mongoose = require('mongoose');
const env = require('./env');

// Cache the connection across serverless invocations. On Vercel the module
// scope is reused while a function instance stays warm, so we avoid opening a
// new connection (and exhausting the Mongo connection pool) on every request.
let cached = global._mongoose;
if (!cached) {
    cached = global._mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
    if (cached.conn) {
        return cached.conn;
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(env.mongodbUri, {
                family: 4,
                serverSelectionTimeoutMS: 5000,
                connectTimeoutMS: 10000,
                socketTimeoutMS: 45000,
                maxPoolSize: 10,
                // Don't buffer commands while disconnected — fail fast instead.
                bufferCommands: false
            })
            .then((mongooseInstance) => mongooseInstance);
    }

    try {
        cached.conn = await cached.promise;
    } catch (error) {
        cached.promise = null;
        throw error;
    }

    return cached.conn;
};

module.exports = connectDB;
