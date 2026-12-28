
export const ENGINE_CONFIG = {
  name: "DAMMY VIBES CINEMA AI",
  engineId: "DV_CINEMA_ENGINE",
  version: "1.0.0",

  mode: "self-hosted-ready",

  // Our own backend endpoint.
  // We will connect this when the backend is ready.
  apiBaseUrl: "/api/cinema",

  endpoints: {
    health: "/health",
    generateScreenplay: "/screenplay",
    generateCharacters: "/characters",
    generateScenes: "/scenes",
    productionPlan: "/production-plan",
  },

  capabilities: {
    storyUnderstanding: true,
    screenplayWriting: true,
    characterDevelopment: true,
    scenePlanning: true,
    cinematicDirection: true,
    videoGeneration: false,
    voiceGeneration: false,
    filmEditing: false,
  },

  generation: {
    temperature: 0.8,
    maxTokens: 6000,
    timeout: 120000,
  },

  providers: {
    default: "self-hosted",
    allowExternalProviders: false,
  },
};

export function getCinemaEndpoint(endpoint) {
  const path = ENGINE_CONFIG.endpoints[endpoint];

  if (!path) {
    throw new Error(
      `Unknown Cinema AI endpoint: ${endpoint}`
    );
  }

  return `${ENGINE_CONFIG.apiBaseUrl}${path}`;
}

export function getEngineStatus() {
  return {
    name: ENGINE_CONFIG.name,
    version: ENGINE_CONFIG.version,
    mode: ENGINE_CONFIG.mode,
    provider: ENGINE_CONFIG.providers.default,
    connected: false,
    message: "Cinema AI backend is not connected yet.",
  };
}
