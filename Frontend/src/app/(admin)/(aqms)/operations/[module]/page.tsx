import OperationsWorkspace from "@/aqms/OperationsWorkspace";

export default async function Page({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  return <OperationsWorkspace moduleCode={module} />;
}
