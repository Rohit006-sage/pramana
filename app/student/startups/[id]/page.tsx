import { notFound } from "next/navigation";
import StudentStartups from "@/components/StudentStartups";
import { seededStartups } from "@/lib/student-startups";

export default async function StudentStartupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const startup = seededStartups.find(item => item.id === id && item.verified);
  if (!startup && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <StudentStartups detailId={id}/>;
}
