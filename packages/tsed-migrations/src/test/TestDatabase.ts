import { TestContainersMongo } from '@tsed/testcontainers-mongo';
import mongoose, { type mongo } from 'mongoose';

/** A fresh database per test on the testcontainer started by the vitest global setup. */
export class TestDatabase {
    private constructor(public readonly connection: mongoose.Connection) {}

    public static async open(): Promise<TestDatabase> {
        const { url, connectionOptions } = TestContainersMongo.getMongoConnectionOptions();
        const connection = await mongoose.createConnection(url, { ...connectionOptions, autoIndex: false }).asPromise();

        return new TestDatabase(connection);
    }

    public get db(): mongo.Db {
        return this.connection.db as mongo.Db;
    }

    public async runs(): Promise<string[]> {
        return (await this.db.collection<{ migration: string }>('runs').find().sort({ _id: 1 }).toArray()).map((run) => run.migration);
    }

    public async close(): Promise<void> {
        await this.connection.dropDatabase();
        await this.connection.close();
    }
}
