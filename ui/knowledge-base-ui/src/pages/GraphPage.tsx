import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Group, Text, Title } from '@mantine/core';
import { useKnowledgeBaseApiClient } from '../api/useKnowledgeBaseApiClient.js';
import { DeadLinksPanel } from '../components/DeadLinksPanel.js';
import { DocumentPreview } from '../components/DocumentPreview.js';
import { DisplayMenu } from '../components/DisplayMenu.js';
import { GraphCanvas } from '../components/GraphCanvas.js';
import { GraphFilters } from '../components/GraphFilters.js';
import { NodePanel } from '../components/NodePanel.js';
import { SearchBox } from '../components/SearchBox.js';
import { GraphModelMapper } from '../mappers/GraphModelMapper.js';
import type { Facet } from '../model/Facet.js';
import type { FacetSelection } from '../model/FacetSelection.js';
import type { FocusRequest } from '../model/FocusRequest.js';
import type { GraphModel } from '../model/GraphModel.js';
import { useApiRecoveryCount } from '../runtime/ApiStatusContext.js';
import { DeadLinkList } from '../services/DeadLinkList.js';
import { DocumentSearch } from '../services/DocumentSearch.js';
import { GraphFilter } from '../services/GraphFilter.js';
import { LocalFolderStore } from '../services/LocalFolderStore.js';
import { useGraphFilter } from './useGraphFilter.js';

const mapper = new GraphModelMapper();
const graphFilter = new GraphFilter();
const folderStore = new LocalFolderStore();
const documentSearch = new DocumentSearch();
const deadLinkList = new DeadLinkList();

const DEFAULT_DEPTH = 2;

/**
 * The link graph of every knowledge base the caller may read, or the neighbourhood of one node.
 * A tap on a node shows it in the side panel, which opens or previews its document. Documents are
 * found by title or path, and the dead links of the whole graph are listed beside it.
 */
