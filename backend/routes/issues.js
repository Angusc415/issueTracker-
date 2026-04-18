const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM issues");
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch issues" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const issueId = req.params.id;
    const result = await pool.query(
      "SELECT * FROM issues WHERE id = $1",
      [issueId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Issue not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to find issue" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { project_id, title, description, created_by, assigned_to } = req.body;

    if (!title || !project_id || !created_by) {
      return res.status(400).json({
        error: "project_id, title, and created_by are required",
      });
    }

    const result = await pool.query(
      `INSERT INTO issues (project_id, title, description, created_by, assigned_to)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [project_id, title, description, created_by, assigned_to ?? null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Failed to create issue" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const issueId = req.params.id;
    const { status } = req.body;
    const validStatuses = ["TODO", "IN_PROGRESS", "DONE"];

    if (!status) {
      return res.status(400).json({ error: "status is required" });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const result = await pool.query(
      "UPDATE issues SET status = $1 WHERE id = $2 RETURNING *",
      [status, issueId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Issue not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update issue" });
  }
});

module.exports = router;
