import { after, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import "../server/config/envConfig.js";

const { createChunksFromTempFile } = await import(
  "../server/service/knowledgeChunksService.js"
);
const { getMonitorCheckFailures } = await import(
  "../server/utils/monitorCheck.js"
);
const streamToBuffer = (await import("../server/utils/streamToBuffer.js"))
  .default;
const { buildLoginProjectData } = await import(
  "../server/utils/buildLoginProjectData.js"
);
const mongoose = (await import("mongoose")).default;
const { loginAuth } = await import("../server/collection/discriminatorModels.js");

const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "apiguard-test-"));
after(async () => {
  await fs.rm(tempDirectory, { recursive: true, force: true });
});

test("monitor check passes when status, response time, and response schema match", () => {
  const monitor = {
    expectedStatus: 200,
    maxResponseTime: 500,
    sampleResponse: '{"healthy":true}',
  };

  assert.deepEqual(
    getMonitorCheckFailures({
      monitor,
      status: 200,
      responseTime: 50,
      responseData: { healthy: true },
    }),
    [],
  );
});

test("monitor check reports every failed condition", () => {
  const failures = getMonitorCheckFailures({
    monitor: {
      expectedStatus: 200,
      maxResponseTime: 20,
      sampleResponse: '{"healthy":true}',
    },
    status: 503,
    responseTime: 25,
    responseData: { ready: false },
  });

  assert.equal(failures.length, 3);
  assert.match(failures[0], /Expected status 200, received 503/);
  assert.match(failures[1], /exceeded 20ms/);
  assert.match(failures[2], /schema/);
});

test("text document chunking splits long text into bounded chunks", async () => {
  const filePath = path.join(tempDirectory, "long.txt");
  const content = Array.from({ length: 1500 }, (_, index) => `word${index}`).join(
    " ",
  );
  await fs.writeFile(filePath, content);

  const chunks = await createChunksFromTempFile({ tempFilePath: filePath });

  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.pageContent.length <= 1000));
  assert.ok(chunks.some((chunk) => chunk.pageContent.includes("word1499")));
});

test("document chunking rejects unsupported file types", async () => {
  await assert.rejects(
    createChunksFromTempFile({
      tempFilePath: path.join(tempDirectory, "unsupported.exe"),
    }),
    /Unsupported file type/,
  );
});

test("R2 response bodies are converted to a Buffer", async () => {
  const result = await streamToBuffer({
    Body: {
      transformToByteArray: async () => Uint8Array.from([65, 80, 73]),
    },
  });

  assert.ok(Buffer.isBuffer(result));
  assert.equal(result.toString("utf8"), "API");
});

test("login project data maps credentials and satisfies the login schema", async () => {
  const projectData = buildLoginProjectData({
    userId: new mongoose.Types.ObjectId(),
    baseUrl: "https://api.example.com",
    name: "Example API",
    loginUrl: "/auth/login",
    usernameField: "test@example.com",
    passwordField: "test-password",
    usernameKey: "email",
    passwordKey: "password",
    tokenPath: "data.accessToken",
  });

  assert.equal(projectData.auth, "login");
  assert.equal(projectData.usernameKey, "email");
  assert.equal(projectData.passwordKey, "password");
  assert.deepEqual(projectData.encryptedSecret, [
    "test@example.com",
    "test-password",
  ]);
  const project = new loginAuth(projectData);
  await project.validate();
});
