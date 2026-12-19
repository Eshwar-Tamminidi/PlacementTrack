import { app } from './app.js'
import { connect, PORT, production } from './config.js'
import mongoose from 'mongoose'
try {
  await connect()
  const server = app.listen(Number(PORT), production ? '0.0.0.0' : '127.0.0.1', () =>
    console.log('PlacementTrack API listening on', PORT),
  )
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () =>
      server.close(async () => {
        await mongoose.disconnect()
        process.exit(0)
      }),
    )
} catch (err) {
  console.error('Database startup failed. Check MongoDB and configuration.', err.name)
  process.exit(1)
}
