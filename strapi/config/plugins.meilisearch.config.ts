/**
 * The indexes that are used in search are stored in one shared index. This wraps them to have a unified way for search
 * and easily unwrappable structure to be used separately.
 */
const wrapSearchIndexEntry = (type, data, commonAttributes?) => {
  // Remove when https://github.com/meilisearch/strapi-plugin-meilisearch/pull/554 merged
  const newData = { ...data }
  delete newData.createdBy
  delete newData.updatedBy

  return {
    type,
    id: data.id, // must be present to work correctly (Meilisearch primary key)
    documentId: data.documentId, // Strapi 5 public identifier, used to build links
    locale: data.locale,
    // [type] is used instead of "data", to avoid  naming clashes of filterable / sortable / searchable attributes
    [type]: newData,
    commonAttributes,
  }
}

// Because a bug in Meilisearch shared index, only the last added entity's settings are used and the old ones are overwritten
// instead of merging. Therefore, for all entities we must provide shared settings.
// In order to take effect of this settings change you need to unhook and rehook index you are modifying.
const searchIndexSettings = {
  searchableAttributes: [
    // Page
    'page.title',
    'page.seo.keywords',
    'page.perex',
    // Basic documents
    'basic-document.title',
    'basic-document.seo.keywords',
    'basic-document.description',
    // Blog post
    'blog-post.title',
    'blog-post.seo.keywords',
    // Assets
    'asset.title',
    'asset.description',
    // Disclosures
    'disclosure.title',
    'disclosure.description',
    'disclosure.contractor',
    // Event
    'event.title',
    'event.seo.keywords',
    'event.description',
    // Notice
    'notice.title',
    'notice.seo.keywords',
    'notice.body',
    // Branch
    'branch.title',
    'branch.seo.keywords',
    'branch.body',
  ],
  filterableAttributes: [
    // All
    'type',
    // Page + Event`
    'locale',
    // Basic document
    'basic-document.file_category.documentId',
    // Asset
    'asset.assetCategory.documentId',
    // Disclosure
    'disclosure.type',
    // Event
    'event.dateFromTimestamp',
    'event.dateToTimestamp',
    'event.eventTagsIds',
    'event.eventCategory.documentId',
    'event.branch.documentId',
    'event.locale',
  ],
  sortableAttributes: [
    // Basic document
    'basic-document.date_added',
    // Event
    'event.dateFromTimestamp',
    // Disclosure, Asset
    'commonAttributes.addedAtTimestamp',
  ],
  pagination: {
    // https://docs.meilisearch.com/learn/advanced/known_limitations.html#maximum-number-of-results-per-search
    maxTotalHits: 100000,
  },
}

const config = {
  host: process.env.MEILISEARCH_HOST,
  apiKey: process.env.MEILISEARCH_ADMIN_API_KEY,

  page: {
    indexName: 'search_index',
    entriesQuery: {
      locale: '*',
    },
    settings: searchIndexSettings,
    transformEntry: ({ entry }) => wrapSearchIndexEntry('page', entry),
  },

  'blog-post': {
    indexName: 'search_index',
    settings: searchIndexSettings,
    transformEntry: ({ entry }) => wrapSearchIndexEntry('blog-post', entry),
  },

  asset: {
    indexName: 'search_index',
    settings: searchIndexSettings,
    transformEntry: ({ entry }) =>
      wrapSearchIndexEntry(
        'asset',
        {
          ...entry,
        },
        {
          // Meilisearch doesn't support filtering dates as ISO strings, therefore we convert it to UNIX timestamp to
          // use (number) filters.
          // Transforming createdAt to addedAtTimestamp to be able to use the same sort as for Disclosures.
          // `createdAt`, as in Strapi 5 `publishedAt` changes on every publish. Strapi introduced an attribute
          // firstPublishedAt, but right now it is still experimental. (https://docs.strapi.io/cms/features/draft-and-publish)
          addedAtTimestamp: entry.createdAt ? new Date(entry.createdAt).getTime() : undefined,
        }
      ),
  },

  disclosure: {
    indexName: 'search_index',
    settings: searchIndexSettings,
    transformEntry: ({ entry }) =>
      wrapSearchIndexEntry(
        'disclosure',
        {
          ...entry,
        },
        {
          // Meilisearch doesn't support filtering dates as ISO strings, therefore we convert it to UNIX timestamp to
          // use (number) filters.
          addedAtTimestamp: entry.addedAt ? new Date(entry.addedAt).getTime() : undefined,
        }
      ),
  },

  event: {
    indexName: 'search_index',
    entriesQuery: {
      locale: '*',
    },
    settings: searchIndexSettings,
    transformEntry: ({ entry }) =>
      wrapSearchIndexEntry('event', {
        ...entry,
        // Meilisearch doesn't support filtering dates as ISO strings, therefore we convert it to UNIX timestamp to
        // use (number) filters.
        dateFromTimestamp: entry.dateFrom ? new Date(entry.dateFrom).getTime() : undefined,
        dateToTimestamp: entry.dateTo ? new Date(entry.dateTo).getTime() : undefined,
        // It is not possible to filter nested object in arrays in Meilisearch, so we map it to a basic array with
        // string values.
        eventTagsIds: (entry.eventTags ?? []).map(({ documentId }) => documentId),
      }),
  },

  notice: {
    indexName: 'search_index',
    entriesQuery: {
      locale: '*',
    },
    settings: searchIndexSettings,
    transformEntry: ({ entry }) => wrapSearchIndexEntry('notice', entry),
  },

  branch: {
    indexName: 'search_index',
    entriesQuery: {
      locale: '*',
    },
    settings: searchIndexSettings,
    transformEntry: ({ entry }) => wrapSearchIndexEntry('branch', entry),
  },
}

export default config
