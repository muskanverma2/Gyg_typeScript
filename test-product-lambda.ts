require('dotenv').config();
const { handler } = require('./src/handlers/product');
const event = {
  httpMethod: 'GET',
  path: '/v1/product',
  headers: {},
  queryStringParameters: null,
  body: null,
  isBase64Encoded: false,
};
const context = {};
(async () => {
  try {
    const response = await handler(event, context);
    console.log('Lambda response (product):');
    console.log(JSON.stringify(response, null, 2));
  } catch (err) {
    console.error('Lambda error (product):');
    console.error(err);
  }
})();

