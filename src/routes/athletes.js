const express = require("express");
const { body, validationResult } = require("express-validator");
const { pool } = require("../services/db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.get("/athletes", requireAuth, async (req, res) => {
  try {
    const current = res.locals.currentUser;

    let rows;
    if (current && current.role === "admin") {
      // Admins see all athletes on this page.
      const [all] = await pool.query(
        "SELECT id, full_name AS fullName, sport, grade_level AS gradeLevel, weight_kg AS weightKg, height_cm AS heightCm, notes, created_at AS createdAt FROM athletes ORDER BY created_at DESC"
      );
      rows = all;
    } else {
      // Athletes / normal users only see records linked to their account.
      const userId = req.session.userId;
      const [mine] = await pool.query(
        "SELECT id, full_name AS fullName, sport, grade_level AS gradeLevel, weight_kg AS weightKg, height_cm AS heightCm, notes, created_at AS createdAt FROM athletes WHERE user_id = ? ORDER BY created_at DESC",
        [userId]
      );
      rows = mine;
    }

    res.render("athletes/index", { title: "My Athletes", athletes: rows });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("Athletes list DB error:", e);
    req.flash?.("error", "Database error. Make sure XAMPP MySQL is running and schema is imported.");
    return res.redirect("/");
  }
});

router.get("/athletes/new", requireAuth, (req, res) => {
  const current = res.locals.currentUser;
  if (!current || current.role !== "admin") {
    req.flash?.("error", "Only admin users can add athletes.");
    return res.redirect("/athletes");
  }
  res.render("athletes/new", { title: "Add Athlete", form: {} });
});

router.post(
  "/athletes",
  requireAuth,
  body("fullName").trim().isLength({ min: 2, max: 80 }).withMessage("Athlete name is required (2-80 chars)."),
  body("sport").trim().isLength({ min: 2, max: 40 }).withMessage("Sport is required (2-40 chars)."),
  body("gradeLevel").optional({ values: "falsy" }).trim().isLength({ min: 1, max: 20 }).withMessage("Invalid grade."),
  body("weightKg").optional({ values: "falsy" }).isFloat({ min: 1, max: 500 }).withMessage("Weight must be 1-500."),
  body("heightCm").optional({ values: "falsy" }).isFloat({ min: 30, max: 260 }).withMessage("Height must be 30-260."),
  body("notes").optional({ values: "falsy" }).trim().isLength({ max: 500 }).withMessage("Notes max 500 chars."),
  async (req, res) => {
    const current = res.locals.currentUser;
    if (!current || current.role !== "admin") {
      req.flash?.("error", "Only admin users can add athletes.");
      return res.redirect("/athletes");
    }
    const errors = validationResult(req);
    const form = {
      fullName: req.body.fullName,
      sport: req.body.sport,
      gradeLevel: req.body.gradeLevel,
      weightKg: req.body.weightKg,
      heightCm: req.body.heightCm,
      notes: req.body.notes
    };

    if (!errors.isEmpty()) {
      return res.status(400).render("athletes/new", { title: "Add Athlete", form, errors: errors.array() });
    }

    try {
      const userId = req.session.userId;
      await pool.query(
        "INSERT INTO athletes (user_id, full_name, sport, grade_level, weight_kg, height_cm, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          userId,
          form.fullName,
          form.sport,
          form.gradeLevel || null,
          form.weightKg ? Number(form.weightKg) : null,
          form.heightCm ? Number(form.heightCm) : null,
          form.notes || null
        ]
      );

      req.flash("success", "Athlete saved.");
      return res.redirect("/athletes");
    } catch (e) {
      return res.status(500).render("athletes/new", {
        title: "Add Athlete",
        form,
        errors: [{ msg: "Database error. Make sure XAMPP MySQL is running and schema is imported." }]
      });
    }
  }
);

module.exports = router;

