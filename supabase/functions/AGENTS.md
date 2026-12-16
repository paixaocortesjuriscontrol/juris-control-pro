# Edge functions

- Response schemas sent to Gemini go through `esquemaParaGemini` in `_shared/gemini-openai-compat.ts`, because Gemini rejects the whole request (400) on OpenAI-only keys such as `additionalProperties`/`strict`.
- Screens calling a function read the server message with `motivoFalhaFuncao` (`src/lib`), since `invoke` hides the body of non-2xx answers.
