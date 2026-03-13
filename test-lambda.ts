require('dotenv').config();
const { handler } = require('./src/handlers/main');
const event = {
  httpMethod: 'GET',
  path: '/',
  headers: {},
  queryStringParameters: null,
  body: null,
  isBase64Encoded: false,
};
const context = {};

(async () => {
  try {
    const response = await handler(event, context);
    console.log('Lambda response:');
    console.log(JSON.stringify(response, null, 2));
  } catch (err) {
    console.error('Lambda error:');
    console.error(err);
  }
})();

