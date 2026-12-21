# Building Highly Available Applications on AWS

Companion code for **Building Highly Available Applications on AWS: From a Single Server to a Scalable and Observable Cloud Architecture**.

Use release [`v2026.12.21.4`](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.4) with the matching December 21 edition. We'll use Node.js 26 LTS and a dedicated VPC. Earlier tags are available for readers using earlier copies of the book.

```bash
git clone https://github.com/guilleojeda/nodejsonawsbook.git
cd nodejsonawsbook
git checkout v2026.12.21.4
```

Check the [corrections for your edition](https://github.com/guilleojeda/nodejsonawsbook/blob/main/ERRATA.md) before you start. That page stays current even after you download the code.

Prefer a ZIP? Download **Source code (zip)** from the release above and extract it. If you just need one file, open its link and download the raw file.

Keep this companion checkout open for reference. Build the handwritten app in a directory outside it. The next commands assume you are inside the cloned or extracted folder. If you're already outside it, skip `cd ..`. If the folder exists, stop and pick a new name. Don't use the `simple-aws-nodejs-app` folder in the checkout. There's already an app in there!

```bash
cd ..
mkdir simpleaws-walkthrough && cd simpleaws-walkthrough
```

## Examples and chapter progression

The chapter folders capture different stages of the walkthrough. A local-only listener in Chapter 2 and an environment-configured container listener in later chapters serve different purposes; do not mix their configuration.

| Path | Purpose |
| --- | --- |
| `simple-aws-nodejs-app/` | Runnable, container-ready baseline corresponding to Chapter 4, with local database fallbacks and environment overrides. |
| `CodeByChapters/Chapter2/` | Local setup commands and the initial app, including loopback-only PostgreSQL and HTTP bindings. |
| `CodeByChapters/Chapter3/` | AWS CLI installation commands and the EC2 User Data script. |
| `CodeByChapters/Chapter4/` | Dockerfile, build-context exclusions, and both Compose examples for the working app. |
| `CodeByChapters/Chapter5/` and `CodeByChapters/Chapter6/` | App snapshots that use the database, TLS, and secret settings from the book. Chapter 6 also has the [ECS Exec task-role policy](CodeByChapters/Chapter6/ecs-exec-task-role-policy.json) and [optional CPU scaling exercise](CodeByChapters/Chapter6/observe-scaling.md). |
| [Chapter 8](CodeByChapters/Chapter8/) | Optional [CloudFront invalidation setup](CodeByChapters/Chapter8/README.md#invalidating-one-file-from-nodejs) and origin choices. |
| [Chapter 9](CodeByChapters/Chapter9/) | S3 stack examples and an optional [guide to switching environments](CodeByChapters/Chapter9/switching-environments.md). |
| `CodeByChapters/Chapter11/` | Teaching examples for the task execution role, including an intentionally insecure policy and its scoped replacement. |
| `CodeByChapters/Chapter12/` | CodeBuild policy and buildspec to use with the account, Region, repository, connection, artifact bucket and secrets configured in the book. |
| `CodeByChapters/Chapter13/` | Runnable tracing and custom-metrics app used by Appendix A, with a non-root image, its own dependency lockfile, and the ADOT collector configuration. See the [dependency and rollout reference](CodeByChapters/Chapter13/dependencies.md). |
| `codeSamples/complete-cloudformation-template.yaml` | Appendix A's infrastructure template, bootstrap commands and outputs. |

The chapter folders include snippets, standalone references and configuration files. The baseline and Chapter 13 folders contain complete npm projects. When committing a rebuilt Chapter 13 sample, commit its application, tracing and metrics sources, Dockerfile, package manifests and lockfile, and test scripts together. Follow the book's incremental edits when building the main walkthrough yourself.

Chapter 2 is the starting point for the Chapter 5 deployment path and keeps the initial pool code unchanged. The runnable container baseline already includes the listener we add in Chapter 5. If you're using that baseline, keep the listener you have. The pool discards the broken connection and the app logs the error code. A failed startup check in Chapter 13 can still stop the app.

This repository is MIT-licensed. When redistributing a substantial copy, including a separately copied application directory, carry the root `LICENSE` file and its copyright and permission notice with it.

## Node.js and dependencies

Node.js 26 LTS is this edition's reference version. Run `nvm use` from the repository root if you use nvm. Both package manifests require Node.js 26 or newer. Use the Node.js 26 examples and images throughout the walkthrough.

The Chapter 2 nvm snippets preserve `NVM_DIR` when set; otherwise they use `$XDG_CONFIG_HOME/nvm` or `$HOME/.nvm`. Installation and loading use the same directory. Keep any custom directory setting consistent across shell sessions.

Use `npm ci` in either runnable app directory to install its recorded dependency tree. Chapter 13 pins the OpenTelemetry packages to the compatible set in the manuscript, disables SDK metric and log exporters, and sends traces to an ADOT Collector. Do not independently update one OpenTelemetry package to a different release family.

Chapter 13 also includes a scoped override from `gcp-metadata@8.1.4` to `gaxios` 7.1.4. It removes an unused transitive filesystem dependency while keeping the OpenTelemetry packages unchanged. Keep the override and its matching lockfile. When recreating the package files from the book's commands, set it before installing the tracing packages:

```bash
npm pkg set --json \
  'overrides={"gcp-metadata@8.1.4":{"gaxios":"7.1.4"}}'
```

For the local Docker examples, use a current Docker Engine, version 28.0.0 or later. If Docker is not installed, start with the [Docker Engine installation guide](https://docs.docker.com/engine/install/). On Windows, enable [WSL 2 integration](https://docs.docker.com/desktop/features/wsl/) and use your Linux terminal for the walkthrough. Start Docker and check the **Server** version with `docker version`. Older engines can expose localhost-published ports to other computers on the same local network. Keep the loopback bindings in the examples.

The checked-in deployment Dockerfiles set `NODE_ENV=production` after installing dependencies. Keep this setting for the manual Chapter 4 image and the Chapter 13 image used by Appendix A: malformed JSON receives HTTP 400 without Express internals in the response, while valid requests keep their existing behavior.

In Chapter 2, Node runs on your computer and Docker starts a PostgreSQL container from the `postgres:16` image. In `127.0.0.1:5432:5432`, the first 5432 is the port Node uses on your computer. The second is the port inside the container. If you change the first one, update the pool in `app.js` and restart Node. On a fresh database, repeat the readiness and table steps with the new container name.

In Chapter 4, the app and database share a Docker network. Leave the PostgreSQL port unpublished there; the app still uses port 5432 inside the network, and you can run `psql` with `docker compose -p simpleawsbook exec`. Copy the baseline Compose file to your app directory as `docker-compose.yml`. To follow the environment-file variant, copy `docker-compose.env.yml` in its place and use `.env.example` to create a local `.env`.

Both Compose files are complete documents. If you replace only the app service in an existing file, copy from the indented `app:` line through its `restart` line and keep the existing `postgres` and `volumes` sections. Do not paste another top-level `services:` key into that file.

### Using the same containers throughout Chapter 4

Run `docker ps -a --filter label=com.docker.compose.project=simpleawsbook`, `docker volume ls --filter name=simpleawsbook` and `docker image ls simpleawsnodejsapp` before building. Check that any matches are yours. If the name is taken, use an unused project name consistently and change the Compose image name too if it conflicts. From the application directory with the chosen Compose file, use `docker compose -p simpleawsbook up -d --build`. Follow Chapter 4 to check PostgreSQL readiness, create the table and write a row.

For a replacement, keep the service name with the flags on the last line.

```bash
docker compose -p simpleawsbook up -d \
  --no-deps --force-recreate app
```

After each app replacement, give Node a moment to start. Repeat only `curl -i http://localhost:3000/health` until it returns HTTP 200, for up to 30 seconds. If it still has not answered, inspect `docker compose -p simpleawsbook logs app` before continuing. Do not rerun the insert as a readiness check.

Use `docker compose -p simpleawsbook down` to stop and remove the project's containers and network. The named volume retains your rows. Use `--volumes` only when you're done with those rows. The database from Chapter 2 is separate.

## Local checks

From the repository root:

```bash
cd simple-aws-nodejs-app
npm ci
npm test
```

The smoke check starts the app on a temporary local port and expects HTTP 200 with the body `OK` from `/health`. Both projects use the port their own app opened. The smoke checks leave your database settings out of that process, even if you exported them earlier. So what did we learn about the database? Nothing yet! To check it, use the write and read in the book with the database, user and table you set up. For the container-ready baseline, set `DB_HOST`, `DB_USER`, `DB_NAME`, `DB_PASS` and `DB_PORT` for the database reachable from the container, as shown in Chapter 4.

The app you build by hand keeps npm's deliberate placeholder test. Use the curl checks in the book for that app. Do not add a test gate that prevents the intentionally broken revision from reaching the ECS exercise.

For the final sample, start from the repository root:

```bash
cd CodeByChapters/Chapter13
npm ci
npm test
```

Chapter 13 checks how the app handles an idle database disconnect, what it sends to CloudWatch and whether it keeps running when a metric fails to publish. These checks do not provision AWS or replace the deployment, database, notification, recovery and tracing checks in the book.

### Before pushing your own app

Already have commits in your app folder? Review the history of the branch you're about to push locally with `git log -p`. Removing a file today can still leave its contents in yesterday's commit. If you can't account for that history, follow Chapter 12's clean-directory steps. Copy only the reviewed app files. Leave `.git`, `.env` and `node_modules` behind. If a secret was already shared, revoke or rotate it first.

In Chapter 12, replace the success line in the existing `/health` handler with `res.set('X-Book-Release', 'pipeline-test').sendStatus(200);` for the deployment exercise. Check the header with `curl -i`. The smoke tests still expect 200 and the body `OK`. Keep the Docker Hub read-only token valid for builds through Chapter 13, then revoke the dedicated token during cleanup.

The pipeline examples use `main` as the watched branch. Substitute your selected branch consistently in the source version, standalone test, pipeline default, webhook filter and push commands.

## Building Chapter 13 for Aurora

The image needs the public Amazon RDS CA bundle at `certs/global-bundle.pem`. This companion checkout intentionally ignores the locally downloaded bundle so a local build does not stage generated build material. If you copy the Chapter 13 app into a separate application repository, its app-root `.gitignore` leaves this public bundle trackable; commit it there so the Chapter 12 pipeline includes it. It contains no database password or private key. Never replace it with a private key or disable certificate verification. Appendix A's output commands download the bundle into their build directory too.

When the bundle is already tracked in the application repository, `git diff --cached --name-only` shows only files changed by the current edit. Confirm the bundle separately with `git ls-files --error-unmatch -- certs/global-bundle.pem` and make sure it remains in the Docker build context.

The Chapter 5 app login can read and insert rows in the table you created, which also has a `created_at` column. If you use that login, replace the entire startup `await pool.query(...)` block inside `initializeDatabase()` in `CodeByChapters/Chapter13/app.js` with this before running `docker build`:

```js
await pool.query('SELECT 1 FROM public.data LIMIT 1');
```

For a fresh Appendix A database, keep the original startup query. The app takes a transaction-scoped PostgreSQL lock before creating the `id`/`value` table, so two starting tasks can safely initialize the same database. Creating the table at startup and using the master database account are learning shortcuts described in Appendix A.

```bash
cd CodeByChapters/Chapter13
mkdir -p certs
curl --fail --show-error --location \
  https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem \
  -o certs/global-bundle.pem
docker build --platform linux/amd64 -t simpleawsnodejsapp .
```

Use the task settings in the book or Appendix A: `DB_HOST`, `DB_USER`, `DB_NAME`, `DB_PASS`, `DB_PORT`, `PGSSLMODE=verify-full`, and `NODE_EXTRA_CA_CERTS=/app/certs/global-bundle.pem`. Supply the password through the configured Secrets Manager reference. The writer hostname must remain the TLS verification target.

Run an ADOT Collector with the app and configure the OTLP endpoint and X-Ray task-role permissions as the book shows. Before looking for traces, match the console Region to the collector export Region and the task's `AWS_REGION`. The Appendix A lab uses `us-east-1`. The repository's local smoke check does not establish that traces reached AWS.

The manual walkthrough and the Chapter 13 app intentionally record different custom metrics. The manual walkthrough records `GET /data` metrics, while the Chapter 13 app records both `GET /data` and `POST /data`, including a failed POST as `ErrorCount`. Keep that difference in mind when comparing the two runs. The `Environment` and `Service` dimensions identify the series, not the CloudFormation stack. Keep one Appendix A copy active during monitoring drills, or give each active copy a distinct dimension value and use the same value in its CloudWatch queries.

To trace a direct ALB read over HTTP, use the ALB DNS name. For a direct HTTPS read, use the certificate hostname with the book's `curl --connect-to` mapping. For a CloudFront write, use the public viewer URL with normal DNS and no mapping. An ALB-only write uses its normal ALB URL.

The Chapter 13 image starts Node directly with `tracing.js` preloaded, so the Node process receives the container's `SIGTERM` and can flush queued traces before exiting. When adding tracing to the app carried forward from Chapter 4, change its Dockerfile command to `CMD ["node", "-r", "./tracing.js", "app.js"]` too. The package's `npm start` command remains available for local use.

## AWS examples

### Walkthrough networking and ownership

The main walkthrough uses one VPC created manually in Chapter 3, named `SimpleAWS-vpc` with CIDR `10.0.0.0/16`. Enable VPC DNS support and hostnames. Create one public subnet and one private subnet in each of two Availability Zones:

| Subnet | Name tag | CIDR | Use |
| --- | --- | --- | --- |
| Public 1 | `SimpleAWS-subnet-public1-<AZ>` | `10.0.0.0/24` | ALB, ECS tasks, and temporary database administration host |
| Public 2 | `SimpleAWS-subnet-public2-<AZ>` | `10.0.1.0/24` | ALB and ECS tasks |
| Private 1 | `SimpleAWS-subnet-private1-<AZ>` | `10.0.16.0/20` | Aurora database subnet group |
| Private 2 | `SimpleAWS-subnet-private2-<AZ>` | `10.0.32.0/20` | Aurora database subnet group |

Public subnets route through an Internet Gateway. Assign a public IPv4 address when launching the temporary EC2 administration host and enable public IP assignment for ECS tasks. Private subnets are isolated, with no NAT gateway or internet route. Create Aurora's database subnet group `simpleaws-db-subnets` from both private subnets and disable public access. Record the VPC and subnet IDs with their names and AZs, then verify those details when selecting the network throughout Chapters 5 and 6; do not use the account's default VPC. The public-task path does not require a NAT gateway or S3 endpoint.

Appendix A is separate: its CloudFormation template creates and owns another VPC, subnets and workloads. The template tags the VPC and subnets with the stack name and `appendix` so they are easy to distinguish from the manual Chapter 3 network. Deleting the Appendix A stack removes its network; handle the retained database snapshot and KMS key as the appendix directs. The manual VPC is outside that stack. After deleting its ECS service and tasks, ALB, any EC2 hosts, Aurora cluster and DB subnet group, and allowing service-managed network interfaces to clear, use the VPC console's Delete VPC workflow. Review the remaining network components it will delete. Verify the recorded VPC/subnet IDs, names and AZs before cleanup so unrelated or default networks are left alone.

The Chapter 3 installer snippets include post-install shell setup. On Linux and macOS, the current-user AWS CLI installer puts its executable in `${XDG_BIN_HOME:-$HOME/.local/bin}`. Add that directory to the current shell's `PATH` and keep the setting in the appropriate shell startup file, as the snippets explain. If you chose a custom `XDG_BIN_HOME`, preserve that setting before the `PATH` line too. On Windows, close and reopen the terminal after installation before checking the version. Confirm which executable runs and that `aws --version` starts with `aws-cli/2` before configuring credentials.

Using IAM Identity Center? Follow Chapter 3's `aws configure sso --profile simpleaws` setup and sign in with `aws sso login --profile simpleaws`. For the standalone IAM user with MFA, check for CLI **2.32.0 or newer** and the permissions in [AWS's browser sign-in instructions](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html). Run `aws login --profile simpleaws` with that user. No browser in your shell? Use `aws login --profile simpleaws --remote` and follow the prompts. You don't need to create an access key.

Use your own profile name and select `us-east-1`. Run `export AWS_PROFILE=simpleaws`, `aws sts get-caller-identity` and `aws configure list`. Check the account, principal and Region. When the session expires, repeat the sign-in command for your route. After cleanup, use `aws logout --profile simpleaws` for the standalone login.

Replace every named placeholder in the IAM policies and buildspec with the resources created for your walkthrough. CloudWatch log-group names are case-sensitive. Use the exact log-group ARN; where the policy appends `:log-stream:*`, start from the ARN without a trailing `:*`. For `YOUR_DOCKERHUB_SECRET_ARN`, use the full Secrets Manager ARN, including its generated suffix. Keep the database-secret read grant alongside the scoped task execution policy.

Our first pipeline run may rebuild the commit we just tested in CodeBuild. The buildspec tags both images with the commit SHA from `CODEBUILD_RESOLVED_SOURCE_VERSION`. A mutable ECR tag can move to a different image on the second push. An immutable repository can reject that push. Compare the digest from the pipeline build with the digest running in ECS. If the tag points to an image index, use the [image index check](CodeByChapters/Chapter13/dependencies.md#verify-an-image-index) before you reuse it. For the initial Appendix A deployment, set `ImageTag` to the timestamped tag you pushed with the stack's output commands.

The first Chapter 11 policy is deliberately broad so the book can explain the correction. Use the scoped replacement for the completed walkthrough. Never put AWS credentials, database passwords or Docker Hub tokens into these files, an image or Git.

### Running the optional examples

For the [Chapter 8 invalidation](CodeByChapters/Chapter8/README.md#invalidating-one-file-from-nodejs), follow the profile and identity checks in that terminal before running Node. The script works on one file.

Just comparing the two environments? Leave your original writers, DNS and CloudFront distribution alone. If you want to move the existing app, read the [switching guide](CodeByChapters/Chapter9/switching-environments.md) first. Choose the new listener and set up its dependencies in your copy of the template **before you create the stack**.

For Appendix A, create the stack with `ServiceDesiredCount=0` and a required `AllowedClientCidr` value. Use your current public IPv4 address with `/32`, such as `198.51.100.24/32`; the unmodified template accepts only IPv4 `/32` values and initially opens only ALB TCP port 80 to that address. A command such as `curl -4 --fail --silent https://checkip.amazonaws.com` can show the address to verify before adding `/32`. Acknowledge its IAM resources.

Leave the new service at zero while you build and push the image in steps 2 and 3 of Appendix A. If you're moving the existing app, check the listener and its forwarding rule or default action first.

In a fresh operator terminal, clear old credential overrides as in Chapter 3. Run `export AWS_PROFILE=simpleaws` with your actual profile name, including `default` if appropriate. Refresh the login if needed and check `aws sts get-caller-identity`. Only proceed if the account and role match. From `CodeByChapters/Chapter13`, run the entire `PushDockerImageCommands` output in Bash, including both parentheses. Stop if any command fails. After a successful push, confirm that the stack's ECR repository contains the timestamped tag and write it down. If you are moving the existing app, keep the service at zero and return to the switching guide before step 4. Use its controlled probe instead of the normal POST check until you accept the cutover.

For a comparison, make two stack updates. First set `ImageTag` to the tag you pushed and leave `ServiceDesiredCount` at `0`. Wait for `UPDATE_COMPLETE`. In ECS, open the service's current task definition and check the app image. Does it have that exact tag? If it still says `bootstrap`, stop. That was a placeholder. Now update just `ServiceDesiredCount` to `2`. Wait for the update to finish and both targets to become healthy. Then check `/health` and POST and GET `/data` through the stack's `ECSALBDNSName` output. Follow the appendix's cleanup instructions for the stack and anything you retain, such as the KMS key. The manuscript covers adding ACM/TLS and optionally CloudFront later; those changes are outside this initial sample template.

## Errata and edition notes

See the [edition index](https://github.com/guilleojeda/nodejsonawsbook/blob/main/ERRATA.md) for corrections, including ones we've already fixed. If something else doesn't work, [open an issue](https://github.com/guilleojeda/nodejsonawsbook/issues) with the tag, chapter, step and what you saw. Leave out credentials, account details and private data. You can still [download the preceding release](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.2).
