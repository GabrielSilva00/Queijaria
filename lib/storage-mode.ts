export function usesDemoJson() {
  return !process.env.DATABASE_URL?.trim() &&
    (process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL) || !process.env.LOCAL_DATABASE_PATH);
}
