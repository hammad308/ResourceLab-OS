/* Banker's safety algorithm. Need is the maximum additional demand. */
(function (app) {
    "use strict";
    const V = app.Vector;
    const M = app.Model;

    function safety(state) {
        let work = M.available(state);
        const active = state.processes.filter(p => p.status === "active");
        const finished = new Set();
        const sequence = [];
        const trace = [{ title: "Initialize Work", detail: "Work = Available; all active processes are unfinished.", work: [...work], sequence: [] }];

        // A successful hypothetical completion returns its existing allocation.
        let progress;
        do {
            progress = false;
            for (const p of active) {
                if (finished.has(p.id)) continue;
                const need = M.need(p);
                if (!V.lessOrEqual(need, work)) {
                    trace.push({ title: p.id + " cannot finish yet", detail: "Need [" + need + "] exceeds Work [" + work + "].", work: [...work], sequence: [...sequence], pid: p.id });
                    continue;
                }
                const before = [...work];
                work = V.add(work, p.allocation);
                finished.add(p.id);
                sequence.push(p.id);
                progress = true;
                trace.push({ title: p.id + " can finish", detail: "Need [" + need + "] ≤ Work [" + before + "]. Return Allocation [" + p.allocation + "].", work: [...work], sequence: [...sequence], pid: p.id });
            }
        } while (progress && finished.size < active.length);

        const unfinished = active.filter(p => !finished.has(p.id)).map(p => p.id);
        const safe = unfinished.length === 0;
        trace.push({ title: safe ? "Safe state" : "Unsafe state", detail: safe ? "Every active process has a possible completion order." : "No additional process can complete under its declared maximum demand. This alone does not prove a deadlock.", work: [...work], sequence: [...sequence] });
        return { safe, sequence, unfinished, trace };
    }

    app.Banker = { safety };
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
