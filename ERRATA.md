# Building Highly Available Applications on AWS

Look for the release tag on the copyright page. Use the page numbers printed in the book. If you've downloaded a ZIP, [open this page online](https://github.com/guilleojeda/nodejsonawsbook/blob/main/ERRATA.md) for the latest corrections.

## v2026.12.21.3

[Download the matching files](https://github.com/guilleojeda/nodejsonawsbook/releases/tag/v2026.12.21.3). This edition includes the corrections below. To [report a problem](https://github.com/guilleojeda/nodejsonawsbook/issues), include the chapter, step and release tag. Leave out credentials and private data.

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
