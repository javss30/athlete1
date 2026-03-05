const express = require("express");
const { pool } = require("../services/db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/admin", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const [[userCountRow]] = await pool.query("SELECT COUNT(*) AS count FROM users");
    const [[athleteCountRow]] = await pool.query("SELECT COUNT(*) AS count FROM athletes");
    const [recentFeedback] = await pool.query(
      "SELECT id, name, email, LEFT(message, 200) AS messagePreview, created_at AS createdAt FROM feedback ORDER BY created_at DESC LIMIT 10"
    );

    res.render("admin/index", {
      title: "Admin Dashboard",
      stats: { userCount: userCountRow.count, athleteCount: athleteCountRow.count },
      recentFeedback
    });
  } catch (e) {
    req.flash?.("error", "Database error. Make sure XAMPP MySQL is running and schema is imported.");
    return res.redirect("/");
  }
});

router.get("/admin/feedback", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, message, response, responder_name AS responderName, responded_at AS respondedAt, created_at AS createdAt FROM feedback ORDER BY created_at DESC LIMIT 200"
    );
    return res.render("admin/feedback", { title: "All Feedback", feedback: rows });
  } catch (e) {
    req.flash?.("error", "Database error loading feedback.");
    return res.redirect("/admin");
  }
});

router.get("/admin/athletes", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT a.id, a.full_name AS fullName, a.sport, a.grade_level AS gradeLevel, a.weight_kg AS weightKg, a.height_cm AS heightCm, a.notes, a.created_at AS createdAt, u.email AS ownerEmail, u.full_name AS ownerName FROM athletes a JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC LIMIT 200"
    );
    return res.render("admin/athletes", { title: "All Athletes", athletes: rows });
  } catch (e) {
    req.flash?.("error", "Database error loading athletes.");
    return res.redirect("/admin");
  }
});

router.get("/admin/athletes/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      req.flash?.("error", "Invalid athlete id.");
      return res.redirect("/admin/athletes");
    }

    const [rows] = await pool.query(
      "SELECT a.id, a.full_name AS fullName, a.sport, a.grade_level AS gradeLevel, a.weight_kg AS weightKg, a.height_cm AS heightCm, a.notes, a.created_at AS createdAt, u.email AS ownerEmail, u.full_name AS ownerName, u.role AS ownerRole FROM athletes a JOIN users u ON u.id = a.user_id WHERE a.id = ? LIMIT 1",
      [id]
    );
    const athlete = rows[0];
    if (!athlete) {
      req.flash?.("error", "Athlete not found.");
      return res.redirect("/admin/athletes");
    }

    return res.render("admin/athlete_show", { title: `Athlete: ${athlete.fullName}`, athlete });
  } catch (e) {
    req.flash?.("error", "Database error loading athlete details.");
    return res.redirect("/admin/athletes");
  }
});

router.get("/admin/feedback/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      req.flash?.("error", "Invalid feedback id.");
      return res.redirect("/admin/feedback");
    }

    const [rows] = await pool.query(
      "SELECT id, name, email, message, response, responder_name AS responderName, responded_at AS respondedAt, created_at AS createdAt FROM feedback WHERE id = ? LIMIT 1",
      [id]
    );
    const feedback = rows[0];
    if (!feedback) {
      req.flash?.("error", "Feedback not found.");
      return res.redirect("/admin/feedback");
    }

    return res.render("admin/feedback_show", { title: "Feedback", feedback, form: {} });
  } catch (e) {
    req.flash?.("error", "Database error loading feedback.");
    return res.redirect("/admin/feedback");
  }
});

router.post("/admin/feedback/:id/respond", requireAuth, requireRole("admin"), async (req, res) => {
  const id = Number(req.params.id);
  const response = (req.body.response || "").trim();
  const responderName = res.locals.currentUser?.fullName || "Admin";

  if (!Number.isFinite(id)) {
    req.flash?.("error", "Invalid feedback id.");
    return res.redirect("/admin/feedback");
  }
  if (!response) {
    const [rows] = await pool.query(
      "SELECT id, name, email, message, response, responder_name AS responderName, responded_at AS respondedAt, created_at AS createdAt FROM feedback WHERE id = ? LIMIT 1",
      [id]
    );
    const feedback = rows[0];
    return res
      .status(400)
      .render("admin/feedback_show", { title: "Feedback", feedback, form: { response }, errors: [{ msg: "Response is required." }] });
  }

  try {
    await pool.query(
      "UPDATE feedback SET response = ?, responder_name = ?, responded_at = NOW() WHERE id = ?",
      [response, responderName, id]
    );
    req.flash?.("success", "Response saved.");
    return res.redirect(`/admin/feedback/${id}`);
  } catch (e) {
    req.flash?.("error", "Database error saving response.");
    return res.redirect("/admin/feedback");
  }
});

module.exports = router;

