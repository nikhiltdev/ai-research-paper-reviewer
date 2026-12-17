import ImageKit, { toFile } from '@imagekit/nodejs';
import dotenv from 'dotenv';
dotenv.config();

const client = new ImageKit({
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
});

export async function uploadFile(buffer, filename, folder = "research-papers") {
  return client.files.upload({
    file: await toFile(Buffer.from(buffer), filename),
    fileName: filename,
    folder,
    isPrivateFile: true,
  });
}

export function getDocumentFilePath(document) {
  if (typeof document.filePath === "string" && document.filePath.startsWith("/")) {
    return document.filePath;
  }

  if (!document.fileUrl || !process.env.IMAGEKIT_URL_ENDPOINT) {
    throw new Error("Document file path is unavailable");
  }

  const fileUrl = new URL(document.fileUrl);
  const endpointUrl = new URL(process.env.IMAGEKIT_URL_ENDPOINT);
  const endpointPath = endpointUrl.pathname.replace(/\/$/, "");
  const relativePath =
    endpointPath && fileUrl.pathname.startsWith(`${endpointPath}/`)
      ? fileUrl.pathname.slice(endpointPath.length)
      : fileUrl.pathname;

  if (!relativePath.startsWith("/")) {
    throw new Error("Document file path is invalid");
  }

  return relativePath;
}

export function getSignedDocumentUrl(document, expiresIn = 300) {
  const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;
  if (!urlEndpoint) {
    throw new Error("ImageKit URL endpoint is not configured");
  }

  return client.helper.buildSrc({
    src: getDocumentFilePath(document),
    urlEndpoint,
    signed: true,
    expiresIn,
  });
}

export async function deleteFile(fileId) {
  if (!fileId) {
    throw new Error("ImageKit file ID is required for deletion");
  }

  try {
    return await client.files.delete(fileId);
  } catch (error) {
    if (error.status === 404 || error.statusCode === 404) return;
    throw error;
  }
}

