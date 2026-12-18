import { app } from './app.js'
import { env } from './config/env.js'
const server = app.listen(env.PORT, () =>
  console.log(JSON.stringify({ event: 'listening', port: env.PORT })),
)
process.on('SIGTERM', () => server.close())
