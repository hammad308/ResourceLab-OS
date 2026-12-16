/* Transactional simulation. A rejected operation never partially changes resources. */
(function (app) {
    "use strict";
    const V = app.Vector;
    const M = app.Model;

    class Simulator {
        constructor(scenario) {
            this.load(scenario);
        }

        load(scenario) {
            this.state = M.normalize(scenario);
            this.original = V.clone(this.state);
            this.log = [];
            this.record("info", "Loaded " + this.state.name);
        }

        reset() {
            this.load(this.original);
        }

        record(type, message) {
            this.log.unshift({ type, message, time: new Date().toLocaleTimeString([], { hour12: false }) });
            this.log = this.log.slice(0, 100);
            return { type, message };
        }

        process(id, state = this.state) {
            const p = state.processes.find(item => item.id === id);
            if (!p || p.status !== "active") throw new Error("Select an active process.");
            return p;
        }

        request(id, vector, mode) {
            const p = this.process(id);
            if (!["avoidance", "detection"].includes(mode)) throw new Error("Invalid mode.");
            M.validateVector(vector, this.state.total.length, "Request");
            if (V.isZero(vector)) throw new Error("Enter at least one nonzero request.");
            if (!V.lessOrEqual(vector, M.need(p))) {
                return this.record("error", id + " request [" + vector + "] exceeds remaining Need; nothing changed.");
            }
            if (!V.lessOrEqual(vector, M.available(this.state))) {
                // In detection mode a valid unavailable request becomes outstanding.
                // In avoidance mode the entire state remains unchanged on rejection.
                if (mode === "detection") {
                    p.request = [...vector];
                    return this.record("warning", id + " is waiting for [" + vector + "]; outstanding Request recorded.");
                }
                return this.record("warning", id + " must wait: Request exceeds Available; nothing changed.");
            }

            const trial = V.clone(this.state);
            const candidate = this.process(id, trial);
            candidate.allocation = V.add(candidate.allocation, vector);
            candidate.request = V.zeros(vector.length);

            if (mode === "avoidance" && !app.Banker.safety(trial).safe) {
                return this.record("warning", id + " denied: tentative allocation would be unsafe. Rolled back.");
            }
            this.state = M.normalize(trial);
            return this.record("success", id + " granted [" + vector + "]" + (mode === "avoidance" ? "; safety check passed." : " in detection mode."));
        }

        release(id, vector) {
            const p = this.process(id);
            M.validateVector(vector, this.state.total.length, "Release");
            if (V.isZero(vector)) throw new Error("Enter at least one nonzero release.");
            if (!V.lessOrEqual(vector, p.allocation)) {
                return this.record("error", id + " cannot release more than its Allocation.");
            }
            p.allocation = V.subtract(p.allocation, vector);
            return this.record("success", id + " released [" + vector + "].");
        }

        cancel(id) {
            const p = this.process(id);
            p.request = V.zeros(this.state.total.length);
            return this.record("info", id + " outstanding request cancelled.");
        }

        finish(id, terminate = false) {
            const p = this.process(id);
            if (!terminate && !V.isZero(p.request)) {
                return this.record("warning", id + " has an outstanding request. Grant or cancel it before completion.");
            }
            const released = [...p.allocation];
            p.allocation = V.zeros(this.state.total.length);
            p.max = V.zeros(this.state.total.length);
            p.request = V.zeros(this.state.total.length);
            p.status = terminate ? "terminated" : "completed";
            return this.record(terminate ? "warning" : "success", id + (terminate ? " terminated" : " completed") + "; released [" + released + "].");
        }
    }

    app.Simulator = Simulator;
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
