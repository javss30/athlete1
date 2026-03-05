const express = require("express");
const { body, validationResult } = require("express-validator");
const { pool } = require("../services/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/workouts", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  try {
    const [rows] = await pool.query(
      "SELECT id, session_date AS sessionDate, kind, opponent, focus, score, notes, created_at AS createdAt FROM workouts WHERE user_id = ? ORDER BY session_date DESC, created_at DESC",
      [userId]
    );
    res.render("workouts/index", { title: "My workout plan", workouts: rows });
  } catch (e) {
    req.flash?.("error", "Database error loading workouts. Make sure XAMPP MySQL is running and schema is imported.");
    return res.redirect("/");
  }
});

router.get("/workouts/new", requireAuth, (req, res) => {
  res.render("workouts/new", { title: "Log workout or game", form: {} });
});

router.post(
  "/workouts",
  requireAuth,
  body("sessionDate").isISO8601().withMessage("Date is required."),
  body("kind").isIn(["practice", "game"]).withMessage("Type must be practice or game."),
  body("score").optional({ values: "falsy" }).isLength({ max: 50 }).withMessage("Score is too long."),
  body("opponent").optional({ values: "falsy" }).isLength({ max: 120 }).withMessage("Opponent is too long."),
  body("focus").optional({ values: "falsy" }).isLength({ max: 120 }).withMessage("Focus is too long."),
  body("notes").optional({ values: "falsy" }).isLength({ max: 500 }).withMessage("Notes must be at most 500 characters."),
  async (req, res) => {
    const errors = validationResult(req);
    const form = {
      sessionDate: req.body.sessionDate,
      kind: req.body.kind,
      opponent: req.body.opponent,
      focus: req.body.focus,
      score: req.body.score,
      notes: req.body.notes
    };

    if (!errors.isEmpty()) {
      return res
        .status(400)
        .render("workouts/new", { title: "Log workout or game", form, errors: errors.array() });
    }

    try {
      const userId = req.session.userId;
      await pool.query(
        "INSERT INTO workouts (user_id, session_date, kind, opponent, focus, score, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          userId,
          form.sessionDate,
          form.kind,
          form.opponent || null,
          form.focus || null,
          form.score || null,
          form.notes || null
        ]
      );
      req.flash?.("success", "Workout entry saved.");
      return res.redirect("/workouts");
    } catch (e) {
      return res.status(500).render("workouts/new", {
        title: "Log workout or game",
        form,
        errors: [{ msg: "Database error saving workout. Make sure XAMPP MySQL is running and schema is imported." }]
      });
    }
  }
);

module.exports = router;

