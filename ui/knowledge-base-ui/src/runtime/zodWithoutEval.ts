import { z } from 'zod';

/**
 * Zod builds its object parsers with `new Function`, after trying whether it may. The script policy
 * of nginx.conf forbids that. Zod then does without, but the browser reports a violation at every
 * page load, and a real one would drown in them.
 *
 * Zod tries when the first object schema is created, so the entry file imports this before anything else.
 */
z.config({ jitless: true });
