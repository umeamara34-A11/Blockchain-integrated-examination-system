// Checks the .env file when the server starts, so a missing setting is
// reported in plain words instead of causing a strange error later.
module.exports = function checkEnv() {
    const required = ["DB_USER", "DB_NAME", "JWT_SECRET", "KEY_SECRET"];
    const missing = required.filter((name) => !process.env[name]);

    if (missing.length > 0) {
        console.error("Your .env file is missing: " + missing.join(", "));
        console.error("See .env.example for the full list of settings.");
        process.exit(1);
    }

    if (process.env.KEY_SECRET.length < 16) {
        console.error("KEY_SECRET in .env must be at least 16 characters.");
        process.exit(1);
    }

    if (process.env.JWT_SECRET.length < 32) {
        console.warn("WARNING: JWT_SECRET is short. Use a random value of 32+ characters.");
        if (process.env.NODE_ENV === "production") {
            process.exit(1);
        }
    }

    if (process.env.DB_PASSWORD === undefined) {
        console.warn("WARNING: DB_PASSWORD is not set in .env.");
    }
};