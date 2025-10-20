import { userSeed, workOrderAssigneeSeed, workOrderSeed } from "./seeds";

import { getConnection } from "./db";

export async function initDb() {
  const dbo = await getConnection();

  await dbo.exec(`
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(255),
      email VARCHAR(255)
    );
    CREATE TABLE work_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(255),
      status VARCHAR(255) CHECK(status IN ('OPEN', 'CLOSED')) NOT NULL DEFAULT 'OPEN'
    );
    CREATE TABLE work_order_assignees (
      work_order_id INT NOT NULL,
      user_id INT NOT NULL,
      PRIMARY KEY(work_order_id, user_id),
      FOREIGN KEY(work_order_id) REFERENCES work_orders(id),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  await dbo.exec(`
    CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
    CREATE INDEX IF NOT EXISTS idx_assignees_work_order_id ON work_order_assignees(work_order_id);
    CREATE INDEX IF NOT EXISTS idx_assignees_user_id ON work_order_assignees(user_id);
  `);

  // Seed data
  const userStmt = await dbo.prepare("INSERT INTO users (id, name, email) VALUES (?, ?, ?)");
  for (const u of userSeed) await userStmt.run(u.id, u.name, u.email);
  await userStmt.finalize();

  const woStmt = await dbo.prepare("INSERT INTO work_orders (id, name, status) VALUES (?, ?, ?)");
  for (const w of workOrderSeed) await woStmt.run(w.id, w.name, w.status);
  await woStmt.finalize();

  const assigneeStmt = await dbo.prepare("INSERT INTO work_order_assignees (work_order_id, user_id) VALUES (?, ?)");
  for (const a of workOrderAssigneeSeed) await assigneeStmt.run(a.work_order_id, a.user_id);
  await assigneeStmt.finalize();
}
