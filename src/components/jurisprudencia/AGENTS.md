# Jurisprudência

- Keep TST and other courts on separate routes, data stores and backend functions; shared UI patterns must not mix their caches, AI histories or process-link tables.
- `JurisprudenciaTribunais.tsx` lists only courts returned by the backend integration; STF, TRF4 and TRF2 use live official searches, while STJ searches the official open-data archive imported since 16/12/2025. Unsupported filters or unverified courts must not appear as working; STJ hides judgment-date and body filters and disables full text when the official ZIP has no text.
- Full text opens in the right-side panel and is loaded on demand. Word and spreadsheet exports include court, official source and link.
- Process links invalidate `processo-jurisprudencias` for TST or `processo-jurisprudencias-tribunais` for other courts, and the process card presents both origins in separate sections.
- AI accepts only citations returned by the official source and recovered by the backend; failed full-text reads are shown as limitations, never as decisions read.
- AI history query keys include the authenticated user ID (and court for non-TST), queries are disabled without a user, and conversation state resets on identity changes; never rely on RLS to protect a shared browser cache.
