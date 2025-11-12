import { CLUSTER_ENV_VARS, ClusterEnvVars } from "@phading/cluster/env_vars";

export interface EnvVars extends ClusterEnvVars {
  spannerDatabaseId?: string;
  spannerInstanceId?: string;
  bigtableInstanceId?: string;
  bigtableTableId?: string;
  sessionSecretKeyFile?: string;
  releaseServiceName?: string;
  port?: number;
  builderAccount?: string;
  serviceAccount?: string;
  replicas?: number;
  cpu?: string;
  memory?: string;
}

//export let ENV_VARS: EnvVars = CLUSTER_ENV_VARS;

export interface EnvVars extends ClusterEnvVars {
  spannerDatabaseId?: string;
  spannerInstanceId?: string;
  bigtableInstanceId?: string;
  bigtableTableId?: string;
  bigtableClusterId?: string;
  bigtableZone?: string;
  sessionSecretKeyFile?: string;
  releaseServiceName?: string;
  port?: number;
  builderAccount?: string;
  serviceAccount?: string;
  replicas?: number;
  cpu?: string;
  memory?: string;
}

// for local test_env_setup.ts
let localEnvVars: EnvVars = {
  ...CLUSTER_ENV_VARS,

  // Local GCP project
  projectId: "phading-dev",

  // Spanner config
  spannerInstanceId: "test",
  spannerDatabaseId: "user-session-db",

  // Bigtable config (names must meet GCP rules)
  bigtableInstanceId: "test-bigtable",
  bigtableClusterId: "test-cluster",
  bigtableZone: "us-central1-a",
  bigtableTableId: "user-session-table",
};

// for production
export let ENV_VARS: EnvVars =
  process.env.NODE_ENV === "production" ? CLUSTER_ENV_VARS : localEnvVars;
