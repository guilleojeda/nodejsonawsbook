# Switching to the Appendix A environment

The Appendix A stack creates its own VPC, load balancer, ECS service and database. It doesn't take over the app you built by hand. Which job are you here to do?

- **Keeping the manual app?** Go straight to Chapter 10.
- **Just comparing?** Follow the six steps in Appendix A. Check health and a write followed by a read through the new stack's own ALB. Stop there. Leave the original writers, DNS and distribution alone. Clean up the extra stack when you're done.
- **Moving the existing app?** Read the rest of this guide first. Prepare the listener and its dependencies in your template. Then create the stack with zero tasks.

## Moving the existing app

The phases have these minimum gates:

1. Prepare. Identify both environments, both databases, and the old route. Protect the replacement from ordinary writes.
2. Freeze and copy. Confirm ordinary writes are stopped on all relevant paths. Preserve the schema, rows, and sequence state when moving data. Keep both databases private.
3. Prove and switch. Show that a new marker is absent before the probe and appears only on the intended copy. Check actual client routing and keep normal writes blocked until the decision.
4. Reopen or recover. If verification fails while normal writes are paused, restore routing. Once you've reopened writes, stop and reconcile data before sending traffic back. Remove temporary exceptions and retire only the intended copy.

Read the whole runbook before beginning the switch. Keep both write gates through route verification and any rollback.

## Prepare the replacement environment

Leave the old route alone for now. Which listener will the replacement need? Prepare your copy of the template before creating the stack. Set `ServiceDesiredCount` to `0` and use your current public IPv4 address with `/32` for `AllowedClientCidr`. Check the sources and ports in `SimpleAWSNodejsAppLBSG` against the route you picked.

- Using the ALB's own DNS name? Keep the stock HTTP listener on port 80 and the forwarding action.
- Sending CloudFront to an HTTP origin? Allow its origin-facing prefix list on port 80 and keep forwarding.
- Using Chapter 8's restricted HTTPS origin? Use the separate origin hostname and a certificate that covers it. Allow the prefix list on 443, require the origin hostname and private header on the forwarding rule, and return a fixed 403 by default. Keep the header value private. Close any unused HTTP path.
- Sending your own domain straight to the ALB? Set up HTTPS with a certificate for that domain and carry over any HTTP redirect you use.

Using the restricted HTTPS origin? Which part of the listener sends requests to the target group now? The rule does. The service has to wait for both the listener and the rule. In your adapted template, add the rule's logical ID to the `DependsOn` list for `SimpleAWSNodejsService`, beside `SimpleAWSNodejsListener`. Otherwise CloudFormation can create the service while the listener only knows how to return its fixed 403. Here's the [dependency](https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-ecs-service.html) if you called that rule `SimpleAWSNodejsOriginRule`.

```yaml
DependsOn:
  - SimpleAWSNodejsListener
  - SimpleAWSNodejsOriginRule
```

Use the actual logical IDs in your template. Leave the private header value out of Git. Redirecting HTTP to HTTPS? The service needs to wait for the HTTPS listener and any rule that does the forwarding. Waiting for the redirect alone won't help. If the listener forwards by default, the listener itself is enough. That's why we can leave the original HTTP template alone.

Create the stack. Finish setting up the listener you chose before moving on. Check that any listener, rule or security group you added will still be there after the next stack update.

Leave the new service at zero. Follow steps 2 and 3 in Appendix A now. Use Bash and run the whole output block, including the parentheses. Check that the new stack's ECR repository contains the exact tag you got after a successful push. Write it down and come back here before step 4. We still have to decide what to do with our rows.

Update just `ImageTag` with that tag and keep `ServiceDesiredCount` at `0`. Wait for `UPDATE_COMPLETE`. Open the service's current task definition in ECS and check the app image. Does it end in the exact tag you pushed? If it still says `bootstrap`, stop. That's the placeholder we used when the repository was empty. Check the stack and the revision before going any further.

During a move, the normal Appendix A POST check is replaced by the controlled probe below until the cutover is accepted.

On each replacement listener that can forward to the app, add a rule ahead of the forwarding rules. Match POST and return a fixed HTTP 503 with content type `text/plain` and body `Writes paused during cutover`. We'll call this our write gate. Use the same status and body on both copies.

For the direct checks, keep the template's `/32` if it's still the access you want. Otherwise, allow your current `/32` temporarily on the listener port. For HTTPS use Chapter 6's `--connect-to` command with the new ALB's DNS name and the hostname on its certificate. On the restricted HTTPS origin, try GET `/health` without the private header before adding a read exception. Expect the listener's 403. The stock HTTP listener has no such rule. Now, if the normal rules won't let you read directly, add a temporary forwarding rule for your `/32`, GET or HEAD and just the paths you need. Keep it below the POST gate. Chapter 6's **Check the application directly through the ALB** has the HTTP and HTTPS commands. Use the matching URL for your listener.

