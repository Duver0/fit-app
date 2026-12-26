import { gql } from '@apollo/client'

export const VAPID_KEY_QUERY = gql`
  query VapidPublicKey {
    vapidPublicKey
  }
`

export const REGISTER_WEB_PUSH_MUTATION = gql`
  mutation RegisterWebPushSubscription($input: RegisterWebPushSubscriptionInput!) {
    registerWebPushSubscription(input: $input) {
      id
    }
  }
`
