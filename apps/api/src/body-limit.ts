import { ANIMAL_PHOTO_REQUEST_MAX_BYTES } from "@animal-helper/contracts";

export const MAX_BODY_BYTES = 65_536;
export const bodyLimit = (method: string, pathname: string): number => {
  if (method === "POST") {
    if (pathname === "/admin/contact-directory/import") return 2_000_000;
    if (pathname === "/media/suggest-animal")
      return ANIMAL_PHOTO_REQUEST_MAX_BYTES;
  }
  return MAX_BODY_BYTES;
};
