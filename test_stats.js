const mongoose = require('mongoose');
const StatisticsService = require('./src/services/statistics.service');
const Log = require('./src/models/Log');
const dotenv = require('dotenv');

dotenv.config();

const test = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/baby_feed');
        console.log('Connected to MongoDB');

        const childId = 'test-child-id'; // Use a valid test child ID if possible

        console.log('Fetching statistics for This Week...');
        const stats = await StatisticsService.getStatistics(childId, 'Feeding', 'This Week');
        console.log('Feeding stats:', JSON.stringify(stats, null, 2));

        console.log('Fetching summary...');
        const summary = await StatisticsService.getSummary(childId);
        console.log('Summary:', JSON.stringify(summary, null, 2));

        await mongoose.disconnect();
    } catch (error) {
        console.error('Test failed:', error);
        process.exit(1);
    }
};

test();
