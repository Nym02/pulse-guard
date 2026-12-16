import http from "node:http";
import https from "node:https";

type PinnedAddress = {
  address: string;
  family: number;
};

export function requestPinned(url: URL, pinned: PinnedAddress): Promise<number> {
  return new Promise((resolve, reject) => {
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      reject(new Error("Only HTTP and HTTPS URLs are supported"));
      return;
    }

    const client = url.protocol === "https:" ? https : http;
    const request = client.get(
      url,
      {
        agent: false,
        family: pinned.family,
        lookup: (_hostname, _options, callback) => {
          callback(null, pinned.address, pinned.family);
        },
        signal: AbortSignal.timeout(5000),
      },
      (response) => {
        const statusCode = response.statusCode;
        response.destroy();

        if (statusCode === undefined) {
          reject(new Error("No HTTP status code received"));
          return;
        }

        resolve(statusCode);
      },
    );

    request.on("error", reject);
  });
}
