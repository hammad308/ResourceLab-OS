/* Run: node --test tests/engine.test.cjs — no third-party packages. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");

for (const moduleName of ["vector", "model", "banker", "detection", "simulator"]) {
    require("../js/core/" + moduleName + ".js");
}
require("../js/data/scenarios.js");

const { Model: M, Vector: V, Banker, Detection, Simulator, scenarios } = globalThis.ResourceLab;
const classic = () => new Simulator(scenarios.classic.state);
function checkConservation(state) {
    const free = M.available(state);
    state.total.forEach((total, r) => {
        assert.equal(free[r] + state.processes.reduce((sum, p) => sum + p.allocation[r], 0), total);
        assert.ok(free[r] >= 0);
    });
    assert.deepEqual(M.normalize(state), state);
}

test("textbook Available and Need", () => {
    const { state } = classic();
    assert.deepEqual(M.available(state), [3, 3, 2]);
    assert.deepEqual(M.need(state.processes[0]), [7, 4, 3]);
});

test("Banker finds valid, complete safe sequence without modifying state", () => {
    const { state } = classic();
    const before = V.clone(state);
    const result = Banker.safety(state);
    assert.equal(result.safe, true);
    assert.equal(result.sequence.length, 5);
    let work = M.available(state);
    for (const id of result.sequence) {
        const p = state.processes.find(p => p.id === id);
        assert.ok(V.lessOrEqual(M.need(p), work));
        work = V.add(work, p.allocation);
    }
    assert.deepEqual(work, state.total);
    assert.deepEqual(state, before);
});

test("safe request P1 [1,0,2] is granted", () => {
    const sim = classic();
    assert.equal(sim.request("P1", [1, 0, 2], "avoidance").type, "success");
    assert.deepEqual(M.available(sim.state), [2, 3, 0]);
    assert.equal(Banker.safety(sim.state).safe, true);
    checkConservation(sim.state);
});

test("unsafe available request P4 [3,3,0] rolls back exactly", () => {
    const sim = classic();
    const before = V.clone(sim.state);
    assert.equal(sim.request("P4", [3, 3, 0], "avoidance").type, "warning");
    assert.deepEqual(sim.state, before);
});

test("request above Need is rejected", () => {
    const sim = classic();
    const before = V.clone(sim.state);
    assert.equal(sim.request("P1", [2, 0, 0], "avoidance").type, "error");
    assert.deepEqual(sim.state, before);
});

test("request exceeding Available in avoidance does not mutate", () => {
    const sim = classic();
    const before = V.clone(sim.state);
    assert.equal(sim.request("P0", [4, 0, 0], "avoidance").type, "warning");
    assert.deepEqual(sim.state, before);
});

test("unsafe does not necessarily mean deadlock", () => {
    const state = M.normalize(scenarios.unsafe.state);
    assert.equal(Banker.safety(state).safe, false);
    assert.deepEqual(Detection.detect(state).deadlocked, []);
});

test("detection uses Request, recognizes circular wait, does not mutate", () => {
    const state = M.normalize(scenarios.deadlock.state);
    const before = V.clone(state);
    assert.deepEqual(Detection.detect(state).deadlocked, ["P0", "P1"]);
    assert.deepEqual(state, before);
});

test("multiple instances and zero-allocation waiter", () => {
    const state = M.normalize(scenarios.shared.state);
    const result = Detection.detect(state);
    assert.deepEqual(result.deadlocked, ["P0", "P1"]);
    assert.deepEqual(result.zeroHolders, ["P2"]);
});

test("termination releases resources and breaks circular wait", () => {
    const sim = new Simulator(scenarios.deadlock.state);
    sim.finish("P0", true);
    assert.deepEqual(M.available(sim.state), [1, 0]);
    assert.equal(sim.state.processes[0].status, "terminated");
    assert.deepEqual(Detection.detect(sim.state).deadlocked, []);
    assert.equal(sim.request("P1", [1, 0], "detection").type, "success");
    sim.finish("P1");
    assert.deepEqual(M.available(sim.state), [1, 1]);
    checkConservation(sim.state);
});

test("detection records blocked request then grants on retry", () => {
    const sim = classic();
    assert.equal(sim.request("P0", [4, 0, 0], "detection").type, "warning");
    assert.deepEqual(sim.process("P0").request, [4, 0, 0]);
    assert.equal(sim.release("P2", [1, 0, 0]).type, "success");
    assert.equal(sim.request("P0", [4, 0, 0], "detection").type, "success");
    assert.deepEqual(sim.process("P0").request, [0, 0, 0]);
    checkConservation(sim.state);
});

test("detection policy permits available requests that avoidance rejects", () => {
    const sim = classic();
    assert.equal(sim.request("P4", [3, 3, 0], "detection").type, "success");
    assert.equal(Banker.safety(sim.state).safe, false);
    checkConservation(sim.state);
});

test("release greater than allocation rejected; completion returns held units", () => {
    const sim = classic();
    const before = V.clone(sim.state);
    assert.equal(sim.release("P1", [3, 0, 0]).type, "error");
    assert.deepEqual(sim.state, before);
    sim.finish("P1");
    assert.deepEqual(M.available(sim.state), [5, 3, 2]);
    assert.throws(() => sim.request("P1", [1, 0, 0], "detection"));
    checkConservation(sim.state);
});

test("completion with outstanding request is refused until cancelled", () => {
    const sim = new Simulator(scenarios.deadlock.state);
    assert.equal(sim.finish("P0").type, "warning");
    sim.cancel("P0");
    sim.finish("P0");
    assert.equal(sim.state.processes[0].status, "completed");
});

test("reset restores original scenario and clears fresh operations", () => {
    const sim = classic();
    sim.finish("P0", true);
    sim.reset();
    assert.deepEqual(sim.state, M.normalize(scenarios.classic.state));
    assert.equal(sim.log.length, 1);
});

test("invalid scenario matrices and numeric input rejected", () => {
    const state = classic().state;
    const invalids = [
        s => { s.total[0] = -1; },
        s => { s.processes[0].allocation[0] = 8; },
        s => { s.processes[0].max[0] = 11; },
        s => { s.processes[0].request[0] = 8; },
        s => { s.total[0] = 9; s.processes[0].allocation[0] = 3; },
        s => { s.processes[1].id = "P0"; },
        s => { s.processes[1].allocation = [2, 0]; }
    ];
    invalids.forEach(change => {
        const sample = V.clone(state);
        change(sample);
        assert.throws(() => M.normalize(sample));
    });
    const sim = classic();
    assert.throws(() => sim.request("P0", [1.5, 0, 0], "avoidance"));
    assert.throws(() => sim.request("P0", [-1, 0, 0], "avoidance"));
    assert.throws(() => sim.request("P0", [0, 0, 0], "avoidance"));
});

test("all completed state is safe and clear", () => {
    const sim = classic();
    sim.state.processes.forEach(p => sim.finish(p.id));
    assert.equal(Banker.safety(sim.state).safe, true);
    assert.deepEqual(Detection.detect(sim.state).deadlocked, []);
    assert.deepEqual(M.available(sim.state), sim.state.total);
    checkConservation(sim.state);
});

test("every preset validates and conserves resources", () => {
    Object.values(scenarios).forEach(preset => checkConservation(M.normalize(preset.state)));
});
