import { AdminApp } from "@/components/admin/AdminApp";

export default function Page({ params }: { params: { slug?: string[] } }) {
  return <AdminApp slug={params.slug ?? []} />;
}
