/* Demonstration data, separate from the simulation engine. */
(function (app) {
    "use strict";

    function p(id, allocation, max, request = allocation.map(() => 0)) {
        return { id, allocation, max, request };
    }

    app.scenarios = {
        classic: {
            label: "Banker's textbook example",
            mode: "avoidance",
            description: "Five processes, three resource types. A safe order exists.",
            state: {
                name: "Banker's textbook example", total: [10, 5, 7],
                processes: [
                    p("P0", [0, 1, 0], [7, 5, 3]),
                    p("P1", [2, 0, 0], [3, 2, 2]),
                    p("P2", [3, 0, 2], [9, 0, 2]),
                    p("P3", [2, 1, 1], [2, 2, 2]),
                    p("P4", [0, 0, 2], [4, 3, 3])
                ]
            }
        },
        unsafe: {
            label: "Unsafe, not deadlocked",
            mode: "avoidance",
            description: "Neither process can meet its maximum demand now, but no current request is blocked.",
            state: { name: "Unsafe ≠ deadlocked", total: [3], processes: [p("P0", [1], [3]), p("P1", [1], [3])] }
        },
        deadlock: {
            label: "Circular-wait deadlock",
            mode: "detection",
            description: "P0 holds A and requests B; P1 holds B and requests A. Terminate one to recover.",
            state: { name: "Circular-wait deadlock", total: [1, 1], processes: [p("P0", [1, 0], [1, 1], [0, 1]), p("P1", [0, 1], [1, 1], [1, 0])] }
        },
        shared: {
            label: "Multiple-instance deadlock",
            mode: "detection",
            description: "All A and B units are held by P0 and P1. P2 is waiting but holds nothing.",
            state: { name: "Multiple-instance deadlock", total: [3, 2], processes: [p("P0", [2, 0], [2, 2], [0, 2]), p("P1", [1, 2], [3, 2], [2, 0]), p("P2", [0, 0], [1, 0], [1, 0])] }
        },
        empty: {
            label: "Start from zero allocation",
            mode: "avoidance",
            description: "Make your own allocations and compare both policies.",
            state: { name: "Start from zero allocation", total: [3, 3], processes: [p("P0", [0, 0], [3, 2]), p("P1", [0, 0], [2, 3]), p("P2", [0, 0], [1, 2])] }
        }
    };
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
