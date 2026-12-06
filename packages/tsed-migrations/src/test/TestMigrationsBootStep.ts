import { Logger } from '@radoslavirha/tsed-logger';
import { Inject, Injectable, ProviderScope } from '@tsed/di';
import type { MigrationsConfig } from '../core/MigrationsConfigSchema.js';
import type { Migrator } from '../core/Migrator.js';
import { MongoIndexReconciler, type IndexedModel } from '../mongodb/MongoIndexReconciler.js';
import { MongoMigrator } from '../mongodb/MongoMigrator.js';
import { MigrationsBootStep } from '../tsed/MigrationsBootStep.js';
import type { TestDatabase } from './TestDatabase.js';

export interface TestBootStepSetup {
    readonly config: MigrationsConfig;
    readonly database: TestDatabase;
    readonly directory: string;
    readonly models: readonly IndexedModel[];
}

/**
 * A boot step as an app writes one. Call `configure()` before `PlatformTest.invoke`, as with
 * the test providers of the other `tsed-*` packages.
 *
 * `INSTANCE`-scoped, unlike an app's, so `PlatformTest.create()` does not build it (and run
 * `$onInit`) before a test has configured it; each test invokes its own, which runs `$onInit`.
 */
@Injectable({ scope: ProviderScope.INSTANCE })
export class TestMigrationsBootStep extends MigrationsBootStep {
    private static setup: TestBootStepSetup;

    public constructor(@Inject(Logger) logger: Logger) {
        super(logger, TestMigrationsBootStep.setup.config);
    }

    public static configure(setup: TestBootStepSetup): void {
        TestMigrationsBootStep.setup = setup;
    }

    protected createMigrator(): Migrator {
        return new MongoMigrator({ db: TestMigrationsBootStep.setup.database.db, directory: TestMigrationsBootStep.setup.directory });
    }

    protected async reconcile(): Promise<void> {
        await new MongoIndexReconciler().ensureDeclaredIndexes(TestMigrationsBootStep.setup.models);
    }
}
