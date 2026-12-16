/* Validate and derive state. Available and Need are never stored independently. */
(function (app) {
    "use strict";
    const V = app.Vector;

    function validateVector(vector, size, label) {
        if (!Array.isArray(vector) || vector.length !== size ||
            !vector.every(n => Number.isSafeInteger(n) && n >= 0 && n <= 9999)) {
            throw new Error(label + " must contain " + size + " integers (0–9999).");
        }
    }

    function normalize(input) {
        if (!input || !Array.isArray(input.total) || !Array.isArray(input.processes)) {
            throw new Error("Scenario must contain total and processes arrays.");
        }
        const count = input.total.length;
        if (count < 1 || count > 6 || input.processes.length < 1 || input.processes.length > 10) {
            throw new Error("Use 1–6 resource types and 1–10 processes.");
        }
        validateVector(input.total, count, "Total");
        const seen = new Set();
        const processes = input.processes.map((p, i) => {
            if (!p || typeof p !== "object") throw new Error("Invalid process row.");
            const id = String(p.id ?? "P" + i);
            if (!/^[A-Za-z][A-Za-z0-9_-]{0,11}$/.test(id) || seen.has(id)) {
                throw new Error("Process IDs must be unique short identifiers.");
            }
            seen.add(id);
            const status = p.status ?? "active";
            if (!["active", "completed", "terminated"].includes(status)) {
                throw new Error(id + ": invalid status.");
            }
            const allocation = p.allocation;
            const max = p.max;
            const request = p.request ?? V.zeros(count);
            validateVector(allocation, count, id + " Allocation");
            validateVector(max, count, id + " Max");
            validateVector(request, count, id + " Request");
            if (!V.lessOrEqual(max, input.total)) throw new Error(id + ": Max exceeds Total.");
            if (!V.lessOrEqual(allocation, max)) throw new Error(id + ": Allocation exceeds Max.");
            if (!V.lessOrEqual(request, V.subtract(max, allocation))) {
                throw new Error(id + ": outstanding Request exceeds Need.");
            }
            if (status !== "active" && ![allocation, max, request].every(V.isZero)) {
                throw new Error(id + ": finished processes must have zero vectors.");
            }
            return { id, status, allocation: [...allocation], max: [...max], request: [...request] };
        });
        const state = { name: String(input.name || "Custom scenario").slice(0, 80), total: [...input.total], processes };
        if (available(state).some(n => n < 0)) throw new Error("Combined allocations exceed Total.");
        return state;
    }

    function available(state) {
        return state.processes.reduce((free, p) => V.subtract(free, p.allocation), [...state.total]);
    }

    const need = process => V.subtract(process.max, process.allocation);
    const resourceNames = state => state.total.map((_, i) => String.fromCharCode(65 + i));

    app.Model = { normalize, available, need, validateVector, resourceNames };
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
