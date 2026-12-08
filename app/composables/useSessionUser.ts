import type { User } from '~/utils/navigation'
export function useSessionUser() {
  return useState<User | null>('bkma-user-session', () => null)
}
