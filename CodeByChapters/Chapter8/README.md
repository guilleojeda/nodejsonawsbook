# Chapter 8. A few more CloudFront decisions

The chapter works with the console alone. These notes are for the next time you need a different origin or want to automate an invalidation.

## Why keep /data* if the default is already uncached?

For the requests in the exercise, the default would do the same job. The explicit rule keeps the API decision visible if you change the default later. CloudFront uses the first matching behavior. Keep `/data*` ahead of any broader matching path, with caching disabled and the method group that includes POST. It also matches names such as `/database`. Check for collisions if you add routes. During the experiment, only `/static/*` should cache our test response. Remove that behavior when you finish.

## Invalidating one file from Node.js

Use the [invalidation script](invalidate.js) only if you want to try the SDK in place of the console invalidation. Check the account, distribution ID and [invalidation pricing](https://aws.amazon.com/cloudfront/pricing/) first. Run it as the operator with a temporary AWS CLI session. Leave your ECS roles and application dependencies alone. Allow `cloudfront:CreateInvalidation` and `cloudfront:GetInvalidation` on the practice distribution, using `arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID` in the standard AWS partition.

Open a fresh operator terminal. From the root of your companion checkout, copy the script into a fresh directory outside the app. Use the Node.js version from the book.

```bash
mkdir -p "$HOME/simpleaws-tools"
tool_dir=$(mktemp -d "$HOME/simpleaws-tools/invalidate.XXXXXX")
cp CodeByChapters/Chapter8/invalidate.js "$tool_dir/"
cd "$tool_dir"
npm init -y
npm install @aws-sdk/client-cloudfront
```

In the same terminal, clear temporary credential overrides and choose the profile you intend to use. Replace `simpleaws` before running the identity check. If that profile uses SSO and its login has expired, refresh it before continuing.

```bash
unset AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY AWS_SESSION_TOKEN AWS_SECURITY_TOKEN AWS_PROFILE AWS_DEFAULT_PROFILE
export AWS_PROFILE=simpleaws
# Uncomment this only when the selected profile uses SSO and its login has expired.
# aws sso login --profile "$AWS_PROFILE"
aws sts get-caller-identity
```

Stop and check the account and role before running the Node command. Keep the profile export in this terminal. Use `default` when that is the profile you checked.

```bash
DISTRIBUTION_ID=YOUR_DISTRIBUTION_ID node invalidate.js
```

The script requests only `/static/prove-it.txt`. It prints the invalidation ID and waits up to ten minutes for completion. If the wait fails, open **Invalidations** on that distribution and check the request before starting another one. Each new run uses a new caller reference. An invalidation doesn't clear a copy already stored by the browser. Try `curl -i` against the viewer URL and compare the body and `X-Cache` with the direct response.

## What changes with a private S3 origin?

This is a separate exercise after the Chapter 8 cleanup. The app no longer serves the test file. What would happen if you added an S3 origin and stopped there? The existing behaviors would still send the request to the load balancer.

1. Put a test file with the key `static/logo.png` in a new, disposable private bucket. Use a file you're happy to make public through CloudFront. Keep S3 Block Public Access on.
2. Add the bucket's REST endpoint as a second origin with no origin path. Use [Origin Access Control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html) (OAC) with signed requests. Allow the CloudFront service principal to read the test object in the bucket policy, conditioned on this distribution's ARN. A website endpoint can't use OAC.
3. Create a `/static/*` behavior that selects this S3 origin. Allow GET and HEAD and use a cache policy for public files, such as `CachingOptimized`. Leave the default and `/data*` behaviors on the ALB. Wait for the distribution to deploy.
4. Ask for `/static/logo.png` through CloudFront. Check the actual file, then request it anonymously from the bucket's regional REST endpoint. You should get the file through CloudFront and a denial from S3. Check `/health` and `/data` again.

When you're done, remove the test behavior and wait for deployment. Invalidate `/static/logo.png` in the console and wait for completion. The Chapter 8 script targets a different file. Remove the unused S3 origin and wait for that change to deploy too. Remove only the OAC and bucket policy you created here. Empty and delete the disposable bucket. Check that the logo is gone from the viewer URL and both API paths still work.

## Which visitors and which connections?

- [Geographic restrictions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/georestrictions.html) apply to the distribution. They cannot tell you who owns a row.
- [HTTP Strict Transport Security](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/understanding-response-headers-policies.html) tells a browser that receives the header over HTTPS to use HTTPS for future visits. It doesn't encrypt the origin connection. Start with a short lifetime on a hostname you control. Only include subdomains once each supports HTTPS. Removing the header won't immediately erase the policy from browsers.
- The viewer and [origin IP settings](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistValuesOrigin.html) are separate. Keep the lab origin on IPv4. Before choosing IPv6 or dual-stack for a supported origin, verify DNS, load balancer address type, subnet routes and the corresponding CloudFront origin-facing security group sources. Test the actual origin path before removing a working route. An AAAA alias for viewers alone doesn't change the origin connection.
