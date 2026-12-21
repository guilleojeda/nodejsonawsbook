# Did the policy ask for that third task?

Suppose we go from two tasks to three. How could we tell whether the CPU policy did it? We'll give the two original tasks up to six minutes of work, leave the desired count alone and watch who changes it.

This is optional. Use only your own disposable Chapter 6 service, with no users, no deployment in progress and no other changes during the exercise. Extra tasks, public IPv4 addresses and logs can cost money. Check your budget and the Fargate quota first. If you don't want to use ECS Exec or change the scaling limit, skip this exercise. The book continues in Part 2.

## Before we start

1. Use the manual service in us-east-1, before adding a pipeline. You need the Chapter 6 ECS Exec setup and two working shells, one in each original app task. Follow the chapter's prerequisites and security guidance. Exec commands run as root. Before making any changes, record the original task definition ARN, role, permissions, Exec setting and service settings. Keep the original revision available to restore. Finish that deployment before measuring anything. Leave the app and its database alone.
2. Check the account and Region as in Chapter 3. Open the service in your ECS cluster. Wait for two healthy targets, two running tasks and no pending tasks. Save their IDs, the task revision, the service's desired count and the current scaling settings including the maximum. Check that the minimum and desired count are both 2. Make sure you have room for a third task. We want just the 50% average CPU target tracking policy from Chapter 6, with scaling active, no scheduled actions and no other workloads.
3. In the service's auto scaling settings, set the **maximum to 3** for this exercise. Leave the minimum at 2 and the policy unchanged. Skip the exercise if the old maximum is below 3. Recheck the settings and wait for a steady service. That limit bounds the policy's desired count. It doesn't cap all running tasks during a deployment.
4. Open the service's CPUUtilization graph in CloudWatch. Use the AWS/ECS namespace, the ClusterName and ServiceName dimensions, Average and a one-minute period. Open the service's scaling activities and the target group's Targets tab. Record the baseline, including the time. If CPU is already near the target or the count is changing, stop here and restore the settings.

## Give the two tasks some work

In each of the two ECS Exec shells, run the following command **once**, starting them a few seconds apart. Note the start time. Don't run it in the third task.

```sh
node -e '
const end = Date.now() + 360000
while (Date.now() < end) {}
'
```

That's a separate Node process in each of our half-vCPU tasks. It spends up to six minutes checking the clock. That can use a task's entire CPU allocation and make health checks slow. It makes no requests and writes no rows. Why both tasks? One busy task and one idle task could put the service average right around our 50% target.

Keep both shells open. Stop the commands with Ctrl+C as soon as you have your evidence, a target becomes unhealthy, or anything unexpected happens. Otherwise let them finish. If a session disconnects, don't start another copy. Wait for the time limit and verify the CPU falls. Don't extend the exercise to force a result.

## Who changed the count?

Write down the time for each event you actually see.

- Did the service average go above 50%? For how long?
- Did a scaling activity name our target tracking policy and request a change from 2 to 3? Did it succeed? Check its cause and status. A stopped task being replaced would leave the desired count at 2.
- When did the extra task start? When did the target become healthy? Check its private IP against the registered target. How much of the six minutes was left by then?

If there's no matching activity, you haven't seen the policy add a task. Look at the data points, policy, suspension flags, bounds and event history. Record what you saw and go straight to [Put it back](#put-it-back-even-if-the-count-never-changed).

If the policy did add a task, how long did we wait for it? Did it become healthy before we stopped? If it didn't, leave the time to healthy open.

Here's the catch. How much of that work did the third task take off the first two? None! We started the processes inside the original tasks. A load balancer can't move them. We'd need a separate test with real requests to find out how many customers got their answers in time.

## Put it back, even if the count never changed

1. Confirm both commands have ended. Exit the shells. Check that the original workload has stopped and CPU has returned toward baseline. Allow time for the graph to catch up and for scale-in, which can take longer than scale-out.
2. Restore the original maximum in the service's auto scaling settings. Verify the original minimum, maximum, policy, cooldowns and suspension flags. If you still have an extra task after CPU has settled, inspect the scaling activities and service events. To restore two manually on this quiet service, use Appendix B's save and suspend procedure, set the desired count to the original **2**, wait for two healthy targets and restore the saved suspension flags. Skip the command that sets the count to zero. Don't restore a temporary count of three from the pause file.
3. If you enabled Exec just for the exercise, disable it on the service, restore the original task definition and force a fresh deployment. Confirm CPU is back to normal and the count is two before this rollout. A rolling deployment can briefly use four tasks at the book's settings. Wait for replacement tasks with Exec disabled and healthy targets. Remove only the temporary grants or role you added for this exercise once nothing uses them.
4. Confirm the original revision and settings, two running tasks, no pending tasks, two healthy targets and successful direct reads of /health and /data. If you're done, follow Appendix B to pause or clean up. Leaving two tasks running still costs money.

See [ECS target tracking](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service-autoscaling-targettracking.html), [service CPU usage](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/service_utilization.html) and [ECS Exec](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/ecs-exec.html).
