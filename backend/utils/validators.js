// Small input checks used by sign-up and by the admin user routes.

// Returns the cleaned email (trimmed, lower case) or null if it is not valid.
const cleanEmail = (value) => {
    if (typeof value !== "string") return null;
    const email = value.trim().toLowerCase();
    if (email.length > 254) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
};

// Returns a message describing the problem, or null if the password is fine.
// bcrypt only uses the first 72 characters, so longer passwords are refused.
const passwordProblem = (password) => {
    if (typeof password !== "string") return "Password is required";
    if (password.length < 8) return "Password must be at least 8 characters";
    if (password.length > 72) return "Password must be 72 characters or fewer";
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return "Password must contain at least one letter and one number";
    }
    return null;
};

module.exports = { cleanEmail, passwordProblem };