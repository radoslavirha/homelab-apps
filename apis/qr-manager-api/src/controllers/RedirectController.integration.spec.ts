import { describe, beforeEach, afterEach, expect, it, vi } from 'vitest';
import { PlatformTest } from '@tsed/platform-http/testing';
import SuperTest from 'supertest';
import { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { BrokenCircuitError, TaskCancelledError } from '@radoslavirha/resilience';
import { Server } from '../Server.js';
import { RedirectHandler } from '../handlers/RedirectHandler.js';
import { QrCodeService } from '../services/QrCodeService.js';
import { QrCode } from '../models/QrCode.js';
import { QrType } from '../models/QrType.enum.js';
import { QrCodeMongoRepository } from '../storage/qr-mongo/QrCodeMongoRepository.js';
import { getSpec } from '@tsed/schema';
import { RedirectController } from './RedirectController.js';

const sampleModel = (overrides: Partial<QrCode> = {}): QrCode =>
    CommonUtils.buildModelStrict(QrCode, {
        id: '671b00000000000000000001',
        createdAt: new Date('2026-04-01T00:00:00Z'),
        updatedAt: new Date('2026-04-01T00:00:00Z'),
        slug: 'x7k2',
        targetURL: 'https://iot-ui.home/devices/shelf-1',
        label: 'Shelf 1',
        type: QrType.IOT_DEVICE,
        active: true,
        ...overrides
    });

describe('RedirectController (integration)', () => {
    let request: SuperTest.Agent;
    let qrCodeService: QrCodeService;

    beforeEach(PlatformTest.bootstrap(Server));
    beforeEach(() => {
        request = SuperTest(PlatformTest.callback());
        qrCodeService = PlatformTest.get<QrCodeService>(QrCodeService);
    });
    afterEach(PlatformTest.reset);
    afterEach(vi.restoreAllMocks);

    it('returns 302 with a Location header pointing to the target URL', async () => {
        expect.assertions(1);
        vi.spyOn(qrCodeService, 'getBySlug').mockResolvedValue(sampleModel());

        const response = await request.get('/r/x7k2').expect(302);

        expect(response.headers['location']).toBe('https://iot-ui.home/devices/shelf-1');
    });

    it('returns 404 when the slug is not found', async () => {
        vi.spyOn(qrCodeService, 'getBySlug').mockResolvedValue(undefined);

        await request.get('/r/x7k2').expect(404);
    });

    it('returns 404 when the slug is deactivated', async () => {
        vi.spyOn(qrCodeService, 'getBySlug').mockResolvedValue(sampleModel({ active: false }));

        await request.get('/r/x7k2').expect(404);
    });

    it('returns 400 when the slug does not match the 4-character alphanumeric pattern', async () => {
        await request.get('/r/toolong').expect(400);
    });

    describe('when the slug lookup policy rejects', () => {
        let repository: QrCodeMongoRepository;

        beforeEach(() => {
            repository = PlatformTest.get<QrCodeMongoRepository>(QrCodeMongoRepository);
        });

        it('answers 503 when the circuit is open', async () => {
            vi.spyOn(repository, 'findBySlug').mockRejectedValue(new BrokenCircuitError());
            await request.get('/r/x7k2').expect(503);
        });

        it('answers 504 when the lookup times out', async () => {
            vi.spyOn(repository, 'findBySlug').mockRejectedValue(new TaskCancelledError('Operation timed out'));
            await request.get('/r/x7k2').expect(504);
        });

        it.each([
            [503, new BrokenCircuitError('inner detail'), 'SERVICE_UNAVAILABLE', 'QR code lookup is unavailable (circuit open).'],
            [504, new TaskCancelledError('inner detail'), 'GATEWAY_TIMEOUT', 'QR code lookup did not respond in time.']
        ])('logs the cause of a %i and keeps it out of the answer', async (status, cause, name, message) => {
            expect.assertions(2);

            const { log } = PlatformTest.get<RedirectHandler>(RedirectHandler) as unknown as { log: Logger };
            const warn = vi.spyOn(log, 'warn');

            vi.spyOn(repository, 'findBySlug').mockRejectedValue(cause);

            const response = await request.get('/r/x7k2').expect(status);

            expect(response.body).toEqual({ name, message, status, errors: [] });
            expect(warn).toHaveBeenCalledWith('QR code lookup failed.', { event: 'QR_LOOKUP_FAILED', slug: 'x7k2', error: 'inner detail' });
        });
    });

    it('is described as open to everybody', () => {
        expect.assertions(1);
        const { paths } = getSpec(RedirectController) as unknown as { paths: Record<string, Record<string, { security?: object[] }>> };
        expect(paths['/r/{slug}']?.get?.security).toEqual([]);
    });

    it('declares the errors its routes raise', () => {
        expect.assertions(1);
        const { paths } = getSpec(RedirectController) as unknown as { paths: Record<string, Record<string, { responses?: object }>> };
        expect(Object.keys(paths['/r/{slug}']?.get?.responses ?? {})).toEqual(expect.arrayContaining(['400', '404', '503', '504']));
    });
});
