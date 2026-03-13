import 'dotenv/config';
import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import { handler } from './src/handlers/main';
const app = express();
const PORT = process.env.LAMBDA_PORT || 5000;
app.use(bodyParser.json());
app.use(async (req: Request, res: Response) => {
  try {
    const event = {
      httpMethod: req.method,
      path: req.path,
      headers: req.headers as Record<string, string>,
      queryStringParameters: Object.keys(req.query).length ? req.query as Record<string, string> : null,
      body: req.body && Object.keys(req.body).length ? JSON.stringify(req.body) : null,
      isBase64Encoded: false,
    };
    const context: any = {};
    const lambdaResponse: any = await handler(event, context);
    res.status(lambdaResponse.statusCode || 200);

    if (lambdaResponse.headers) {
      Object.entries(lambdaResponse.headers).forEach(([key, value]) => {
        if (value !== undefined) {
          res.setHeader(key, value as string | number | string[]);
        }
      });
    }
    if (lambdaResponse.isBase64Encoded) {
      res.send(Buffer.from(lambdaResponse.body, 'base64'));
    } else {
      res.send(lambdaResponse.body);
    }
  } catch (err: any) {
    console.error('Error invoking local Lambda:', err);
    res.status(500).json({ message: 'Error invoking local Lambda', error: err.message });
  }
});
app.listen(PORT, () => {
  console.log(`Local Lambda HTTP server running on http://localhost:${PORT}`);
});

