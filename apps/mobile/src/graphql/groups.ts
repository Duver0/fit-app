import { gql } from '@apollo/client'

export const MY_GROUPS_QUERY = gql`
  query MyGroups {
    myGroups {
      id
      name
      description
      avatarUrl
      memberCount
      createdAt
      owner {
        id
        name
        avatarUrl
      }
    }
  }
`

export const GROUP_QUERY = gql`
  query Group($id: String!) {
    group(id: $id) {
      id
      name
      description
      avatarUrl
      memberCount
      createdAt
      owner {
        id
        name
        avatarUrl
      }
      members {
        id
        role
        user {
          id
          name
          avatarUrl
        }
      }
      exercises {
        id
        name
        unit
        imageUrl
        categoryId
        category {
          id
          name
        }
        wgerId
        wgerCategory
        wgerMuscles
        wgerEquipment
        createdBy {
          id
        }
      }
      categories {
        id
        name
      }
    }
  }
`

export const CREATE_GROUP_MUTATION = gql`
  mutation CreateGroup($input: CreateGroupInput!) {
    createGroup(input: $input) {
      id
      name
      description
      avatarUrl
      memberCount
    }
  }
`

export const UPDATE_GROUP_MUTATION = gql`
  mutation UpdateGroup($id: String!, $input: UpdateGroupInput!) {
    updateGroup(id: $id, input: $input) {
      id
      name
      description
      avatarUrl
    }
  }
`

export const DELETE_GROUP_MUTATION = gql`
  mutation DeleteGroup($id: String!) {
    deleteGroup(id: $id)
  }
`

export const LEAVE_GROUP_MUTATION = gql`
  mutation LeaveGroup($groupId: String!) {
    leaveGroup(groupId: $groupId)
  }
`

export const REMOVE_MEMBER_MUTATION = gql`
  mutation RemoveMember($groupId: String!, $userId: String!) {
    removeMember(groupId: $groupId, userId: $userId)
  }
`
