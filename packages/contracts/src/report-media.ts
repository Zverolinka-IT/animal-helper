import { z } from "zod";

export const REPORT_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export const MAX_REPORT_MEDIA_BYTES = 20 * 1024 * 1024;

export const ANIMAL_PHOTO_MAX_EDGE = 640;
export const ANIMAL_PHOTO_MAX_BYTES = 256 * 1024;
export const ANIMAL_PHOTO_REQUEST_MAX_BYTES = 384 * 1024;

export const animalPhotoSuggestionRequestSchema = z.strictObject({
  jpeg: z
    .base64()
    .min(4)
    .max(4 * Math.ceil(ANIMAL_PHOTO_MAX_BYTES / 3)),
  kindKeys: z.array(z.string().min(1).max(80)).min(1).max(254),
});
