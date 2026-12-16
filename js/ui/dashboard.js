/* Dashboard view: render model data without mutating the simulation state. */
(function (app) {
    "use strict";
    const M = app.Model;
    const V = app.Vector;
    const $ = id => document.getElementById(id);
    const esc = value => String(value).replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);
    const vectorText = vector => "[" + vector.join(", ") + "]";
    const set = (id, value) => { $(id).textContent = value; };

    function processStatus(p, available, deadlocked) {
        if (p.status === "completed") return ["Completed", "good"];
        if (p.status === "terminated") return ["Terminated", ""];
        if (deadlocked.includes(p.id)) return ["Deadlocked", "bad"];
        if (!V.isZero(p.request)) {
            return V.lessOrEqual(p.request, available) ? ["Ready to retry", "good"] : ["Waiting", "warn"];
        }
        return ["Active", ""];
    }

    function renderState(state, safety, detection, selectedId) {
        const available = M.available(state);
        const resources = M.resourceNames(state);
        const active = state.processes.filter(p => p.status === "active").length;
        const capacity = state.total.reduce((sum, n) => sum + n, 0);
        const free = available.reduce((sum, n) => sum + n, 0);
        set("active-count", active + " / " + state.processes.length);
        set("process-breakdown", (state.processes.length - active) + " completed or terminated");
        set("usage", capacity ? Math.round((capacity - free) / capacity * 100) + "%" : "0%");
        set("usage-detail", (capacity - free) + " of " + capacity + " instances allocated");
        set("safe-status", safety.safe ? "Safe" : "Unsafe");
        set("safe-detail", safety.safe ? "A safe sequence exists" : "No guaranteed completion order");
        $("safety-metric").className = "metric " + (safety.safe ? "good" : "warn");
        set("deadlock-status", detection.deadlocked.length ? "Detected" : "Clear");
        set("deadlock-detail", detection.deadlocked.length ? detection.deadlocked.join(", ") + " unable to finish" : "No deadlocked resource holders");
        $("deadlock-metric").className = "metric " + (detection.deadlocked.length ? "bad" : "good");
        set("dimensions", state.processes.length + " processes · " + resources.length + " types");

        const groupLabels = ["Allocation", "Max", "Need", "Request"];
        const groupHead = groupLabels.map(label => '<th class="group-start" colspan="' + resources.length + '">' + label + "</th>").join("");
        const columnHead = groupLabels.map(() => resources.map((r, i) => '<th class="' + (i === 0 ? "group-start" : "") + '">' + r + "</th>").join("")).join("");
        const rows = state.processes.map(p => {
            const [status, tone] = processStatus(p, available, detection.deadlocked);
            const rowClass = detection.deadlocked.includes(p.id) ? "dead-row" : selectedId === p.id ? "selected-row" : "";
            const columns = [p.allocation, p.max, M.need(p), p.request].map((vector, group) =>
                vector.map((n, i) => '<td class="' + (i === 0 ? "group-start " : "") + (group === 2 ? "need-cell" : group === 3 && n > 0 ? "request-cell" : "") + '">' + n + "</td>").join("")
            ).join("");
            return '<tr class="' + rowClass + '"><th class="process-id" scope="row">' + esc(p.id) + '</th>' + columns + '<td><span class="status-pill ' + tone + '">' + status + "</span></td></tr>";
        }).join("");
        $("matrix-container").innerHTML = '<table class="matrix" aria-label="Resource allocation matrices"><thead><tr><th rowspan="2">Process</th>' + groupHead + '<th rowspan="2">State</th></tr><tr>' + columnHead + "</tr></thead><tbody>" + rows + '</tbody><tfoot><tr><td colspan="' + (resources.length * 4 + 2) + '">Total ' + vectorText(state.total) + ' &nbsp; · &nbsp; Available ' + vectorText(available) + "</td></tr></tfoot></table>";

        $("resource-pool").innerHTML = resources.map((name, i) => {
            const used = state.total[i] - available[i];
            const ratio = state.total[i] ? used / state.total[i] * 100 : 0;
            return '<div class="resource-item"><div class="resource-label"><strong>Resource ' + name + '</strong><span>' + available[i] + ' free / ' + state.total[i] + ' total</span></div><div class="resource-bar" aria-label="' + used + ' allocated, ' + available[i] + ' free"><div class="used" style="width:' + ratio + '%"></div><div class="free" style="width:' + (100 - ratio) + '%"></div></div></div>';
        }).join("");
    }

    function renderControls(state, selectedId) {
        const active = state.processes.filter(p => p.status === "active");
        $("process-select").innerHTML = active.length ? active.map(p => '<option value="' + esc(p.id) + '">' + esc(p.id) + "</option>").join("") : '<option value="">No active process</option>';
        const selected = active.find(p => p.id === selectedId) || active[0];
        $("process-select").disabled = !selected;
        $("process-select").value = selected ? selected.id : "";
        $("quantity-inputs").innerHTML = M.resourceNames(state).map((name, i) => '<label for="qty-' + i + '">Resource ' + name + '<input id="qty-' + i + '" class="quantity" type="number" min="0" max="9999" step="1" value="0"' + (selected ? "" : " disabled") + '></label>').join("");
        const pending = selected && !V.isZero(selected.request);
        ["request-button", "release-button", "complete-button", "terminate-button"].forEach(id => { $(id).disabled = !selected; });
        ["retry-button", "cancel-button"].forEach(id => { $(id).disabled = !pending; });
        set("process-summary", selected ? "Allocation " + vectorText(selected.allocation) + " · Need " + vectorText(M.need(selected)) + " · Pending " + vectorText(selected.request) : "All processes have finished.");
        return selected?.id || "";
    }

    function renderTrace(mode, result, index, resourceNames) {
        const trace = result.trace;
        const step = trace[index];
        const avoidance = mode === "avoidance";
        const summary = avoidance
            ? result.safe ? "Safe sequence: " + (result.sequence.join(" → ") || "No active processes") : "Unsafe: " + result.unfinished.join(", ") + " cannot be guaranteed to finish."
            : result.deadlocked.length ? "Detected deadlocked resource holders: " + result.deadlocked.join(", ") : "No deadlock detected under current outstanding requests.";
        $("trace-result").className = "trace-result " + (avoidance ? result.safe ? "" : "warn" : result.deadlocked.length ? "bad" : "");
        set("trace-result", summary);
        set("algorithm-subtitle", avoidance ? "Banker's safety algorithm • compares Need with Work" : "Multiple-instance detection • compares Request with Work");
        set("step-counter", "Step " + (index + 1) + " of " + trace.length);
        set("step-percent", Math.round((index + 1) / trace.length * 100) + "%");
        $("step-progress").style.width = ((index + 1) / trace.length * 100) + "%";
        set("trace-title", step.title);
        set("trace-detail", step.detail);
        $("work-vector").innerHTML = step.work.map((n, i) => '<span class="vector-chip">' + resourceNames[i] + ": " + n + "</span>").join("");
        $("sequence-vector").innerHTML = step.sequence.length ? step.sequence.map(id => '<span class="sequence-chip">' + esc(id) + "</span>").join('<span class="sequence-arrow">→</span>') : '<span class="muted">None yet</span>';
        $("trace-first").disabled = index === 0;
        $("trace-prev").disabled = index === 0;
        $("trace-next").disabled = index >= trace.length - 1;
        $("trace-end").disabled = index >= trace.length - 1;
    }

    function renderLog(log) {
        $("event-log").innerHTML = log.map(event => '<li><time>' + esc(event.time) + '</time><strong class="' + esc(event.type) + '">' + esc(event.type.toUpperCase()) + '</strong><span>' + esc(event.message) + "</span></li>").join("");
    }

    function feedback(event) {
        $("action-feedback").hidden = !event;
        if (event) {
            $("action-feedback").className = "feedback " + event.type;
            set("action-feedback", event.message);
        }
    }

    app.View = { $, set, renderState, renderControls, renderTrace, renderLog, feedback };
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
