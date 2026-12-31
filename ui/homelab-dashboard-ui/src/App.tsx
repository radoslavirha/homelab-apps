import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Text, TextInput } from '@mantine/core';
import { ApiStatusBanner, AppShell, StatusBar } from '@radoslavirha/react-ui-kit';
import { useApiStatus } from '@radoslavirha/react-runtime';
import { ClusterSection } from './components/ClusterSection.js';
import { UnifiAuthError, fetchDnsRecords } from './lib/unifi.js';
import { parseDnsRecords } from './lib/parseDns.js';
import type { AppConfig, Cluster } from './types.js';

interface Props {
    config: AppConfig;
}

type StatusState = { state: 'loading' | 'ok' | 'error'; message: string; keyRejected?: boolean };

const KEY_RETRY_MIN_MS = 2_000;
const KEY_RETRY_MAX_MS = 60_000;

const DEFAULT_TITLE = 'Homelab dashboard';

export function App({ config }: Props) {
    const [clusters, setClusters] = useState<Cluster[]>([]);
    const [status, setStatus] = useState<StatusState>({
        state: 'loading',
        message: 'Connecting to the Unifi controller…'
    });
    const [query, setQuery] = useState('');
    const searchRef = useRef<HTMLInputElement>(null);
    // Bumped when the recovery probe succeeds, to re-run the load effect.
    const [reloadKey, setReloadKey] = useState(0);

    // This dashboard lives on an unattended screen, so it polls to notice the
    // controller coming back rather than waiting for someone to press reload.
    // The probe only runs while the status is already not 'ok'.
    const { status: apiStatus, report } = useApiStatus({
        recoveryProbe: {
            probe: async () => {
                try {
                    await fetchDnsRecords(config);
                    // The probe discards the records, so reload them for real.
                    setReloadKey(k => k + 1);
                    return true;
                } catch (err) {
                    // A rejected API key means the controller answered: reload so the
                    // real load reports the config fault instead of an outage.
                    if (err instanceof UnifiAuthError) {
                        setReloadKey(k => k + 1);
                        return true;
                    }
                    return false;
                }
            }
        }
    });

    // An offline→online blip forces apiStatus back to 'ok' without a successful
    // request, which stops the recovery probe. If the last load failed, reload
    // on that transition so the dashboard doesn't stay stuck on the error.
    const prevApiStatus = useRef(apiStatus);
    const loadFailed = status.state === 'error';
    useEffect(() => {
        const wasNotOk = prevApiStatus.current !== 'ok';
        prevApiStatus.current = apiStatus;
        if (wasNotOk && apiStatus === 'ok' && loadFailed) {
            setReloadKey(k => k + 1);
        }
    }, [apiStatus, loadFailed]);

    // A rejected key reports 'ok' to the API status (it is a config fault, not an
    // outage), so the recovery probe never runs. Retry with backoff instead, so a
    // rotated key is picked up without anyone pressing reload.
    const keyRejected = status.state === 'error' && status.keyRejected === true;
    const keyRetries = useRef(0);
    useEffect(() => {
        if (status.state === 'ok') {
            keyRetries.current = 0;
        }
        if (!keyRejected) { return; }
        const delay = Math.min(KEY_RETRY_MIN_MS * 2 ** keyRetries.current, KEY_RETRY_MAX_MS);
        let onVisible: (() => void) | undefined;
        const timer = setTimeout(() => {
            keyRetries.current += 1;
            if (document.hidden) {
                // Skip while the tab is hidden; retry once it is shown again.
                onVisible = () => {
                    if (!document.hidden) {
                        document.removeEventListener('visibilitychange', onVisible!);
                        setReloadKey(k => k + 1);
                    }
                };
                document.addEventListener('visibilitychange', onVisible);
                return;
            }
            setReloadKey(k => k + 1);
        }, delay);
        return () => {
            clearTimeout(timer);
            if (onVisible) { document.removeEventListener('visibilitychange', onVisible); }
        };
    }, [keyRejected, status.state]);

    useEffect(() => {
        document.title = config.title ?? DEFAULT_TITLE;
    }, [config.title]);

    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            // A key pressed in the open menu of the header belongs to the menu: its Escape also arrives here.
            if (e.target instanceof Element && e.target.closest('[role="menu"]')) {
                return;
            }
            if (e.key === '/' && document.activeElement !== searchRef.current) {
                e.preventDefault();
                searchRef.current?.focus();
            }
            if (e.key === 'Escape') {
                setQuery('');
                searchRef.current?.blur();
            }
        };
        document.addEventListener('keydown', handler);
        return () => document.removeEventListener('keydown', handler);
    }, []);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                setStatus({ state: 'loading', message: 'Fetching DNS records…' });
                const records = await fetchDnsRecords(config, { onOutcome: report });
                if (cancelled) { return; }

                setStatus({ state: 'loading', message: `Parsing ${records.length} record(s)…` });
                const parsed = parseDnsRecords(records, config);
                if (cancelled) { return; }

                setClusters(parsed);
                setStatus({
                    state: 'ok',
                    message: `Loaded ${records.length} DNS records → ${parsed.length} cluster(s)`
                });
            } catch (err) {
                if (!cancelled) {
                    setStatus({
                        state: 'error',
                        keyRejected: err instanceof UnifiAuthError,
                        message: err instanceof UnifiAuthError
                            // A rejected key is a config fault: say so, rather
                            // than implying the controller is down. The key is
                            // server-side now, so point at the secret and the
                            // proxy rather than at config.json.
                            ? `${err.message} Check the SECRET_UNIFI_API_KEY secret behind the proxy.`
                            : err instanceof Error ? err.message : String(err)
                    });
                }
            }
        }

        void load();
        return () => {
            cancelled = true;
        };
    }, [config, report, reloadKey]);

    const filtered = useMemo(() => {
        const q = query.toLowerCase().trim();
        if (!q) { return clusters; }
        return clusters
            .map(c => ({
                ...c,
                services: c.services.filter(s => s.name.includes(q) || s.hostname.includes(q))
            }))
            .filter(c => c.services.length > 0);
    }, [clusters, query]);

    const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setQuery(e.target.value);
    }, []);

    return (
        <AppShell
            headerLeft={<Text c="bright" fw={700} truncate>{config.title ?? DEFAULT_TITLE}</Text>}
            headerRight={
                <TextInput
                    ref={searchRef}
                    w="100%"
                    maw={220}
                    aria-label="Filter services"
                    placeholder="Filter services…"
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onChange={handleSearchChange}
                />
            }
        >
            <ApiStatusBanner status={apiStatus} serviceName="the Unifi controller" />
            <StatusBar status={status.state} message={status.message} />
            {filtered.map(c => (
                <ClusterSection key={c.index} cluster={c} />
            ))}
            {query.trim() && filtered.length === 0 && <Text c="dimmed" ta="center" p="xl">no matches found</Text>}
        </AppShell>
    );
}
