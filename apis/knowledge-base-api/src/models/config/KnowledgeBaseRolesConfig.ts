import { RoleMapping } from '@radoslavirha/auth';
import z from 'zod';
import { KnowledgeBaseRole } from './KnowledgeBaseRole.enum.js';

/**
 * Each level of one knowledge base, mapped to the IdP roles that grant it — every level required.
 * A caller holding none of them never sees the knowledge base (`404`, like one that does not exist).
 */
export const KnowledgeBaseRolesSchema = RoleMapping.schema(Object.values(KnowledgeBaseRole), {
    [KnowledgeBaseRole.Reader]: 'IdP roles that may search and read this knowledge base, its status and conventions.',
    [KnowledgeBaseRole.Editor]: 'IdP roles that may create, rewrite and delete documents here.',
    [KnowledgeBaseRole.Admin]: 'IdP roles that may start an indexing run of this knowledge base.'
});

export type KnowledgeBaseRolesConfig = z.infer<typeof KnowledgeBaseRolesSchema>;
