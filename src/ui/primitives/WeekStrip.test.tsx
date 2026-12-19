import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { WeekStrip, type WeekStripDay } from './WeekStrip';

const day = (date: string, over: Partial<WeekStripDay> = {}): WeekStripDay => ({
  date,
  weekday: 'Mon',
  day: date.slice(-2),
  label: date,
  marked: false,
  ...over,
});

describe('WeekStrip', () => {
  it('marks today and lets only days with tasks be picked', () => {
    const onSelect = vi.fn();
    render(
      <WeekStrip
        label="This week"
        onSelect={onSelect}
        days={[day('2026-12-19', { today: true }), day('2026-12-20', { marked: true })]}
      />,
    );
    expect(screen.getByRole('navigation', { name: 'This week' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2026-12-19' })).toHaveAttribute('aria-current', 'date');
    expect(screen.getByRole('button', { name: '2026-12-19' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '2026-12-20' }));
    expect(onSelect).toHaveBeenCalledWith('2026-12-20');
  });
});
