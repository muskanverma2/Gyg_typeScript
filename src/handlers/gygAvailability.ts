const serverless = require('serverless-http');
const express = require('express');
const cors = require('cors');
const connectDB = require('../config/db');
const gygAvailabilityRoute = require('../routes/v1/gygAvailability.route');
const app = express();
app.use(cors());
app.use(express.json());
app.use('/v1/gygAvailability', gygAvailabilityRoute);
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'gygAvailability' });
});
const serverlessHandler = serverless(app, {
  binary: ['image/*', 'application/pdf']
});
const handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    await connectDB();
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
  return await serverlessHandler(event, context);
};

module.exports = { handler };
