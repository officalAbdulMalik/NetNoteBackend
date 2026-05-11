const mongoose = require('mongoose');
const env = require('./env');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(env.mongodbUri, {
            family: 4,                        // Force IPv4 to avoid handshake issues on macOS
            serverSelectionTimeoutMS: 5000,    // Fail faster if network is blocked
            connectTimeoutMS: 10000,           // Time to wait for initial connection
            socketTimeoutMS: 45000,            // Time to wait for socket activity
            maxPoolSize: 10                    // Limit pool size to reduce handshake frequency
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;
