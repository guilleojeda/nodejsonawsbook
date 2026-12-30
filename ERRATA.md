# Building Highly Available Applications on AWS

Look for the release tag on the copyright page. Use the page numbers printed in the book. If you've downloaded a ZIP, [open this page online](https://github.com/guilleojeda/nodejsonawsbook/blob/main/ERRATA.md) for the latest corrections.

## v2026.12.30

[Download the matching files](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.30). To [report a problem](https://github.com/guilleojeda/nodejsonawsbook/issues), include the chapter, step and release tag. Leave out credentials and private data.

## v2026.12.21.4

[Download the matching files](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.4). If you have this edition, the December 30 revision clarifies these steps. To [report a problem](https://github.com/guilleojeda/nodejsonawsbook/issues), include the chapter, step and release tag. Leave out credentials and private data.

- **Appendix A, p. 276 and step 6.** The manual service and the stack can share a task definition family. Check the revision each service uses. If you're just comparing, the stack's load balancer and database are separate from Chapter 6. Set `APP_URL` back to the Chapter 6 load balancer before returning to the main exercise.
- **Appendix A, `ImageTag`.** Leave `bootstrap` in place when creating the stack with zero tasks. Before starting tasks, use the full tag printed by `PushDockerImageCommands`, including the timestamp. For a later CodeBuild release, use the tag that build pushed.

- **Appendix B, pausing ECS.** When you resume, the live desired, running and pending counts should all be zero. Check them in the ECS console. The first CLI query in this edition only shows the desired count. Keep the positive number you saved in `desired-count-before.txt`. Don't overwrite it with the live count.
- **Appendix D, trouble connecting to Aurora.** If the database is missing, check the writer endpoint and `DB_NAME` first. The manual example uses `SimpleAWSDB` and the template uses `SimpleAWS`. Only check the table setup once you've connected to the right database.

## v2026.12.21.3

[Download the matching files](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.3). If you're reading this edition, the following changes apply.

- **Appendix B, pp. 305 to 310 and 312.** Taking a break after a failed first launch? Keep the account and service checks. Use just the cluster and service names for the scaling resource ID. Save and suspend scaling if configured, hold deployments and let any pipeline or stack operation finish. If the first deployment has stalled with no rollback, record the revision and cause. Skip the initial stability wait but save the positive desired count. Set it to zero. Check desired, running and pending counts are all zero and the targets have drained, even if the service never stabilized. When you return, fix the cause and restore that count, forcing a new deployment if ECS stopped trying. Check the revision, targets and both endpoints before restoring the original scaling flags and triggers. Retiring the service for good? You don't need a positive count or a healthy deployment to do that.
- **Chapter 9, p. 184, and Appendix A, p. 297.** For a restricted HTTPS replacement, have the service wait for both the listener and the rule that forwards to the target group. See the [updated switching guide](CodeByChapters/Chapter9/switching-environments.md). The stock HTTP template already forwards by default.
- **Chapter 2, p. 40, and Appendix B, p. 317.** The driver interprets the time in the app's time zone. Find your row by its value. Removing the stopped PostgreSQL 16 container can leave its anonymous volume behind. Verify the mounts first and use `docker rm -v CONTAINER_ID` only if you're ready to erase both.
- **Chapter 5, pp. 93 to 95.** Choose Aurora Standard to match the example rates in Appendix B. The Chapter 11 simulator is in the IAM console under Policy simulator. For Chapter 13, run the two dependency checks on p. 262 right after the install on p. 252. The bare Node command on p. 255 shows what the start script will run.

## v2026.12.21.2

[Download the matching files](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.2). In this and earlier editions, Appendix A step 4 on p. 279 changes the image and count together. ECS can try to start the placeholder image first. Keep the count at zero while updating the image tag. Wait for the stack update to finish and check the app image in the service's current revision. Then update just the count to two. If you're moving data, finish the copy before raising the count. Already running? Check both tasks and their image digests before deciding whether anything needs to change. A stopped task with the placeholder tag doesn't tell you what's running now. See the [corrected guide](CodeByChapters/Chapter9/switching-environments.md).

## v2026.12.21.1

These page numbers belong to the [earlier PDF's companion release](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.1). The corrections are included in [v2026.12.21.2](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.2).

| Where | What to watch for | What to do |
| --- | --- | --- |
| README, Local checks | The Chapter 13 smoke test can run the startup query against an exported database. Both projects can check the wrong listener if you set `SMOKE_PORT`. | Run the tests in the corrected release. If you already ran the old test, inspect the database and table before any setup or import. Don't drop a table to fix a test. |
| Chapter 3, pp. 50-56 | The IAM user route asks you to create a long-lived access key. | Use the [browser sign-in instructions](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-sign-in.html) with CLI 2.32.0 or newer. Keep the Identity Center route if you're already using it. |
| Chapter 5, p. 106 | The dashed setup path continues past the writer. | The temporary client connects only to the writer. The writer and reader share storage. |
| Chapter 6, p. 136 and the scaling exercise | Task counts and target health answer different questions. It's also easy to skip cleanup when nothing scales. | Check [LiveTaskCount](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service_utilization.html) without enabling Container Insights. Follow [Put it back](CodeByChapters/Chapter6/observe-scaling.md#put-it-back-even-if-the-count-never-changed) even if the count stays at two. |
| Chapters 4, 8, 12 and 13 | A copied YAML file may lose indentation. A closing line of JavaScript or an environment value can land on the next page. | Download the raw files. Check the closing lines on pp. 162 and 254 and the endpoint value on p. 259. |
| Chapter 8, pp. 169-170 | The final viewer checks after switching to HTTPS at the origin only read data. | Repeat the Chapter 8 write and read with a fresh marker through CloudFront before removing the HTTP path. |
| Chapter 9, p. 184 and Appendix A | The migration guide asks for a healthy target before starting any tasks. | Use the [corrected guide](CodeByChapters/Chapter9/switching-environments.md). At zero, check the fixed response. Copy the data before starting two tasks. |
| Chapter 13, p. 260 | The permission reminder can make it sound as if the app fetches the database password. | For the book's injected password, keep secret retrieval on the task execution role. |
| Chapter 14, p. 269 | The manual app times reads. The complete sample also times writes. | Both methods in the sample contribute to the same series. Time the confirmation at the client. |
| Appendix B, p. 312 | The service you're retiring may never stabilize at two tasks. | Confirm ownership, stop deployment automation and suspend scaling if configured. For permanent retirement you can set the desired count to zero without getting two healthy tasks first. Verify stopped tasks and drained targets before continuing with the correct cleanup route. |

## v2026.12.21

[Original files](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21). For a failed Appendix A push, stop and check the tag in ECR before starting tasks. For a comparison, leave the old service and its traffic alone. See the [first patch notes](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.1) and use the corrected switching guide above if you plan to move data.
