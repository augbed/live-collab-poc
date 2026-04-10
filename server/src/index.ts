import express from "express";

async function main() {
  const app = express();
  const port = 3000;

  app.get("/", (_req, res) => {
    res.send("Hello World!");
  });

  app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
  });
}

main().catch((err) => {
  console.log("fatal error", err);
  process.exit(1);
});
