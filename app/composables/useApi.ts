export function useApi() {
  async function crud(table: string, action: 'create' | 'update' | 'delete' | 'upsert', payload: any = {}, id?: number, where?: any) {
    return $fetch<any>('/api/crud', {
      method: 'POST',
      body: { table, action, payload, id, where },
    })
  }
  return { crud }
}
