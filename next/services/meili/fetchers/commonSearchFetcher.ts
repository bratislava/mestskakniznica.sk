import { SearchResponse } from 'meilisearch'

import { getMeilisearchPageOptions } from '@/services/meili/getMeilisearchPageOptions'
import { meiliClient } from '@/services/meili/meilisearch'
import { AssetMeili, DisclosureMeili } from '@/services/meili/meiliTypes'
import { SearchIndexWrapped } from '@/services/meili/searchIndexWrapped'

export const allSearchTypes = [
  'page' as const,
  'blog-post' as const,
  'asset' as const,
  'disclosure' as const,
  'event' as const,
  'notice' as const,
  'branch' as const,
]

type CommonSearchResults =
  | SearchIndexWrapped<'page', { slug: string; title: string | null | undefined }> // TODO: Specify type if needed.
  | SearchIndexWrapped<'blog-post', { slug: string }> // TODO: Specify type if needed.
  | SearchIndexWrapped<'asset', AssetMeili>
  | SearchIndexWrapped<'disclosure', DisclosureMeili>
  | SearchIndexWrapped<'event', { slug: string }> // TODO: Specify type if needed.
  | SearchIndexWrapped<'notice', { slug: string }> // TODO: Specify type if needed.
  | SearchIndexWrapped<'branch', { slug: string }> // TODO: Specify type if needed.

// https://stackoverflow.com/a/52331580
export type Unpacked<T> = T extends (infer U)[] ? U : T

export type CommonSearchType = Unpacked<typeof allSearchTypes>

export interface CommonSearchFilters {
  searchValue: string
  pageSize: number
  page: number
  // If none are selected, all the types are displayed.
  selectedTypes: CommonSearchType[]
}

export type CommonSearchData = SearchResponse<CommonSearchResult>

export type CommonSearchResult = {
  type: CommonSearchType
  title: string
  id: number
  /** Strapi 5 `documentId`, used to link to entry routes. */
  documentId: string
  slug: string
}

export const getCommonSearchQueryKey = (filters: CommonSearchFilters, locale: string) => [
  'HomepageSearch',
  filters,
  locale,
]

export const commonSearchFetcher = (filters: CommonSearchFilters, locale: string) => () => {
  // If no type is selected, no filters are generated, so all of them are displayed.
  const selectedTypesFilter = filters.selectedTypes.map((type) => `type = ${type}`).join(' OR ')

  return meiliClient
    .index('search_index')
    .search<CommonSearchResults>(filters.searchValue, {
      ...getMeilisearchPageOptions({ page: filters.page, pageSize: filters.pageSize }),
      filter: [selectedTypesFilter, `locale = ${locale} OR locale NOT EXISTS`],
    })
    .then((response) => {
      const newHits = response.hits.map((hit) => {
        const { type } = hit

        // Each hit stores its data under the key equal to its type, e.g. { type: 'page', page: {...} }
        const dataInner = (hit as unknown as Record<CommonSearchType, Partial<CommonSearchResult>>)[
          type
        ]

        return {
          type,
          title: dataInner.title,
          id: dataInner.id,
          documentId: dataInner.documentId,
          slug: dataInner.slug,
        } as CommonSearchResult
      })

      return { ...response, hits: newHits }
    })
}
