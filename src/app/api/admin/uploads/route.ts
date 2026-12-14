import { connection } from "next/server";
import { uploadProductImage } from "@/server/images";
import {
  requireApiAdmin,
  routeError,
  verifySameOrigin,
} from "@/server/admin-http";
import { rateLimitResponse } from "@/server/security/rate-limit";

export async function POST(request: Request) {
  await connection();

  const csrf = verifySameOrigin(request);
  if (csrf) return csrf;

  const auth = await requireApiAdmin();
  if (auth.response) return auth.response;

  const limited = await rateLimitResponse("admin-image-upload", 60, 60);
  if (limited) return limited;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json(
      { error: "معرفناش نقرأ ملف الصورة." },
      { status: 400 },
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json(
      { error: "اختاري ملف صورة صالح." },
      { status: 400 },
    );
  }

  try {
    const uploaded = await uploadProductImage(file);
    return Response.json(
      {
        success: true,
        key: uploaded.key,
        url: uploaded.url,
        contentType: uploaded.contentType,
        size: uploaded.size,
      },
      { status: 201 },
    );
  } catch (error) {
    return routeError(error);
  }
}
