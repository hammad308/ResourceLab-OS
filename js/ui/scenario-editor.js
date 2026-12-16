/* Editable scenario matrix dialog. Validation is delegated to Model.normalize. */
(function (app) {
    "use strict";
    const $ = app.View.$;
    const fields = ["allocation", "max", "request"];
    const labels = ["Allocation", "Max", "Request"];
    let dimensions = { processes: 3, resources: 3 };
    let onApply;
    let getCurrent;

    function build(processCount, resourceCount, source) {
        dimensions = { processes: processCount, resources: resourceCount };
        const names = Array.from({ length: resourceCount }, (_, i) => String.fromCharCode(65 + i));
        const input = (id, value, label) => '<input class="custom-grid-input" id="' + id + '" aria-label="' + label + '" type="number" min="0" max="9999" step="1" required value="' + (value ?? 0) + '">';
        const totals = names.map((n, i) => '<label>Total ' + n + input("total-" + i, source?.total?.[i] ?? 3, "Total " + n) + "</label>").join("");
        const top = labels.map(label => '<th colspan="' + resourceCount + '" class="group-start">' + label + "</th>").join("");
        const sub = fields.map(() => names.map(n => "<th>" + n + "</th>").join("")).join("");
        const rows = Array.from({ length: processCount }, (_, i) => {
            const cells = fields.map(field => names.map((n, j) => "<td>" + input(field + "-" + i + "-" + j, source?.processes?.[i]?.[field]?.[j], "P" + i + " " + field + " " + n) + "</td>").join("")).join("");
            return "<tr><th scope=\"row\">P" + i + "</th>" + cells + "</tr>";
        }).join("");
        $("custom-grid").innerHTML = '<div class="custom-totals">' + totals + '</div><table class="matrix"><thead><tr><th rowspan="2">Process</th>' + top + "</tr><tr>" + sub + "</tr></thead><tbody>" + rows + "</tbody></table>";
    }

    function read(requireValid = true) {
        const number = id => {
            const el = $(id);
            if (!el.value.trim() || (requireValid && !el.checkValidity())) throw new Error("All grid entries must be valid integers.");
            return Number(el.value);
        };
        return {
            name: $("custom-name").value || "Custom scenario",
            total: Array.from({ length: dimensions.resources }, (_, j) => number("total-" + j)),
            processes: Array.from({ length: dimensions.processes }, (_, i) => {
                const p = { id: "P" + i };
                fields.forEach(field => { p[field] = Array.from({ length: dimensions.resources }, (_, j) => number(field + "-" + i + "-" + j)); });
                return p;
            })
        };
    }

    function currentToGrid() {
        const current = getCurrent();
        $("custom-name").value = current.name + " (edited)";
        $("custom-processes").value = current.processes.length;
        $("custom-resources").value = current.total.length;
        build(current.processes.length, current.total.length, current);
        $("custom-error").textContent = "";
    }

    function init(apply, getState) {
        onApply = apply;
        getCurrent = getState;
        $("custom-button").addEventListener("click", () => {
            currentToGrid();
            $("scenario-dialog").showModal();
        });
        $("close-dialog").addEventListener("click", () => $("scenario-dialog").close());
        $("edit-current").addEventListener("click", currentToGrid);
        $("resize-grid").addEventListener("click", () => {
            const p = Number($("custom-processes").value), r = Number($("custom-resources").value);
            if (!Number.isInteger(p) || !Number.isInteger(r) || p < 1 || p > 10 || r < 1 || r > 6) {
                $("custom-error").textContent = "Use 1–10 processes and 1–6 resource types.";
                return;
            }
            let old;
            try { old = read(); } catch { old = undefined; }
            build(p, r, old);
            $("custom-error").textContent = "";
        });
        $("scenario-form").addEventListener("submit", event => {
            event.preventDefault();
            try {
                if (Number($("custom-processes").value) !== dimensions.processes || Number($("custom-resources").value) !== dimensions.resources) {
                    throw new Error("Select Build grid after changing dimensions.");
                }
                const state = app.Model.normalize(read());
                onApply(state);
                $("scenario-dialog").close();
            } catch (error) { $("custom-error").textContent = error.message; }
        });
    }

    app.Editor = { init };
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
