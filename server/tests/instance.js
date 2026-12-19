import { app } from '../src/app.js'
import { connect, PORT } from '../src/config.js'
import mongoose from 'mongoose'
await connect()
if (!/^pt_test_[a-f0-9-]{36}$/.test(mongoose.connection.name)) throw Error('Test DB only')
const server = app.listen(Number(PORT), '127.0.0.1')
process.on('SIGTERM', async () => {
  server.close()
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
  process.exit()
})
