import api from "../api.js";

/**
 * Fetches an authenticated PDF or TXT document as a Blob and opens it in a new tab.
 */
export const openProtectedDocument = async (endpoint, defaultMimeType = "application/pdf") => {
  const previewTab = window.open("", "_blank");

  try {
    const response = await api.get(endpoint, { responseType: "blob" });
    const contentType = response.headers["content-type"] || defaultMimeType;
    const fileBlob = new Blob([response.data], { type: contentType });
    const blobUrl = URL.createObjectURL(fileBlob);

    if (previewTab && !previewTab.closed) {
      previewTab.location.href = blobUrl;
    } else {
      const link = document.createElement("a");
      link.href = blobUrl;
      link.target = "_blank";
      link.rel = "noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }

    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch (error) {
    if (previewTab && !previewTab.closed) {
      previewTab.close();
    }
    throw error;
  }
};
