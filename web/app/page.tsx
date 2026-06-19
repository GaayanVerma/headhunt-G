import { redirect } from "next/navigation";

export default function Home() {
  // The recruiter's home is the roles desk.
  redirect("/roles");
}
