import { gql } from '@apollo/client'

export const LADDER_RANKING_QUERY = gql`
  query LadderRanking($exerciseId: String!) {
    ladderRanking(exerciseId: $exerciseId) {
      id
      exerciseId
      topStep
      weight
      value
      user {
        id
        name
        avatarUrl
      }
    }
  }
`

export const UPSERT_LADDER_MUTATION = gql`
  mutation UpsertLadder($input: UpsertLadderInput!) {
    upsertLadder(input: $input) {
      id
      exerciseId
      topStep
      weight
      value
      user {
        id
        name
        avatarUrl
      }
    }
  }
`