Can we check the write gate with no tasks running? We can! The load balancer itself answers. From the approved address, repeat the Chapter 8 POST to `/data` once with a fresh disposable value. Use the replacement ALB directly, including `--connect-to` for HTTPS. Look for that exact body. A 503 alone could just mean we have no targets. Give a new rule a moment to take effect. If you get the load balancer's error page, check the listener and rule order and try again while the count is still zero. Don't freeze the old app until you see our message.

Keep the operator path for the freeze and the checks after the copy. We can't get a successful read from the new app yet. How many tasks did we ask for?

How will we know we're reading from the new database if we just copied all the rows from the old one? Give this switch values of its own. Run these commands in a local Bash terminal and leave it open. Use the first value for the direct check and the second only if you do the optional CloudFront write.

```bash
MARKER="cutover-$(openssl rand -hex 12)"
SECOND_MARKER="viewer-$(openssl rand -hex 12)"
printf '%s\n' "$MARKER" "$SECOND_MARKER"
```

Check GET `/data` on the old app before draining it. Neither value should be there. If either is, generate new values and check again. These are disposable row values. Keep them separate from the private header used to authorize the test.

## Freeze normal writes

Plan a maintenance window and pause normal writers. Add the same fixed POST gate ahead of the forwarding rules on each old listener that can forward to the app. Try POST `/data` through the old public route, any old direct forwarding paths you use, and the replacement listener from the approved operator IP. Expect HTTP 503 and the exact maintenance body each time. Stop if even one of those paths can still write.

Let in-flight writes finish before the final copy. If you need to drain the old service, use the pause instructions in Appendix B. If you set up scaling, record the limits, save all three flags and suspend scaling. Hold deployments, save the desired count, set it to `0` and wait for the targets to finish draining and the tasks to stop. Keep both gates through route verification and any rollback.

## Copy the data, if you need it

If you want to keep the old data, both databases stay private. Both VPCs use `10.0.0.0/16`, so they cannot be peered. Set up a temporary client in each VPC as in Chapter 5. Allow each client's security group to reach only its own database on TCP 5432. Use PostgreSQL 16 on both clusters and both clients for this exercise. If you use a different major, match all four versions or test a supported cross-major migration separately.

Which password goes with which database? On the old host use the writer endpoint, initial database name (`SimpleAWSDB` in the book) and administrator login from Chapter 5. On the new one use the stack's `DatabaseEndpoint` output, database `SimpleAWS` and `DbUsername` parameter. We never picked that second password! In the stack's **Resources**, find the physical ID for `DatabasePasswordSecret`. In Secrets Manager open that secret and choose **Retrieve secret value**. The generated value is the password. Enter it only at the password prompt. Leave passwords out of your commands and notes.

