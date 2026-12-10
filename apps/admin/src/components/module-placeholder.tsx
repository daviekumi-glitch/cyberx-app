import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

/**
 * Honest placeholder for a module whose schema, policies and contracts exist but
 * whose interface is not built. It never renders fabricated data.
 */
export function ModulePlaceholder({
  title,
  summary,
  ready,
  missing,
}: {
  title: string;
  summary: string;
  ready: string[];
  missing: string[];
}) {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <p className="cx-eyebrow">Module</p>
          <Badge tone="warning">Not implemented</Badge>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-content">{title}</h1>
        <p className="max-w-2xl text-sm text-content-secondary">{summary}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Already in place</CardTitle>
            <CardDescription>Backend foundation this module will use.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-content-secondary">
              {ready.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Still to build</CardTitle>
            <CardDescription>This screen is intentionally empty until these exist.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-content-secondary">
              {missing.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-content-muted">
        No sample data is shown here on purpose. Placeholder screens never pretend to be operational.
      </p>
    </div>
  );
}
