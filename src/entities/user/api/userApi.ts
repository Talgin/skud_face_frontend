import { baseApi, PERSON_TAG } from "@/shared/api";
import { mapUser } from "../lib/mapUser";
import type { User } from "../model/types";
import type { BatchResult, UserDto, UserQueryParams } from "./types";

const basePath = "/person";
// the backend defaults to 10 records per request
const LIST_LIMIT = 1000;

export const userApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    users: build.query<User[], void>({
      query: () => ({ url: basePath, params: { limit: LIST_LIMIT } }),
      transformResponse: (response: UserDto[]) => response.map(mapUser),
      providesTags: [PERSON_TAG],
    }),
    user: build.query<User, number>({
      query: (id) => ({ url: `${basePath}/${id}` }),
      transformResponse: (response: UserDto) => mapUser(response),
      providesTags: [PERSON_TAG],
    }),
    createUser: build.mutation<
      User,
      { queryParams: UserQueryParams; body: FormData }
    >({
      query: ({ queryParams, body }) => ({
        url: basePath,
        method: "POST",
        params: queryParams,
        body,
      }),
      invalidatesTags: [PERSON_TAG],
    }),
    batchUsers: build.mutation<
      BatchResult,
      { body: FormData; organizationId?: number }
    >({
      query: ({ body, organizationId }) => ({
        url: `${basePath}/add_batch`,
        method: "POST",
        params: { organization_id: organizationId },
        body,
      }),
      invalidatesTags: [PERSON_TAG],
    }),
    updateUser: build.mutation<
      User,
      {
        id: number;
        newUser: { queryParams: UserQueryParams; body: FormData };
      }
    >({
      query: ({ id, newUser: { queryParams, body } }) => ({
        url: `${basePath}/${id}/update`,
        method: "PATCH",
        params: queryParams,
        body,
      }),
      invalidatesTags: [PERSON_TAG],
    }),
    deleteUser: build.mutation<void, number>({
      query: (id: number) => ({
        url: `${basePath}/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [PERSON_TAG],
    }),
  }),
});

export const {
  useUsersQuery,
  useUserQuery,
  useCreateUserMutation,
  useBatchUsersMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = userApi;