On each host, download the RDS bundle as in Chapter 5. Replace the first three values below with that host's settings. Use [PostgreSQL's connection variables](https://www.postgresql.org/docs/16/libpq-envars.html) this time. Why `export`? We want both `psql` and `pg_dump` to get the same settings.

```bash
export PGHOST='WRITER_HOSTNAME'
export PGDATABASE='DATABASE_NAME'
export PGUSER='ADMIN_USERNAME'
export PGSSLMODE=verify-full
export PGSSLROOTCERT="$PWD/certs/global-bundle.pem"
psql -X -W
```

At each prompt run `\conninfo` to check the host and TLS connection, then `SELECT current_database(), current_user;`. Compare the answers with your notes before going any further.

In the replacement database, use the Chapter 5 CREATE TABLE statement to create the empty `public.data` table, including `created_at` and its `SERIAL` id. Leave the service at zero. If the Appendix A app already created an empty table, add `created_at` with `TIMESTAMP DEFAULT CURRENT_TIMESTAMP` before importing. If the table contains data you want to keep, stop here and plan how to merge it.

Type `\q` to leave both sessions. Keep those shells open. On the old client, run:

```bash
umask 077
pg_dump -W --data-only --table=public.data \
  --table=public.data_id_seq --file=data.sql
```

Use SCP over the Chapter 5 SSH connections to copy `data.sql` to your own machine and then to the replacement client. Keep the local copy in a directory only you can access, and keep each host's SSH rule limited to your IP. On the replacement client, run:

```bash
psql -X -W --single-transaction -v ON_ERROR_STOP=1 -f data.sql
```

The dump preserves the original IDs, timestamps, and sequence value. Compare the row counts and spot-check records before you start sending test writes. When you have verified the import, delete the dump from both clients and your machine, remove the temporary database access rules, and terminate the clients if you created them for the copy.

## Start and prove the replacement

When the ALB is ready and any data copy is complete, leave the verified `ImageTag` alone and update only `ServiceDesiredCount` to `2`. Wait for `UPDATE_COMPLETE`. Confirm that the origin restrictions and POST gate are still in place. Once both targets are healthy, test `/health` and GET `/data` from the approved operator `/32` using the direct path you prepared. For the stock HTTP listener, use the new ALB's DNS name. For HTTPS, use the listener certificate hostname for `HOST` and the new ALB's DNS name for `NEW-ALB-DNS`.

```bash
curl --connect-to HOST:443:NEW-ALB-DNS:443 https://HOST/health
```

Check that neither marker appears in the replacement's GET `/data` response. Send an ordinary POST `/data` from the same path and confirm HTTP 503 with the maintenance body before adding an exception. In the terminal where you set `MARKER` and `SECOND_MARKER`, generate a separate probe value.

```bash
PROBE="$(openssl rand -hex 16)"
printf '%s\n' "$PROBE"
```

On the replacement listener, add a temporary rule ahead of the write gate. Match the operator `/32`, POST, the exact `/data` path, and the `X-Operator-Probe` header with the value you just printed. Set the action to forward to the replacement target group. Send the first marker once and expect HTTP 201. Use just one of the two commands below. For HTTPS, keep the same `HOST` and `NEW-ALB-DNS` values.

For HTTPS:

```bash
curl -i --connect-to HOST:443:NEW-ALB-DNS:443 \
  -H "X-Operator-Probe: ${PROBE}" \
  -H "Content-Type: application/json" \
  -d "{\"value\":\"${MARKER}\"}" \
  https://HOST/data
```

For the stock Appendix A HTTP listener:

```bash
curl -i http://NEW-ALB-DNS/data \
  -H "X-Operator-Probe: ${PROBE}" \
  -H "Content-Type: application/json" \
  -d "{\"value\":\"${MARKER}\"}"
```

Remove the temporary POST rule immediately, even if the request fails. Give the change a moment to take effect. From the same IP, try a POST with the probe header and one without it. Use a fresh disposable value for each, so you can tell if either got through. Both requests should return HTTP 503 with the maintenance body. Then use the same direct path to GET `/data` from the replacement. Look for the exact value you printed for `MARKER`. Stop if you cannot find it.

## Switch the client route

Record the old route before changing it. For CloudFront, keep the stock Appendix A origin IPv4 only and leave viewer aliases pointing at the distribution. If you need a new origin hostname, publish and verify its A alias and matching ALB certificate first. Set up the new origin with the correct protocol, port, and any custom origin header, and verify the prefix-list rule on that port.

Then point every relevant cache behavior at it and wait for the distribution to deploy. If you keep the existing separate origin hostname, move its A alias at cutover. For a domain that points straight at the ALB, move its A alias too. Repoint an existing AAAA alias only if the replacement supports IPv6. Otherwise, remove it. Wait for changed DNS answers to expire from caches. If clients use the ALB's AWS hostname directly, change their base URL to the new one. If you carried over an HTTP redirect, check that the public HTTP URL returns the expected HTTPS Location.

Check `/health` through the route your clients use, whether that is CloudFront or the direct ALB route. Then send an uncached GET `/data` through that same route. It has to return the exact `MARKER` value you just found on the replacement. A 200 with only the old rows does not tell us that the switch worked. While both gates are active, send an ordinary POST `/data` through that route and confirm HTTP 503 with the maintenance body.

If a check fails, keep writes closed and compare the direct and client-path results. For CloudFront, check the behavior that matches `/data`, whether it caches responses, the origin hostname, DNS, certificate, security-group rule, and origin header.

## Optional CloudFront write probe

You can send a second marker through CloudFront if the viewer and origin connections both use HTTPS and the origin uses the private header. Find the first behavior that matches `/data`, normally the uncached `/data*` behavior, and note its origin request policy or whether it is unset. Create a fresh `X-Operator-Probe` value. Create a temporary origin request policy that preserves the existing forwarded fields and adds that viewer header. Attach it to the behavior you just checked and wait until the distribution is deployed. Keep the configured origin custom header separate.

Add a temporary ALB rule ahead of the write gate that matches POST, the exact `/data` path, the new probe value, and the private origin header. Set its action to forward to the replacement target group. Confirm that an ordinary POST still gets the maintenance response. Send one POST `/data` to the CloudFront viewer URL using normal DNS, the new probe header, and the same JSON body as before, substituting `SECOND_MARKER` for `MARKER`. Expect HTTP 201 and find that exact second value with an uncached GET `/data` through CloudFront and a direct read from the replacement.

Remove the temporary ALB rule as soon as the check is done, even if it fails. Restore the prior origin request policy or clear it if it was unset. Wait for CloudFront to deploy again, then confirm that POST gets the maintenance response with and without the probe header. After that prior state is restored and the distribution is settled, delete the temporary request policy if nothing else uses it. Keep your operator path until you finish the direct checks below.

If you need to verify the old gate after traffic has moved, use the old listener's approved direct path. If access is restricted, temporarily allow your `/32` on that listener port. For HTTPS, use the earlier `curl --connect-to` form with the old certificate hostname and the old ALB DNS name. Send POST `/data` and check the maintenance response. The gate responds before the forwarding rules, so this check needs no POST exception. Remove the temporary ingress when you are done, but keep the template's permanent operator CIDR if it is still intended.

## If verification fails while writes are paused

1. Keep both gates in place while you investigate. Verify that each returns the maintenance response on its approved path. Never remove a gate just because a probe failed.
2. If you drained the old service, restore its saved desired count with scaling still suspended. Wait for healthy targets and check the old service directly. Restore the exact suspension flags you saved, as in Appendix B, and leave the original limits in place.
3. Verify that the old service is healthy before restoring the old route. Wait for CloudFront to deploy or cached DNS answers to expire, then verify `/health` and GET `/data` through the old client route.
4. Remove temporary probe rules and restore the original CloudFront policy. After deployment, delete the temporary policy if nothing else uses it. Withdraw temporary operator read access and network ingress after the direct checks. Leave the access you meant to keep.
5. Only then remove the old gate and resume old writes. Keep the replacement gate in place. The markers are disposable test data.

## If verification fails after reopening writes

1. Pause normal writers and put both POST gates back in place before changing a route. Verify the maintenance response on both write paths.
2. Let in-flight writes finish. Use Appendix B to pause the replacement service. Save its scaling limits and flags, suspend scaling and save the count before you set it to `0`. Check that desired, running and pending counts are all zero and the targets have drained.
3. Reconcile the normal rows accepted since you reopened writes into the old database. If IDs conflict, stop and merge deliberately. Verify row counts, records and the sequence.

### Can't account for every write?

1. Leave the route on the replacement and keep both gates active. Keep writes paused while you resolve the data.
2. Restore the replacement's saved desired count with scaling suspended. Wait for healthy targets, check the service directly, restore the original suspension flags and verify `/health` and uncached GET `/data` on the client route.
3. Remove temporary probe rules and restore any changed CloudFront policy. Wait for deployment before deleting a policy created just for the probe. Withdraw temporary read access and ingress. Keep any permanent access you intended. Stop here with both gates in place until you've accounted for every write.

### Ready to switch back after verifying every row and the sequence?

1. If you drained the old service, restore its saved desired count with scaling suspended. Check the targets and the old service directly, then restore the saved flags as in Appendix B. Leave the original limits in place.
2. Check the old service even if you never drained it. Once it's healthy, restore the old route. Wait for CloudFront to deploy or cached DNS answers to expire. Verify `/health` and GET `/data` through the old client route.
3. Remove temporary probe rules and restore the original CloudFront policy. After deployment, delete the temporary policy if nothing else uses it. Withdraw temporary read access and network ingress. Keep the permanent access you intended.
4. Only now remove the old gate and resume writes there. Keep the replacement gated.

## Accept the new route

Ready to keep the new route? Check that you can account for every write and that all the checks above passed. Remove the replacement's POST gate and give the listener time to pick up the change. Send one normal disposable POST through the actual client path and GET it back. If you don't get a clear answer, check for the row before you consider another POST. If the check fails, use the rollback steps above. Keep the old gate for clients with stale DNS. Remove temporary operator read access and network ingress, but keep any permanent access you intended. Then recheck the origin prefix-list and header restrictions. Keep the old database until you have verified the switch and the data. Use Appendix B only for resources you are retiring.

Continue with Chapter 10 using the environment you chose.

## Compatibility reference for an older or modified app

The Chapter 13 sample includes the matching dependency tree. Keep `package.json` and `package-lock.json` together. For an older app or a different collector, follow the [Chapter 13 dependency and rollout reference](../Chapter13/dependencies.md). Check the startup query there if you're using the restricted login from Chapter 5.
