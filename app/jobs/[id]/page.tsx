import { JobDetailPage } from "@/components/shared/JobDetailPage";

export default function JobDetailRoute({ params }: { params: { id: string } }) {
  return <JobDetailPage jobId={params.id} mode="public" />;
}
