import { z } from 'zod';
import { KNOWLEDGE_BASE_ID_PATTERN } from '../models/KnowledgeBaseId.js';

/** The file at a source's root where a knowledge base declares itself. */
export const KB_YAML_PATH = 'kb.yaml';

/** What `kb.yaml` must hold; other keys are left alone. */
export const KbYamlSchema = z.object({ id: z.string().regex(KNOWLEDGE_BASE_ID_PATTERN) });
