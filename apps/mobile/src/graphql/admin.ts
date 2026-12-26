import { gql } from '@apollo/client'

export const ADMIN_GROUPS = gql`
  query AdminGroups($page: Int, $limit: Int) {
    adminGroups(page: $page, limit: $limit) {
      items { id name description memberCount createdAt }
      totalCount currentPage totalPages
    }
  }
`

export const ADMIN_USERS = gql`
  query AdminUsers($page: Int, $limit: Int) {
    adminUsers(page: $page, limit: $limit) {
      items { id email name role createdAt }
      totalCount currentPage totalPages
    }
  }
`

export const ADMIN_DELETE_GROUP = gql`
  mutation AdminDeleteGroup($id: String!) { adminDeleteGroup(id: $id) }
`

export const ADMIN_DELETE_USER = gql`
  mutation AdminDeleteUser($id: String!) { adminDeleteUser(id: $id) }
`

export const ADMIN_EXERCISES = gql`
  query AdminExercises($page: Int, $limit: Int) {
    adminExercises(page: $page, limit: $limit) {
      items { id name unit groupId createdAt createdBy { id name email } }
      totalCount currentPage totalPages
    }
  }
`

export const ADMIN_DELETE_EXERCISE = gql`
  mutation AdminDeleteExercise($id: String!) { adminDeleteExercise(id: $id) }
`
