import assert from "node:assert/strict";
import {
  AI_GUARDRAIL,
  buildOpenAIRequest,
  consumeAIRateLimit,
  extractOpenAIText,
  resolveAIProvider,
} from "../src/lib/ai.server";

const openAI = resolveAIProvider({
  OPENAI_API_KEY: "test-openai-key",
  OPENAI_MODEL: "test-model",
  OPENAI_BASE_URL: "https://example.test/v1/",
});
assert.deepEqual(openAI, {
  name: "openai",
  apiKey: "test-openai-key",
  model: "test-model",
  endpoint: "https://example.test/v1/responses",
});

assert.throws(() => resolveAIProvider({}), /AI is not configured/);

const request = buildOpenAIRequest(
  [
    { role: "system", content: AI_GUARDRAIL },
    { role: "user", content: "Improve this CV summary." },
  ],
  { OPENAI_MODEL: "test-model", OPENAI_MAX_OUTPUT_TOKENS: "900" },
);
assert.equal(request.model, "test-model");
assert.equal(request.instructions, AI_GUARDRAIL);
assert.equal(request.input, "Improve this CV summary.");
assert.equal(request.max_output_tokens, 900);

assert.equal(
  extractOpenAIText({
    output: [
      {
        type: "message",
        content: [{ type: "output_text", text: "Professional CV content" }],
      },
    ],
  }),
  "Professional CV content",
);
assert.equal(extractOpenAIText({ output_text: "Direct output" }), "Direct output");
assert.equal(extractOpenAIText({ output: [] }), "");

const limiterEnvironment = {
  AI_RATE_LIMIT_MAX: "2",
  AI_RATE_LIMIT_WINDOW_MS: "10000",
};
const limiterKey = `validation-${Date.now()}`;
assert.equal(consumeAIRateLimit(limiterKey, 1_000, limiterEnvironment).remaining, 1);
assert.equal(consumeAIRateLimit(limiterKey, 1_001, limiterEnvironment).remaining, 0);
assert.throws(
  () => consumeAIRateLimit(limiterKey, 1_002, limiterEnvironment),
  /Too many AI requests/,
);
assert.equal(consumeAIRateLimit(limiterKey, 11_001, limiterEnvironment).remaining, 1);

console.log("AI provider, response parsing and rate-limit validation passed.");
