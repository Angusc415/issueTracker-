const express = require("express");
const cors = require("cors");
const pool = require("./db");
const projectRoutes = require("./routes/projects");
const issueRoutes = require("./routes/issues");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    methods: ["GET", "POST", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ ok: true, message: "Issue Tracker API" });
});

app.get("/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database query failed" });
  }
});

app.use("/projects", projectRoutes);
app.use("/issues", issueRoutes);

app.listen(PORT, () => {
  console.log(`API http://localhost:${PORT} (CORS: ${FRONTEND_ORIGIN})`);
});
