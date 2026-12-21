/**
 * One condition of a graph filter: the documents whose `source` column (`metadata` or `computed`)
 * holds `key` with any of `values`, compared as text.
 */
export interface GraphFilterGroup {
    readonly source: 'metadata' | 'computed';
    readonly key: string;
    readonly values: readonly string[];
}
