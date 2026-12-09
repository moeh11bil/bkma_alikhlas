import type { User } from '~/utils/navigation'

export function useImpersonator() {
  return useState<User | null>('bkma-impersonator', () => null)
}
