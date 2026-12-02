import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

export const SCOPES = ["https://www.googleapis.com/auth/drive.file"] as const;

export const WORKSHEET_DRIVE_FOLDER_NAME = "Gestion Bdarija - PDFs";

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => {
  provider.addScope(scope);
});
provider.setCustomParameters({ prompt: "select_account" });

let isSigningIn = false;
// Strictly in-memory token caching (never persisted in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export class DriveAuthExpiredError extends Error {
  constructor(message = "انتهت صلاحية جلسة Google Drive، عاود ربط الحساب.") {
    super(message);
    this.name = "DriveAuthExpiredError";
  }
}

export interface DrivePdfFile {
  id: string;
  name: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  webViewLink?: string;
  webContentLink?: string;
  appProperties?: {
    moduleCode?: string;
    title?: string;
    pageCount?: string;
    source?: string;
  };
}

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const signInWithGoogleDrive = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("تعذر الحصول على تصريح الوصول لـ Google Drive.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = (): string | null => cachedAccessToken;

export const clearDriveAccessToken = () => {
  cachedAccessToken = null;
};

export const logoutGoogleDrive = async (): Promise<void> => {
  cachedAccessToken = null;
  await auth.signOut();
};

async function driveFetch(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveAuthExpiredError();
  }

  if (!response.ok) {
    let errDetail = `Google Drive error (${response.status})`;
    try {
      const payload = (await response.json()) as {
        error?: { message?: string };
      };
      if (payload?.error?.message) {
        errDetail = payload.error.message;
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(errDetail);
  }

  return response;
}

export async function ensureWorksheetDriveFolder(
  accessToken: string
): Promise<string> {
  const escapedName = WORKSHEET_DRIVE_FOLDER_NAME.replace(/'/g, "\\'");
  const q = `name='${escapedName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    q
  )}&spaces=drive&fields=files(id,name)&pageSize=5`;

  const searchRes = await driveFetch(searchUrl, accessToken);
  const searchData = (await searchRes.json()) as {
    files?: { id: string; name: string }[];
  };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await driveFetch(
    "https://www.googleapis.com/drive/v3/files?fields=id,name",
    accessToken,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: WORKSHEET_DRIVE_FOLDER_NAME,
        mimeType: "application/vnd.google-apps.folder",
        description: "أوراق العمل المصممة عبر منصة Gestion Bdarija",
      }),
    }
  );
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function listDriveWorksheetPdfs(
  accessToken: string
): Promise<DrivePdfFile[]> {
  const q = "mimeType='application/pdf' and trashed=false";
  const fields =
    "files(id,name,size,createdTime,modifiedTime,webViewLink,webContentLink,appProperties)";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    q
  )}&orderBy=modifiedTime desc&pageSize=50&fields=${encodeURIComponent(fields)}`;

  const res = await driveFetch(url, accessToken);
  const data = (await res.json()) as { files?: DrivePdfFile[] };
  return data.files ?? [];
}

export async function findDrivePdfByNameInFolder(
  accessToken: string,
  folderId: string,
  filename: string
): Promise<DrivePdfFile | null> {
  const escapedFilename = filename.replace(/'/g, "\\'");
  const q = `name='${escapedFilename}' and '${folderId}' in parents and mimeType='application/pdf' and trashed=false`;
  const fields =
    "files(id,name,size,createdTime,modifiedTime,webViewLink,webContentLink,appProperties)";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    q
  )}&pageSize=1&fields=${encodeURIComponent(fields)}`;

  const res = await driveFetch(url, accessToken);
  const data = (await res.json()) as { files?: DrivePdfFile[] };
  return data.files?.[0] ?? null;
}

function buildMultipartUploadBody(
  metadata: Record<string, unknown>,
  pdfBlob: Blob
): { body: Blob; boundary: string } {
  const boundary = `gb_drive_boundary_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2)}`;
  const metadataPart =
    `--${boundary}\r\n` +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    "Content-Type: application/pdf\r\n\r\n";
  const closingPart = `\r\n--${boundary}--`;

  const body = new Blob([metadataPart, pdfBlob, closingPart], {
    type: `multipart/related; boundary=${boundary}`,
  });
  return { body, boundary };
}

export async function uploadNewDrivePdf(
  accessToken: string,
  folderId: string,
  payload: {
    blob: Blob;
    filename: string;
    moduleCode: string;
    title: string;
    pageCount: number;
  }
): Promise<DrivePdfFile> {
  const metadata = {
    name: payload.filename,
    mimeType: "application/pdf",
    parents: [folderId],
    description: `Gestion Bdarija Worksheet PDF · ${payload.moduleCode}`,
    appProperties: {
      moduleCode: payload.moduleCode.slice(0, 32),
      title: payload.title.slice(0, 100),
      pageCount: String(payload.pageCount),
      source: "worksheet_studio",
    },
  };

  const { body, boundary } = buildMultipartUploadBody(metadata, payload.blob);
  const fields =
    "id,name,size,createdTime,modifiedTime,webViewLink,webContentLink,appProperties";
  const url = `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=${encodeURIComponent(
    fields
  )}`;

  const res = await driveFetch(url, accessToken, {
    method: "POST",
    headers: {
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  return (await res.json()) as DrivePdfFile;
}

export async function overwriteDrivePdf(
  accessToken: string,
  fileId: string,
  payload: {
    blob: Blob;
    filename: string;
    moduleCode: string;
    title: string;
    pageCount: number;
  }
): Promise<DrivePdfFile> {
  const metadata = {
    name: payload.filename,
    mimeType: "application/pdf",
    description: `Gestion Bdarija Worksheet PDF · ${payload.moduleCode}`,
    appProperties: {
      moduleCode: payload.moduleCode.slice(0, 32),
      title: payload.title.slice(0, 100),
      pageCount: String(payload.pageCount),
      source: "worksheet_studio",
    },
  };

  const { body, boundary } = buildMultipartUploadBody(metadata, payload.blob);
  const fields =
    "id,name,size,createdTime,modifiedTime,webViewLink,webContentLink,appProperties";
  const url = `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
    fileId
  )}?uploadType=multipart&fields=${encodeURIComponent(fields)}`;

  const res = await driveFetch(url, accessToken, {
    method: "PATCH",
    headers: {
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  return (await res.json()) as DrivePdfFile;
}

export async function downloadDrivePdfFile(
  accessToken: string,
  fileId: string,
  filename: string
): Promise<void> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId
  )}?alt=media`;
  const res = await driveFetch(url, accessToken);
  const blob = await res.blob();

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export async function deleteDrivePdfFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
    fileId
  )}`;
  await driveFetch(url, accessToken, { method: "DELETE" });
}
