import z from 'zod';

export const FacetsConfigSchema = z.object({
    maxDistinctValues: z.number().int().min(1).max(500).default(50)
        .describe('A metadata or computed key with more distinct values than this is listed by `GET /documents/facets` without its values: only how many it has.')
}).prefault({});

export type FacetsConfig = z.infer<typeof FacetsConfigSchema>;
