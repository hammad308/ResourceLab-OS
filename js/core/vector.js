/* Vector math shared by both algorithms. No browser dependencies. */
(function (app) {
    "use strict";

    const add = (a, b) => a.map((value, i) => value + b[i]);
    const subtract = (a, b) => a.map((value, i) => value - b[i]);
    const lessOrEqual = (a, b) => a.every((value, i) => value <= b[i]);
    const isZero = vector => vector.every(value => value === 0);
    const zeros = size => Array(size).fill(0);
    const clone = value => JSON.parse(JSON.stringify(value));

    app.Vector = { add, subtract, lessOrEqual, isZero, zeros, clone };
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
