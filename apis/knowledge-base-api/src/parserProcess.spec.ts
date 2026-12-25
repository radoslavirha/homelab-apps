import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ImportGraph } from './test/ImportGraph.js';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const FORBIDDEN = [
    /(^|\/)Server\.ts$/,
    /(^|\/)index\.ts$/,
    /(^|\/)(controllers|handlers|providers|otel|endpoints|storage)\//,
    // It has no environment and no config file to read.
    /(^|\/)ConfigService\.ts$/,
    // It would start a process of its own.
    /(^|\/)ParserProcessService\.ts$/
];
const FORBIDDEN_PACKAGES = [
    '@radoslavirha/tsed-configuration',
    '@radoslavirha/tsed-logger',
    '@radoslavirha/logger',
    '@radoslavirha/otel'
];

describe('parserProcess.ts import rule', () => {
    it('reaches the parser', () => {
        expect(ImportGraph.reachable(SRC, 'parserProcess.ts')).toContain(path.join('services', 'DocumentParserService.ts'));
    });

    it('never reaches the server, the configuration, telemetry, or anything that connects somewhere', () => {
        expect(ImportGraph.reachable(SRC, 'parserProcess.ts').filter((file) => FORBIDDEN.some((rule) => rule.test(file)))).toEqual([]);
    });

    it('never imports the packages of the configuration, the logger or telemetry', () => {
        const packages = ImportGraph.packages(SRC, 'parserProcess.ts');

        expect(packages).toContain('workerpool');
        expect(packages.filter((name) => FORBIDDEN_PACKAGES.includes(name) || name.startsWith('@opentelemetry'))).toEqual([]);
    });
});
