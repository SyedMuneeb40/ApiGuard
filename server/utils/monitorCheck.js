import { isMatched } from "./matchResponses.js";

export function getMonitorCheckFailures({
  monitor,
  status,
  responseTime,
  responseData,
}) {
  const failures = [];
  if (status !== monitor.expectedStatus) {
    failures.push(
      `Expected status ${monitor.expectedStatus}, received ${status}.`,
    );
  }
  if (responseTime > monitor.maxResponseTime) {
    failures.push(
      `Response time ${responseTime}ms exceeded ${monitor.maxResponseTime}ms.`,
    );
  }
  if (!isMatched(monitor.sampleResponse, JSON.stringify(responseData))) {
    failures.push("Response schema does not match the expected schema.");
  }
  return failures;
}
