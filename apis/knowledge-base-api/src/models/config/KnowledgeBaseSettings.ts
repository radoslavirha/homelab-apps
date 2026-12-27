import z from 'zod';
import { ContentType } from './ContentType.enum.js';
import { GitRoots } from './GitRoots.js';
import { GitRootSchema } from './GitSourceConfig.js';
import { ConventionsPathSchema } from './KnowledgeBaseConfig.js';
import type { KnowledgeBaseLayout } from './KnowledgeBaseLayout.enum.js';

/**
 * What the repository and the API config say together, checked here rather than at boot: either
 * may supply a root, so only the merged values can be judged.
 */
export const KnowledgeBaseSettingsSchema = z.object({
    contentType: z.enum(ContentType),
    conventionsPath: ConventionsPathSchema.optional(),
    skillsPath: GitRootSchema.optional(),
    contentRoot: GitRootSchema,
    mirrorRoot: GitRootSchema.optional(),
    exclude: z.array(z.string()),
    extensions: z.array(z.string().startsWith('.')),
    linksExclude: z.array(z.string()),
    /** The frontmatter keys that name a document's dependencies; absent when impact is not configured. */
    impactKeys: z.array(z.string()).optional()
}).superRefine((settings, context) => GitRoots.check(settings, context));

/** The settings of one knowledge base at one revision, resolved. */
export type KnowledgeBaseSettings = z.infer<typeof KnowledgeBaseSettingsSchema> & {
    /** The rule set applied to the content; absent for none. */
    readonly layout?: KnowledgeBaseLayout;
};
