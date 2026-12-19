import mongoose from 'mongoose'
import { connect } from './config.js'
import { createDemo } from './auth.js'
import { Application } from './models.js'
try {
  await connect()
  const demo = await createDemo()
  console.log(
    'Created isolated 24-hour sample workspace',
    demo.id,
    'with',
    await Application.countDocuments({ owner: demo.id }),
    'records. Explore Demo creates a fresh copy.',
  )
} finally {
  await mongoose.disconnect()
}
