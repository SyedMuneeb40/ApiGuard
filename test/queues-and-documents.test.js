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
const {
  cosineSimilarity,
  rankRelevantChunks,
  parseIncidentSolution,
} = await import("../server/utils/incidentAnalysis.js");
const { buildIncidentEmail } = await import(
  "../server/service/emailService.js"
);
const streamToBuffer = (await import("../server/utils/streamToBuffer.js"))
  .default;
const { buildLoginProjectData } = await import(
  "../server/utils/buildLoginProjectData.js"
);
const mongoose = (await import("mongoose")).default;
const { loginAuth } = await import("../server/collection/discriminatorModels.js");
const Check = (await import("../server/collection/check.js")).default;
const Incident = (await import("../server/collection/incident.js")).default;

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

test("incident knowledge search ranks only sufficiently similar chunks", () => {
  const chunks = [
    { text: "same direction", embeddings: [1, 0] },
    { text: "close direction", embeddings: [0.8, 0.6] },
    { text: "unrelated", embeddings: [0, 1] },
    { text: "invalid dimension", embeddings: [1, 0, 0] },
  ];

  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.deepEqual(
    rankRelevantChunks({
      queryEmbedding: [1, 0],
      chunks,
      minimumSimilarity: 0.25,
    }).map(({ chunk }) => chunk.text),
    ["same direction", "close direction"],
  );
});

test("incident solution parsing validates actionable output and citations", () => {
  assert.deepEqual(
    parseIncidentSolution(
      JSON.stringify({
        explanation: "The API returned an unexpected status.",
        solution: ["Check the service health and its upstream dependency."],
        sourceReferences: ["S1", "S1"],
      }),
    ),
    {
      explanation: "The API returned an unexpected status.",
      solution: ["Check the service health and its upstream dependency."],
      sourceReferences: ["S1"],
    },
  );
  assert.throws(
    () =>
      parseIncidentSolution(
        '{"explanation":"Failure","solution":[],"sourceReferences":[]}',
      ),
    /incomplete incident solution/,
  );
  assert.throws(
    () => parseIncidentSolution("not json"),
    /invalid incident solution format/,
  );
});

test("incident email renders actionable text and safely escapes dynamic HTML", () => {
  const message = buildIncidentEmail({
    incident: {
      httpStatus: 503,
      createdAt: new Date("2026-01-02T03:04:05.000Z"),
      failures: ["<service> returned 503"],
      aiSolution: ["Restart the API worker."],
      aiSource: [{ fileName: "operations & recovery.md" }],
    },
    monitor: {
      name: "<img src=x onerror=alert(1)>",
      method: "GET",
      path: "/health?token=private",
    },
    projectName: "Payments <prod>",
  });

  assert.match(message.subject, /API down/);
  assert.match(message.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(message.html, /Payments &lt;prod&gt;/);
  assert.match(message.html, /operations &amp; recovery\.md/);
  assert.doesNotMatch(message.html, /token=private|<img src=x/);
  assert.match(message.text, /HTTP 503/);
  assert.match(message.text, /Restart the API worker\./);
  assert.match(message.text, /operations & recovery\.md/);
});

test("check and incident records preserve ownership and network-failure status", async () => {
  const userId = new mongoose.Types.ObjectId();
  const projectId = new mongoose.Types.ObjectId();
  const monitorId = new mongoose.Types.ObjectId();
  const checkId = new mongoose.Types.ObjectId();
  const documentId = new mongoose.Types.ObjectId();
  const chunkId = new mongoose.Types.ObjectId();

  await assert.doesNotReject(
    new Check({
      userId,
      projectId,
      monitorId,
      passed: false,
      httpStatus: null,
      responseTime: 25,
      failures: ["Connection refused"],
    }).validate(),
  );
  await assert.doesNotReject(
    new Incident({
      userId,
      projectId,
      monitorId,
      checkId,
      status: "open",
      httpStatus: null,
      aiSource: [
        {
          documentId,
          chunkId,
          fileName: "operations.md",
          similarity: 0.91,
          excerpt: "Restart the API worker.",
        },
      ],
    }).validate(),
  );
  const incident = new Incident({
    userId,
    projectId,
    monitorId,
    checkId,
    status: "open",
  });
  assert.equal(incident.alertStatus, "pending");
  await assert.doesNotReject(incident.validate());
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
