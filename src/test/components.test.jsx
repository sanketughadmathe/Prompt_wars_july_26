import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Loader from '../components/shared/Loader'
import ErrorBanner from '../components/shared/ErrorBanner'

// ── Loader ──────────────────────────────────────────────────
describe('Loader', () => {
  it('renders with default label', () => {
    render(<Loader />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('Loading…')).toBeInTheDocument()
  })

  it('renders with custom label', () => {
    render(<Loader label="Aura is thinking…" />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Aura is thinking…')
    expect(screen.getByText('Aura is thinking…')).toBeInTheDocument()
  })

  it('has aria-live="polite" for non-disruptive announcement', () => {
    render(<Loader />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })
})

// ── ErrorBanner ─────────────────────────────────────────────
describe('ErrorBanner', () => {
  it('renders correct message for known error codes', () => {
    render(<ErrorBanner error="edge_function_error" />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/Aura is taking a moment/i)).toBeInTheDocument()
  })

  it('renders fallback message for unknown error codes', () => {
    render(<ErrorBanner error="some_unknown_error" />)
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument()
  })

  it('renders dismiss button when onDismiss is provided', () => {
    const onDismiss = vi.fn()
    render(<ErrorBanner error="chat_error" onDismiss={onDismiss} />)
    expect(screen.getByRole('button', { name: /dismiss/i })).toBeInTheDocument()
  })

  it('calls onDismiss when dismiss button is clicked', async () => {
    const user = userEvent.setup()
    const onDismiss = vi.fn()
    render(<ErrorBanner error="chat_error" onDismiss={onDismiss} />)
    await user.click(screen.getByRole('button', { name: /dismiss/i }))
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('does not render dismiss button when onDismiss is not provided', () => {
    render(<ErrorBanner error="auth_required" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('has role="alert" for immediate screen reader announcement', () => {
    render(<ErrorBanner error="analysis_unavailable" />)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('shows correct message for auth_required', () => {
    render(<ErrorBanner error="auth_required" />)
    expect(screen.getByText(/session expired/i)).toBeInTheDocument()
  })

  it('shows correct message for analysis_unavailable', () => {
    render(<ErrorBanner error="analysis_unavailable" />)
    expect(screen.getByText(/Aura couldn't analyze/i)).toBeInTheDocument()
  })
})
