export const day = (d) => {
  const dt = new Date(`${String(d).slice(0, 10)}T00:00:00`);
  return { d: dt.toLocaleDateString("en-GB", { day: "2-digit" }), m: dt.toLocaleDateString("en-GB", { month: "short" }) };
};
export const progressTone = (p) => (p === "Completed" ? "success" : p === "In progress" ? "info" : "warn");
