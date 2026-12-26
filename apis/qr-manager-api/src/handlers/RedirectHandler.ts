import { Inject, Injectable, Scope, ProviderScope } from '@tsed/di';
import { GatewayTimeout, NotFound, ServiceUnavailable } from '@tsed/exceptions';
import { isBrokenCircuitError, isTaskCancelledError } from '@radoslavirha/resilience';
import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { QrCodeService } from '../services/QrCodeService.js';

export interface RedirectResult {
    targetURL: string;
}

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class RedirectHandler {
    private readonly log: BaseLogger;

    constructor(
        private readonly qrCodeService: QrCodeService,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('RedirectHandler');
    }

    public async execute(slug: string, signal?: AbortSignal): Promise<RedirectResult> {
        const model = await this.lookup(slug, signal);
        if (CommonUtils.isNil(model) || !model.active) {
            throw new NotFound(`QR code ${slug} not found.`);
        }
        return { targetURL: model.targetURL };
    }

    /**
     * Translates the slug-lookup resilience failures into the status that
     * describes this service's situation (open circuit -> 503, timeout -> 504),
     * mirroring `attachErrorTranslation` in tsed-http-provider. A cancellation
     * caused by the caller aborting (client disconnect) is passed through.
     *
     * The cause is logged and not passed to the exception: Ts.ED would append its
     * message to the one the client gets.
     */
    private async lookup(slug: string, signal?: AbortSignal): ReturnType<QrCodeService['getBySlug']> {
        try {
            return await this.qrCodeService.getBySlug(slug, signal);
        } catch (error) {
            if (isBrokenCircuitError(error)) {
                this.logFailure(slug, error);
                throw new ServiceUnavailable('QR code lookup is unavailable (circuit open).');
            }
            if (isTaskCancelledError(error) && signal?.aborted !== true) {
                this.logFailure(slug, error);
                throw new GatewayTimeout('QR code lookup did not respond in time.');
            }
            throw error;
        }
    }

    private logFailure(slug: string, error: Error): void {
        this.log.warn('QR code lookup failed.', { event: 'QR_LOOKUP_FAILED', slug, error: error.message });
    }
}
