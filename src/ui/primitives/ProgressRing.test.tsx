import { render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { ProgressRing } from './ProgressRing';

describe('ProgressRing', () => {
  it('reads as "4 of 7 done"', () => {
    render(<ProgressRing done={4} total={7} label="Today's progress" />);
    const ring = screen.getByRole('progressbar', { name: "Today's progress" });
    expect(ring).toHaveAttribute('aria-valuenow', '4');
    expect(ring).toHaveAttribute('aria-valuemax', '7');
    expect(ring).toHaveAttribute('aria-valuetext', '4 of 7 done');
  });

  it('draws an empty ring for no tasks and a full one when all are done', () => {
    const { container, rerender } = render(<ProgressRing done={0} total={0} label="Progress" />);
    const bar = () => container.querySelectorAll('circle')[1]!;
    expect(Number(bar().getAttribute('stroke-dashoffset'))).toBeCloseTo(
      Number(bar().getAttribute('stroke-dasharray')),
    );
    rerender(<ProgressRing done={7} total={7} label="Progress" />);
    expect(Number(bar().getAttribute('stroke-dashoffset'))).toBe(0);
  });
});
