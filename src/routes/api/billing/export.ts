import { createFileRoute } from "@tanstack/react-router";
import { getResumeExportAccess } from "@/lib/billing.server";
import {
  defaultSettings,
  mergeResume,
  TEMPLATES,
  type ResumeSettings,
  type TemplateId,
} from "@/lib/cv-types";
import { createResumeDocxBlob } from "@/lib/docx-export";
import { exportFileStem } from "@/lib/export-shared";
import { createResumePdfBlob } from "@/lib/pdf-export";
import { authenticateRequest, HttpError, jsonError } from "@/lib/request-auth.server";

export const Route = createFileRoute("/api/billing/export")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const user = await authenticateRequest(request);
          const contentLength = Number(request.headers.get("content-length") || 0);
          if (contentLength > 4_096) throw new HttpError(413, "Request is too large");
          const body = (await request.json()) as { resumeId?: unknown; format?: unknown };
          if (typeof body.resumeId !== "string" || !body.resumeId) {
            throw new HttpError(400, "Choose a CV to export");
          }
          if (body.format !== "pdf" && body.format !== "docx") {
            throw new HttpError(400, "Choose PDF or Word format");
          }

          const { resume, cleanExport } = await getResumeExportAccess(user.id, body.resumeId);
          if (body.format === "docx" && !cleanExport) {
            throw new HttpError(402, "Word downloads require Single CV, Pro or Lifetime access");
          }

          const data = mergeResume(resume.data);
          const rawSettings =
            resume.settings &&
            typeof resume.settings === "object" &&
            !Array.isArray(resume.settings)
              ? resume.settings
              : {};
          const settings = { ...defaultSettings, ...rawSettings } as ResumeSettings;
          const template = TEMPLATES.some((candidate) => candidate.id === resume.template)
            ? (resume.template as TemplateId)
            : "professional";
          const options = {
            data,
            settings,
            template,
            title: resume.title,
            ...(!cleanExport ? { branding: "free" as const } : {}),
          };
          const blob =
            body.format === "pdf"
              ? await createResumePdfBlob(options)
              : await createResumeDocxBlob(options);
          const fileName = `${exportFileStem(resume.title, data)}.${body.format}`;

          return new Response(await blob.arrayBuffer(), {
            headers: {
              "Content-Type":
                body.format === "pdf"
                  ? "application/pdf"
                  : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              "Content-Disposition": `attachment; filename="${fileName}"`,
              "Cache-Control": "private, no-store",
              "X-NextStep-Branding": cleanExport ? "clean" : "free",
            },
          });
        } catch (error) {
          return jsonError(error);
        }
      },
    },
  },
});
