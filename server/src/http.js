import { isObjectIdOrHexString } from 'mongoose'
export function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}
export function id(value) {
  if (!isObjectIdOrHexString(value)) fail(400, 'Invalid application ID')
  return value
}
export const send = (res, data, status = 200) => res.status(status).json({ data })
export function errors(err, req, res, next) {
  if (res.headersSent) return next(err)
  let status = err.status || 500,
    message = err.message
  if (err.name === 'ZodError') {
    status = 400
    message = err.issues
      .map((i) => [i.path.join('.'), i.message].filter(Boolean).join(' '))
      .join(', ')
  }
  if (err.code === 11000) {
    status = 409
    message = 'Email already registered'
  }
  if (err.name === 'VersionError') {
    status = 409
    message = 'Record changed. Refresh and try again.'
  }
  if (err.type === 'entity.parse.failed') message = 'Invalid JSON'
  if (status >= 500) {
    console.error(err.name)
    message = 'Service unavailable. Please try again.'
  }
  res.status(status).json({ error: message })
}
