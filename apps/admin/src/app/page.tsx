import { redirect } from "next/navigation";

/** The console has no public landing page: send visitors to the staff overview. */
export default function RootPage() {
  redirect("/dashboard");
}
