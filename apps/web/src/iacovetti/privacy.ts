// The server has no T3 ingest built in (AnalyticsService), so no T3 usage-data notice either.
export const T3_TELEMETRY_ALLOWED = false;

// T3's "star us on GitHub" prompt has the server's GitHub account look up T3's repository.
export const T3_STAR_PROMPT_ALLOWED = false;

// T3's help on the startup error page runs T3's npm CLI (`npx t3 triage`), downloads T3's official
// app, or files the error on T3's GitHub repository.
export const T3_SUPPORT_LINKS_ALLOWED = false;
