import { day } from './logic.js'
import { modes, types, sources, priorities } from './schema.js'
const companies = [
  'Stripe',
  'Figma',
  'Google',
  'Notion',
  'Microsoft',
  'Linear',
  'Spotify',
  'Airbnb',
  'Slack',
  'Dropbox',
  'Vercel',
  'Atlassian',
  'Adobe',
  'Canva',
  'Shopify',
  'Datadog',
  'Uber',
  'GitHub',
  'Amazon',
  'Asana',
  'Pinterest',
  'Netflix',
  'Apple',
  'Meta',
  'Discord',
]
const roles = [
  'Frontend Engineer',
  'Product Design Intern',
  'Software Engineer',
  'Full Stack Developer',
  'Backend Engineer',
  'Web Developer',
  'Engineering Intern',
]
export function sample(now = new Date()) {
  return companies.map((company, i) => {
    const age = [
      0, 0, 1, 1, 1, 2, 3, 4, 4, 6, 7, 8, 9, 10, 10, 13, 15, 17, 18, 19, 20, 25, 28, 36, 52,
    ][i]
    const status = [
      'Applied',
      'Saved',
      'Applied',
      'Applied',
      'Applied',
      'Applied',
      'Applied',
      'Assessment',
      'Interview',
      'Applied',
      'Assessment',
      'Saved',
      'Interview',
      'Applied',
      'Assessment',
      'Interview',
      'Rejected',
      'Offer',
      'Assessment',
      'Interview',
      'Rejected',
      'Applied',
      'Offer',
      'Withdrawn',
      'Rejected',
    ][i]
    const path =
      status === 'Saved'
        ? ['Saved']
        : [
            ...new Set([
              'Applied',
              ...(['Interview', 'Offer'].includes(status) ? ['Interview'] : []),
              status,
            ]),
          ]
    const date = day(now, -age)
    const meeting = new Date(now)
    meeting.setDate(meeting.getDate() + (i % 4) + 1)
    meeting.setHours(10 + (i % 6), 30, 0, 0)
    return {
      company,
      title: roles[i % 7],
      status,
      date,
      source: sources[i % 6],
      mode: modes[i % 3],
      type: i % 7 === 1 || i % 7 === 6 ? types[0] : types[1 + (i % 3)],
      priority: priorities[(i + 2) % 3],
      location: ['Bengaluru', 'Mumbai', 'Hyderabad', 'Pune'][i % 4],
      ...(status === 'Interview'
        ? {
            interview: meeting.toISOString(),
            interviewType: i % 2 ? 'Technical' : 'Video',
            meeting: 'https://example.com/',
            preparation: day(now, i % 4),
          }
        : {}),
      ...(status === 'Assessment' ? { assessment: day(now, i === 7 ? -1 : (i % 5) + 1) } : {}),
      ...(status === 'Applied' && age >= 3 ? { followUp: day(now, i % 3) } : {}),
      notes: 'Fictional demo application. Meeting links are examples.',
      history: path.map((status, j) => ({
        status,
        at: new Date(Math.min(+now, +new Date(day(now, -age + j) + 'T09:00'))).toISOString(),
      })),
    }
  })
}
