import { RequestSignal } from '@radoslavirha/tsed-request-signal';
import type { HttpClient } from '@radoslavirha/http-provider';
import { Controller, ProviderScope, Scope } from '@tsed/di';
import { Get } from '@tsed/schema';
import { InjectHttpClient } from '../InjectHttpClient.js';

/** Answers with what the external API `upstream` answers, for as long as the client waits. */
@Controller('/')
@Scope(ProviderScope.SINGLETON)
export class TestUpstreamController {
    @InjectHttpClient('upstream')
    private readonly client!: HttpClient;

    @Get('/things')
    public things(@RequestSignal() signal: AbortSignal): Promise<unknown> {
        return this.client.get('/slow', { signal });
    }
}
