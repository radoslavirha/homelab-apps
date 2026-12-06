// The compiled shape of ../all/2026.01.02T00.00.00.second.ts.
export const up = async ({ context: db }) => {
    await db.collection('runs').insertOne({ migration: 'second' });
};
