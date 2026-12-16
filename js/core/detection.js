/* Multiple-instance deadlock detection uses current outstanding requests, not Need. */
(function (app) {
    "use strict";
    const V = app.Vector;
    const M = app.Model;

    function detect(state) {
        let work = M.available(state);
        const active = state.processes.filter(p => p.status === "active");
        const zeroHolders = active.filter(p => V.isZero(p.allocation)).map(p => p.id);
        // A process holding no resources cannot be part of the detected holding set.
        const finished = new Set(zeroHolders);
        const sequence = [];
        const trace = [{ title: "Initialize Work and Finish", detail: "Work = Available. Zero-allocation processes start marked: " + (zeroHolders.join(", ") || "none") + ".", work: [...work], sequence: [] }];

        let progress;
        do {
            progress = false;
            for (const p of active) {
                if (finished.has(p.id)) continue;
                if (!V.lessOrEqual(p.request, work)) {
                    trace.push({ title: p.id + " remains blocked", detail: "Request [" + p.request + "] exceeds Work [" + work + "].", work: [...work], sequence: [...sequence], pid: p.id });
                    continue;
                }
                const before = [...work];
                work = V.add(work, p.allocation);
                finished.add(p.id);
                sequence.push(p.id);
                progress = true;
                trace.push({ title: p.id + " can finish", detail: "Request [" + p.request + "] ≤ Work [" + before + "]. Return Allocation [" + p.allocation + "].", work: [...work], sequence: [...sequence], pid: p.id });
            }
        } while (progress && finished.size < active.length);

        const deadlocked = active.filter(p => !finished.has(p.id)).map(p => p.id);
        trace.push({ title: deadlocked.length ? "Deadlock detected" : "No deadlock detected", detail: deadlocked.length ? "Unfinished resource holders: " + deadlocked.join(", ") + "." : "All resource holders can make progress under their outstanding requests.", work: [...work], sequence: [...sequence] });
        return { deadlocked, sequence, zeroHolders, trace };
    }

    app.Detection = { detect };
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
