// Vercel serverless entrypoint.
// Vercel doesn't run `server.js`/`app.listen()` — it invokes this handler per
// request. We ensure the DB is connected (once per warm instance) and then
// delegate to the same Express app used in local development.
const app = require('../src/app');
const connectDB = require('../src/config/dbServerless');

let connectionPromise;

module.exports = async (req, res) => {
    try {
        if (!connectionPromise) {
            connectionPromise = connectDB();
        }
        await connectionPromise;
    } catch (error) {
        // Reset so the next request retries the connection.
        connectionPromise = undefined;
        console.error(`Database connection error: ${error.message}`);
        return res.status(503).json({
            success: false,
            error: 'Service temporarily unavailable',
            code: 'DB_UNAVAILABLE'
        });
    }

    return app(req, res);
};
