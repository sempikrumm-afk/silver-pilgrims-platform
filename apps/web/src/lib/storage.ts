import { ALLOWED_IMAGE_MIME_TYPES, MAX_MAP_BYTES, MAX_PORTRAIT_BYTES, sanitizeSlug } from "@silver-pilgrims/domain";
import { supabase } from "./supabase";
import type { AssetRow } from "./types";

function readImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

function validateImageFile(file: File, maxBytes: number): void {
  if (!(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("Only PNG, JPEG, or WebP images are supported.");
  }
  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(`Image must be smaller than ${Math.round(maxBytes / (1024 * 1024))} MB.`);
  }
}

export async function uploadPortraitAsset(params: {
  campaignId: string;
  userId: string;
  file: File;
}): Promise<AssetRow> {
  validateImageFile(params.file, MAX_PORTRAIT_BYTES);
  const ext = params.file.type === "image/png" ? "png" : params.file.type === "image/webp" ? "webp" : "jpg";
  const path = `campaigns/${params.campaignId}/campaign/portraits/${params.userId}/${crypto.randomUUID()}.${ext}`;
  const dims = await readImageDimensions(params.file);

  const { error: uploadError } = await supabase.storage
    .from("campaign-assets")
    .upload(path, params.file, { contentType: params.file.type, upsert: false });
  if (uploadError) throw new Error(uploadError.message);

  const { data, error } = await supabase
    .from("assets")
    .insert({
      campaign_id: params.campaignId,
      bucket: "campaign-assets",
      storage_path: path,
      mime_type: params.file.type,
      byte_size: params.file.size,
      width_px: dims?.width ?? null,
      height_px: dims?.height ?? null,
      visibility: "campaign",
      original_filename: params.file.name,
      created_by: params.userId,
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message || "Could not register portrait asset.");
  return data as AssetRow;
}

export async function uploadMapAsset(params: {
  campaignId: string;
  userId: string;
  title: string;
  file: File;
}): Promise<{ asset: AssetRow; width: number; height: number }> {
  validateImageFile(params.file, MAX_MAP_BYTES);
  const dims = await readImageDimensions(params.file);
  if (!dims) throw new Error("Could not read map image dimensions.");

  const ext = params.file.type === "image/png" ? "png" : params.file.type === "image/webp" ? "webp" : "jpg";
  const path = `campaigns/${params.campaignId}/campaign/maps/${sanitizeSlug(params.title)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("campaign-assets")
    .upload(path, params.file, { contentType: params.file.type, upsert: false });
  if (uploadError) throw new Error(uploadError.message);

  const { data, error } = await supabase
    .from("assets")
    .insert({
      campaign_id: params.campaignId,
      bucket: "campaign-assets",
      storage_path: path,
      mime_type: params.file.type,
      byte_size: params.file.size,
      width_px: dims.width,
      height_px: dims.height,
      visibility: "campaign",
      original_filename: params.file.name,
      created_by: params.userId,
    })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message || "Could not register map asset.");
  return { asset: data as AssetRow, width: dims.width, height: dims.height };
}

export async function deleteAssetBestEffort(asset: Pick<AssetRow, "id" | "storage_path">): Promise<void> {
  await supabase.from("assets").delete().eq("id", asset.id);
  await supabase.storage.from("campaign-assets").remove([asset.storage_path]);
}

export async function getSignedAssetUrls(
  assets: readonly Pick<AssetRow, "id" | "storage_path">[],
  ttlSeconds = 60 * 15,
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (!assets.length) return result;
  const paths = assets.map((a) => a.storage_path);
  const { data, error } = await supabase.storage
    .from("campaign-assets")
    .createSignedUrls(paths, ttlSeconds);
  if (error || !data) {
    console.error("Failed to sign campaign asset URLs:", error?.message ?? "No data returned.");
    throw new Error(error?.message || "Could not load signed URLs for campaign images.");
  }
  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    const signed = data[i];
    if (asset && signed?.signedUrl) {
      result.set(asset.id, signed.signedUrl);
    } else if (signed?.error) {
      console.warn("Asset signed URL error:", asset?.storage_path, signed.error);
    }
  }
  return result;
}
