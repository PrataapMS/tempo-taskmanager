import { z } from 'zod';

// Zod probes `new Function('')` when a schema is created, to decide whether to compile parsers,
// and the Trusted Types CSP reports that as a violation. Imported first in main.tsx, before any
// schema exists. Interpreted parsing is fast enough for our data.
z.config({ jitless: true });
