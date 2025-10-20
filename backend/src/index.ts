import { Config } from "./config/config";
import { createApp } from "./app";
import { initDb } from "./db/init";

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
