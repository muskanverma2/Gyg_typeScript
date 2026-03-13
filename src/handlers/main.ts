import serverless from 'serverless-http';
import app from '../../app';
import connectDB from '../config/db';

const serverlessHandler = serverless(app, {
  binary: ['image/*', 'application/pdf']
});

export const handler = async (event: any, context: any) => {
  context.callbackWaitsForEmptyEventLoop = false;
  try {
    await connectDB();
  } catch (error: any) {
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
