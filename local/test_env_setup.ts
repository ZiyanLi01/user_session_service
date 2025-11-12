import "./env";
import { ENV_VARS } from "../env_vars";
import { spawnSync } from "child_process";
import { existsSync } from "fs";

async function main() {
  if (
    existsSync(
      `${process.env.HOME}/.config/gcloud/application_default_credentials.json`,
    )
  ) {
    console.log("Application default credentials already exist.");
  } else {
    spawnSync("gcloud", ["auth", "application-default", "login"], {
      stdio: "inherit",
    });
  }
  spawnSync("gcloud", ["config", "set", "project", ENV_VARS.projectId], {
    stdio: "inherit",
  });
  spawnSync(
    "gcloud",
    [
      "spanner",
      "instances",
      "create",
      ENV_VARS.spannerInstanceId,
      `--config=${ENV_VARS.spannerRegion}`,
      `--description=${ENV_VARS.spannerInstanceId}`,
      "--edition=STANDARD",
      "--processing-units=100",
    ],
    { stdio: "inherit" },
  );
  spawnSync(
    "gcloud",
    [
      "spanner",
      "databases",
      "create",
      ENV_VARS.spannerDatabaseId,
      `--instance=${ENV_VARS.spannerInstanceId}`,
    ],
    { stdio: "inherit" },
  );
  spawnSync(
    "npx",
    [
      "spanage",
      "update",
      "db/ddl",
      "-p",
      ENV_VARS.projectId,
      "-i",
      ENV_VARS.spannerInstanceId,
      "-d",
      ENV_VARS.spannerDatabaseId,
    ],
    { stdio: "inherit" },
  );
/*
  spawnSync("cbt", [
    "-project",
    ENV_VARS.projectId,
    "createinstance",
    ENV_VARS.bigtableInstanceId,
    "Test instance",
    ENV_VARS.bigtableClusterId,
    ENV_VARS.bigtableZone,
    "1",
    "SSD",
  ]);
  spawnSync("cbt", [
    "-project",
    ENV_VARS.projectId,
    "-instance",
    ENV_VARS.bigtableInstanceId,
    "createtable",
    ENV_VARS.bigtableTableId,
  ]);
  spawnSync("cbt", [
    "-project",
    ENV_VARS.projectId,
    "-instance",
    ENV_VARS.bigtableInstanceId,
    "createfamily",
    ENV_VARS.bigtableTableId,
    "u:maxversions=1",
  ]);
  */
}

// Helper function to run commands with logging and error handling
function runCommand(command: string, args: string[]) {

  console.log(`\n>>> Running: ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, { encoding: "utf-8" });

  if (result.error) {
    console.error(`❌ Failed to run ${command}:`, result.error);
  }
  if (result.stderr && result.stderr.length > 0) {
    console.error(`⚠️ STDERR from ${command}:\n${result.stderr}`);
  }
  if (result.stdout && result.stdout.length > 0) {
    console.log(`✅ STDOUT from ${command}:\n${result.stdout}`);
  }

  if (result.status !== 0) {
    console.error(`❌ ${command} exited with code ${result.status}`);
  } else {
    console.log(`✅ ${command} finished successfully.`);
  }
}

console.log("\n=== Bigtable Setup ===");

runCommand("cbt", [
  "-project",
  ENV_VARS.projectId,
  "createinstance",
  ENV_VARS.bigtableInstanceId,
  "Test instance",
  ENV_VARS.bigtableClusterId,
  ENV_VARS.bigtableZone,
  "1",
  "SSD",
]);

runCommand("cbt", [
  "-project",
  ENV_VARS.projectId,
  "-instance",
  ENV_VARS.bigtableInstanceId,
  "createtable",
  ENV_VARS.bigtableTableId,
]);

runCommand("cbt", [
  "-project",
  ENV_VARS.projectId,
  "-instance",
  ENV_VARS.bigtableInstanceId,
  "createfamily",
  ENV_VARS.bigtableTableId,
  "u:maxversions=1",
]);

console.log("\n=== Bigtable Setup Complete ===");




main();
