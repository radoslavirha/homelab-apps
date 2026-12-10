import { useEffect, useRef, useState } from 'react';
import { useKnowledgeBaseApiClient } from '../api/useKnowledgeBaseApiClient.js';
import { GraphModelMapper } from '../mappers/GraphModelMapper.js';
import type { GraphModel } from '../model/GraphModel.js';
import { useApiRecoveryCount } from '../runtime/ApiStatusContext.js';

const mapper = new GraphModelMapper();

/** Loads the whole graph. It shows only how big it is; drawing it comes next. */
export const GraphPage = () => {
    const client = useKnowledgeBaseApiClient();
    const [model, setModel] = useState<GraphModel>();
    const [error, setError] = useState<string>();

    // Bumped on API recovery, but only when the last load failed.
    const recoveryCount = useApiRecoveryCount();
    const [reloadKey, setReloadKey] = useState(0);
    const failedRef = useRef(false);
    failedRef.current = error !== undefined;
    const seenRecovery = useRef(recoveryCount);
    useEffect(() => {
        if (seenRecovery.current !== recoveryCount) {
            seenRecovery.current = recoveryCount;
            if (failedRef.current) setReloadKey(k => k + 1);
        }
    }, [recoveryCount]);

    useEffect(() => {
        let cancelled = false;
        Promise.all([client.getKnowledgeBases(), client.getGraph({ include: ['metadata'] })])
            .then(([knowledgeBases, graph]) => {
                if (!cancelled) {
                    setModel(mapper.toModel(knowledgeBases, graph));
                    setError(undefined);
                }
            })
            .catch((reason: unknown) => {
                if (!cancelled) {
                    setError(reason instanceof Error ? reason.message : String(reason));
                }
            });
        return () => {
            cancelled = true;
        };
    }, [client, reloadKey]);

    if (error !== undefined) {
        return <p role="alert">{error}</p>;
    }

    if (model === undefined) {
        return <p className="app-loading">Loading…</p>;
    }

    return (
        <>
            <h1>Link graph</h1>
            <p>
                Knowledge bases: {model.knowledgeBases.length}, nodes: {model.nodes.length}, links: {model.edges.length}
            </p>
        </>
    );
};
