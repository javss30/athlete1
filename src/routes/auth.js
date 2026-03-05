const express = require("express");
const bcrypt = require("bcryptjs");
const { body, validationResult } = require("express-validator");
const { pool } = require("../services/db");

const router = express.Router();

router.get("/register", (req, res) => {
  res.render("auth/register", { title: "Register", form: {} });
});

router.post(
  "/register",
  body("fullName").trim().isLength({ min: 2, max: 80 }).withMessage("Full name is required (2-80 chars)."),
  body("email").trim().isEmail().withMessage("Valid email is required.").normalizeEmail(),
  body("sport").trim().isLength({ min: 2, max: 60 }).withMessage("Sport is required (2-60 chars)."),
  body("gradeLevel").optional({ values: "falsy" }).trim().isLength({ min: 1, max: 20 }).withMessage("Grade level is too short."),
  body("weightKg").optional({ values: "falsy" }).isFloat({ min: 1, max: 500 }).withMessage("Weight must be 1-500 kg."),
  body("heightCm").optional({ values: "falsy" }).isFloat({ min: 30, max: 260 }).withMessage("Height must be 30-260 cm."),
  body("notes").optional({ values: "falsy" }).trim().isLength({ max: 500 }).withMessage("Notes must be at most 500 characters."),
  body("password")
    .isLength({ min: 8, max: 72 })
    .withMessage("Password must be 8-72 characters.")
    .matches(/[A-Z]/)
    .withMessage("Password must include at least 1 uppercase letter.")
    .matches(/[0-9]/)
    .withMessage("Password must include at least 1 number."),
  async (req, res) => {
    const errors = validationResult(req);
    const form = {
      fullName: req.body.fullName,
      email: req.body.email,
      sport: req.body.sport,
      gradeLevel: req.body.gradeLevel,
      weightKg: req.body.weightKg,
      heightCm: req.body.heightCm,
      notes: req.body.notes
    };
    if (!errors.isEmpty()) {
      return res.status(400).render("auth/register", {
        title: "Register",
        form,
        errors: errors.array()
      });
    }

    const email = req.body.email;
    const fullName = req.body.fullName;
    const sport = form.sport;
    const gradeLevel = form.gradeLevel || null;
    const weightKg = form.weightKg ? Number(form.weightKg) : null;
    const heightCm = form.heightCm ? Number(form.heightCm) : null;
    const notes = form.notes || null;
    const passwordHash = await bcrypt.hash(req.body.password, 12);

    try {
      const [existing] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
      if (existing.length) {
        return res.status(409).render("auth/register", {
          title: "Register",
          form,
          errors: [{ msg: "Email is already registered." }]
        });
      }

      const [result] = await pool.query(
        "INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, 'student')",
        [email, fullName, passwordHash]
      );

      const userId = result.insertId;

      // Also create a basic athlete record tied to this user,
      // so athlete information appears in the `athletes` table too.
      await pool.query(
        "INSERT INTO athletes (user_id, full_name, sport, grade_level, weight_kg, height_cm, notes) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [userId, fullName, sport, gradeLevel, weightKg, heightCm, notes]
      );

      req.session.userId = userId;
      req.flash("success", "Account created. You are now logged in.");
      return res.redirect("/athletes");
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error("Register DB error:", e);
      return res.status(500).render("auth/register", {
        title: "Register",
        form,
        errors: [{ msg: "Database error. Make sure XAMPP MySQL is running and schema is imported." }]
      });
    }
  }
);

function baseLoginHandler({ title, requireRole, successRedirect }) {
  return [
    body("email").trim().isEmail().withMessage("Valid email is required.").normalizeEmail(),
    body("password").isLength({ min: 1 }).withMessage("Password is required."),
    async (req, res) => {
      const errors = validationResult(req);
      const form = { email: req.body.email };
      if (!errors.isEmpty()) {
        return res.status(400).render("auth/login", { title, form, errors: errors.array() });
      }

      try {
        const [rows] = await pool.query(
          "SELECT id, role, password_hash AS passwordHash FROM users WHERE email = ? LIMIT 1",
          [req.body.email]
        );
        const user = rows[0];
        if (!user) {
          return res.status(401).render("auth/login", {
            title,
            form,
            errors: [{ msg: "Invalid email or password." }]
          });
        }

        const ok = await bcrypt.compare(req.body.password, user.passwordHash);
        if (!ok) {
          return res.status(401).render("auth/login", {
            title,
            form,
            errors: [{ msg: "Invalid email or password." }]
          });
        }

        if (requireRole && user.role !== requireRole) {
          const msg =
            requireRole === "admin"
              ? "This login is only for admin accounts. Please use the athlete login instead."
              : "This login is only for athlete accounts. Please use the admin login instead.";
          return res.status(403).render("auth/login", {
            title,
            form,
            errors: [{ msg }]
          });
        }

        req.session.userId = user.id;
        req.flash("success", "Welcome back!");
        return res.redirect(successRedirect || (user.role === "admin" ? "/admin" : "/athletes"));
      } catch (e) {
        return res.status(500).render("auth/login", {
          title,
          form,
          errors: [{ msg: "Database error. Make sure XAMPP MySQL is running and schema is imported." }]
        });
      }
    }
  ];
}

// Generic login (kept for compatibility) – redirects by role
router.get("/login", (req, res) => {
  res.render("auth/login", { title: "Login", form: {} });
});
router.post("/login", baseLoginHandler({ title: "Login" }));

// Admin-only login
router.get("/login-admin", (req, res) => {
  res.render("auth/login", { title: "Admin Login", form: {} });
});
router.post("/login-admin", baseLoginHandler({ title: "Admin Login", requireRole: "admin", successRedirect: "/admin" }));

// Athlete-only login
router.get("/login-athlete", (req, res) => {
  res.render("auth/login", { title: "Athlete Login", form: {} });
});
router.post(
  "/login-athlete",
  baseLoginHandler({ title: "Athlete Login", requireRole: "student", successRedirect: "/athletes" })
);

router.post("/logout", (req, res) => {
  req.session?.destroy(() => {
    res.redirect("/");
  });
});

module.exports = router;

