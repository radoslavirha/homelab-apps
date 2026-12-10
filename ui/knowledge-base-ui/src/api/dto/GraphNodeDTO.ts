import type { GraphNodeKind } from '../../model/GraphNodeKind.js';
import type { MissingReason } from '../../model/MissingReason.js';

export interface GraphNodeDTO {
    id: string;
    kind: GraphNodeKind;
    kb: string;
    docId?: string;
    path?: string;
    title?: string | null;
    type?: string | null;
    area?: string | null;
    in?: number;
    out?: number;
    external?: number;
    reason?: MissingReason;
    metadata?: Record<string, unknown>;
    computed?: Record<string, unknown>;
    snippet?: string;
}
