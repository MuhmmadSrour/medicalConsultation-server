import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { dirname } from "path";
import { fileURLToPath } from "url";
import { mainConfig } from "./config/mainConfig";
import startServer from "./config/serverConnect";
import { routes } from "./routes/routes";
import { setupSocket } from "./socket";
export const server = express();
const filename = fileURLToPath(import.meta.url);
export const DIRNAME = dirname(filename);
const httpServer = createServer(server);
const io = setupSocket(httpServer);
mainConfig(server);

routes(server);

startServer(httpServer);
