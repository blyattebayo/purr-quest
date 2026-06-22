import { describe, expect, it, vi } from 'vitest';
import { Invalidator } from './Invalidator';

describe('Invalidator', () => {
  it('calls only the loaders for the requested keys', async () => {
    const bootstrap = vi.fn().mockResolvedValue(undefined);
    const progression = vi.fn().mockResolvedValue(undefined);
    const journal = vi.fn().mockResolvedValue(undefined);

    const inv = new Invalidator();
    inv.register('bootstrap', bootstrap);
    inv.register('progression', progression);
    inv.register('journal', journal);

    await inv.invalidate('bootstrap', 'progression');

    expect(bootstrap).toHaveBeenCalledTimes(1);
    expect(progression).toHaveBeenCalledTimes(1);
    expect(journal).not.toHaveBeenCalled();
  });

  it('deduplicates repeated keys into a single load', async () => {
    const bootstrap = vi.fn().mockResolvedValue(undefined);
    const inv = new Invalidator();
    inv.register('bootstrap', bootstrap);

    await inv.invalidate('bootstrap', 'bootstrap', 'bootstrap');

    expect(bootstrap).toHaveBeenCalledTimes(1);
  });

  it('ignores unregistered keys without throwing', async () => {
    const inv = new Invalidator();
    await expect(inv.invalidate('bootstrap', 'metrics' as never)).resolves.toBeUndefined();
  });

  it('runs registered loaders even if another key is unregistered', async () => {
    const progression = vi.fn().mockResolvedValue(undefined);
    const inv = new Invalidator();
    inv.register('progression', progression);

    await inv.invalidate('progression', 'achievements');

    expect(progression).toHaveBeenCalledTimes(1);
  });
});
