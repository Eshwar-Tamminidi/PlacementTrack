import { z } from 'zod'
export const statuses = [
  'Saved',
  'Applied',
  'Assessment',
  'Interview',
  'Offer',
  'Rejected',
  'Withdrawn',
]
export const active = statuses.slice(1, 4)
export const priorities = ['Low', 'Medium', 'High']
export const modes = ['Remote', 'Hybrid', 'On-site']
export const types = ['Internship', 'Full-time', 'Part-time', 'Contract']
export const sources = [
  'LinkedIn',
  'Indeed',
  'Company Website',
  'Referral',
  'Campus Placement',
  'Other',
]
export const interviews = ['Video', 'Phone', 'On-site', 'Technical', 'HR', 'Other']
const name = z.string().trim().min(2, 'Enter at least two characters').max(80)
const email = z.string().trim().toLowerCase().max(254).email('Enter a valid email')
const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .refine((s) => new TextEncoder().encode(s).length <= 72, 'Use at most 72 bytes')
const match = { path: ['confirm'], message: 'Passwords must match' }
export const login = z
  .object({ email, password: z.string().min(1, 'Enter your password').max(72) })
  .strict()
export const profile = z.object({ name }).strict()
export const register = z
  .object({ email, name, password, confirm: z.string() })
  .strict()
  .refine((v) => v.password === v.confirm, match)
export const changePassword = z
  .object({ current: z.string().min(1).max(72), password, confirm: z.string() })
  .strict()
  .refine((v) => v.password === v.confirm, match)
const optional = (s) => s.or(z.literal('')).optional()
const text = (size = 150) => z.string().trim().max(size).optional()
const required = z.string().trim().min(1, 'Required').max(120)
const url = optional(z.url({ protocol: /^https?$/ }).max(2000))
const day = optional(z.iso.date())
export const statusSchema = z.object({ status: z.enum(statuses) }).strict()
export const application = statusSchema.extend({
  company: required,
  title: required,
  date: z.iso.date(),
  priority: z.enum(priorities),
  location: text(),
  mode: optional(z.enum(modes)),
  type: optional(z.enum(types)),
  source: optional(z.enum(sources)),
  description: text(6000),
  posting: url,
  salary: text(80),
  currency: text(10),
  recruiter: text(),
  contact: optional(email),
  followUp: day,
  assessment: day,
  preparation: day,
  interview: optional(z.iso.datetime({ offset: true })),
  interviewType: optional(z.enum(interviews)),
  meeting: url,
  notes: text(6000),
})
export const filters = z
  .object({
    q: text(120),
    status: optional(z.enum([...statuses, 'Active'])),
    priority: optional(z.enum(priorities)),
    mode: optional(z.enum(modes)),
    source: optional(z.enum(sources)),
    type: optional(z.enum(types)),
    from: day,
    to: day,
    sort: z.enum(['date', 'company', 'title', 'status', 'priority', 'updatedAt']).default('date'),
    order: z.enum(['asc', 'desc']).default('desc'),
    page: z.coerce.number().int().positive().max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict()
  .refine((f) => !f.from || !f.to || f.from <= f.to, 'Check your date range')
