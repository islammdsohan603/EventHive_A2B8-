import app from "./app";
import config from "./config";
import { initDataBase } from "./database/db";

const server = async () => {
  try {
    await initDataBase();

    app.listen(config.port, () => {
      console.log(`Server is Running on PORT ${config.port}`);
    });
  } catch (error) {
    console.error("Server Startup Failed:", error);

    process.exit(1);
  }
};

server();
