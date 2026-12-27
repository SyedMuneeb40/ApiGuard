import nodemailer from "nodemailer";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function redactFailure(value) {
  return String(value)
    .replace(/https?:\/\/\S+/gi, "[target URL]")
    .replace(
      /(authorization|token|api[-_]?key|password)(["'\s:=]+)[^,\s"'&]+/gi,
      "$1$2[redacted]",
    );
}

function getDashboardUrl() {
  try {
    const url = new URL(process.env.FRONTEND_URL);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    url.username = "";
    url.password = "";
    return url.toString();
  } catch {
    return null;
  }
}

export function buildIncidentEmail({ incident, monitor, projectName }) {
  const monitorName = String(monitor.name || "API monitor")
    .replace(/[\r\n]/g, " ")
    .slice(0, 100);
  const requestPath = String(monitor.path || "/").split(/[?#]/, 1)[0];
  const httpStatus =
    incident.httpStatus === null || incident.httpStatus === undefined
      ? "No HTTP response"
      : `HTTP ${incident.httpStatus}`;
  const checkedAt = new Date(incident.createdAt || Date.now()).toISOString();
  const failures = (incident.failures || []).map(redactFailure);
  const dashboardUrl = getDashboardUrl();
  const solution = (incident.aiSolution || []).map(String);
  const sourceNames = [
    ...new Set((incident.aiSource || []).map((source) => source.fileName)),
  ];
  const safe = {
    monitorName: escapeHtml(monitorName),
    projectName: escapeHtml(projectName || "Your project"),
    method: escapeHtml(monitor.method || "API"),
    requestPath: escapeHtml(requestPath),
    httpStatus: escapeHtml(httpStatus),
    checkedAt: escapeHtml(checkedAt),
  };
  const failureText = failures.length
    ? failures.map((failure) => `- ${failure}`).join("\n")
    : "- The monitor check failed.";
  const solutionText = solution.length
    ? solution.map((step, index) => `${index + 1}. ${step}`).join("\n")
    : "Open ApiGuard to review the incident and its analysis status.";
  const sourceText = sourceNames.length
    ? `\nDocumentation sources: ${sourceNames.join(", ")}`
    : "";
  const safeFailures = failures.length
    ? failures
        .map(
          (failure) =>
            `<li style="margin:0 0 8px;color:#fecaca;line-height:1.6;">${escapeHtml(failure)}</li>`,
        )
        .join("")
    : '<li style="color:#fecaca;line-height:1.6;">The monitor check failed.</li>';
  const safeSolution = solution.length
    ? solution
        .map(
          (step) =>
            `<li style="margin:0 0 9px;color:#dbeafe;line-height:1.6;">${escapeHtml(step)}</li>`,
        )
        .join("")
    : '<li style="color:#dbeafe;line-height:1.6;">Open the incident in ApiGuard to review its analysis status.</li>';
  const safeSources = sourceNames.length
    ? `<p style="margin:12px 0 0;color:#94a3b8;font-size:12px;line-height:1.6;">Grounded in: ${sourceNames.map(escapeHtml).join(", ")}</p>`
    : "";
  const dashboardButton = dashboardUrl
    ? `<a href="${escapeHtml(dashboardUrl)}" style="display:inline-block;background:#14b8a6;background-image:linear-gradient(110deg,#14b8a6,#6366f1);color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 22px;border-radius:8px;">Open ApiGuard</a>`
    : "";

  return {
    subject: `[ApiGuard Alert] API down: ${monitorName}`,
    text: [
      "APIGUARD // INCIDENT ALERT",
      `${monitorName} is failing or down.`,
      `Project: ${projectName || "Your project"}`,
      `Endpoint: ${monitor.method || "API"} ${requestPath}`,
      `Result: ${httpStatus}`,
      `Detected: ${checkedAt}`,
      "",
      "Failure details:",
      failureText,
      "",
      "Recommended next steps:",
      solutionText,
      sourceText,
      dashboardUrl ? `\nOpen ApiGuard: ${dashboardUrl}` : "",
      "",
      "You are receiving this alert because you own this monitored project.",
    ]
      .filter(Boolean)
      .join("\n"),
    html: `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ApiGuard incident alert</title>
</head>
<body style="margin:0;padding:28px 12px;background-color:#080d1a;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0;direction:ltr;text-align:left;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr><td align="center">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#101827;border:1px solid #263449;border-radius:16px;overflow:hidden;">
        <tr><td style="height:5px;background-color:#14b8a6;background-image:linear-gradient(90deg,#14b8a6,#6366f1,#a855f7);"></td></tr>
        <tr><td style="padding:25px 30px 10px;">
          <span style="font-size:13px;font-weight:700;letter-spacing:2px;color:#5eead4;">APIGUARD</span>
          <span style="float:right;padding:6px 10px;border:1px solid #7f1d1d;border-radius:20px;background:#35151f;color:#fda4af;font-size:10px;font-weight:700;letter-spacing:1px;">INCIDENT OPEN</span>
        </td></tr>
        <tr><td style="padding:17px 30px 7px;">
          <p style="margin:0 0 10px;color:#fb7185;font-size:11px;font-weight:700;letter-spacing:1.8px;">MONITORING ALERT / ACTION REQUIRED</p>
          <h1 style="margin:0;color:#f8fafc;font-size:25px;line-height:1.3;font-weight:700;">API availability compromised</h1>
          <p style="margin:12px 0 0;color:#a7b4c8;font-size:14px;line-height:1.7;">${safe.monitorName} is failing its health check. An incident has been opened for your project.</p>
        </td></tr>
        <tr><td style="padding:20px 30px 8px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #263449;border-radius:10px;background:#0b1220;">
            <tr><td style="padding:14px 16px;border-bottom:1px solid #263449;">
              <span style="display:block;color:#718096;font-size:10px;font-weight:700;letter-spacing:1.3px;">PROJECT</span>
              <span style="display:block;margin-top:5px;color:#e2e8f0;font-size:14px;">${safe.projectName}</span>
            </td></tr>
            <tr><td style="padding:14px 16px;border-bottom:1px solid #263449;">
              <span style="display:block;color:#718096;font-size:10px;font-weight:700;letter-spacing:1.3px;">ENDPOINT</span>
              <span style="display:block;margin-top:5px;color:#c4b5fd;font-family:Consolas,monospace;font-size:13px;">${safe.method} ${safe.requestPath}</span>
            </td></tr>
            <tr><td style="padding:14px 16px;border-bottom:1px solid #263449;">
              <span style="display:block;color:#718096;font-size:10px;font-weight:700;letter-spacing:1.3px;">CHECK RESULT</span>
              <span style="display:block;margin-top:5px;color:#fda4af;font-size:15px;font-weight:700;">${safe.httpStatus}</span>
            </td></tr>
            <tr><td style="padding:14px 16px;">
              <span style="display:block;color:#718096;font-size:10px;font-weight:700;letter-spacing:1.3px;">DETECTED AT (UTC)</span>
              <span style="display:block;margin-top:5px;color:#cbd5e1;font-size:13px;">${safe.checkedAt}</span>
            </td></tr>
          </table>
        </td></tr>
        <tr><td style="padding:18px 30px 4px;">
          <h2 style="margin:0 0 10px;color:#f8fafc;font-size:14px;">Failure details</h2>
          <ul style="margin:0;padding:0 0 0 19px;">${safeFailures}</ul>
        </td></tr>
        <tr><td style="padding:18px 30px 12px;">
          <h2 style="margin:0 0 10px;color:#f8fafc;font-size:14px;">Recommended next steps</h2>
          <ol style="margin:0;padding:0 0 0 20px;">${safeSolution}</ol>
          ${safeSources}
        </td></tr>
        ${
          dashboardButton
            ? `<tr><td style="padding:12px 30px 28px;">${dashboardButton}</td></tr>`
            : ""
        }
        <tr><td style="padding:17px 30px;background-color:#0b1220;border-top:1px solid #263449;">
          <p style="margin:0;color:#718096;font-size:11px;line-height:1.7;">This automated alert was sent because you own this monitored project. ApiGuard will update the incident when the monitor recovers.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  };
}

export async function sendIncidentAlert({
  recipient,
  incident,
  monitor,
  projectName,
}) {
  const host = process.env.EMAIL_HOST?.trim();
  const port = Number(process.env.EMAIL_PORT);
  const sender = process.env.USER_GMAIL?.trim();
  const password = process.env.APP_PASSWORD?.trim();
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("EMAIL_HOST and a valid EMAIL_PORT are required for alerts.");
  }
  if (!sender || !password) {
    throw new Error("USER_GMAIL and APP_PASSWORD are required for alerts.");
  }
  if (typeof recipient !== "string" || recipient.trim() === "") {
    throw new Error("The incident owner does not have a valid email address.");
  }

  const message = buildIncidentEmail({ incident, monitor, projectName });
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user: sender, pass: password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  return transporter.sendMail({
    from: { name: "ApiGuard Alerts", address: sender },
    to: recipient,
    ...message,
  });
}