export const GraphPage = () => {
    const client = useKnowledgeBaseApiClient();
    const [model, setModel] = useState<GraphModel>();
    // The last whole graph: a link in the preview may lead out of the neighbourhood shown.
    const [whole, setWhole] = useState<GraphModel>();
    const [facets, setFacets] = useState<Facet[]>([]);
    const [error, setError] = useState<string>();
    const [requested, setFilter] = useGraphFilter();
    const [around, setAround] = useState<string>();
    const [depth, setDepth] = useState(DEFAULT_DEPTH);
    const [selectedId, setSelectedId] = useState<string>();
    const [previewId, setPreviewId] = useState<string>();
    // Bumped when a local folder is saved, so the panel reads the new one.
    const [foldersVersion, setFoldersVersion] = useState(0);
    const [query, setQuery] = useState('');
    const [focus, setFocus] = useState<FocusRequest>();
    const [showDeadLinks, setShowDeadLinks] = useState(false);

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

    // The facet picks are the API's filter: a change loads the graph again.
    const filterKey = JSON.stringify(requested.facets);
    const picked = useMemo(() => JSON.parse(filterKey) as FacetSelection[], [filterKey]);

    useEffect(() => {
        let cancelled = false;
        // External nodes are always asked for: showing them is a filter, like hidden nodes.
        const include = ['metadata', 'computed', 'external'] as const;
        // One after the other, the graph last: if the two ran in parallel, a knowledge-bases answer
        // arriving after a graph failure would read as an API recovery and reload at once, in a loop.
        // Now a failed graph is the last outcome, and only the recovery probe retries it.
        const load = async () => {
            const knowledgeBases = await client.getKnowledgeBases();
            const offered = mapper.toFacets(await client.getFacets());
            const filter = graphFilter.filterParams(graphFilter.offeredFacets(picked, offered));
            const query = around === undefined ? { include, filter } : { include, around, depth, filter };
            return { offered, filter, next: mapper.toModel(knowledgeBases, await client.getGraph(query)) };
        };
        load()
            .then(({ offered, filter, next }) => {
                if (!cancelled) {
                    setFacets(offered);
                    setModel(next);
                    if (around === undefined && filter.length === 0) setWhole(next);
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
    }, [client, reloadKey, around, depth, picked]);

    // A page opened with facets picked has not loaded the whole graph, which a preview's links need.
    const needsWhole = previewId !== undefined && whole === undefined;
    useEffect(() => {
        if (!needsWhole) return;
        let cancelled = false;
        const load = async () => mapper.toModel(
            await client.getKnowledgeBases(),
            await client.getGraph({ include: ['metadata', 'computed', 'external'] })
        );
        load()
            .then(next => {
                if (!cancelled) setWhole(next);
            })
            .catch(() => {
                // The preview keeps the graph shown: a link that leads out of it is plain text.
            });
        return () => {
            cancelled = true;
        };
    }, [client, needsWhole]);

    const options = useMemo(() => model === undefined ? undefined : graphFilter.options(model, facets), [model, facets]);
    const filter = useMemo(() => options === undefined ? requested : graphFilter.offered(requested, options), [requested, options]);
    const view = useMemo(() => model === undefined ? undefined : graphFilter.apply(model, filter), [model, filter]);
    // The search runs over what the filters leave drawn.
    const matches = useMemo(() => view === undefined ? [] : documentSearch.find(view.nodes, query), [view, query]);
    const matchedIds = useMemo(
        () => query.trim() === '' ? undefined : new Set(matches.map(node => node.id)),
        [matches, query]
    );
    const deadLinks = useMemo(() => {
        // The loaded graph, as the README says: with a facet picked, the whole-graph snapshot is not it.
        return model === undefined ? [] : deadLinkList.collect(model);
    }, [model]);
    const selected = model?.nodes.find(node => node.id === selectedId);
    // The whole-graph snapshot can predate a document the neighbourhood holds: fall back to the shown graph.
    const previewGraph = whole?.nodes.some(node => node.id === previewId) === true ? whole : model;
    const previewed = previewGraph?.nodes.find(node => node.id === previewId);
    const knowledgeBaseOf = useCallback(
        (kb: string | undefined) => model?.knowledgeBases.find(knowledgeBase => knowledgeBase.linkId === kb),
        [model]
    );

    const goTo = (nodeId: string) => {
        setSelectedId(nodeId);
        setFocus(previous => ({ nodeId, request: (previous?.request ?? 0) + 1 }));
    };

    // A failed neighbourhood keeps the filters, which hold the way back to the whole graph.
    if (error !== undefined && (around === undefined || model === undefined)) {
        return <Alert color="red">{error}</Alert>;
    }

    if (model === undefined || view === undefined || options === undefined) {
        return <Text role="status" ta="center" py="xl">Loading…</Text>;
    }

    // A dead link's source may be filtered out or outside the neighbourhood: show everything then.
    const goToSource = (nodeId: string) => {
        if (!view.nodes.some(node => node.id === nodeId)) {
            setFilter({ ...GraphFilter.NONE, showHidden: filter.showHidden, showExternal: filter.showExternal });
            setAround(undefined);
            setError(undefined);
        }
        goTo(nodeId);
    };

    return (
        <div className="graph-page">
            <Group gap="sm">
                <Title order={1} size="h3">Link graph</Title>
                <SearchBox query={query} onQueryChange={setQuery} matches={matches} onPick={goTo} />
                <Button
                    variant="default"
                    size="xs"
                    className="graph-page__switch"
                    aria-pressed={showDeadLinks}
                    onClick={() => setShowDeadLinks(shown => !shown)}
                >
                    Dead links ({deadLinks.length})
                </Button>
                <DisplayMenu value={filter} onChange={setFilter} />
            </Group>
            <GraphFilters
                options={options}
                value={filter}
                onChange={setFilter}
                around={around}
                depth={depth}
                onDepthChange={setDepth}
                onClearAround={() => {
                    setAround(undefined);
                    setError(undefined);
                }}
            />
            {error !== undefined ? <Alert color="red">{error}</Alert> : (
                <>
                    <Text size="sm" c="dimmed">
                        Nodes: {view.nodes.length} of {model.nodes.length}, links: {view.edges.length} of {model.edges.length}
                    </Text>
                    <div className="graph-page__body">
                        {showDeadLinks && (
                            <DeadLinksPanel
                                links={deadLinks}
                                selectedId={selectedId}
                                onPick={goToSource}
                                onClose={() => setShowDeadLinks(false)}
                            />
                        )}
                        <GraphCanvas
                            view={view}
                            selectedId={selectedId}
                            matchedIds={matchedIds}
                            focus={focus}
                            onSelect={setSelectedId}
                        />
                        {selected !== undefined && (
                            <NodePanel
                                key={`${selected.id}:${foldersVersion}`}
                                node={selected}
                                knowledgeBase={knowledgeBaseOf(selected.kb)}
                                folder={selected.kb === undefined ? undefined : folderStore.get(selected.kb)}
                                onFolderChange={folder => {
                                    // The panel offers a folder only to a node of a knowledge base.
                                    folderStore.set(selected.kb!, folder);
                                    setFoldersVersion(v => v + 1);
                                }}
                                onShowAround={() => setAround(selected.id)}
                                onPreview={() => setPreviewId(selected.id)}
                                onClose={() => setSelectedId(undefined)}
                            />
                        )}
                    </div>
                </>
            )}
            {previewGraph !== undefined && previewed !== undefined && (
                <DocumentPreview
                    client={client}
                    node={previewed}
                    graph={previewGraph}
                    onClose={() => setPreviewId(undefined)}
                />
            )}
        </div>
    );
};
