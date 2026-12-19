import { Schema, model } from 'mongoose'
import { statuses, priorities } from '../../shared/schema.js'
const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }
const expiresAt = { type: Date, expires: 0 }
const options = { timestamps: true, optimisticConcurrency: true }
export const User = model(
  'User',
  new Schema(
    {
      name: { type: String, required: true },
      email: { type: String, unique: true, required: true },
      hash: { type: String, select: false },
      demo: Boolean,
      version: { type: Number, default: 0 },
      expiresAt,
    },
    options,
  ),
)
const status = { type: String, required: true, enum: statuses }
const schema = new Schema(
  {
    owner,
    expiresAt,
    company: { type: String, required: true },
    title: { type: String, required: true },
    date: { type: String, required: true },
    priority: { type: String, enum: priorities, required: true },
    status,
    location: String,
    mode: String,
    type: { type: String },
    source: String,
    description: String,
    posting: String,
    salary: String,
    currency: String,
    recruiter: String,
    contact: String,
    followUp: String,
    assessment: String,
    preparation: String,
    interview: Date,
    interviewType: String,
    meeting: String,
    notes: String,
    history: [{ _id: false, status, at: { type: Date, default: Date.now } }],
  },
  options,
)
schema.index({ owner: 1, date: -1, _id: -1 })
schema.index({ owner: 1, status: 1, date: -1 })
export const Application = model('Application', schema)
const receipt = new Schema(
  {
    owner,
    application: { type: Schema.Types.ObjectId, ref: 'Application', required: true },
    key: { type: String, required: true },
    expiresAt,
  },
  options,
)
receipt.index({ owner: 1, key: 1 }, { unique: true })
export const Notification = model('Notification', receipt)
