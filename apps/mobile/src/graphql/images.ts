import { gql } from '@apollo/client'

export const GROUP_IMAGES_QUERY = gql`
  query GroupImages($category: String!, $limit: Int) {
    groupImages(category: $category, limit: $limit) {
      id
      provider
      url
      thumbnail
      author
      attributionUrl
      width
      height
    }
  }
`

export const SEARCH_STOCK_IMAGES_QUERY = gql`
  query SearchGroupImages($query: String!, $limit: Int) {
    searchGroupImages(query: $query, limit: $limit) {
      id
      provider
      url
      thumbnail
      author
      attributionUrl
      width
      height
    }
  }
`
