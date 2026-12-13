export function useApi() {
  async function crud(table: string, action: 'create' | 'update' | 'delete' | 'upsert', payload: any = {}, id?: number, where?: any) {
    return $fetch<any>('/api/crud', {
      method: 'POST',
      body: { table, action, payload, id, where },
    })
  }

  async function deleteMany(table: string, ids: number[]) {
    return $fetch<any>('/api/crud', {
      method: 'POST',
      body: { table, action: 'deleteMany', ids },
    })
  }

  return { crud, deleteMany }
}
