// @vitest-environment jsdom
import { it, expect, vi, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppContext, Skeleton } from './components/ui'
import { Editor } from './components/Editor'
import { Applications } from './pages/Applications'
import { Pipeline } from './pages/Pipeline'
import { AccountForm } from './pages/Account'
import { sample } from '../../shared/sample'
afterEach(cleanup)
const rows = sample()
  .slice(0, 3)
  .map((a, i) => ({ ...a, _id: String(i) }))
function mount(child, extra = {}) {
  render(
    <MemoryRouter>
      <AppContext.Provider value={{ rows, ...extra }}>{child}</AppContext.Provider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
it('labels loading skeletons', () => {
  mount(<Skeleton />)
  expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Loading')
})
it('validates registration', async () => {
  const start = vi.fn(),
    u = mount(<AccountForm mode="register" />, { start })
  await u.click(screen.getByText('Create account'))
  await screen.findByText('Enter a valid email')
  expect(start).not.toHaveBeenCalled()
})
it('requires essentials and creates a role with defaults', async () => {
  const save = vi.fn(),
    u = mount(<Editor close={vi.fn()} />, { save })
  await u.click(screen.getByText('Save application'))
  expect(await screen.findAllByText('Required')).toHaveLength(2)
  await u.type(screen.getByLabelText('Company'), 'Newco')
  await u.type(screen.getByLabelText('Job title'), 'Dev')
  await u.click(screen.getByText('Save application'))
  expect(save).toHaveBeenCalledWith(
    undefined,
    expect.objectContaining({ company: 'Newco', status: 'Applied' }),
  )
})
it('retains form and explains a failed save', async () => {
  const u = mount(<Editor record={rows[0]} close={vi.fn()} />, {
    save: vi.fn().mockRejectedValue(Error('Offline')),
  })
  await u.click(screen.getByText('Save changes'))
  await screen.findByText('Offline')
  expect(screen.getByLabelText('Company').value).toBe('Stripe')
})
it('combines search with status and clears filters', async () => {
  const u = mount(<Applications />)
  await u.type(screen.getByLabelText('Search applications'), 'fig')
  expect(screen.queryByText('Stripe')).toBeNull()
  await u.selectOptions(screen.getByLabelText('All statuses'), 'Applied')
  screen.getByText('No applications to show.')
  await u.click(screen.getByText('Clear filters'))
  screen.getByText('Stripe')
})
it('requests pipeline transitions without a pointer drag', async () => {
  const move = vi.fn(),
    u = mount(<Pipeline />, { move })
  await u.selectOptions(screen.getByLabelText('Move Stripe'), 'Interview')
  expect(move).toHaveBeenCalledWith(rows[0], 'Interview')
})
