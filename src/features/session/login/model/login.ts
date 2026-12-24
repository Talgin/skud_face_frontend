import { createAsyncThunk } from "@reduxjs/toolkit";
import { sessionApi } from "@/entities/session/api/sessionApi";
import { isFetchBaseQueryError } from "@/shared/api";
import { apiErrorMessage } from "@/shared/lib/apiErrorMessage";

type Params = {
  username: Email;
  password: string;
};

/** The error code of a login refused because the account is switched off. */
export const SWITCHED_OFF = "switched-off";

export const loginThunk = createAsyncThunk<void, Params, { state: RootState }>(
  "authentification/login",
  async (body: Params, { dispatch }) => {
    try {
      await dispatch(sessionApi.endpoints.login.initiate(body)).unwrap();
    } catch (error: unknown) {
      if (isFetchBaseQueryError(error)) {
        // 403: the password was right, but the account may not be used
        const code = error.status === 403 ? SWITCHED_OFF : undefined;
        throw Object.assign(new Error(apiErrorMessage(error) ?? ""), { code });
      }

      if (error instanceof Error) {
        throw new Error(error.message);
      }

      throw new Error("Unknown error");
    }
  },
);
