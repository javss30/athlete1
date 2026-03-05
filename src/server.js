require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");

const { pool } = require("./services/db");
const { flashMiddleware } = require("./services/flash");
const { attachCurrentUser } = require("./middleware/auth");

const authRoutes = require("./routes/auth");
const athleteRoutes = require("./routes/athletes");
const workoutRoutes = require("./routes/workouts");
const feedbackRoutes = require("./routes/feedback");
const adminRoutes = require("./routes/admin");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, "public")));

app.use(
  session({
    name: "athlete.sid",
    secret: process.env.SESSION_SECRET || "dev-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 1000 * 60 * 60 * 6
    }
  })
);

app.use(flashMiddleware);
app.use(attachCurrentUser);

app.get("/", (req, res) => {
  res.render("home", { title: "Home" });
});

app.get("/health", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS ok");
    res.json({ ok: true, db: rows?.[0]?.ok === 1 });
  } catch (e) {
    res.status(500).json({ ok: false, error: "DB not reachable" });
  }
});

app.use(authRoutes);
app.use(athleteRoutes);
app.use(workoutRoutes);
app.use(feedbackRoutes);
app.use(adminRoutes);

app.use((req, res) => {
  res.status(404).render("404", { title: "Not found" });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on http://localhost:${port}`);
});

