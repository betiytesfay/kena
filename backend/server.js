const app = require('./src/app');
const env = require('./src/config/env');

app.listen(env.port, () => {
    console.log(`[server] Kena backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
});
