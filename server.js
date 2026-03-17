require('dotenv').config();
const app = require('./src/app');
const env = require('./src/config/env');
const connectDB = require('./src/config/db');

// Connect to Database
connectDB();

const PORT = env.port || 3000;

app.listen(PORT, () => {
    console.log(`Server running in ${env.nodeEnv} mode on port ${PORT}`);
});
