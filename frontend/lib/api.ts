// NEXT_PUBLIC_ values are included in the browser bundle at build time.
export const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "")
  || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : undefined);
