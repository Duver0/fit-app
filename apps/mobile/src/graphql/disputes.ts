import { gql } from '@apollo/client'

export const DISPUTES_QUERY = gql`
  query Disputes($performanceId: String!) {
    disputes(performanceId: $performanceId) {
      id
      status
      reason
      createdAt
      expiresAt
      initiatedBy {
        id
        name
      }
      votes {
        id
        vote
        user {
          id
          name
        }
      }
      performance {
        id
        value
        reps
        weight
      }
    }
  }
`

export const CREATE_DISPUTE_MUTATION = gql`
  mutation CreateDispute($input: CreateDisputeInput!) {
    createDispute(input: $input) {
      id
      status
      reason
      expiresAt
    }
  }
`

export const VOTE_DISPUTE_MUTATION = gql`
  mutation VoteDispute($input: VoteDisputeInput!) {
    voteDispute(input: $input) {
      id
      status
    }
  }
`
