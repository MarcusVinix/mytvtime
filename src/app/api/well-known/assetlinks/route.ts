import { NextResponse } from "next/server";

export async function GET() {
  const packageName = process.env.ANDROID_PACKAGE_NAME || "app.watchly.twa";
  const rawFingerprints = process.env.ANDROID_SHA256_FINGERPRINTS || "";
  const fingerprints = rawFingerprints
    .split(",")
    .map((fp) => fp.trim())
    .filter(Boolean);

  const assetLinks = [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: packageName,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];

  return NextResponse.json(assetLinks, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=300",
    },
  });
}
