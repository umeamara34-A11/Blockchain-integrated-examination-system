// Checks a question paper against the CLOs of its course.
// Pure function (no database), so it is easy to test.
// paper      = { total_marks, duration_min, questions: [{ no, text, marks, clos: ["CLO1"], bloom }] }
// courseClos = [{ clo_id, clo_code }]
function validatePaper(paper, courseClos) {
    const errors = [];
    const validCodes = new Set(courseClos.map(c => c.clo_code));
    const covered = new Set();
    const seenText = new Set();
    let sum = 0;

    if (!Array.isArray(paper.questions) || paper.questions.length === 0) {
        return ["The paper has no questions"];
    }

    paper.questions.forEach((q, i) => {
        const label = `Q${q.no ?? i + 1}`;

        if (q.no !== i + 1) errors.push(`${label}: question numbering should be Q${i + 1}`);

        const text = String(q.text || "").replace(/\s+/g, " ").trim();
        if (text.length < 15) errors.push(`${label}: question is too short or vague`);

        const key = text.toLowerCase();
        if (key && seenText.has(key)) errors.push(`${label}: duplicate question`);
        seenText.add(key);

        if (!Number.isInteger(q.marks) || q.marks <= 0) {
            errors.push(`${label}: marks must be a positive whole number`);
        } else {
            sum += q.marks;
        }

        if (!Array.isArray(q.clos) || q.clos.length === 0) {
            errors.push(`${label}: no CLO is mapped`);
        } else {
            q.clos.forEach(code => {
                if (!validCodes.has(code)) errors.push(`${label}: ${code} does not belong to this course`);
                else covered.add(code);
            });
        }
    });

    if (sum !== Number(paper.total_marks)) {
        errors.push(`Question marks add up to ${sum}, but total marks is ${paper.total_marks}`);
    }

    courseClos.forEach(c => {
        if (!covered.has(c.clo_code)) errors.push(`${c.clo_code} is not assessed by any question`);
    });

    if (!Number(paper.duration_min) || Number(paper.duration_min) <= 0) {
        errors.push("Exam duration (duration_min) is missing");
    }

    return errors;
}

module.exports = { validatePaper };
