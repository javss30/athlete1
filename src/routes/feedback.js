const express = require("express");
const { body, validationResult } = require("express-validator");
const { pool } = require("../services/db");

const router = express.Router();

router.get("/contact", async (req, res) => {
  let previous = [];
  const current = res.locals.currentUser;
  if (current?.email) {
    try {
      const [rows] = await pool.query(
        "SELECT id, message, response, responder_name AS responderName, responded_at AS respondedAt, created_at AS createdAt FROM feedback WHERE email = ? ORDER BY created_at DESC LIMIT 20",
        [current.email]
      );
      previous = rows;
    } catch (e) {
      // ignore listing errors, the form should still work
      previous = [];
    }
  }

  res.render("feedback/contact", { title: "Contact / Feedback", form: {}, previous });
});

router.post(
  "/contact",
  body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Name is required (2-80 chars)."),
  body("email").trim().isEmail().withMessage("Valid email is required.").normalizeEmail(),
  body("message").trim().isLength({ min: 5, max: 2000 }).withMessage("Message must be 5-2000 chars."),
  async (req, res) => {
    const errors = validationResult(req);
    const form = { name: req.body.name, email: req.body.email, message: req.body.message };
    if (!errors.isEmpty()) {
      return res.status(400).render("feedback/contact", {
        title: "Contact / Feedback",
        form,
        errors: errors.array()
      });
    }

    try {
      await pool.query("INSERT INTO feedback (name, email, message) VALUES (?, ?, ?)", [
        form.name,
        form.email,
        form.message
      ]);
      req.flash("success", "Thanks! Your message was submitted.");
      return res.redirect("/contact");
    } catch (e) {
      return res.status(500).render("feedback/contact", {
        title: "Contact / Feedback",
        form,
        errors: [{ msg: "Database error. Make sure XAMPP MySQL is running and schema is imported." }]
      });
    }
  }
);

module.exports = router;

