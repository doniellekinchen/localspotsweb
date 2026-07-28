import { supabase } from '@/supabase'

// simple OR filter across name + description
function buildSearchOr(q) {
  if (!q || !q.trim()) return null
  const t = q.trim()
  return `name.ilike.%${t}%,description.ilike.%${t}%`
}

/**
 * flags tell us whether a column is text or text[] in your DB
 * (you told me `vibe` is likely text[]; adjust the others if needed)
 */
const SCHEMA = {
  vibeIsArray: true,
  placeTypeIsArray: false,
  dateTypeIsArray: false,
  envIsArray: false, // "in or out"
}

export async function getVenues({
  q = '',
  vibes = [],
  dateTypes = [],
  placeTypes = [],
  envs = [],
  page = 1,
  pageSize = 20,
}) {
  const start = (page - 1) * pageSize
  const end = start + pageSize - 1

  let query = supabase
    .from('atl_locations4')
    .select('id, name, price, vibe, "placeType", "dateType", "in or out", description', { count: 'exact' })
    .range(start, end)

  // apply filters only if arrays are non-empty
  if (vibes.length) {
    query = SCHEMA.vibeIsArray
      ? query.overlaps('vibe', vibes)              // text[] column → overlap any
      : query.in('vibe', vibes)                    // text column → IN (...)
  }
  if (dateTypes.length) {
    query = SCHEMA.dateTypeIsArray
      ? query.overlaps('dateType', dateTypes)
      : query.in('dateType', dateTypes)
  }
  if (placeTypes.length) {
    query = SCHEMA.placeTypeIsArray
      ? query.overlaps('placeType', placeTypes)
      : query.in('placeType', placeTypes)
  }
  if (envs.length) {
    query = SCHEMA.envIsArray
      ? query.overlaps('in or out', envs)
      : query.in('in or out', envs)
  }

  const orFilter = buildSearchOr(q)
  if (orFilter) query = query.or(orFilter)

  query = query.order('name', { ascending: true })

  const { data, error, count } = await query
  if (error) throw error
  return { data, count, page, pageSize }
}
