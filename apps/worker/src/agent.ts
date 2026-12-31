import { Agent } from "agents";

export interface Env {
  GITHUB_TOKEN?: string;
  JARVIS_AGENT: DurableObjectNamespace;
}

export interface JarvisState {
  status: "ready";
  version: "0.1.0";
}

export class JarvisAgent extends Agent<Env, JarvisState> {
  initialState: JarvisState = {
    status: "ready",
    version: "0.1.0"
  };

  async getStatus() {
    return {
      name: "JARVIS",
      ...this.state,
      safety: {
        writeOperationsEnabled: false,
        humanApprovalRequired: true
      }
    };
  }
}
