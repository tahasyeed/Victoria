
export async function uploadImageToCloudinary(
  file,
  { customerReference = false, apiBase = "http://localhost:5000/api" } = {}
) {
  if (!file) return null;

  if (!file.type.startsWith("image/")) {
    throw new Error("Please select a valid image.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Image must be smaller than 8 MB.");
  }

  const endpoint = customerReference
    ? "public-signature"
    : "signature";

  const signatureResponse = await fetch(
    `${apiBase}/uploads/${endpoint}`,
    { credentials: "include" }
  );

  const signature = await signatureResponse.json();

  if (!signatureResponse.ok) {
    throw new Error(
      signature.message || "Could not prepare Cloudinary upload."
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signature.apiKey);
  formData.append("timestamp", signature.timestamp);
  formData.append("folder", signature.folder);
  formData.append("signature", signature.signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`,
    {
      method: "POST",
      body: formData
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error?.message || "Cloudinary image upload failed."
    );
  }

  return {
    url: result.secure_url,
    publicId: result.public_id
  };
}
