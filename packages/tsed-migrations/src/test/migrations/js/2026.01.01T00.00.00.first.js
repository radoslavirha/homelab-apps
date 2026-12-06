// The compiled shape of ../all/2026.01.01T00.00.00.first.ts, as the image loads it from dist/.
export const up = async ({ context: db }) => {
    await db.collection('runs').insertOne({ migration: 'first' });
};
