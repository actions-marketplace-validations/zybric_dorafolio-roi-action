import { randomBytes } from "node:crypto";
import { appendFileSync } from "node:fs";

import {
  escapeGitHubCommandProperty,
  escapeGitHubCommandValue,
} from "./utils.mjs";

export const readActionInput = (name, env = process.env) => {
  const key = `INPUT_${name.replaceAll(" ", "_").toUpperCase()}`;

  return (env[key] ?? "").trim();
};

const formatAnnotationProps = ({ file, line, title } = {}) => {
  const parts = [];

  if (file) {
    parts.push(`file=${escapeGitHubCommandProperty(file)}`);
  }

  if (typeof line === "number" && line > 0) {
    parts.push(`line=${line}`);
  }

  if (title) {
    parts.push(`title=${escapeGitHubCommandProperty(title)}`);
  }

  return parts.length > 0 ? ` ${parts.join(",")}` : "";
};

const sanitizeLogLine = (value) => {
  let sanitized = "";

  for (const ch of String(value ?? "")) {
    const code = ch.codePointAt(0) ?? 0;

    if (code === 0x0a || code === 0x0d || code === 0x09) {
      sanitized += " ";
    } else if (code >= 0x20 && code !== 0x7f) {
      sanitized += ch;
    }
  }

  return sanitized;
};

export const createGitHubIO = ({
  env = process.env,
  stderr = process.stderr,
  stdout = process.stdout,
} = {}) => {
  const info = (message) => {
    stdout.write(`${sanitizeLogLine(message)}\n`);
  };

  const notice = (message, props) => {
    stdout.write(
      `::notice${formatAnnotationProps(props)}::${escapeGitHubCommandValue(message)}\n`
    );
  };

  const warning = (message, props) => {
    stdout.write(
      `::warning${formatAnnotationProps(props)}::${escapeGitHubCommandValue(message)}\n`
    );
  };

  const error = (message, props) => {
    stdout.write(
      `::error${formatAnnotationProps(props)}::${escapeGitHubCommandValue(message)}\n`
    );
  };

  const setOutput = (name, value) => {
    const safeValue = String(value ?? "");
    const outputFile = env.GITHUB_OUTPUT;

    if (!outputFile) {
      return;
    }

    let delimiter = `ghadelimiter_${randomBytes(16).toString("hex")}`;

    while (safeValue.includes(delimiter)) {
      delimiter = `ghadelimiter_${randomBytes(16).toString("hex")}`;
    }

    appendFileSync(
      outputFile,
      `${name}<<${delimiter}\n${safeValue}\n${delimiter}\n`,
      "utf-8"
    );
  };

  const writeStepSummary = (markdown) => {
    const summaryFile = env.GITHUB_STEP_SUMMARY;

    if (!summaryFile) {
      return;
    }

    appendFileSync(summaryFile, String(markdown ?? ""), "utf-8");
  };

  const logStderr = (message) => {
    stderr.write(`${String(message ?? "")}\n`);
  };

  return {
    error,
    info,
    logStderr,
    notice,
    setOutput,
    warning,
    writeStepSummary,
  };
};
