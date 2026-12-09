import { invoke } from "@tauri-apps/api/core";
import type { FileMetadata } from "@/types/document";

export async function readFileBytes(path: string): Promise<Uint8Array> {
  const bytes = await invoke<number[]>("read_file_bytes", { path });
  return new Uint8Array(bytes);
}

export async function writeFileBytes(
  path: string,
  data: Uint8Array
): Promise<void> {
  await invoke("write_file_bytes", { path, data: Array.from(data) });
}

export async function readFileText(path: string): Promise<string> {
  return invoke<string>("read_file_text", { path });
}

export async function writeFileText(
  path: string,
  content: string
): Promise<void> {
  await invoke("write_file_text", { path, content });
}

export async function getFileMetadata(path: string): Promise<FileMetadata> {
  return invoke<FileMetadata>("get_file_metadata", { path });
}
