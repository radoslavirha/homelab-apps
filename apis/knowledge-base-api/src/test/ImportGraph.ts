import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const IMPORT = /(?:import|export)\s[^'"]*?from\s+['"](\.[^'"]+)['"]|import\s+['"](\.[^'"]+)['"]/g;
const PACKAGE = /(?:import|export)\s[^'"]*?from\s+['"]((?:@[^/'"]+\/)?[^./'"][^/'"]*)[^'"]*['"]|import\s+['"]((?:@[^/'"]+\/)?[^./'"][^/'"]*)[^'"]*['"]/g;

/** What an entry point pulls in, for specs that keep a second entry point small. */
export class ImportGraph {
    /** The source files `entry` reaches through relative imports, itself included, relative to `src`. */
    public static reachable(src: string, entry: string): string[] {
        const seen = new Set<string>();
        const queue = [path.join(src, entry)];

        while (queue.length > 0) {
            const file = queue.pop()!;

            if (seen.has(file) || !existsSync(file)) {
                continue;
            }

            seen.add(file);

            for (const match of readFileSync(file, 'utf8').matchAll(IMPORT)) {
                queue.push(ImportGraph.resolve(file, (match[1] ?? match[2])!));
            }
        }

        return [...seen].map((file) => path.relative(src, file));
    }

    /** The packages those files import by name, each once. Import paths below a package are cut off. */
    public static packages(src: string, entry: string): string[] {
        const names = ImportGraph.reachable(src, entry)
            .flatMap((file) => [...readFileSync(path.join(src, file), 'utf8').matchAll(PACKAGE)])
            .map((match) => (match[1] ?? match[2])!);

        return [...new Set(names)];
    }

    private static resolve(from: string, spec: string): string {
        const base = path.resolve(path.dirname(from), spec.replace(/\.js$/, ''));

        return [`${base}.ts`, path.join(base, 'index.ts')].find((candidate) => existsSync(candidate)) ?? `${base}.ts`;
    }
}
