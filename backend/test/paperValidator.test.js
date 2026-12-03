const test = require("node:test");
const assert = require("node:assert");
const { validatePaper } = require("../utils/paperValidator");

const clos = [{ clo_id: 1, clo_code: "CLO1" }, { clo_id: 2, clo_code: "CLO2" }];
const q = (no, marks, clo, bloom = "C3") => ({ no, text: "Explain the concept number " + no + " in detail", marks, clos: [clo], bloom });
const valid = () => ({ total_marks: 20, duration_min: 90, questions: [q(1, 10, "CLO1"), q(2, 10, "CLO2")] });

test("valid paper has no errors", () => assert.deepStrictEqual(validatePaper(valid(), clos), []));

test("uncovered CLO is reported", () => {
    const p = valid(); p.questions[1].clos = ["CLO1"];
    assert.ok(validatePaper(p, clos).some((e) => e.includes("CLO2 is not assessed")));
});
test("unknown CLO is reported", () => {
    const p = valid(); p.questions[0].clos = ["CLO9"];
    assert.ok(validatePaper(p, clos).some((e) => e.includes("CLO9 does not belong")));
});
test("marks mismatch is reported", () => {
    const p = valid(); p.total_marks = 25;
    assert.ok(validatePaper(p, clos).some((e) => e.includes("add up to 20")));
});
test("bad bloom level is reported", () => {
    const p = valid(); p.questions[0].bloom = "Z9";
    assert.ok(validatePaper(p, clos).some((e) => e.includes("Bloom")));
});
test("empty paper and missing duration", () => {
    assert.deepStrictEqual(validatePaper({ questions: [] }, clos), ["The paper has no questions"]);
    const p = valid(); delete p.duration_min;
    assert.ok(validatePaper(p, clos).some((e) => e.includes("duration")));
});
