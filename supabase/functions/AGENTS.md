# Edge functions

- Response schemas sent to Gemini go through `esquemaParaGemini` in `_shared/gemini-openai-compat.ts`, because Gemini rejects the whole request (400) on OpenAI-only keys such as `additionalProperties`/`strict`.
- Screens calling a function read the server message with `motivoFalhaFuncao` (`src/lib`), since `invoke` hides the body of non-2xx answers.
- Every AI call goes through `geminiChatCompletionsFetch` and passes the caller's `authHeader` in `_ai_usage`: that single gate picks the office Gemini or the caller's personal provider (`_shared/ia-pessoal.ts`, adapters in `_shared/ia-provedores.ts`), so no function reads a provider key itself. Cron/service calls stay on the office key, and a personal failure returns an error instead of falling back, so office quota is never spent silently.
- Personal AI keys live only in `ia_pessoal_usuario` (AES-GCM via `IA_PESSOAL_ENCRYPTION_KEY`, service-role access, no RLS policy on purpose) and are written only by the `ia-pessoal` function for the caller's own row; the key never returns to the browser, logs or error text.
- Personal AI failures are recorded in `ia_pessoal_usuario.ultimo_erro`; the browser fires `jc-funcao-falhou` on any failed function call and `AvisoFalhaIaPessoal` shows the recorded reason, so functions need no per-function error plumbing.
