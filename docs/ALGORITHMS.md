# Core algorithms and viva notes

## 1. Data model

For n processes and m resource types:

- Total[j]: total instances of resource j.
- Allocation[i][j]: instances currently held by Pi.
- Max[i][j]: declared maximum instances Pi may hold.
- Need[i][j] = Max[i][j] − Allocation[i][j].
- Available[j] = Total[j] − sum of Allocation[i][j].
- Request[i][j]: additional resources that Pi is currently waiting for.

The key invariant is Total = Available + sum(Allocation), component by component. All quantities are nonnegative integers. Never confuse remaining maximum Need with current outstanding Request.

## 2. Banker's safety algorithm

Source: `js/core/banker.js`.

```text
Work = Available
Finish[i] = false for all active processes
Sequence = []
Repeat while progress is made:
    For each unfinished active process Pi:
        If Need[i] <= Work (for every resource type):
            Work = Work + Allocation[i]
            Finish[i] = true
            Append Pi to Sequence
Safe if all active processes are finished
```

Why add only Allocation? Hypothetically granting Need subtracts it from Work; completing the process returns Allocation + Need. The net increase is Allocation.

Worst-case time complexity: O(n²m), because up to n passes may inspect n vectors of length m. The trace stores additional snapshots to explain each decision.

### Resource request algorithm

Source: `js/core/simulator.js`.

1. If Request > Need, reject as exceeding maximum claim.
2. If Request > Available, refuse the allocation now.
3. Make a trial copy of state; increase its Allocation by Request.
4. Derived Available decreases and Need decreases automatically.
5. Run the safety algorithm on the trial state.
6. Commit if safe; otherwise discard the trial, so the original state is unchanged.

## 3. Multiple-instance deadlock detection

Source: `js/core/detection.js`.

```text
Work = Available
Finish[i] = true if Allocation[i] is all zero, else false
Repeat while progress is made:
    For each unfinished resource-holding process Pi:
        If Request[i] <= Work:
            Work = Work + Allocation[i]
            Finish[i] = true
Deadlocked = all resource-holding processes with Finish[i] == false
```

The test compares Request, not Need. A process with zero allocation cannot contribute a resource holding to the deadlocked set, but it may remain blocked. The model assumes a process able to obtain its current request can eventually finish and release its holdings.

Worst-case time complexity: O(n²m).

## 4. Deadlock recovery

Terminate one selected process in the model. Set its Allocation, Max and Request vectors to zero and mark it terminated. Available automatically increases by the released Allocation. Run detection again; users may retry other pending requests or choose another victim if needed.

## 5. Deadlock conditions

The four Coffman conditions are mutual exclusion, hold and wait, no preemption, and circular wait. ResourceLab models interchangeable instances and shows circular-wait examples. Detection for multiple instances cannot simply treat any graph cycle as proof of deadlock.

## 6. Safety versus detection

A safe state has at least one feasible completion sequence for declared maximum needs. An unsafe state may cause a future deadlock, but has not necessarily done so. Actual detection uses current outstanding requests.

In the built-in unsafe example, Total = [3], Allocation = [1] for each of two processes, Max = [3] for each, and Available = [1]. Both Needs are [2], so the state is unsafe. Both outstanding Requests are zero, so detection identifies no deadlock.

## Standard reading

- Silberschatz, Galvin and Gagne, *Operating System Concepts*, 10th ed., Wiley, 2018 (deadlocks).
- Tanenbaum and Bos, *Modern Operating Systems*, 4th ed., Pearson, 2015 (deadlocks).
