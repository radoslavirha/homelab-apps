/**
 * The local clone folder of each knowledge base, per browser. Storage may be missing or refuse
 * access (private mode, a blocked origin): reads then find nothing and writes are dropped.
 */
export class LocalFolderStore {
    private static readonly KEY = 'knowledge-base-ui.local-folders';

    public constructor(private readonly storage: () => Storage = () => window.localStorage) {}

    /** The folder for a knowledge base, by its `kb.yaml` id. */
    public get(kb: string): string | undefined {
        return this.read()[kb];
    }

    /** Sets the folder, or removes it when `folder` is unset or blank. */
    public set(kb: string, folder: string | undefined): void {
        const folders = this.read();
        const value = folder?.trim();
        if (value === undefined || value.length === 0) {
            delete folders[kb];
        } else {
            folders[kb] = value;
        }
        try {
            this.storage().setItem(LocalFolderStore.KEY, JSON.stringify(folders));
        } catch {
            // Storage refused: the folder is not kept.
        }
    }

    private read(): Record<string, string> {
        try {
            const parsed: unknown = JSON.parse(this.storage().getItem(LocalFolderStore.KEY) ?? '{}');
            if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                return {};
            }
            return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
        } catch {
            return {};
        }
    }
}
