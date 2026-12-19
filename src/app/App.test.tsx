import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App shell', () => {
  it('shows the four tabs and opens Today by default', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    for (const name of ['Inbox', 'Today', 'Upcoming', 'Browse']) {
      expect(nav).toContainElement(screen.getByRole('link', { name }));
    }
    expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Today' })).toHaveAttribute('aria-current', 'page');
  });

  it('switches tabs', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('link', { name: 'Browse' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Browse' })).toBeInTheDocument();
  });

  it('routes the design system gallery in dev builds', () => {
    history.pushState(null, '', '/gallery');
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Gallery' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
    expect(screen.getByRole('dialog', { name: 'Delete task?' })).toBeInTheDocument();
    history.pushState(null, '', '/');
  });
});
