import "./server/config/envConfig.js";

import app from "./app.js";
import { dbConnect } from "./server/config/dbConfig.js";

const PORT = process.env.PORT || 3030;

await dbConnect();

await import("./server/worker/monitorWorker.js");
await import("./server/worker/documentWorker.js");

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
