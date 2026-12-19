import type { Clock } from '@/application/ports';
import { TempoDb } from '@/infrastructure/db/tempo-db';
import {
  requestPersistentStorage,
  type PersistenceState,
} from '@/infrastructure/platform/storage-persistence';
import { systemClock } from '@/infrastructure/time/system-clock';

/** The only place that wires adapters to ports (spec §3). Tests pass fakes via overrides. */
export interface Services {
  clock: Clock;
  db: TempoDb;
  persistence: Promise<PersistenceState>;
}

export function createServices(overrides: Partial<Services> = {}): Services {
  return {
    clock: overrides.clock ?? systemClock,
    db: overrides.db ?? new TempoDb(),
    persistence: overrides.persistence ?? requestPersistentStorage(),
  };
}
