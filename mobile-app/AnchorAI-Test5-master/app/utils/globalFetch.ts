import { DeviceEventEmitter } from "react-native";

/**
 * A global fetch wrapper that automatically times out after 30 seconds
 * and triggers a global error modal on network failure or timeout.
 */
export const globalFetch = async (
  url: string,
  options: any = {},
  timeout = 30000,
) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    clearTimeout(id);

    // Optional: If you want to trigger the modal on Bad Requests (e.g., 500 Server Error or 504 Gateway Timeout)
    if (!response.ok && response.status >= 500) {
      DeviceEventEmitter.emit("SHOW_GLOBAL_ERROR");
    }

    return response;
  } catch (error: any) {
    clearTimeout(id);

    // If the error is an AbortError (timeout) or a Network Error, show the modal
    if (
      error.name === "AbortError" ||
      error.message.includes("Network request failed")
    ) {
      DeviceEventEmitter.emit("SHOW_GLOBAL_ERROR");
    }

    // Rethrow the error so the local component's try/catch block can run its `finally`
    // statement (e.g., turning off the local LoadingDots)
    throw error;
  }
};
