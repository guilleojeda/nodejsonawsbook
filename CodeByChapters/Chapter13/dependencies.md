# Chapter 13 dependency and rollout reference

This reference is for the December 2026 Chapter 13 sample. It keeps the manual path aligned with the checked-in `package.json` and `package-lock.json`. Use Node.js 26 LTS for this edition. Keep the two package files together and use `npm ci` when building the container.

## Exact tracing package set

The direct tracing packages are pinned. The table also shows the body-parser version in this release.

| Package | Version |
| --- | --- |
| `@opentelemetry/sdk-node` | `0.221.0` |
| `@opentelemetry/auto-instrumentations-node` | `0.79.0` |
| `@opentelemetry/exporter-trace-otlp-grpc` | `0.221.0` |
| `@opentelemetry/id-generator-aws-xray` | `2.1.0` |
| `@opentelemetry/propagator-aws-xray` | `2.2.0` |
| `body-parser` | `1.20.9` in the 1.x line |

The resulting lockfile also contains `@opentelemetry/instrumentation-pg` `0.73.0`, `@opentelemetry/core` `2.10.0`, and `@opentelemetry/instrumentation` `0.221.0`. Keep `@grpc/grpc-js` at `1.14.4` or newer. The checked-in lockfile resolves it to `1.14.7`.

The `gcp-metadata@8.1.4` branch must use `gaxios@7.1.4`. Keep this override in `package.json`:

```json
"overrides": {
  "gcp-metadata@8.1.4": {
    "gaxios": "7.1.4"
  }
}
```

## Manual installation

Run these commands from the application root. They are the same sequence used in Chapter 13. Do not delete `package-lock.json` between commands.

```bash
npm pkg set --json \
  'overrides={"gcp-metadata@8.1.4":{"gaxios":"7.1.4"}}'
npm install --save-exact \
  @opentelemetry/sdk-node@0.221.0 \
  @opentelemetry/auto-instrumentations-node@0.79.0 \
  @opentelemetry/exporter-trace-otlp-grpc@0.221.0 \
  @opentelemetry/id-generator-aws-xray@2.1.0 \
  @opentelemetry/propagator-aws-xray@2.2.0
npm install 'body-parser@^1.20.9'
npm update @grpc/grpc-js
npm dedupe
```

The companion application is already prepared. For it, prefer `npm ci` and do not regenerate the lockfile unless you are deliberately updating this reference and the companion files together.

Check the important branches with a focused listing:

```bash
npm ls --all --parseable --long \
  @opentelemetry/sdk-node \
  @opentelemetry/auto-instrumentations-node \
  @opentelemetry/exporter-trace-otlp-grpc \
  @opentelemetry/instrumentation-pg \
  @opentelemetry/core \
  @opentelemetry/instrumentation \
  @grpc/grpc-js \
  gcp-metadata \
  gaxios \
  body-parser
npm ls gcp-metadata gaxios
```

Expect the versions listed above. If a focused command reports a different version, inspect the full dependency chain with `npm ls --all`, then correct the package files and lockfile before building. A green image build does not prove that the intended dependency graph was installed.

## Verify an image index

Start with the digest for the tag in ECR. Does every running app container report that same digest? If so, you have a match. If the tag points to an index and ECS reports the platform image instead, check the relationship before you reuse the tag.

Authenticate Docker to the same ECR registry. Replace `REPOSITORY_URI` with the repository URI without a tag and `INDEX_DIGEST` with the full digest of the index, including the `sha256:` prefix.

```bash
docker buildx imagetools inspect \
  "REPOSITORY_URI@INDEX_DIGEST"
```

Find the exact `linux/amd64` descriptor under Manifests. Its digest must match the app image on every running task. Record both digests. If you plan to reuse the tag, check that it still points to the recorded index. If you can't prove the match, stop. For a recovery pinned to the index digest, you can verify the Linux image even if the original tag is gone.

## Runtime parity

The app must preload `tracing.js` before `app.js` loads Express or `pg`:

```bash
node --require ./tracing.js app.js
```

The Chapter 13 image keeps the direct Node process and the built-in non-root account:

```dockerfile
COPY --chown=node:node . .
USER node
CMD ["node", "-r", "./tracing.js", "app.js"]
```

Chapter 4 uses `USER node` and `CMD ["node", "app.js"]`. Chapter 13 changes only the command needed to preload tracing. Keep `OTEL_SERVICE_NAME=SimpleAWSNodejsApp` and send OTLP gRPC to `http://127.0.0.1:4317`.

The parser handles incoming HTTP bodies. The gRPC client processes replies from the collector. The app sends to loopback, while `collector.yaml` listens on `0.0.0.0` inside the task. The task security group does not open those collector ports to the internet.

If the task role needs the fallback X-Ray permissions from Chapter 13, attach the complete document as a separate policy or copy only the object inside `Statement` into the existing list.

## Rollout order

Use this order so each change has an independent check:

1. Install the package set or copy the complete companion app. Keep `package.json` and `package-lock.json` together. Confirm `tracing.js`, the public RDS CA bundle, and the direct Node command are in the build context.
2. Register the task definition with the `ADOTCollector` sidecar, `AOT_CONFIG_CONTENT`, the two OTEL environment values, the `dependsOn` entry, the existing app settings, and the X-Ray write permissions on the task role.
3. Update the ECS service to use that task-definition revision first. Keep its desired count, networking, load balancer, and rolling deployment settings.
4. Wait for stable tasks. Confirm that both containers are running, the collector stream has no configuration or export errors, and `/health` and `/data` return the expected responses. Missing application traces at this stage can be expected because the app image may still be the old image.
5. If the complete app is being copied onto the manual Chapter 5 database, replace its startup table-creation block with `await pool.query('SELECT 1 FROM public.data LIMIT 1');`. The table already exists and the restricted app login should only perform the read-only startup check.
6. Commit the tracing source, package files, Dockerfile, CA bundle, and any companion files required by the app. Push the branch watched by the Chapter 12 pipeline.
7. Follow the source, build, and deploy stages. Match the running task image digest to the image produced by the build. If the digests differ, follow the [image index check](#verify-an-image-index) above. Inspect the active task revision and confirm that the sidecar, OTEL values, dependency, database settings, and roles are still present.
8. Send a GET request to `/data`, record the UTC time, and find the matching HTTP and PostgreSQL spans in X-Ray. Only after that successful trace is present should you run the broken POST drill.

## Existing Appendix A deployment

If Appendix A already uses the matching collector and app image, do not repeat the manual install or task revision steps. Verify the active app digest, collector image, batch processor, exporter Region, local OTLP endpoint, both container logs, and `/health` and `/data`. Then go directly to the trace viewing steps.

Still on an older collector?

1. Hold new deployments. Let any pipeline execution and ECS rollout finish.
2. Check the app digest on every running task. Find a tag in the same repository that identifies the running image. If the tag points to an index, use the [image index check](#verify-an-image-index) above. Stop if tasks disagree, no tag identifies the image, or you can't prove the match.
3. Set `ImageTag` to the verified tag and `ADOTCollectorImage` to `public.ecr.aws/aws-observability/aws-otel-collector:v0.50.0`. Preserve the desired count, listener rules and ingress settings. Review the CloudFormation change set and update the stack.
4. Wait for the rollout. Recheck the original app digest on every task, the collector image and logs, target health, `/health` and `/data`. If the app image also needs an update, review a second change set with the new verified `ImageTag`. Keep the working collector and the other settings. After the rollout, verify the new image on every task and repeat the checks above. Release the hold only after the checks pass.
