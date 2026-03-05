import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("ramadan.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    is_default INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS daily_logs (
    day_number INTEGER,
    task_id INTEGER,
    status INTEGER DEFAULT 0, -- 0: not done, 1: done
    PRIMARY KEY (day_number, task_id)
  );

  CREATE TABLE IF NOT EXISTS quotes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    author TEXT NOT NULL,
    category TEXT
  );
`);

// Seed Initial Tasks if empty
const taskCount = db.prepare("SELECT COUNT(*) as count FROM tasks").get() as { count: number };
if (taskCount.count === 0) {
  const defaultTasks = [
    "الصلوات الخمس في جماعة",
    "قيام الليل",
    "صلاة الضحى",
    "قراءة جزء من القرآن",
    "الأذكار (الصباح والمساء)"
  ];
  const insertTask = db.prepare("INSERT INTO tasks (name, is_default) VALUES (?, 1)");
  defaultTasks.forEach(name => insertTask.run(name));
}

// Seed Quotes if empty
const quoteCount = db.prepare("SELECT COUNT(*) as count FROM quotes").get() as { count: number };
if (quoteCount.count === 0) {
  const initialQuotes = [
    { text: "يَا أَيُّهَا الَّذِينَ آمَنُوا اصْبِرُوا وَصَابِرُوا وَرَابِطُوا", author: "القرآن الكريم", category: "الصبر" },
    { text: "إنما الأجر على قدر المشقة", author: "حديث شريف", category: "التحفيز" },
    { text: "من لم يخب في أول ليلة من رمضان، لم يخب في آخره", author: "سفيان الثوري", category: "الثبات" },
    { text: "العمل عبادة، والمكافح في رزقه له أجر المجاهد", author: "أقوال التابعين", category: "العمل" },
    { text: "اصبر يا براء، فإنما هي أيام معدودات، والعاقبة للمتقين", author: "رسالة تحفيزية", category: "خاص" }
  ];
  const insertQuote = db.prepare("INSERT INTO quotes (text, author, category) VALUES (?, ?, ?)");
  initialQuotes.forEach(q => insertQuote.run(q.text, q.author, q.category));
}

// Logic for first 10 days: Mark as 100% complete if not already logged
const tasks = db.prepare("SELECT id FROM tasks").all() as { id: number }[];
for (let day = 1; day <= 10; day++) {
  tasks.forEach(task => {
    db.prepare("INSERT OR IGNORE INTO daily_logs (day_number, task_id, status) VALUES (?, ?, 1)").run(day, task.id);
  });
}

async function startServer() {
  console.log("Starting server...");
  const app = express();
  app.use(express.json());

  // Logging middleware
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  // API Routes
  app.get("/api/tasks", (req, res) => {
    try {
      const tasks = db.prepare("SELECT * FROM tasks").all();
      res.json(tasks);
    } catch (e) {
      console.error("Error in /api/tasks:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/tasks", (req, res) => {
    try {
      const { name } = req.body;
      const info = db.prepare("INSERT INTO tasks (name) VALUES (?)").run(name);
      res.json({ id: info.lastInsertRowid, name });
    } catch (e) {
      console.error("Error in POST /api/tasks:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/tasks/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);
      db.prepare("DELETE FROM daily_logs WHERE task_id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e) {
      console.error("Error in DELETE /api/tasks:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.get("/api/logs/:day", (req, res) => {
    try {
      const day = parseInt(req.params.day);
      const logs = db.prepare(`
        SELECT t.id as task_id, t.name, COALESCE(l.status, 0) as status
        FROM tasks t
        LEFT JOIN daily_logs l ON t.id = l.task_id AND l.day_number = ?
      `).all(day);
      res.json(logs);
    } catch (e) {
      console.error("Error in /api/logs/:day:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/logs", (req, res) => {
    try {
      const { day, taskId, status } = req.body;
      db.prepare(`
        INSERT INTO daily_logs (day_number, task_id, status)
        VALUES (?, ?, ?)
        ON CONFLICT(day_number, task_id) DO UPDATE SET status = excluded.status
      `).run(day, taskId, status ? 1 : 0);
      res.json({ success: true });
    } catch (e) {
      console.error("Error in POST /api/logs:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.get("/api/stats", (req, res) => {
    try {
      const totalTasks = db.prepare("SELECT COUNT(*) as count FROM tasks").get() as { count: number };
      const stats = db.prepare(`
        SELECT day_number, SUM(status) as completed
        FROM daily_logs
        GROUP BY day_number
      `).all() as { day_number: number, completed: number }[];
      
      res.json({
        totalTasks: totalTasks.count,
        dailyStats: stats
      });
    } catch (e) {
      console.error("Error in /api/stats:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.get("/api/quote", (req, res) => {
    try {
      const quote = db.prepare("SELECT * FROM quotes ORDER BY RANDOM() LIMIT 1").get();
      res.json(quote);
    } catch (e) {
      console.error("Error in /api/quote:", e);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // 404 for API routes
  app.all("/api/*", (req, res) => {
    console.log(`404 API: ${req.url}`);
    res.status(404).json({ error: "API route not found" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
