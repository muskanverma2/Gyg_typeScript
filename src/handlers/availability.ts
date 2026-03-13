const serverless = require('serverless-http');
const express = require('express');
const cors = require('cors');
const connectDB = require('../config/db');
const availabilityRoute = require('../routes/v1/availability.route');
const app = express();
app.use(cors());
app.use(express.json());
app.use('/v1/availability', availabilityRoute);
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'availability' });
});
const serverlessHandler = serverless(app, {
  binary: ['image/*', 'application/pdf']
});
let dbConnectionPromise;
const handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    if (!dbConnectionPromise) {
      dbConnectionPromise = connectDB();
    }
    await dbConnectionPromise;
    return await serverlessHandler(event, context);
  } catch (error) {
    console.error('Database connection error:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({
        success: false,
        message: 'Database connection failed',
        error: error.message
      })
    };
  }
};

module.exports = { handler };
