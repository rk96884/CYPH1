export type AllowedOrigins = string | readonly string[];

const origins = (allowed: AllowedOrigins): readonly string[] => typeof allowed === "string" ? [allowed] : allowed;

export const isAllowedOrigin = (origin: string | null, allowed: AllowedOrigins): boolean =>
  origin !== null && origins(allowed).includes(origin);

export const corsOriginHeaders = (origin: string | null, allowed: AllowedOrigins): Record<string, string> =>
  origin !== null && origins(allowed).includes(origin) ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {};

export const rejectsOrigin = (origin: string | null, allowed: AllowedOrigins): boolean =>
  origin !== null && origins(allowed).length > 0 && !origins(allowed).includes(origin);
