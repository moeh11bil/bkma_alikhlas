import { getImpersonator, getSessionUser } from '../../utils/auth'
import { serializeUser } from '../../utils/serialize'
export default defineEventHandler(async (event) => {
  const user = await getSessionUser(event)
  const impersonator = user ? await getImpersonator(event) : null
  return {
    user: user ? serializeUser(user) : null,
    impersonator: impersonator ? serializeUser(impersonator) : null,
  }
})
