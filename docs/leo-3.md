# Lernio LEO 3.0 — implementation checkpoint

## Baseline (production audit)

- Vercel reports production on release revision `04d61dd63087fcfdff007ea83b5245b7e8fa2abc`, branch `release/lernio-study-upgrade-20261219`. GitHub `main` was `a934733a71d0eff9fafc0605ac2e7fe48d21e75e`; the existing tutor routes/provider and rate limiter matched production byte-for-byte at that check.
- The visible tutor uses `POST /api/tutor/chat/stream`, which previously called Groq directly and chose one of two configured/default model IDs. The compatibility JSON route also used Groq, via a different adapter. Merely changing one API route would not repair the actual tutor screen.
- Course retrieval, student authorization, session history, citations and XP already existed. The streaming route did not pass the signed-in student’s allowed subject IDs into retrieval, and it could make an ephemeral answer after a persistence failure. The new branch tightens that path.
- Previous reported model rejection is consistent with the repo’s fixed legacy names. The owner’s currently configured free-tier credential/model entitlement was **not** probed; provider catalog results do not prove entitlement.

## What is implemented

1. One capability-aware inference gateway used by the real tutor stream, compatibility chat, grading and hints. Quick requests prefer eligible Groq; harder work prefers eligible Gemini. Fallback only selects models whose configured capabilities satisfy the request. The gateway isolates project secrets to server-side headers, uses fixed allowlisted provider hosts, does not log raw provider responses, and aborts bounded attempts.
2. Real SSE from Groq and Gemini, translated into the existing NDJSON UI contract. Failover is allowed only before student-visible text. On interruption the student prompt stays saved, a partial answer is labelled and never becomes a successful replay, and a retry can reuse the same request ID. A shared database-backed lease limits overlapping retry attempts.
3. Verified-model discovery against credentialed provider model-list APIs, conservative token budgeting, per-model request/minute, token/minute, and request/day reservation via the existing shared database limiter. Quota/health selects a compatible alternative; an in-process model breaker is supplementary to the durable counters. Estimates are not treated as provider-reported tokens.
4. Provider-independent academic/context ownership. Streaming scope checks constrain retrieval; quick greetings skip unnecessary retrieval; bounded chunks preserve citation order. Direct lab-open requests resolve through an exact allowlist without using an AI provider. A “still confused” message changes the teaching approach rather than repeating the previous one.
5. Explicit saved language, depth and example preferences, exposed only when the new tutor is enabled. An opt-in permits using a qualitative summary of verified, same-student mastery for the current topic; no grades, account identifiers, or full records are sent for that setting. Preferences can be cleared. No automatic retention of sensitive or free-form inferred information was added.

## Configuration and safe rollout

1. Use a dedicated free-tier project/key per provider. Review the actual plan, quota windows and data-use settings in the respective console. Do not enable billing when testing the free-only requirement. No code can guarantee the operator’s account has billing disabled; the application uses only the operator-reviewed registry, never pays for model discovery or auto-selects public-list models.
2. Set `GROQ_API_KEY` and `GEMINI_API_KEY` as protected, server-side variables. In `LEO_FREE_MODEL_REGISTRY` provide a JSON array of model records using this schema: `{provider,id,tier,supportsImage,supportsJson,contextTokens,maxOutputTokens,rpm,rpd,tpm}`. `provider` is `groq` or `gemini`; `tier` is `instant`, `standard`, or `deep`. Provider IDs and limits must be confirmed in that dedicated project. Assign both providers a compatible `deep` model only if verified; otherwise a deep request truthfully reports unavailability instead of silently using an incapable model.
3. Apply the additive TutorPreference migration through the existing migration workflow in an isolated preview database. No existing rows are rewritten. Then enable `LEO_GATEWAY_ENABLED=true` in preview and exercise the signed-in tutor. Use minimal non-personal smoke-test prompts. Check preview and live entitlement before any production promotion.
4. Roll back application behavior by disabling `LEO_GATEWAY_ENABLED` or rolling back the deployment. There is no need to drop the new table; preserving it avoids undoing student choices. Legacy Groq audio/model configuration remains separate.

Provider references: [Gemini model API](https://ai.google.dev/api/models), [Gemini pricing and data-use tiers](https://ai.google.dev/gemini-api/docs/pricing), [Groq model catalog](https://console.groq.com/docs/models), [Groq rate limits](https://console.groq.com/docs/rate-limits).

## Still outside this checkpoint

Comprehensive multi-layer episodic/semantic memory and consolidation, exact quiz/flashcard/planner/viva writes and confirmation policies, general file upload UX, production free-tier benchmarking, portfolio-wide desktop/mobile preview evidence, and hosted preview/deployment. The gateway supports capability-checked image requests internally, but this change does not expose a tutor image upload feature. No model usage, paid infrastructure, production migration, or deploy was performed on the owner’s behalf. The actual test results are recorded separately in the verification notes.
