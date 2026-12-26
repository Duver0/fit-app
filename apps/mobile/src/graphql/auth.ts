import { gql } from '@apollo/client'

export const REGISTER_MUTATION = gql`
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      accessToken
      user {
        id
        email
        name
        phone
        avatarUrl
        role
        routineEnabled
        singleGroupAutoEnter
      }
    }
  }
`

export const LOGIN_MUTATION = gql`
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      accessToken
      user {
        id
        email
        name
        phone
        avatarUrl
        role
        routineEnabled
        singleGroupAutoEnter
      }
    }
  }
`

export const REFRESH_SESSION_MUTATION = gql`
  mutation RefreshSession {
    refreshSession {
      accessToken
    }
  }
`

export const ME_QUERY = gql`
  query Me {
    me {
      id
      email
      name
      phone
      avatarUrl
      role
      # @deprecated routineEnabled se mantiene solo por compatibilidad con backend/clientes viejos. La tab Rutina es fija y no usa este flag para visibilidad.
      routineEnabled
      singleGroupAutoEnter
      createdAt
      updatedAt
    }
  }
`

export const UPDATE_PROFILE_MUTATION = gql`
  mutation UpdateProfile($name: String, $phone: String, $avatarUrl: String) {
    updateProfile(name: $name, phone: $phone, avatarUrl: $avatarUrl) {
      id
      name
      phone
      avatarUrl
    }
  }
`

export const TOGGLE_SINGLE_GROUP_AUTO_ENTER_MUTATION = gql`
  mutation ToggleSingleGroupAutoEnter($enabled: Boolean!) {
    toggleSingleGroupAutoEnter(enabled: $enabled) {
      id
      singleGroupAutoEnter
    }
  }
`
