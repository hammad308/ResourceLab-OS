# Project presentation guide

## Demonstration 1 — Safe state and Banker

1. Open index.html and select Banker's textbook example.
2. Available should be [3, 3, 2]; safety should show Safe.
3. Click Next step to inspect each hypothetical completion. Run analysis jumps to the result.
4. Select P1. Enter request [1, 0, 2]. Click Request.
5. Confirm the request is granted and Available becomes [2, 3, 0].
6. Reset to the original textbook example.
7. Select P4, enter [3, 3, 0], and click Request.
8. The request fits Need and Available but is unsafe. The simulator rolls it back. Available remains [3, 3, 2].

## Demonstration 2 — Unsafe is not necessarily deadlock

Select Unsafe, not deadlocked. The dashboard shows Unsafe under Banker's safety and Clear under detection. Switch between modes and compare Need versus Request in the walkthrough.

## Demonstration 3 — Actual deadlock and recovery

1. Select Circular-wait deadlock. Mode automatically becomes Detection.
2. P0 holds A and wants B; P1 holds B and wants A. Available is [0, 0].
3. Click Run analysis. Detection identifies P0 and P1.
4. Select P0; Terminate / recover and confirm.
5. Resource A is released, so detection now shows Clear. P1 still has a pending request.
6. Select P1 and Retry pending. Its request is granted.
7. Complete P1; all resources are available again.

## Demonstration 4 — Multiple-instance detection

Select Multiple-instance deadlock. P0 and P1 form the detected holding set. P2 has an outstanding request but holds no resource, so it is displayed as waiting rather than classified as a deadlocked holder.

## Demonstration 5 — Custom matrices

Click Custom scenario, set dimensions, click Build grid, and fill Total, Allocation, Max and Request. Apply validates all constraints. Export state and reimport to recover the same state and policy.

## Suggested team review (not a claim of actual contribution)

- Muhammad Hammad Ali: model, Banker’s safety algorithm and resource request transaction logic.
- Luqman Sultan: detection, recovery, UI visualization, scenario testing.

Both should understand the two algorithm loops and the invariant Total = Available + sum(Allocation).

## Likely viva questions

- Why are Need and Request different?
- What is the difference between unsafe and deadlocked?
- Why does Banker test a tentative allocation before committing?
- Why does Work increase by Allocation when a process can finish?
- What happens if an unavailable request is made in detection mode?
- Why are zero-allocation waiters not in the deadlocked resource-holding set?
- Why is termination a recovery strategy instead of prevention?
- Can these algorithms affect a real OS process? (No; all states are simulated.)
