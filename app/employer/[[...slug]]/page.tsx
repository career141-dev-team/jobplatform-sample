import { EmployerApp } from "@/components/employer/EmployerApp";

export default function Page({ params }: { params: { slug?: string[] } }) {
  return <EmployerApp slug={params.slug ?? []} />;
}
