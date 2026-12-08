import { requireUser } from '../../utils/auth'
import { buildImportTemplate, SHEET_DEFS, type SheetName } from '../../utils/excelImport'

export default defineEventHandler(async (event) => {
  const actor = await requireUser(event)
  if (actor.role !== 'ADMIN') throw createError({ statusCode: 403, statusMessage: 'Forbidden' })

  const query = getQuery(event)
  const rawType = String(query.type || '').toLowerCase().trim()
  const type = (rawType && rawType in SHEET_DEFS ? rawType : undefined) as SheetName | undefined

  const buffer = await buildImportTemplate(type)
  const filename = type
    ? `Template-Import-${SHEET_DEFS[type].label}-BKMA.xlsx`
    : 'Template-Import-BKMA.xlsx'

  setHeader(
    event,
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  )
  setHeader(event, 'Content-Disposition', `attachment; filename="${filename}"`)
  setHeader(event, 'Content-Length', String(buffer.length))
  return buffer
})
