import { render } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { Skeleton, TaskRowSkeleton } from './Skeleton';

describe('Skeleton', () => {
  it('is hidden from screen readers', () => {
    const { container } = render(
      <div>
        <Skeleton />
        <TaskRowSkeleton />
      </div>,
    );
    for (const child of container.firstElementChild!.children) {
      expect(child).toHaveAttribute('aria-hidden', 'true');
    }
  });
});
