import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { createLabelUseCases } from '@/application/usecases/labels';
import type { Label } from '@/domain';
import { aLabel } from '../../../tests/support/builders';
import { FakeClock } from '../../../tests/support/fake-clock';
import { createInMemoryLabelRepository } from '../../../tests/support/in-memory-repositories';
import { LabelEditor } from './LabelEditor';

function setup(seed: Label[] = []) {
  const clock = new FakeClock(1000);
  const repo = createInMemoryLabelRepository(clock, seed);
  render(<LabelEditor labels={createLabelUseCases({ labels: repo, clock })} />);
  return { repo };
}

const openAt = (search: string) => history.replaceState(null, '', `/labels${search}`);

afterEach(() => history.replaceState(null, '', '/'));

describe('LabelEditor', () => {
  it('stays closed without a label in the URL', () => {
    openAt('');
    setup();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('creates a label with a colour and closes', async () => {
    openAt('?label=new');
    const { repo } = setup();
    expect(screen.getByRole('dialog', { name: 'New label' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'None' })).toBeChecked();
    fireEvent.input(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'errand' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Mint' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(location.search).toBe(''));
    expect(await repo.list({})).toMatchObject([{ name: 'errand', color: 'mint' }]);
  });

  it('shows errors for an empty and a duplicate name', async () => {
    openAt('?label=new');
    setup([aLabel({ name: 'errand' })]);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Give it a name first.')).toBeInTheDocument();
    fireEvent.input(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Errand' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('You already have a label with that name.')).toBeInTheDocument();
    expect(location.search).toBe('?label=new');
  });

  it('edits a label and clears its colour', async () => {
    const label = aLabel({ name: 'errand', color: 'mint' });
    openAt(`?label=${label.id}`);
    const { repo } = setup([label]);
    expect(await screen.findByRole('radio', { name: 'Mint' })).toBeChecked();
    fireEvent.input(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'errands' } });
    fireEvent.click(screen.getByRole('radio', { name: 'None' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(location.search).toBe(''));
    const saved = await repo.get(label.id);
    expect(saved?.name).toBe('errands');
    expect(saved?.color).toBeUndefined();
  });

  it('asks before deleting', async () => {
    const label = aLabel();
    openAt(`?label=${label.id}`);
    const { repo } = setup([label]);
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect((await repo.get(label.id))?.deletedAt).toBeUndefined();
    fireEvent.click(screen.getByRole('button', { name: 'Delete label' }));
    await waitFor(() => expect(location.search).toBe(''));
    expect((await repo.get(label.id))?.deletedAt).toBe(1000);
  });

  it('says when the label is gone', async () => {
    openAt('?label=missing');
    setup();
    expect(await screen.findByText(/This label is gone/)).toBeInTheDocument();
  });
});
