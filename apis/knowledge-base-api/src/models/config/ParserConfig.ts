import z from 'zod';

export const ParserConfigSchema = z.object({
    timeoutMs: z.number().int().min(1_000).default(10_000)
        .describe('Longest time one document may take. Documents are processed one at a time, so this is also how long a write may wait for another document.'),
    maxHeapMb: z.number().int().min(64).default(128)
        .describe('JavaScript heap of the process, in MB. Its whole memory is larger; leave room for it in the container\'s memory limit.')
}).prefault({});

export type ParserConfig = z.infer<typeof ParserConfigSchema>;
