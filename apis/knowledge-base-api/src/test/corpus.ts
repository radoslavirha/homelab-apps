import type { SourceDocument } from '../sources/SourceDocument.js';
import { TestFakes } from './TestFakes.js';

/**
 * A small knowledge base for the controller tests: documents under the test config's
 * `git.contentRoot` (`content/`, in two folders) and one under its `git.mirrorRoot`. `computed` is
 * what the parser would give each path. Each document is about one topic of the fake embedder, so
 * the vector leg has something to rank by.
 *
 * Two are retired the OKF v0.3 way (§5.4): one with `status: deprecated`, one naming its
 * replacement in `superseded_by` (the key sits on the old document).
 */
export const CORPUS: readonly SourceDocument[] = [
    TestFakes.sourceDocument('content/notes/configmap-env-restart.md', [
        '# ConfigMap envFrom changes don\'t restart pods',
        '',
        '## Fact',
        '',
        'A pod keeps the environment it booted with. Editing the ConfigMap does not restart it.'
    ].join('\n'), {
        title: 'ConfigMap envFrom changes don\'t restart pods',
        date: '2026-01-01',
        metadata: { type: 'gotcha', repos: ['homelab'] },
        computed: { area: 'notes' }
    }),
    TestFakes.sourceDocument('content/notes/traefik-probe-port.md', [
        '# Traefik 8080 is load-bearing for probes',
        '',
        '## Fact',
        '',
        'The kubelet probes Traefik on port 8080. Removing the port took ingress down.'
    ].join('\n'), {
        title: 'Traefik 8080 is load-bearing for probes',
        metadata: { type: 'gotcha', repos: ['homelab'] },
        computed: { area: 'notes' }
    }),
    TestFakes.sourceDocument('content/specs/backup-automation.md', [
        '# Backup automation',
        '',
        '## Scope',
        '',
        'Automate the logical dumps; Longhorn volumes have no backup target.'
    ].join('\n'), {
        title: 'Backup automation',
        metadata: { status: 'draft', repos: ['homelab'] },
        computed: { area: 'specs' }
    }),
    TestFakes.sourceDocument('content/specs/volume-backup-target.md', [
        '# Longhorn backup target',
        '',
        '## Scope',
        '',
        'Back up Longhorn volumes to MinIO.'
    ].join('\n'), {
        title: 'Longhorn backup target',
        metadata: { status: 'deprecated', repos: ['homelab'] },
        computed: { area: 'specs' }
    }),
    TestFakes.sourceDocument('content/notes/backups-to-r2.md', [
        '# Backups go to R2',
        '',
        '## Decision',
        '',
        'Dumps are uploaded to R2 for now.'
    ].join('\n'), {
        title: 'Backups go to R2',
        metadata: { type: 'decision', repos: ['homelab'], superseded_by: '/notes/backups-are-dumps.md' },
        computed: { area: 'notes' }
    }),
    TestFakes.sourceDocument('content/notes/backups-are-dumps.md', [
        '# Backups are logical dumps, not Longhorn',
        '',
        '## Decision',
        '',
        'Backups are logical dumps written by a script; there is no Longhorn backup.'
    ].join('\n'), {
        title: 'Backups are logical dumps, not Longhorn',
        metadata: { type: 'decision', repos: ['homelab'] },
        computed: { area: 'notes' }
    }),
    TestFakes.sourceDocument('mirror/homelab-apps/README.md', [
        '# homelab-apps',
        '',
        '## Apps',
        '',
        'APIs and UIs.'
    ].join('\n'), {
        title: 'homelab-apps',
        // `repos` as the mirror stamps it into a copied doc's frontmatter.
        metadata: { repos: ['homelab-apps'] },
        computed: { area: 'homelab-apps' }
    })
];
