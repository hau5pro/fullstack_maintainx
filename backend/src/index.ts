import { createApp } from "./app";
import { Config } from "./config/config";
import { initDb } from "./db/db";

initDb()
  .then(() => createApp())
  .then((app) => {
    console.info(`Server is running on http://localhost:${Config.port}`);
    app.listen(Config.port);
  })
  .catch((e) => {
    console.error("DB error occurred:", e);
    process.exit(1);
  });
