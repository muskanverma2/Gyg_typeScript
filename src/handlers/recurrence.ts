const serverless = require('serverless-http');
const express = require('express');
const cors = require('cors');
const connectDB = require('../config/db');
const recurrenceRoute = require('../routes/v1/recurrence.route');
const app = express();
app.use(cors());
app.use(express.json());
app.use('/v1/recurrence', recurrenceRoute);
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'recurrence' });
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
