import { redirect } from "next/navigation";

// Classroom was removed from the website and the app (owner, 9 Dec 2026). An old link or bookmark lands on the
// typing hub. The announcements and live-class link stay in the database (tables from migration
// 202608270035_classroom_updates) in case it comes back.
export default function ClassroomPage() {
  redirect("/typing");
}
