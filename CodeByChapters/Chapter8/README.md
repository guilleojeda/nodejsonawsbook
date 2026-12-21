# Chapter 8. A few more CloudFront decisions

The chapter works with the console alone. These notes are for the next time you need a different origin or want to automate an invalidation.

## Why keep /data* if the default is already uncached?

For the requests in the exercise, the default would do the same job. The explicit rule keeps the API decision visible if you change the default later. CloudFront uses the first matching behavior. Keep `/data*` ahead of any broader matching path, with caching disabled and the method group that includes POST. It also matches names such as `/database`. Check for collisions if you add routes. During the experiment, only `/static/*` should cache our test response. Remove that behavior when you finish.

## Invalidating one file from Node.js

Use this only if you want to try the SDK in place of the console invalidation. Check the account, distribution ID and [invalidation pricing](https://aws.amazon.com/cloudfront/pricing/) first. Run it as the operator with a temporary AWS CLI session. Leave your ECS roles and application dependencies alone. Allow `cloudfront:CreateInvalidation` and `cloudfront:GetInvalidation` on the practice distribution, using `arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID` in the standard AWS partition.

From the root of your companion checkout, copy the script into a fresh directory outside the app. Use the Node.js version from the book.

```bash
mkdir -p "$HOME/simpleaws-tools"
tool_dir=$(mktemp -d "$HOME/simpleaws-tools/invalidate.XXXXXX")
cp CodeByChapters/Chapter8/invalidate.js "$tool_dir/"
cd "$tool_dir"
npm init -y
npm install @aws-sdk/client-cloudfront
aws sts get-caller-identity
```

After checking the account, replace the example ID with your practice distribution ID.

```bash
DISTRIBUTION_ID=YOUR_DISTRIBUTION_ID node invalidate.js
```

The script requests only `/static/prove-it.txt`. It prints the invalidation ID and waits up to ten minutes for completion. If the wait fails, open **Invalidations** on that distribution and check the request before starting another one. Each new run uses a new caller reference. An invalidation doesn't clear a copy already stored by the browser. Try `curl -i` against the viewer URL and compare the body and `X-Cache` with the direct response.

## What changes with a private S3 origin?

For a site with real assets, upload the files to a private S3 bucket, keep Block Public Access on and add the bucket's REST endpoint as a second origin. Use [Origin Access Control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html) with signed requests. Allow the CloudFront service principal to read only the intended objects, conditioned on this distribution's ARN. A website endpoint cannot use OAC. A request for `/static/logo.png` needs the key `static/logo.png` if you haven't changed the path. Keep the API on the ALB. Verify that the file works through CloudFront and anonymous access to the bucket stays blocked.

## Which visitors and which connections?

- [Geographic restrictions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/georestrictions.html) apply to the distribution. They cannot tell you who owns a row.
- [HTTP Strict Transport Security](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/understanding-response-headers-policies.html) tells a browser that receives the header over HTTPS to use HTTPS for future visits. It doesn't encrypt the origin connection. Start with a short lifetime on a hostname you control. Only include subdomains once each supports HTTPS. Removing the header won't immediately erase the policy from browsers.
- The viewer and [origin IP settings](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistValuesOrigin.html) are separate. Keep the lab origin on IPv4. Before choosing IPv6 or dual-stack for a supported origin, verify DNS, load balancer address type, subnet routes and the corresponding CloudFront origin-facing security group sources. Test the actual origin path before removing a working route. An AAAA alias for viewers alone doesn't change the origin connection.
