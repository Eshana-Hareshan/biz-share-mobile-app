
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}) {
  try {
    const url = new URL(path);

    // Detect content shared from Google Maps or another app
    if (url.hostname === "expo-sharing") {
      return "/handle-share";
    }

    return path;
  } catch (error) {
    console.log("Incoming share error:", error);
    return "/";
  }
}
