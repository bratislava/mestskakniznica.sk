import { Meilisearch } from 'meilisearch'

// eslint-disable-next-line no-console
console.log(process.env.NEXT_PUBLIC_MEILISEARCH_HOST)

export const meiliClient = new Meilisearch({
  host: process.env.NEXT_PUBLIC_MEILISEARCH_HOST ?? '',
  apiKey: process.env.NEXT_PUBLIC_MEILISEARCH_SEARCH_API_KEY,
})
