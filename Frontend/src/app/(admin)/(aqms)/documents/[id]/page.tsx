import DocumentDetailPage from "@/aqms/DocumentDetailPage";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DocumentDetailPage id={Number(id)} />;
}
