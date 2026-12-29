import { describe, expect, it } from 'vitest';
import {
    CircuitBreakerConfigSchema,
    ResilienceConfigSchema,
    RetryConfigSchema,
    TimeoutConfigSchema
} from './resilience.schema.js';

describe('resilience.schema', () => {
    it('applies timeout defaults', () => {
        expect(TimeoutConfigSchema.parse({})).toEqual({ ms: 5000 });
    });

    it('applies retry defaults', () => {
        expect(RetryConfigSchema.parse({})).toEqual({ count: 0, backoffMs: 250 });
    });

    it('applies circuit breaker defaults', () => {
        expect(CircuitBreakerConfigSchema.parse({})).toEqual({
            halfOpenAfterMs: 10000,
            threshold: 0.5,
            samplingDurationMs: 10000,
            minimumThroughput: 5
        });
    });

    it('rejects a minimumCalls that is not a positive integer', () => {
        expect(() => CircuitBreakerConfigSchema.parse({ minimumCalls: 0 })).toThrow();
        expect(() => CircuitBreakerConfigSchema.parse({ minimumCalls: 1.5 })).toThrow();
    });

    it('leaves all resilience sections optional', () => {
        expect(ResilienceConfigSchema.parse({})).toEqual({});
    });

    it('rejects a threshold outside (0, 1)', () => {
        expect(() => CircuitBreakerConfigSchema.parse({ threshold: 0 })).toThrow();
        expect(() => CircuitBreakerConfigSchema.parse({ threshold: 1 })).toThrow();
        expect(() => CircuitBreakerConfigSchema.parse({ threshold: 1.5 })).toThrow();
    });

    it('rejects a zero circuit-breaker sampling duration', () => {
        expect(() => CircuitBreakerConfigSchema.parse({ samplingDurationMs: 0 })).toThrow();
    });

    it('rejects a timeout that leaves a call no time', () => {
        expect(() => TimeoutConfigSchema.parse({ ms: -1 })).toThrow();
        expect(() => TimeoutConfigSchema.parse({ ms: 0 })).toThrow();
        expect(TimeoutConfigSchema.parse({ ms: 1 })).toEqual({ ms: 1 });
    });

    it('rejects a time that is longer than a Node timer can wait', () => {
        const longest = 2 ** 31 - 1;

        expect(TimeoutConfigSchema.parse({ ms: longest })).toEqual({ ms: longest });
        expect(() => TimeoutConfigSchema.parse({ ms: longest + 1 })).toThrow();
        expect(RetryConfigSchema.parse({ backoffMs: longest })).toEqual({ count: 0, backoffMs: longest });
        expect(() => RetryConfigSchema.parse({ backoffMs: longest + 1 })).toThrow();
    });

    it('rejects a non-integer retry count', () => {
        expect(() => RetryConfigSchema.parse({ count: 1.5 })).toThrow();
    });
});
