export function dbDisabled() {
  return !process.env.DATABASE_URL
}
