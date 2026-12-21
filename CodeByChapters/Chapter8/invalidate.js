'use strict';

const { randomUUID } = require('node:crypto');
const {
  CloudFrontClient,
  CreateInvalidationCommand,
  waitUntilInvalidationCompleted,
} = require('@aws-sdk/client-cloudfront');

async function invalidate(distributionId) {
  if (!distributionId || !/^[A-Z0-9]+$/.test(distributionId)) {
    throw new Error('Set DISTRIBUTION_ID to the ID of your practice distribution.');
  }
  const client = new CloudFrontClient({ region: 'us-east-1' });
  try {
    const result = await client.send(new CreateInvalidationCommand({
      DistributionId: distributionId,
      InvalidationBatch: {
        CallerReference: randomUUID(),
        Paths: { Quantity: 1, Items: ['/static/prove-it.txt'] },
      },
    }));
    const id = result.Invalidation?.Id;
    if (!id) throw new Error('No invalidation ID returned. Check the distribution before retrying.');
    console.log('Waiting for invalidation', id, 'on', distributionId);
    await waitUntilInvalidationCompleted(
      { client, maxWaitTime: 600 },
      { DistributionId: distributionId, Id: id },
    );
    console.log('Completed. Check the file through CloudFront again.');
  } finally {
    client.destroy();
  }
}

invalidate(process.env.DISTRIBUTION_ID).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
