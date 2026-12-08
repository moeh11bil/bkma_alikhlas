import { getSessionUser } from '../../utils/auth'
import { serializeUser } from '../../utils/serialize'
export default defineEventHandler(async (event) => {
  const user = await getSessionUser(event)
  if (!user) return { user: null }
  return { user: serializeUser(user) }
})
