import { z } from 'zod';

/** Where OpenKnowledge keeps a project's settings, relative to the repository root. */
export const OK_CONFIG_PATH = '.ok/config.yml';

/**
 * The part of `.ok/config.yml` the API reads: `content.dir` and `contentRules.frontmatter`. Everything else in the
 * file is OpenKnowledge's and passes untouched, so a key it adds later never breaks a KB.
 * `schemas` entries are checked one at a time ({@link OkSchemaMappingSchema}), so one bad entry
 * does not hide the others.
 */
export const OkConfigSchema = z.looseObject({
    content: z.looseObject({
        dir: z.string().nullish()
    }).nullish(),
    contentRules: z.looseObject({
        frontmatter: z.looseObject({
            enabled: z.boolean().nullish(),
            schemas: z.array(z.unknown()).nullish()
        }).nullish()
    }).nullish()
});

/** One `contentRules.frontmatter.schemas` entry: `file`, optional `appliesTo` (glob or list), optional `enabled`. */
export const OkSchemaMappingSchema = z.looseObject({
    file: z.string().min(1),
    appliesTo: z.union([z.string(), z.array(z.string())]).nullish(),
    enabled: z.boolean().nullish()
});
