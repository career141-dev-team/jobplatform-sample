import { CompanyProfilePage } from "@/components/shared/CompanyPages";

export default function Page({ params }: { params: { id: string } }) {
  return <CompanyProfilePage companyId={params.id} />;
}
