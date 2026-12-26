import { gql } from '@apollo/client'

export const SEARCH_USERS_QUERY = gql`
  query SearchUsers($query: String!) {
    searchUsers(query: $query) {
      id
      name
      email
      avatarUrl
    }
  }
`

export const INVITE_TO_GROUP_MUTATION = gql`
  mutation InviteToGroup($groupId: String!, $inviteeIdentifier: String!) {
    inviteToGroup(groupId: $groupId, inviteeIdentifier: $inviteeIdentifier) {
      id
      status
      inviteeEmail
    }
  }
`

export const MY_INVITATIONS_QUERY = gql`
  query MyInvitations {
    myInvitations {
      id
      status
      inviteeEmail
      group {
        id
        name
        avatarUrl
      }
      inviter {
        id
        name
      }
    }
  }
`

export const ACCEPT_INVITATION_MUTATION = gql`
  mutation AcceptInvitation($invitationId: String!) {
    acceptInvitation(invitationId: $invitationId)
  }
`

export const DECLINE_INVITATION_MUTATION = gql`
  mutation DeclineInvitation($invitationId: String!) {
    declineInvitation(invitationId: $invitationId)
  }
`
