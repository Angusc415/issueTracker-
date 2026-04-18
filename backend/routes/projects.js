const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/", async (req, res) => {
  try {
    const project = await pool.query("SELECT * FROM projects");
    res.json(project.rows);
  } catch (error) {
    console.error("GET /projects failed:", error);
    res.status(500).json({ error: "Failed to fetch project" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const projectId = req.params.id;
    const result = await pool.query(
      "SELECT * FROM projects WHERE id = $1",
      [projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Project not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Could not find project" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { name, description, owner_id } = req.body;

    const result = await pool.query(
      "INSERT INTO projects (name, description, owner_id) VALUES ($1, $2, $3) RETURNING *",
      [name, description, owner_id ?? null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Failed to create project" });
  }
});

module.exports = router;
