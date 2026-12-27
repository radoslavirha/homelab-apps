import { z } from 'zod';
import { ContentType } from '../models/config/ContentType.enum.js';
import { GitRootSchema } from '../models/config/GitSourceConfig.js';
import { ConventionsPathSchema } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseLayoutKind } from '../models/config/KnowledgeBaseLayoutKind.enum.js';

/**
 * The settings `kb.yaml` may hold; other keys are left alone. Apart from {@link KbYamlSchema}, so a
 * bad setting never takes away the id the knowledge base is served under.
 */
export const KbYamlSettingsSchema = z.object({
    contentType: z.enum(ContentType).optional(),
    layout: z.enum(KnowledgeBaseLayoutKind).optional(),
    conventionsPath: ConventionsPathSchema.optional(),
    skillsPath: GitRootSchema.optional(),
    /** For a repository without OpenKnowledge; with it, `.ok/config.yml` `content.dir` says the same. */
    contentRoot: GitRootSchema.optional(),
    /** `mirror.sources` is the sync workflow's. */
    mirror: z.object({ root: GitRootSchema.optional() }).optional(),
    exclude: z.array(z.string()).optional(),
    extensions: z.array(z.string().startsWith('.')).optional(),
    links: z.object({ exclude: z.array(z.string().min(1)).optional() }).optional(),
    /** `keys` is required, so that a misspelled one is an error and not a knowledge base without dependencies. */
    impact: z.object({ keys: z.array(z.string().min(1)) }).optional()
});
