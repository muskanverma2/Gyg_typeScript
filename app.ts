import express, { Request, Response } from "express";
import cors from "cors";
import routes from "./src/routes/v1";
const app = express();
app.use(cors());
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));
app.use("/v1", routes);
app.get("/", (req: Request, res: Response) => {
  res.send("🚀 Express Mongo API Running...");
});
export default app;
