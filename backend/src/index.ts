import { createApp } from "./app";
import { initDb } from "./db/db";

initDb()
  .then(() => createApp())
  .then((app) => {
    console.info("Server is running on http://localhost:4000");
    app.listen(4000);
  })
  .catch((e) => {
    console.error("DB error occurred:", e);
    process.exit(1);
  });
