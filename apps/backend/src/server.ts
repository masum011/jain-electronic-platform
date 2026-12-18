import express from "express";
import cors from "cors";
import helmet from "helmet";
import "dotenv/config";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:5173",
    ],
  })
);

app.use(express.json());

app.get("/api/v1/health", (_req, res) => {
  res.json({
    success: true,
    message: "Jain Electronics API is running",
  });
});

const PORT = Number(process.env.PORT || 4000);

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});