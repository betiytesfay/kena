require('dotenv').config();
const app = require('./app');

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

console.log('Loaded DATABASE_URL:', process.env.DATABASE_URL ? 'YES' : 'NO');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});