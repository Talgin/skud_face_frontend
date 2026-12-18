export type Gender = "male" | "female" | "other";

export type UserDto = {
  id: number;
  name: string;
  surname: string;
  card_id: string;
  active: true;
  gender?: Gender | null;
  birth_date?: string | null;
  department?: string | null;
  position?: string | null;
  photo_path: string;
  face_photo_url?: string | null;
};

export enum AddBatchUsersParams {
  EXCEL_FILE = "excel_file",
  PHOTOS = "photos",
}

export type UserQueryParams = Partial<
  Omit<
    UserDto,
    "active" | "photo_path" | "face_photo_url" | "id" | "gender" | "birth_date"
  > & {
    gender: Gender;
    birth_date: string;
    department: string;
    position: string;
  }
>;
