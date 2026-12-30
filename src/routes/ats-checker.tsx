import { createFileRoute } from "@tanstack/react-router";
import { useState, type ChangeEvent } from "react";
import { createClientOnlyFn, useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SiteLayout } from "@/components/site/SiteLayout";
import { analyseCV, analyseJobMatch } from "@/lib/ai.functions";

const readCVFile = createClientOnlyFn(async (file: File) => {
  const { extractCVText } = await import("@/lib/cv-import.client");
  return extractCVText(file);
});

export const Route = createFileRoute("/ats-checker")({
  head: () => ({
    meta: [
      { title: "Free ATS CV Checker | NextStep CV UK" },
      {
        name: "description",
        content:
          "Upload a PDF, DOCX or TXT CV, or paste its text, for an ATS score, keyword gaps and practical fixes for UK applications.",
      },
      { property: "og:title", content: "Free ATS CV Checker | NextStep CV UK" },
      {
        property: "og:description",
        content: "Score your CV against ATS systems and job descriptions in seconds.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AtsChecker,
});

function AtsChecker() {
  const runAnalyse = useServerFn(analyseCV);
  const runMatch = useServerFn(analyseJobMatch);
  const [cv, setCv] = useState("");
  const [targetJob, setTargetJob] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importedFile, setImportedFile] = useState<string | null>(null);
  const [importError, setImportError] = useState("");
  const [result, setResult] = useState<{
    score: number;
    strong: string[];
    improve: string[];
    keywords: string[];
  } | null>(null);
  const [match, setMatch] = useState<{
    score: number;
    matching: string[];
    missing: string[];
    recommendations: string[];
  } | null>(null);

  async function importCV(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImporting(true);
    setImportError("");
    try {
      const text = await readCVFile(file);
      setCv(text);
      setImportedFile(file.name);
      setResult(null);
      setMatch(null);
      toast.success("CV loaded. Review the extracted text before analysing.");
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Could not read this CV.");
    } finally {
      setImporting(false);
    }
  }

  async function analyse() {
    if (cv.trim().length < 80) {
      toast.error("Upload a CV or paste a bit more text first");
      return;
    }
    if (cv.length > 12_000) {
      toast.error("Shorten the CV text to 12,000 characters before analysing.");
      return;
    }
    setBusy(true);
    setResult(null);
    setMatch(null);
    try {
      const [scoreResult, matchResult] = await Promise.all([
        runAnalyse({ data: { cv, targetJob: targetJob || undefined } }),
        jobDescription.trim().length > 60
          ? runMatch({ data: { cv, jobDescription } })
          : Promise.resolve(null),
      ]);
      setResult(scoreResult);
      setMatch(matchResult);
    } catch {
      toast.error("Could not analyse your CV. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="text-3xl font-bold sm:text-4xl">ATS CV Checker</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Upload your existing CV or paste its text to get an ATS score out of 100, keyword gaps and
          clear suggestions. Add a job description to see how well you match the role.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="surface-card space-y-4 p-6">
            <div className="rounded-lg border border-dashed border-border bg-secondary/30 p-4">
              <label htmlFor="cv-upload" className="text-sm font-semibold">
                Upload your CV (PDF, DOCX or TXT)
              </label>
              <Input
                id="cv-upload"
                type="file"
                accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                aria-describedby="cv-upload-hint"
                onChange={importCV}
                disabled={importing || busy}
                className="mt-2 cursor-pointer"
              />
              <p id="cv-upload-hint" className="mt-2 text-xs text-muted-foreground">
                Up to 5 MB. Text is extracted on your device; scanned images need OCR. Review and
                edit the text below before checking it.
              </p>
              {importing && (
                <p className="mt-2 text-sm" role="status">
                  Reading your CV…
                </p>
              )}
              {importedFile && !importing && (
                <p className="mt-2 text-sm" role="status">
                  Loaded: {importedFile}
                </p>
              )}
              {importError && (
                <p className="mt-2 text-sm text-destructive" role="alert">
                  {importError}
                </p>
              )}
            </div>
            <Input
              aria-label="Target job title"
              placeholder="Target job title (optional)"
              value={targetJob}
              onChange={(event) => setTargetJob(event.target.value)}
            />
            <Textarea
              aria-label="CV text"
              rows={14}
              placeholder="Or paste the full text of your CV here…"
              value={cv}
              onChange={(event) => {
                setCv(event.target.value);
                setResult(null);
                setMatch(null);
              }}
            />
            <p
              className={`text-xs ${cv.length > 12_000 ? "text-destructive" : "text-muted-foreground"}`}
            >
              {cv.length.toLocaleString()} / 12,000 characters
            </p>
            <Textarea
              aria-label="Job description"
              rows={8}
              placeholder="Paste a job description (optional)"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
            />
            <Button onClick={analyse} disabled={busy || importing}>
              {busy ? "Analysing…" : importing ? "Reading CV…" : "Check my CV"}
            </Button>
            <p className="text-xs text-muted-foreground">
              We do not upload the original file. The extracted text is sent to our AI provider only
              when you select Check my CV.
            </p>
          </div>

          <div className="space-y-6">
            {result ? (
              <div className="surface-card p-6">
                <div className="text-sm text-muted-foreground">ATS score</div>
                <div className="text-5xl font-bold">{result.score}/100</div>
                <Section title="What works well" items={result.strong} />
                <Section title="What to improve" items={result.improve} />
                <Section title="Keywords to include" items={result.keywords} />
              </div>
            ) : (
              <div className="surface-card p-6 text-sm text-muted-foreground">
                Your results will appear here.
              </div>
            )}
            {match && (
              <div className="surface-card p-6">
                <div className="text-sm text-muted-foreground">Job match</div>
                <div className="text-4xl font-bold">{match.score}%</div>
                <Section title="Matching skills" items={match.matching} />
                <Section title="Missing keywords" items={match.missing} />
                <Section title="Recommendations" items={match.recommendations} />
              </div>
            )}
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div className="mt-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
