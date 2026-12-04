import { CandidateApp } from "@/components/candidate/CandidateApp";

export default function Page({ params }: { params: { slug?: string[] } }) {
  return <CandidateApp slug={params.slug ?? []} />;
}
