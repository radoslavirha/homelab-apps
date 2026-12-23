import { z } from 'zod';

/** Lowercase letters and digits, single hyphens between them: a skill's `name`. */
const SKILL_NAME = /^[\p{Ll}\p{Lo}\p{N}]+(?:-[\p{Ll}\p{Lo}\p{N}]+)*$/u;

/**
 * What the header of a skill's `SKILL.md` must hold, as the Agent Skills specification defines it;
 * other fields are left alone. That `name` is the skill's folder name is checked apart.
 */
export const SkillFrontmatterSchema = z.object({
    name: z.string().max(64).regex(SKILL_NAME),
    description: z.string().trim().min(1).max(1024)
});
