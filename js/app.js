/* Application controller: connect DOM events to engine operations and rendering. */
(function (app) {
    "use strict";
    const { $, set } = app.View;
    const sim = new app.Simulator(app.scenarios.classic.state);
    let mode = "avoidance";
    let safety, detection, stepIndex = 0, currentScenario = "classic";

    const currentResult = () => mode === "avoidance" ? safety : detection;

    function renderTrace() {
        app.View.renderTrace(mode, currentResult(), stepIndex, app.Model.resourceNames(sim.state));
    }

    function refresh(resetTrace = true) {
        safety = app.Banker.safety(sim.state);
        detection = app.Detection.detect(sim.state);
        if (resetTrace) stepIndex = 0;
        const selected = app.View.renderControls(sim.state, $("process-select").value);
        app.View.renderState(sim.state, safety, detection, selected);
        app.View.renderLog(sim.log);
        renderTrace();
        set("scenario-name", sim.state.name);
        set("scenario-description", app.scenarios[currentScenario]?.description || "User-defined resource state.");
        $("avoidance-tab").setAttribute("aria-pressed", mode === "avoidance");
        $("detection-tab").setAttribute("aria-pressed", mode === "detection");
        set("mode-description", mode === "avoidance" ? "Grant only requests that leave a safe state. Unsafe trials are rolled back." : "Grant available requests; record unavailable ones, detect deadlock and recover.");
    }

    function chooseMode(next) {
        mode = next;
        app.View.feedback(null);
        refresh();
    }

    function loadPreset(key) {
        const preset = app.scenarios[key];
        if (!preset) return;
        currentScenario = key;
        sim.load(preset.state);
        mode = preset.mode;
        $("scenario-select").value = key;
        app.View.feedback(null);
        refresh();
    }

    function loadCustom(state, nextMode = mode) {
        sim.load(state);
        currentScenario = "custom";
        mode = nextMode;
        $("scenario-select").value = "custom";
        app.View.feedback(null);
        refresh();
    }

    function quantities() {
        return [...document.querySelectorAll(".quantity")].map(input => {
            if (!input.value.trim() || !input.checkValidity()) throw new Error("Enter valid whole resource quantities.");
            return Number(input.value);
        });
    }

    function act(operation) {
        try {
            const event = operation($("process-select").value);
            refresh();
            app.View.feedback(event);
        } catch (error) {
            const event = sim.record("error", error.message);
            app.View.renderLog(sim.log);
            app.View.feedback(event);
        }
    }

    function download(name, content, type) {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = name;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function wireEvents() {
        $("scenario-select").innerHTML = Object.entries(app.scenarios).map(([key, item]) => '<option value="' + key + '">' + item.label + '</option>').join("") + '<option value="custom">Custom scenario</option>';
        $("scenario-select").addEventListener("change", event => {
            if (event.target.value === "custom") {
                event.target.value = currentScenario;
                $("custom-button").click();
            } else loadPreset(event.target.value);
        });
        $("reset-button").addEventListener("click", () => {
            sim.reset();
            app.View.feedback(null);
            refresh();
        });
        $("avoidance-tab").addEventListener("click", () => chooseMode("avoidance"));
        $("detection-tab").addEventListener("click", () => chooseMode("detection"));
        $("process-select").addEventListener("change", () => {
            const id = app.View.renderControls(sim.state, $("process-select").value);
            app.View.renderState(sim.state, safety, detection, id);
            app.View.feedback(null);
        });
        $("request-button").addEventListener("click", () => act(id => sim.request(id, quantities(), mode)));
        $("release-button").addEventListener("click", () => act(id => sim.release(id, quantities())));
        $("retry-button").addEventListener("click", () => act(id => sim.request(id, [...sim.process(id).request], mode)));
        $("cancel-button").addEventListener("click", () => act(id => sim.cancel(id)));
        $("complete-button").addEventListener("click", () => act(id => sim.finish(id)));
        $("terminate-button").addEventListener("click", () => {
            const id = $("process-select").value;
            if (id && window.confirm("Terminate " + id + " and release all its resources in the simulation?")) act(pid => sim.finish(pid, true));
        });
        $("trace-first").addEventListener("click", () => { stepIndex = 0; renderTrace(); });
        $("trace-prev").addEventListener("click", () => { stepIndex = Math.max(0, stepIndex - 1); renderTrace(); });
        $("trace-next").addEventListener("click", () => { stepIndex = Math.min(currentResult().trace.length - 1, stepIndex + 1); renderTrace(); });
        $("trace-end").addEventListener("click", () => { stepIndex = currentResult().trace.length - 1; renderTrace(); });
        $("export-button").addEventListener("click", () => download("resourcelab-state.json", JSON.stringify({ state: sim.state, mode }, null, 2), "application/json"));
        $("export-log").addEventListener("click", () => download("resourcelab-log.txt", [...sim.log].reverse().map(e => e.time + " [" + e.type + "] " + e.message).join("\n"), "text/plain"));
        $("import-button").addEventListener("click", () => $("import-file").click());
        $("import-file").addEventListener("change", async event => {
            const file = event.target.files[0];
            if (!file) return;
            try {
                if (file.size > 200000) throw new Error("Scenario file is too large.");
                const input = JSON.parse(await file.text());
                loadCustom(input.state || input, ["avoidance", "detection"].includes(input.mode) ? input.mode : mode);
            } catch (error) {
                app.View.feedback({ type: "error", message: "Import failed: " + error.message });
            } finally {
                event.target.value = "";
            }
        });
        app.Editor.init(loadCustom, () => sim.state);
    }

    wireEvents();
    loadPreset("classic");
})(globalThis.ResourceLab = globalThis.ResourceLab || {});
