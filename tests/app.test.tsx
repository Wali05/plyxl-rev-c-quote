import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/App'

beforeEach(() => {
  // Reduced motion on, desktop layout: the divider jumps instead of animating.
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduced-motion'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const priceRow = (qty: number) => screen.getByRole('radio', { name: `Show the cost at ${qty} pieces` }).closest('tr')!
const flip = (name: RegExp) => userEvent.click(screen.getByRole('switch', { name }))
const tooling = () => screen.getByText('Pattern and core box, once').parentElement!
const reply = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Reply to Tom Kessler' })
const shownCallouts = () =>
  [...document.querySelectorAll('.callout')].filter((c) => c.getAttribute('data-shown') === 'true').map((c) => c.textContent)
const wipeTo = (percent: number) =>
  fireEvent.change(screen.getByRole('slider', { name: 'How much of the drawing shows rev C' }), { target: { value: percent } })

describe('the quote', () => {
  it('opens on full rev C, matching the prices on plyxl.com', () => {
    render(<App />)
    expect(priceRow(100).textContent).toContain('$52.00$5,200.00')
    expect(priceRow(250).textContent).toContain('$49.50$12,375.00')
    expect(priceRow(500).textContent).toContain('$48.67$24,333.33')
    expect(tooling().textContent).toContain('$8,400.00')
  })

  it('drops tooling only when both the flange and the boss are off', async () => {
    render(<App />)
    await flip(/Thicker flange/)
    expect(tooling().textContent).toContain('$8,400.00')
    expect(screen.getByText(/The moved boss changes the shape/)).toBeTruthy()
    await flip(/Outlet boss/)
    expect(tooling().textContent).toContain('$0.00')
    await flip(/Outlet boss/)
    expect(tooling().textContent).toContain('$8,400.00')
  })

  it('offers the groove only in one click, and goes back', async () => {
    render(<App />)
    const compare = screen.getByRole('region', { name: 'A first order of 100' })
    expect(compare.textContent).toContain('$13,600.00')
    expect(compare.textContent).toContain('$5,081.25')
    await userEvent.click(within(compare).getByRole('button', { name: 'Offer the groove only' }))
    expect(priceRow(100).textContent).toContain('$50.81$5,081.25')
    expect(priceRow(250).textContent).toContain('$48.31')
    expect(priceRow(500).textContent).toContain('$47.48')
    expect(tooling().textContent).toContain('$0.00')
    await userEvent.click(within(compare).getByRole('button', { name: 'Back to full rev C' }))
    expect(priceRow(100).textContent).toContain('$52.00')
  })

  it('works the cost through to the price for the chosen quantity', async () => {
    render(<App />)
    await userEvent.click(screen.getByRole('radio', { name: 'Show the cost at 500 pieces' }))
    const costs = screen.getByRole('table', { name: 'Cost of one piece' })
    expect(within(costs).getByRole('row', { name: /Setup/ }).textContent).toContain('0.60')
    expect(within(costs).getByRole('row', { name: /^Cost/ }).textContent).toContain('35.04')
    expect(within(costs).getByRole('row', { name: /^Price/ }).textContent).toContain('$48.67')
  })
})

describe('the drawing', () => {
  it('uncovers the four callouts in order as the divider passes them', () => {
    render(<App />)
    wipeTo(0)
    expect(shownCallouts()).toEqual([])
    wipeTo(50)
    expect(shownCallouts()).toEqual(['1'])
    wipeTo(80)
    expect(shownCallouts()).toEqual(['1', '2'])
    wipeTo(93)
    expect(shownCallouts()).toEqual(['1', '2', '3'])
    wipeTo(100)
    expect(shownCallouts()).toEqual(['1', '2', '3', '4'])
  })

  it('moves the divider from the keyboard and stops at the ends', () => {
    render(<App />)
    const divider = screen.getByRole('slider', { name: 'Divider between rev C and rev B' })
    fireEvent.keyDown(divider, { key: 'Home' })
    fireEvent.keyDown(divider, { key: 'ArrowLeft' })
    expect(divider.getAttribute('aria-valuenow')).toBe('0')
    fireEvent.keyDown(divider, { key: 'ArrowRight' })
    expect(divider.getAttribute('aria-valuenow')).toBe('2')
    fireEvent.keyDown(divider, { key: 'End' })
    expect(divider.getAttribute('aria-valuenow')).toBe('100')
  })

  it('links a change to its cost lines, and a cost line back to its changes', () => {
    render(<App />)
    const lit = () => [...document.querySelectorAll('[data-lit="true"]')].map((el) => el.textContent ?? '')
    fireEvent.mouseEnter(document.querySelectorAll('.changes li')[2]!)
    expect(lit().some((text) => text.startsWith('Machining'))).toBe(true)
    expect(lit().some((text) => text.startsWith('Pattern and core box'))).toBe(false)
    expect(document.querySelectorAll('.highlight')).toHaveLength(1)
    fireEvent.mouseLeave(document.querySelectorAll('.changes li')[2]!)
    expect(lit()).toEqual([])
    fireEvent.mouseEnter(document.querySelector('.tooling')!)
    expect(document.querySelectorAll('.highlight')).toHaveLength(2)
  })

  it('slides far enough to show a change picked from the list', async () => {
    render(<App />)
    wipeTo(10)
    await userEvent.click(screen.getByRole('button', { name: /O-ring groove added.*Cut on the mill/ }))
    expect(shownCallouts()).toContain('3')
  })
})

describe('the reply', () => {
  it('follows the choices until it is edited, then never changes without asking', async () => {
    render(<App />)
    expect(reply().value).toContain('$13,600.00')
    await userEvent.click(screen.getByRole('button', { name: 'Offer the groove only' }))
    expect(reply().value).toContain('100 pieces: $50.81 each, $5,081.25')

    fireEvent.change(reply(), { target: { value: 'Tom, call me first. Eli' } })
    await userEvent.click(screen.getByRole('button', { name: 'Back to full rev C' }))
    expect(reply().value).toBe('Tom, call me first. Eli')
    expect(screen.getByText('The quote changed after you edited this.')).toBeTruthy()

    await userEvent.click(screen.getByRole('button', { name: 'Keep mine' }))
    expect(reply().value).toBe('Tom, call me first. Eli')
    expect(screen.queryByText('The quote changed after you edited this.')).toBeNull()

    await flip(/O-ring groove/)
    await userEvent.click(screen.getByRole('button', { name: 'Replace with new reply' }))
    expect(reply().value).toContain('Hi Tom,')
  })

  it('copies what is in the box', async () => {
    const user = userEvent.setup()
    render(<App />)
    fireEvent.change(reply(), { target: { value: 'My words' } })
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(await navigator.clipboard.readText()).toBe('My words')
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeTruthy()
  })
})
