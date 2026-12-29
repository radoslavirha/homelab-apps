import { Configuration } from '@tsed/di';
import '@tsed/platform-express';
import { TestUpstreamController } from './TestUpstreamController.js';

/**
 * Minimal Ts.ED server. Does not extend `BaseServer` from `@radoslavirha/tsed-platform`, which sits
 * above this package. The `@tsed/platform-express` import supplies the platform adapter: without
 * it `PlatformTest.callback()` never responds.
 */
@Configuration({
    mount: {
        '/': [TestUpstreamController]
    },
    logger: {
        level: 'off'
    }
})
export class TestServer {}
