import { initializeBugReports } from "./bug-reports";
import { initializeCollections } from "./collections";
import { buildApi } from "./app";
import { client } from "./db";
const app = buildApi();
app.addHook("onClose", () => client.end());
await initializeCollections();
await initializeBugReports(app);
await app.listen({ port: 4000, host: process.env.API_HOST ?? "127.0.0.1" });
